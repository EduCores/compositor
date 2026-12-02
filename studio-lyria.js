/* ============================================================
   STUDIO-LYRIA.JS — GOOGLE LYRIA REALTIME (GEMINI API LIVE MUSIC)
   - Streaming estéreo 48 kHz en tiempo real vía WebSocket
     (models/lyria-realtime-exp) usando tu misma API Key de Gemini
   - Sincronizado 1:1 con tu Círculo de Quintas (12 escalas),
     BPM, estilo y prompt del estudio
   - Grabación automática en memoria + reproductor + descarga .WAV
   - Control en vivo (Stop, Actualizar estilo en vivo, Densidad/Brillo)
   ============================================================ */
(function () {
  "use strict";

  const LYRIA_WS_BASE =
    "wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1alpha.GenerativeService.BidiGenerateMusic";
  const LYRIA_MODEL = "models/lyria-realtime-exp";
  const SAMPLE_RATE = 48000;
  const CHANNELS = 2;
  const MAX_RECORD_BYTES = SAMPLE_RATE * CHANNELS * 2 * 120; // hasta 120 s estéreo 16-bit

  // Mapeo 1:1 exacto con CIRCLE_DATA[0..11]
  const CIRCLE_IDX_TO_LYRIA_SCALE = [
    "C_MAJOR_A_MINOR",           // 0: Do / Lam
    "G_MAJOR_E_MINOR",           // 1: Sol / Mim
    "D_MAJOR_B_MINOR",           // 2: Re / Sim
    "A_MAJOR_G_FLAT_MINOR",      // 3: La / Fa#m
    "E_MAJOR_D_FLAT_MINOR",      // 4: Mi / Do#m
    "B_MAJOR_A_FLAT_MINOR",      // 5: Si / Sol#m
    "G_FLAT_MAJOR_E_FLAT_MINOR", // 6: Fa#/Solb / Re#m/Mib m
    "D_FLAT_MAJOR_B_FLAT_MINOR", // 7: Reb / Sibm
    "A_FLAT_MAJOR_F_MINOR",      // 8: Lab / Fam
    "E_FLAT_MAJOR_C_MINOR",      // 9: Mib / Dom
    "B_FLAT_MAJOR_G_MINOR",      // 10: Sib / Solm
    "F_MAJOR_D_MINOR"            // 11: Fa / Rem
  ];

  const AESTHETIC_HINTS = {
    studio:    "clean modern studio production, balanced mix",
    lofi:      "lo-fi vinyl warmth, dusty Rhodes electric piano, mellow boom-bap groove",
    ambient:   "lush cinematic ambient pads, deep reverb, atmospheric texture",
    synthwave: "retro 80s analog synthwave, arpeggiated bass, gated drums",
    chiptune:  "retro 8-bit chiptune synths, crisp video game arpeggios"
  };

  let ws = null;
  let audioCtx = null;
  let masterGain = null;
  let activeSources = [];
  let nextPlayTime = 0;
  let isStreaming = false;
  let isConnecting = false;
  let setupAcked = false;
  let recordedChunks = [];
  let recordedBytes = 0;
  let lastBlobUrl = null;
  let streamStartTs = 0;
  let elapsedTimer = null;

  function setStatus(msg, kind = "") {
    const el = document.getElementById("aiStatusBanner");
    if (!el) return;
    el.textContent = msg;
    el.className = "ai-status-banner" + (kind ? ` ${kind}` : "");
  }

  function getSavedGeminiKey() {
    try {
      const inp = document.getElementById("aiApiKeyInput");
      if (inp && inp.value.trim()) return inp.value.trim();
      const raw = localStorage.getItem("compositor_ai_cfg_v1");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.apiKey) return String(parsed.apiKey).trim();
      }
    } catch (_) {}
    return "";
  }

  function buildWeightedPrompts() {
    const prompts = [];
    const userPrompt = (document.getElementById("aiPromptTextarea")?.value || "").trim();
    const style = (typeof state !== "undefined" && state.style) ? state.style : "Pop 1";
    const aes = (typeof state !== "undefined" && state.masterCharacter) ? state.masterCharacter : "studio";
    const isMinor = typeof state !== "undefined" && !!state.isMinorCenter;
    const mode = (typeof state !== "undefined" && state.mode) ? state.mode : "major";

    if (userPrompt) {
      prompts.push({ text: userPrompt.slice(0, 320), weight: 1.0 });
    }
    const styleHint = `${style} instrumental, ${isMinor ? "minor" : "major"} ${mode} harmony, ${AESTHETIC_HINTS[aes] || AESTHETIC_HINTS.studio}`;
    prompts.push({ text: styleHint, weight: userPrompt ? 0.55 : 1.0 });
    return prompts;
  }

  function buildMusicConfig() {
    const bpmRaw = (typeof state !== "undefined" && Number(state.bpm)) ? Number(state.bpm) : 100;
    const bpm = Math.max(60, Math.min(200, Math.round(bpmRaw)));
    const idx = (typeof state !== "undefined" && typeof state.selectedIndex === "number")
      ? ((state.selectedIndex % 12) + 12) % 12
      : 0;
    const scale = CIRCLE_IDX_TO_LYRIA_SCALE[idx] || "C_MAJOR_A_MINOR";
    return {
      bpm,
      scale,
      temperature: 1.0,
      density: 0.62,
      brightness: 0.58
    };
  }

  function base64ToUint8Array(b64) {
    const bin = atob(b64);
    const len = bin.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  }

  function buildWavBlobFromPcmChunks(chunks, totalBytes) {
    const buffer = new ArrayBuffer(44 + totalBytes);
    const view = new DataView(buffer);
    const writeStr = (off, str) => {
      for (let i = 0; i < str.length; i++) view.setUint8(off + i, str.charCodeAt(i));
    };

    writeStr(0, "RIFF");
    view.setUint32(4, 36 + totalBytes, true);
    writeStr(8, "WAVE");
    writeStr(12, "fmt ");
    view.setUint32(16, 16, true);                        // PCM chunk size
    view.setUint16(20, 1, true);                         // AudioFormat = 1 (PCM)
    view.setUint16(22, CHANNELS, true);                  // Stereo
    view.setUint32(24, SAMPLE_RATE, true);               // 48000 Hz
    view.setUint32(28, SAMPLE_RATE * CHANNELS * 2, true);// ByteRate
    view.setUint16(32, CHANNELS * 2, true);              // BlockAlign
    view.setUint16(34, 16, true);                        // BitsPerSample
    writeStr(36, "data");
    view.setUint32(40, totalBytes, true);

    const out = new Uint8Array(buffer, 44);
    let offset = 0;
    for (const chunk of chunks) {
      out.set(chunk, offset);
      offset += chunk.byteLength;
    }
    return new Blob([buffer], { type: "audio/wav" });
  }

  function ensureAudioContext() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!audioCtx || audioCtx.state === "closed") {
      audioCtx = new AudioCtx({ sampleRate: SAMPLE_RATE });
      masterGain = audioCtx.createGain();
      masterGain.gain.value = 0.92;
      masterGain.connect(audioCtx.destination);
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function schedulePcm16StereoChunk(bytes) {
    if (!bytes || bytes.byteLength < 4) return;
    const ctx = ensureAudioContext();
    const usableLen = bytes.byteLength - (bytes.byteLength % 4);
    const frameCount = usableLen / 4; // 2 canales * 2 bytes
    if (frameCount <= 0) return;

    // Guardar para descarga WAV (hasta el tope seguro de memoria)
    if (recordedBytes + usableLen <= MAX_RECORD_BYTES) {
      recordedChunks.push(usableLen === bytes.byteLength ? bytes : bytes.subarray(0, usableLen));
      recordedBytes += usableLen;
    }

    const audioBuf = ctx.createBuffer(CHANNELS, frameCount, SAMPLE_RATE);
    const chL = audioBuf.getChannelData(0);
    const chR = audioBuf.getChannelData(1);
    const dv = new DataView(bytes.buffer, bytes.byteOffset, usableLen);
    const inv = 1 / 32768;

    for (let i = 0; i < frameCount; i++) {
      chL[i] = dv.getInt16(i * 4, true) * inv;
      chR[i] = dv.getInt16(i * 4 + 2, true) * inv;
    }

    const src = ctx.createBufferSource();
    src.buffer = audioBuf;
    src.connect(masterGain);

    const now = ctx.currentTime;
    if (nextPlayTime < now + 0.04) {
      nextPlayTime = now + 0.16; // Pequeño buffer anti-cortes al inicio
    }
    src.start(nextPlayTime);
    nextPlayTime += audioBuf.duration;

    activeSources.push(src);
    src.onended = () => {
      const i = activeSources.indexOf(src);
      if (i >= 0) activeSources.splice(i, 1);
    };
  }

  function updateButtonUI() {
    const btn = document.getElementById("btnAiRenderAudio");
    const steerBtn = document.getElementById("btnLyriaSteer");
    if (btn) {
      if (isConnecting) {
        btn.textContent = "⏳ Conectando Lyria...";
        btn.classList.add("active");
      } else if (isStreaming) {
        btn.textContent = "⏹ Detener Lyria (En vivo)";
        btn.classList.add("active");
      } else {
        btn.textContent = "🎧 Audio IA (Lyria)";
        btn.classList.remove("active");
      }
      if (window.StudioIcons) window.StudioIcons.iconizeSubtree(btn);
    }
    if (steerBtn) {
      steerBtn.style.display = isStreaming ? "" : "none";
    }
  }

  function updateElapsedStatus() {
    if (!isStreaming) return;
    const secs = Math.max(0, Math.floor((Date.now() - streamStartTs) / 1000));
    const cfg = buildMusicConfig();
    setStatus(`🎧 Lyria RealTime en vivo · ${cfg.bpm} BPM · ${cfg.scale.replace(/_/g, " ")} · ${secs}s grabados (pulsa Detener para descargar .WAV)`, "ok");
  }

  function exportRecordedWavToPlayer() {
    if (!recordedBytes || !recordedChunks.length) return;
    const wrap = document.getElementById("aiAudioResultWrap");
    const player = document.getElementById("aiAudioPlayer");
    const dlLink = document.getElementById("aiAudioDownload");

    if (lastBlobUrl) {
      try { URL.revokeObjectURL(lastBlobUrl); } catch (_) {}
      lastBlobUrl = null;
    }
    const wavBlob = buildWavBlobFromPcmChunks(recordedChunks, recordedBytes);
    lastBlobUrl = URL.createObjectURL(wavBlob);

    if (player) {
      player.src = lastBlobUrl;
      player.load();
    }
    if (dlLink) {
      dlLink.href = lastBlobUrl;
      const proj = (document.getElementById("projectNameInput")?.value || "compositor-lyria")
        .trim().toLowerCase().replace(/[^a-z0-9-_]+/gi, "-");
      dlLink.download = `${proj || "compositor-lyria"}-lyria.wav`;
    }
    if (wrap) wrap.style.display = "flex";
  }

  function stopLyriaStream(silent = false) {
    const hadAudio = recordedBytes > 0;
    isConnecting = false;
    isStreaming = false;
    setupAcked = false;

    if (elapsedTimer) {
      clearInterval(elapsedTimer);
      elapsedTimer = null;
    }

    if (ws) {
      try {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ playbackControl: "STOP" }));
        }
        ws.close();
      } catch (_) {}
      ws = null;
    }

    activeSources.forEach(s => { try { s.stop(); } catch (_) {} });
    activeSources = [];
    nextPlayTime = 0;

    if (hadAudio) {
      exportRecordedWavToPlayer();
      if (!silent) {
        const secs = Math.round(recordedBytes / (SAMPLE_RATE * CHANNELS * 2));
        setStatus(`✓ Sesión Lyria grabada (${secs}s · 48 kHz estéreo). Escúchala o descárgala en .WAV abajo.`, "ok");
      }
    }
    updateButtonUI();
  }

  function steerLyriaLive() {
    if (!ws || ws.readyState !== WebSocket.OPEN || !setupAcked) return;
    try {
      ws.send(JSON.stringify({ clientContent: { weightedPrompts: buildWeightedPrompts() } }));
      ws.send(JSON.stringify({ musicGenerationConfig: buildMusicConfig() }));
      setStatus("🎛 Estilo, tonalidad y BPM actualizados en vivo en Lyria RealTime.", "ok");
    } catch (err) {
      console.warn("Lyria steer:", err);
    }
  }

  async function handleWsRawData(raw) {
    let text = "";
    if (typeof raw === "string") {
      text = raw;
    } else if (raw instanceof Blob) {
      text = await raw.text();
    } else if (raw instanceof ArrayBuffer) {
      text = new TextDecoder("utf-8").decode(raw);
    } else {
      return;
    }

    let msg;
    try {
      msg = JSON.parse(text);
    } catch (_) {
      return;
    }

    if (msg.setupComplete !== undefined && !setupAcked) {
      setupAcked = true;
      isConnecting = false;
      isStreaming = true;
      streamStartTs = Date.now();
      updateButtonUI();

      // Enviar prompt ponderado + tonalidad/BPM del Círculo + PLAY
      ws.send(JSON.stringify({ clientContent: { weightedPrompts: buildWeightedPrompts() } }));
      ws.send(JSON.stringify({ musicGenerationConfig: buildMusicConfig() }));
      ws.send(JSON.stringify({ playbackControl: "PLAY" }));

      updateElapsedStatus();
      elapsedTimer = setInterval(updateElapsedStatus, 1000);
      return;
    }

    const sc = msg.serverContent || msg.server_content;
    const chunks = sc && (sc.audioChunks || sc.audio_chunks);
    if (Array.isArray(chunks)) {
      for (const ch of chunks) {
        if (ch && ch.data) {
          schedulePcm16StereoChunk(base64ToUint8Array(ch.data));
        }
      }
    }

    if (msg.filteredPrompt || msg.filtered_prompt) {
      setStatus("⚠ Lyria filtró parte del prompt. Prueba describir solo instrumentos, género y ambiente.", "warn");
    }
  }

  function startLyriaStream() {
    if (isStreaming || isConnecting) {
      stopLyriaStream(false);
      return;
    }

    const key = getSavedGeminiKey();
    if (!key) {
      // Sin Gemini API Key: delegar al flujo de copiar prompt / proxy de StudioAI
      if (window.StudioAI && typeof StudioAI.renderAiAudioTrack === "function") {
        StudioAI.renderAiAudioTrack();
      } else {
        setStatus("Agrega tu API Key de Gemini en ⚙ Configurar Modelo para usar Lyria RealTime.", "warn");
      }
      return;
    }

    // Pausar el secuenciador MIDI local para escuchar Lyria limpio
    if (typeof stopPlayback === "function") stopPlayback();

    ensureAudioContext();
    recordedChunks = [];
    recordedBytes = 0;
    nextPlayTime = 0;
    setupAcked = false;
    isConnecting = true;
    updateButtonUI();
    setStatus("🎧 Conectando con Google Lyria RealTime (48 kHz estéreo)...");

    const wsUrl = `${LYRIA_WS_BASE}?key=${encodeURIComponent(key)}`;
    try {
      ws = new WebSocket(wsUrl);
    } catch (err) {
      isConnecting = false;
      updateButtonUI();
      setStatus(`✕ Error al abrir WebSocket Lyria: ${err.message}`, "err");
      return;
    }

    ws.onopen = () => {
      if (!ws) return;
      ws.send(JSON.stringify({ setup: { model: LYRIA_MODEL } }));
    };

    ws.onmessage = (ev) => {
      handleWsRawData(ev.data).catch(err => console.error("Lyria parse:", err));
    };

    ws.onerror = () => {
      if (isConnecting || isStreaming) {
        setStatus("✕ No se pudo conectar con Lyria RealTime (revisa que tu API Key de AI Studio tenga acceso a lyria-realtime-exp).", "err");
      }
    };

    ws.onclose = (ev) => {
      const wasTrying = isConnecting && !setupAcked;
      const reason = ev && ev.reason ? ` (${ev.reason})` : "";
      if (wasTrying) {
        isConnecting = false;
        isStreaming = false;
        updateButtonUI();
        setStatus(`✕ Lyria cerró la conexión (código ${ev.code}${reason}). Verifica cuota/región en aistudio.google.com.`, "err");
      } else if (isStreaming) {
        stopLyriaStream(false);
      }
    };
  }

  function initLyria() {
    const btn = document.getElementById("btnAiRenderAudio");
    if (btn && btn.dataset.lyriaBound !== "1") {
      btn.dataset.lyriaBound = "1";
      btn.addEventListener("click", startLyriaStream);
    }
    const steerBtn = document.getElementById("btnLyriaSteer");
    if (steerBtn && steerBtn.dataset.lyriaBound !== "1") {
      steerBtn.dataset.lyriaBound = "1";
      steerBtn.addEventListener("click", steerLyriaLive);
    }
    updateButtonUI();
  }

  window.StudioLyria = {
    initLyria,
    startLyriaStream,
    stopLyriaStream,
    steerLyriaLive
  };
})();

