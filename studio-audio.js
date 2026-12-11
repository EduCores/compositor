// ============================================================
// STUDIO-AUDIO.JS — Motor de Audio Profesional Híbrido:
// 1. Samples reales HD (Salamander Grand, Rhodes, Guitarra, Bajo, Batería)
//    con caché en memoria + fallback instantáneo a síntesis pro offline
// 2. Consola de mezcla estéreo de 4 buses (EQ, Panorama, Pre-Delay Reverb,
//    Chorus estéreo, Saturación analógica suave, Compresor y Sidechain)
// 3. Dinámica métrica humana, Compases (4/4, 3/4, 6/8), Melodía, MIDI 2 pistas y Web MIDI
// ============================================================
(function () {
  // ============================================================
  // 1. CATÁLOGO VERIFICADO DE SAMPLES REALES HD (CORS *)
  // ============================================================
  const SALAMANDER_BASE = "https://tonejs.github.io/audio/salamander/";
  const DRUM_BASE = "https://tonejs.github.io/audio/drum-samples/acoustic-kit/";
  const DRUM_ALT_BASE = "https://tonejs.github.io/audio/drum-samples/breakbeat8/";
  const FLUID_BASE = "https://cdn.jsdelivr.net/gh/gleitz/midi-js-soundfonts@gh-pages/FluidR3_GM/";

  const SAMPLE_BANKS = {
    grand: {
      label: "Piano de Cola (HD)",
      gain: 1.05,
      release: 0.42,
      notes: {
        36: `${SALAMANDER_BASE}C2.mp3`,
        42: `${SALAMANDER_BASE}Fs2.mp3`,
        48: `${SALAMANDER_BASE}C3.mp3`,
        54: `${SALAMANDER_BASE}Fs3.mp3`,
        57: `${SALAMANDER_BASE}A3.mp3`,
        60: `${SALAMANDER_BASE}C4.mp3`,
        63: `${SALAMANDER_BASE}Ds4.mp3`,
        66: `${SALAMANDER_BASE}Fs4.mp3`,
        69: `${SALAMANDER_BASE}A4.mp3`,
        72: `${SALAMANDER_BASE}C5.mp3`,
        78: `${SALAMANDER_BASE}Fs5.mp3`
      }
    },
    epiano: {
      label: "Piano Eléctrico Rhodes (HD)",
      gain: 0.92,
      release: 0.35,
      notes: {
        48: `${FLUID_BASE}electric_piano_1-mp3/C3.mp3`,
        51: `${FLUID_BASE}electric_piano_1-mp3/Eb3.mp3`,
        54: `${FLUID_BASE}electric_piano_1-mp3/Gb3.mp3`,
        57: `${FLUID_BASE}electric_piano_1-mp3/A3.mp3`,
        60: `${FLUID_BASE}electric_piano_1-mp3/C4.mp3`,
        63: `${FLUID_BASE}electric_piano_1-mp3/Eb4.mp3`,
        66: `${FLUID_BASE}electric_piano_1-mp3/Gb4.mp3`,
        69: `${FLUID_BASE}electric_piano_1-mp3/A4.mp3`,
        72: `${FLUID_BASE}electric_piano_1-mp3/C5.mp3`,
        75: `${FLUID_BASE}electric_piano_1-mp3/Eb5.mp3`,
        78: `${FLUID_BASE}electric_piano_1-mp3/Gb5.mp3`
      }
    },
    guitar: {
      label: "Guitarra Nylon (HD)",
      gain: 0.96,
      release: 0.36,
      notes: {
        48: `${FLUID_BASE}acoustic_guitar_nylon-mp3/C3.mp3`,
        51: `${FLUID_BASE}acoustic_guitar_nylon-mp3/Eb3.mp3`,
        54: `${FLUID_BASE}acoustic_guitar_nylon-mp3/Gb3.mp3`,
        57: `${FLUID_BASE}acoustic_guitar_nylon-mp3/A3.mp3`,
        60: `${FLUID_BASE}acoustic_guitar_nylon-mp3/C4.mp3`,
        63: `${FLUID_BASE}acoustic_guitar_nylon-mp3/Eb4.mp3`,
        66: `${FLUID_BASE}acoustic_guitar_nylon-mp3/Gb4.mp3`,
        69: `${FLUID_BASE}acoustic_guitar_nylon-mp3/A4.mp3`,
        72: `${FLUID_BASE}acoustic_guitar_nylon-mp3/C5.mp3`
      }
    },
    steel: {
      label: "Guitarra Acústica Acero (HD)",
      gain: 0.9,
      release: 0.34,
      notes: {
        48: `${FLUID_BASE}acoustic_guitar_steel-mp3/C3.mp3`,
        51: `${FLUID_BASE}acoustic_guitar_steel-mp3/Eb3.mp3`,
        54: `${FLUID_BASE}acoustic_guitar_steel-mp3/Gb3.mp3`,
        57: `${FLUID_BASE}acoustic_guitar_steel-mp3/A3.mp3`,
        60: `${FLUID_BASE}acoustic_guitar_steel-mp3/C4.mp3`,
        63: `${FLUID_BASE}acoustic_guitar_steel-mp3/Eb4.mp3`,
        66: `${FLUID_BASE}acoustic_guitar_steel-mp3/Gb4.mp3`,
        69: `${FLUID_BASE}acoustic_guitar_steel-mp3/A4.mp3`,
        72: `${FLUID_BASE}acoustic_guitar_steel-mp3/C5.mp3`
      }
    },
    pad: {
      label: "Pad Cálido (HD)",
      gain: 0.76,
      release: 0.65,
      notes: {
        48: `${FLUID_BASE}pad_2_warm-mp3/C3.mp3`,
        54: `${FLUID_BASE}pad_2_warm-mp3/Gb3.mp3`,
        60: `${FLUID_BASE}pad_2_warm-mp3/C4.mp3`,
        66: `${FLUID_BASE}pad_2_warm-mp3/Gb4.mp3`,
        72: `${FLUID_BASE}pad_2_warm-mp3/C5.mp3`
      }
    },
    bass: {
      label: "Bajo Eléctrico Finger (HD)",
      gain: 1.62,
      release: 0.18,
      notes: {
        28: `${FLUID_BASE}electric_bass_finger-mp3/E1.mp3`,
        33: `${FLUID_BASE}electric_bass_finger-mp3/A1.mp3`,
        38: `${FLUID_BASE}electric_bass_finger-mp3/D2.mp3`,
        43: `${FLUID_BASE}electric_bass_finger-mp3/G2.mp3`,
        48: `${FLUID_BASE}electric_bass_finger-mp3/C3.mp3`
      }
    },
    bass_pick: {
      label: "Bajo Eléctrico Púa / Pick (HD)",
      gain: 1.56,
      release: 0.16,
      notes: {
        28: `${FLUID_BASE}electric_bass_pick-mp3/E1.mp3`,
        33: `${FLUID_BASE}electric_bass_pick-mp3/A1.mp3`,
        38: `${FLUID_BASE}electric_bass_pick-mp3/D2.mp3`,
        43: `${FLUID_BASE}electric_bass_pick-mp3/G2.mp3`,
        48: `${FLUID_BASE}electric_bass_pick-mp3/C3.mp3`
      }
    },
    bass_fretless: {
      label: "Bajo Fretless (HD)",
      gain: 1.62,
      release: 0.25,
      notes: {
        28: `${FLUID_BASE}fretless_bass-mp3/E1.mp3`,
        33: `${FLUID_BASE}fretless_bass-mp3/A1.mp3`,
        38: `${FLUID_BASE}fretless_bass-mp3/D2.mp3`,
        43: `${FLUID_BASE}fretless_bass-mp3/G2.mp3`,
        48: `${FLUID_BASE}fretless_bass-mp3/C3.mp3`
      }
    },
    bass_slap: {
      label: "Slap Bass (HD)",
      gain: 1.54,
      release: 0.16,
      notes: {
        28: `${FLUID_BASE}slap_bass_1-mp3/E1.mp3`,
        33: `${FLUID_BASE}slap_bass_1-mp3/A1.mp3`,
        38: `${FLUID_BASE}slap_bass_1-mp3/D2.mp3`,
        43: `${FLUID_BASE}slap_bass_1-mp3/G2.mp3`,
        48: `${FLUID_BASE}slap_bass_1-mp3/C3.mp3`
      }
    },
    contrabass: {
      label: "Contrabajo Acústico (HD)",
      gain: 1.78,
      release: 0.28,
      notes: {
        28: `${FLUID_BASE}acoustic_bass-mp3/E1.mp3`,
        33: `${FLUID_BASE}acoustic_bass-mp3/A1.mp3`,
        38: `${FLUID_BASE}acoustic_bass-mp3/D2.mp3`,
        43: `${FLUID_BASE}acoustic_bass-mp3/G2.mp3`,
        48: `${FLUID_BASE}acoustic_bass-mp3/C3.mp3`,
        52: `${FLUID_BASE}acoustic_bass-mp3/E3.mp3`
      }
    },
    bass_synth: {
      label: "Synth Bass Analógico (HD)",
      gain: 1.48,
      release: 0.18,
      notes: {
        28: `${FLUID_BASE}synth_bass_1-mp3/E1.mp3`,
        33: `${FLUID_BASE}synth_bass_1-mp3/A1.mp3`,
        38: `${FLUID_BASE}synth_bass_1-mp3/D2.mp3`,
        43: `${FLUID_BASE}synth_bass_1-mp3/G2.mp3`,
        48: `${FLUID_BASE}synth_bass_1-mp3/C3.mp3`
      }
    },
    flute: {
      label: "Flauta (HD)",
      gain: 0.88,
      attack: 0.026,
      release: 0.28,
      notes: {
        60: `${FLUID_BASE}flute-mp3/C4.mp3`,
        63: `${FLUID_BASE}flute-mp3/Eb4.mp3`,
        66: `${FLUID_BASE}flute-mp3/Gb4.mp3`,
        69: `${FLUID_BASE}flute-mp3/A4.mp3`,
        72: `${FLUID_BASE}flute-mp3/C5.mp3`,
        75: `${FLUID_BASE}flute-mp3/Eb5.mp3`,
        78: `${FLUID_BASE}flute-mp3/Gb5.mp3`,
        81: `${FLUID_BASE}flute-mp3/A5.mp3`
      }
    },
    violin: {
      label: "Violín Solista (HD)",
      gain: 0.86,
      attack: 0.055,
      release: 0.34,
      notes: {
        60: `${FLUID_BASE}violin-mp3/C4.mp3`,
        63: `${FLUID_BASE}violin-mp3/Eb4.mp3`,
        66: `${FLUID_BASE}violin-mp3/Gb4.mp3`,
        69: `${FLUID_BASE}violin-mp3/A4.mp3`,
        72: `${FLUID_BASE}violin-mp3/C5.mp3`,
        75: `${FLUID_BASE}violin-mp3/Eb5.mp3`,
        78: `${FLUID_BASE}violin-mp3/Gb5.mp3`,
        81: `${FLUID_BASE}violin-mp3/A5.mp3`
      }
    },
    sax: {
      label: "Saxofón Alto (HD)",
      gain: 0.9,
      attack: 0.028,
      release: 0.26,
      notes: {
        60: `${FLUID_BASE}alto_sax-mp3/C4.mp3`,
        63: `${FLUID_BASE}alto_sax-mp3/Eb4.mp3`,
        66: `${FLUID_BASE}alto_sax-mp3/Gb4.mp3`,
        69: `${FLUID_BASE}alto_sax-mp3/A4.mp3`,
        72: `${FLUID_BASE}alto_sax-mp3/C5.mp3`,
        75: `${FLUID_BASE}alto_sax-mp3/Eb5.mp3`,
        78: `${FLUID_BASE}alto_sax-mp3/Gb5.mp3`,
        81: `${FLUID_BASE}alto_sax-mp3/A5.mp3`
      }
    },
    bell: {
      label: "Vibráfono (HD)",
      gain: 0.9,
      attack: 0.005,
      release: 0.55,
      notes: {
        60: `${FLUID_BASE}vibraphone-mp3/C4.mp3`,
        63: `${FLUID_BASE}vibraphone-mp3/Eb4.mp3`,
        66: `${FLUID_BASE}vibraphone-mp3/Gb4.mp3`,
        69: `${FLUID_BASE}vibraphone-mp3/A4.mp3`,
        72: `${FLUID_BASE}vibraphone-mp3/C5.mp3`,
        75: `${FLUID_BASE}vibraphone-mp3/Eb5.mp3`,
        78: `${FLUID_BASE}vibraphone-mp3/Gb5.mp3`,
        81: `${FLUID_BASE}vibraphone-mp3/A5.mp3`
      }
    },
    drums: {
      label: "Batería Acústica (HD)",
      gain: 0.95,
      kit: {
        kick:    `${DRUM_BASE}kick.mp3`,
        snare:   `${DRUM_BASE}snare.mp3`,
        hat:     `${DRUM_BASE}hihat.mp3`,
        openHat: `${DRUM_ALT_BASE}hihat.mp3`,
        tom:     `${DRUM_BASE}tom1.mp3`
      }
    }
  };

  // Caché de ArrayBuffers crudos (reutilizables para live AudioContext y OfflineAudioContext MP3)
  const rawBufferCache = new Map();
  const rawPromiseCache = new Map();
  const decodedCacheByCtx = new WeakMap();
  const bankReadyState = new Map();

  function updateEngineStatusUI(text, ready = true, mark = null) {
    const el = document.getElementById("audioEngineBadge");
    if (!el) return;
    if (mark === "ok" || mark === "fail") {
      // "Samples" + paloma verde (activo) o X roja (inactivo)
      el.innerHTML = `${text} <span class="material-symbols-rounded ms-icon audio-engine-mark is-${mark}" aria-hidden="true">${mark === "ok" ? "check" : "close"}</span>`;
    } else {
      el.textContent = text;
    }
    el.classList.toggle("is-hd", !!ready);
  }

  function fetchRawAudio(url) {
    if (rawBufferCache.has(url)) return Promise.resolve(rawBufferCache.get(url));
    if (rawPromiseCache.has(url)) return rawPromiseCache.get(url);
    const p = fetch(url, { mode: "cors" })
      .then(res => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.arrayBuffer();
      })
      .then(buf => {
        rawBufferCache.set(url, buf);
        return buf;
      })
      .catch(() => null);
    rawPromiseCache.set(url, p);
    return p;
  }

  function getCtxDecodeMap(ctx) {
    let map = decodedCacheByCtx.get(ctx);
    if (!map) {
      map = new Map();
      decodedCacheByCtx.set(ctx, map);
    }
    return map;
  }

  async function decodeUrlForCtx(ctx, url) {
    const map = getCtxDecodeMap(ctx);
    if (map.has(url)) return map.get(url);
    const raw = await fetchRawAudio(url);
    if (!raw) return null;
    try {
      const audioBuf = await ctx.decodeAudioData(raw.slice(0));
      map.set(url, audioBuf);
      return audioBuf;
    } catch (_) {
      return null;
    }
  }

  async function loadBank(bankId, ctx = null) {
    const bank = SAMPLE_BANKS[bankId];
    if (!bank) return false;
    if (state && state.useRealSamples === false) return false;
    const urls = bank.notes ? Object.values(bank.notes) : (bank.kit ? Object.values(bank.kit) : []);
    if (!urls.length) return false;

    const targetCtx = ctx || (typeof getAudioCtx === "function" ? getAudioCtx() : null);
    if (!targetCtx) {
      // Solo descargar ArrayBuffers en segundo plano
      const res = await Promise.all(urls.map(fetchRawAudio));
      return res.some(Boolean);
    }

    const decoded = await Promise.all(urls.map(u => decodeUrlForCtx(targetCtx, u)));
    const okCount = decoded.filter(Boolean).length;
    if (okCount > 0) bankReadyState.set(bankId, true);
    return okCount > 0;
  }

  async function preloadActiveBanks(ctx = null) {
    if (state && state.useRealSamples === false) {
      updateEngineStatusUI("Samples", false, "fail");
      return;
    }
    const soundEl = document.getElementById("soundSelect");
    const mainInst = (soundEl && soundEl.value) || "grand";
    const melInst = (state && state.melodyTimbre) || "piano";
    const melBankMap = { piano: "grand", epiano: "epiano", guitar: "guitar", flute: "flute", violin: "violin", sax: "sax", bell: "bell" };
    const bassInst = (state && state.bassTimbre) || "bass";
    const banksToLoad = new Set(["bass", "drums"]);
    if (SAMPLE_BANKS[bassInst]) banksToLoad.add(bassInst);
    if (SAMPLE_BANKS[mainInst]) banksToLoad.add(mainInst);
    if (melBankMap[melInst] && SAMPLE_BANKS[melBankMap[melInst]]) banksToLoad.add(melBankMap[melInst]);

    updateEngineStatusUI("⏳ Cargando samples HD...", false);
    const results = await Promise.all([...banksToLoad].map(b => loadBank(b, ctx)));
    if (results.some(Boolean)) {
      updateEngineStatusUI("Samples", true, "ok");
    } else {
      updateEngineStatusUI("Samples", false, "fail");
    }
  }

  function findClosestSample(ctx, bankId, targetMidi) {
    const bank = SAMPLE_BANKS[bankId];
    if (!bank || !bank.notes) return null;
    const map = getCtxDecodeMap(ctx);
    let bestMidi = null;
    let bestDiff = 999;
    let bestBuf = null;

    for (const [mStr, url] of Object.entries(bank.notes)) {
      const buf = map.get(url);
      if (!buf) continue;
      const m = parseInt(mStr, 10);
      const diff = Math.abs(targetMidi - m);
      if (diff < bestDiff) {
        bestDiff = diff;
        bestMidi = m;
        bestBuf = buf;
      }
    }
    if (!bestBuf) return null;
    return {
      buffer: bestBuf,
      rate: Math.pow(2, (targetMidi - bestMidi) / 12),
      bank
    };
  }

  // ============================================================
  // 2. CONSOLA DE MEZCLA ESTÉREO DE 4 BUSES + REVERB + SATURACIÓN
  // ============================================================
  const mixerCache = new WeakMap();
  const impulseCache = new WeakMap();
  let softClipCurve = null;

  function getSoftClipCurve() {
    if (softClipCurve) return softClipCurve;
    const n = 2048;
    const curve = new Float32Array(n);
    const k = 1.45; // saturación analógica muy suave (warm tape glue)
    const norm = Math.tanh(k);
    for (let i = 0; i < n; i++) {
      const x = (i * 2) / n - 1;
      curve[i] = Math.tanh(k * x) / norm;
    }
    softClipCurve = curve;
    return curve;
  }

  // Impulse Response estéreo decorrelacionada con reflexiones tempranas de sala
  function createStudioReverbImpulse(ctx, seconds = 2.05, decay = 2.8) {
    if (impulseCache.has(ctx)) return impulseCache.get(ctx);
    const rate = ctx.sampleRate;
    const len = Math.floor(rate * seconds);
    const buf = ctx.createBuffer(2, len, rate);
    const earlyTaps = [
      [0.011, 0.36], [0.019, 0.28], [0.027, 0.22], [0.038, 0.16], [0.052, 0.11]
    ];

    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const t = i / len;
        const env = Math.pow(1 - t, decay);
        const white = Math.random() * 2 - 1;
        // Oscurecimiento progresivo de la cola (absorción natural de agudos)
        lp = lp * (0.42 + t * 0.48) + white * (0.58 - t * 0.48);
        data[i] = lp * env;
      }
      earlyTaps.forEach(([sec, amp], idx) => {
        const offset = Math.floor((sec + (ch ? 0.0025 : 0)) * rate);
        if (offset < len) data[offset] += (idx % 2 ? -amp : amp);
      });
    }
    impulseCache.set(ctx, buf);
    return buf;
  }

  function createPanner(ctx, panVal) {
    if (typeof ctx.createStereoPanner === "function") {
      const p = ctx.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, panVal));
      return p;
    }
    const g = ctx.createGain();
    return g;
  }

  let bitCrushCurveCache = null;
  function getBitCrushCurve() {
    if (bitCrushCurveCache) return bitCrushCurveCache;
    const n = 2048;
    const curve = new Float32Array(n);
    const levels = 14;
    for (let i = 0; i < n; i++) {
      const x = (i * 2) / n - 1;
      curve[i] = Math.round(x * levels) / levels;
    }
    bitCrushCurveCache = curve;
    return curve;
  }

  let currentAesthetic = "studio";
  const kaossState = { active: false, x: 0.5, y: 0 };
  const overdubState = { buffer: null, volume: 0.85, muted: false, activeSource: null };

  function createVinylCrackleBuffer(ctx) {
    const rate = ctx.sampleRate || 44100;
    const len = rate * 4;
    const buf = ctx.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      let hiss = 0;
      for (let i = 0; i < len; i++) {
        const r = Math.random() * 2 - 1;
        hiss = hiss * 0.82 + r * 0.015;
        const pop = Math.random() > 0.9992 ? (Math.random() * 2 - 1) * 0.32 : 0;
        d[i] = hiss + pop;
      }
    }
    return buf;
  }

  function getMixer(ctx, fxSettings) {
    let m = mixerCache.get(ctx);
    if (!m) {
      // Master Mastering Chain: Sum -> Kaoss XY Filter -> Aesthetic HP/LP -> Saturation -> Compressor -> Out
      const masterSum = ctx.createGain();
      masterSum.gain.value = 0.92;

      const xyFilter = ctx.createBiquadFilter();
      xyFilter.type = "lowpass";
      xyFilter.frequency.value = 20000;
      xyFilter.Q.value = 0.7;

      const aesHp = ctx.createBiquadFilter();
      aesHp.type = "highpass";
      aesHp.frequency.value = 20;

      const aesLp = ctx.createBiquadFilter();
      aesLp.type = "lowpass";
      aesLp.frequency.value = 20000;

      const saturator = ctx.createWaveShaper();
      saturator.curve = getSoftClipCurve();
      saturator.oversample = "2x";

      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -9;
      comp.knee.value = 15;
      comp.ratio.value = 3.2;
      comp.attack.value = 0.008;
      comp.release.value = 0.16;

      const masterOut = ctx.createGain();
      masterOut.gain.value = 0.96;

      // Analizador estéreo L/R para Vúmetro en tiempo real (solo en AudioContext en vivo)
      const isLiveCtx = !(ctx instanceof (window.OfflineAudioContext || window.webkitOfflineAudioContext || function(){}));
      let analyserL = null, analyserR = null;
      if (typeof ctx.createAnalyser === "function" && isLiveCtx) {
        const splitter = ctx.createChannelSplitter(2);
        analyserL = ctx.createAnalyser(); analyserL.fftSize = 256; analyserL.smoothingTimeConstant = 0.72;
        analyserR = ctx.createAnalyser(); analyserR.fftSize = 256; analyserR.smoothingTimeConstant = 0.72;
        masterOut.connect(splitter);
        splitter.connect(analyserL, 0);
        splitter.connect(analyserR, 1);
      }

      masterSum.connect(xyFilter);
      xyFilter.connect(aesHp);
      aesHp.connect(aesLp);
      aesLp.connect(saturator);
      saturator.connect(comp);
      comp.connect(masterOut);
      masterOut.connect(ctx.destination);

      // Bus dedicado para Overdub de voz/instrumento real
      const overdubIn = ctx.createGain();
      overdubIn.gain.value = overdubState.volume;
      overdubIn.connect(masterSum);

      // Crépito Lo-Fi opcional (solo en vivo, ganancia 0 por defecto)
      const vinylGain = ctx.createGain();
      vinylGain.gain.value = 0;
      if (isLiveCtx) {
        try {
          const vSrc = ctx.createBufferSource();
          vSrc.buffer = createVinylCrackleBuffer(ctx);
          vSrc.loop = true;
          vSrc.connect(vinylGain);
          vinylGain.connect(masterOut);
          vSrc.start(0);
        } catch (_) {}
      }

      // Studio Reverb Send (Pre-Delay 24ms -> HPF 220Hz -> Convolver -> Damping LPF 4.2kHz)
      const reverbIn = ctx.createGain();
      const preDelay = ctx.createDelay(0.1);
      preDelay.delayTime.value = 0.024;
      const revHp = ctx.createBiquadFilter();
      revHp.type = "highpass";
      revHp.frequency.value = 220;
      const convolver = ctx.createConvolver();
      convolver.buffer = createStudioReverbImpulse(ctx);
      const revDamp = ctx.createBiquadFilter();
      revDamp.type = "lowpass";
      revDamp.frequency.value = 4200;
      const revReturn = ctx.createGain();
      revReturn.gain.value = 0.24;

      reverbIn.connect(preDelay);
      preDelay.connect(revHp);
      revHp.connect(convolver);
      convolver.connect(revDamp);
      revDamp.connect(revReturn);
      revReturn.connect(masterSum);

      // True Stereo Chorus Send (Dual L/R LFO Delays)
      const chorusIn = ctx.createGain();
      const chorusReturn = ctx.createGain();
      chorusReturn.gain.value = 0.12;
      chorusReturn.connect(masterSum);

      const dL = ctx.createDelay(0.08); dL.delayTime.value = 0.014;
      const dR = ctx.createDelay(0.08); dR.delayTime.value = 0.020;
      const lfoL = ctx.createOscillator(); lfoL.type = "sine"; lfoL.frequency.value = 0.42;
      const lfoR = ctx.createOscillator(); lfoR.type = "sine"; lfoR.frequency.value = 0.53;
      const depthL = ctx.createGain(); depthL.gain.value = 0.0009;
      const depthR = ctx.createGain(); depthR.gain.value = 0.0011;
      lfoL.connect(depthL); depthL.connect(dL.delayTime);
      lfoR.connect(depthR); depthR.connect(dR.delayTime);
      try { lfoL.start(0); lfoR.start(0); } catch (_) {}

      const panL = createPanner(ctx, -0.75);
      const panR = createPanner(ctx, 0.75);
      chorusIn.connect(dL); dL.connect(panL); panL.connect(chorusReturn);
      chorusIn.connect(dR); dR.connect(panR); panR.connect(chorusReturn);

      // BUS 1: ACORDES (HPF 130Hz + Air Shelf +2dB @ 7.5kHz + Sidechain)
      const chordsIn = ctx.createGain();
      const chordsHp = ctx.createBiquadFilter();
      chordsHp.type = "highpass"; chordsHp.frequency.value = 130;
      const chordsAir = ctx.createBiquadFilter();
      chordsAir.type = "highshelf"; chordsAir.frequency.value = 7500; chordsAir.gain.value = 2.0;
      const chordsSidechain = ctx.createGain();
      chordsSidechain.gain.value = 1.0;

      chordsIn.connect(chordsHp);
      chordsHp.connect(chordsAir);
      chordsAir.connect(chordsSidechain);
      chordsSidechain.connect(masterSum);
      chordsSidechain.connect(reverbIn);
      chordsSidechain.connect(chorusIn);

      // BUS 2: BAJO (Preamp +5.3dB + Low Shelf +4.2dB @ 95Hz + Presencia @ 750Hz + LPF 2.8kHz + Sidechain)
      const bassIn = ctx.createGain();
      bassIn.gain.value = 1.85;
      const bassLow = ctx.createBiquadFilter();
      bassLow.type = "lowshelf"; bassLow.frequency.value = 95; bassLow.gain.value = 4.2;
      const bassPresence = ctx.createBiquadFilter();
      bassPresence.type = "peaking"; bassPresence.frequency.value = 760; bassPresence.Q.value = 1.1; bassPresence.gain.value = 2.6;
      const bassLp = ctx.createBiquadFilter();
      bassLp.type = "lowpass"; bassLp.frequency.value = 2800;
      const bassSidechain = ctx.createGain();
      bassSidechain.gain.value = 1.0;

      bassIn.connect(bassLow);
      bassLow.connect(bassPresence);
      bassPresence.connect(bassLp);
      bassLp.connect(bassSidechain);
      bassSidechain.connect(masterSum);

      // BUS 3: BATERÍA (Cut barro 320Hz + Presencia 4.5kHz + envío sutil a sala)
      const drumsIn = ctx.createGain();
      const drumMud = ctx.createBiquadFilter();
      drumMud.type = "peaking"; drumMud.frequency.value = 320; drumMud.Q.value = 1.2; drumMud.gain.value = -2.2;
      const drumSnap = ctx.createBiquadFilter();
      drumSnap.type = "peaking"; drumSnap.frequency.value = 4500; drumSnap.Q.value = 0.9; drumSnap.gain.value = 2.0;
      const drumRevSend = ctx.createGain();
      drumRevSend.gain.value = 0.24;

      drumsIn.connect(drumMud);
      drumMud.connect(drumSnap);
      drumSnap.connect(masterSum);
      drumSnap.connect(drumRevSend);
      drumRevSend.connect(reverbIn);

      // BUS 4: MELODÍA (HPF 180Hz + Presencia 2.8kHz + Aire + Eco Estéreo Ping-Pong)
      const melodyIn = ctx.createGain();
      const melHp = ctx.createBiquadFilter();
      melHp.type = "highpass"; melHp.frequency.value = 180;
      const melPres = ctx.createBiquadFilter();
      melPres.type = "peaking"; melPres.frequency.value = 2800; melPres.Q.value = 0.9; melPres.gain.value = 2.0;
      const melAir = ctx.createBiquadFilter();
      melAir.type = "highshelf"; melAir.frequency.value = 7200; melAir.gain.value = 1.6;
      const melPan = createPanner(ctx, -0.1);
      const melRevSend = ctx.createGain();
      melRevSend.gain.value = 1.15;

      // Eco estéreo suave para profundidad de estudio en la melodía
      const echoL = ctx.createDelay(0.8); echoL.delayTime.value = 0.27;
      const echoR = ctx.createDelay(0.8); echoR.delayTime.value = 0.41;
      const echoFilt = ctx.createBiquadFilter();
      echoFilt.type = "lowpass"; echoFilt.frequency.value = 2400;
      const echoGainL = ctx.createGain(); echoGainL.gain.value = 0.16;
      const echoGainR = ctx.createGain(); echoGainR.gain.value = 0.12;
      const echoPanL = createPanner(ctx, -0.48);
      const echoPanR = createPanner(ctx, 0.48);

      melodyIn.connect(melHp);
      melHp.connect(melPres);
      melPres.connect(melAir);
      melAir.connect(melPan);
      melPan.connect(masterSum);
      melPan.connect(melRevSend);
      melRevSend.connect(reverbIn);
      melPan.connect(chorusIn);

      melAir.connect(echoFilt);
      echoFilt.connect(echoL); echoL.connect(echoGainL); echoGainL.connect(echoPanL); echoPanL.connect(masterSum);
      echoFilt.connect(echoR); echoR.connect(echoGainR); echoGainR.connect(echoPanR); echoPanR.connect(masterSum);

      m = {
        chordsIn, bassIn, drumsIn, melodyIn, overdubIn,
        chordsSidechain, bassSidechain,
        revReturn, chorusReturn,
        xyFilter, aesHp, aesLp, saturator, vinylGain,
        analyserL, analyserR,
        input: chordsIn
      };
      mixerCache.set(ctx, m);
    }

    const fx = fxSettings || (state && state.fx) || { reverb: 0.24, chorus: 0.12, humanize: 0.25 };
    const aesRevBoost = currentAesthetic === "ambient" ? 0.42 : (currentAesthetic === "lofi" ? 0.12 : 0);
    const aesChBoost = currentAesthetic === "synthwave" ? 0.22 : (currentAesthetic === "lofi" ? 0.14 : (currentAesthetic === "ambient" ? 0.16 : 0));
    const xyRevBoost = kaossState.active ? kaossState.y * 0.65 : 0;
    const xyChBoost = kaossState.active ? kaossState.y * 0.3 : 0;

    m.revReturn.gain.value = Math.max(0, Math.min(0.95, (fx.reverb || 0) + aesRevBoost + xyRevBoost));
    m.chorusReturn.gain.value = Math.max(0, Math.min(0.65, (fx.chorus || 0) + aesChBoost + xyChBoost));
    applyMasterNodesState(ctx, m);
    return m;
  }

  function applyMasterNodesState(ctx, m) {
    if (!m || !m.aesHp || !m.aesLp) return;
    const t = (ctx && typeof ctx.currentTime === "number") ? ctx.currentTime : 0;
    const setP = (param, val) => {
      try {
        if (ctx instanceof (window.OfflineAudioContext || window.webkitOfflineAudioContext || function(){})) param.value = val;
        else {
          if (typeof param.cancelScheduledValues === "function") param.cancelScheduledValues(t);
          param.setTargetAtTime(val, t, 0.02);
        }
      } catch (_) { param.value = val; }
    };

    if (currentAesthetic === "lofi") {
      setP(m.aesHp.frequency, 130);
      setP(m.aesLp.frequency, 3200);
      m.saturator.curve = getSoftClipCurve();
      if (m.vinylGain) setP(m.vinylGain.gain, (state && state.isPlaying) ? 0.18 : 0);
    } else if (currentAesthetic === "ambient") {
      setP(m.aesHp.frequency, 45);
      setP(m.aesLp.frequency, 9200);
      m.saturator.curve = getSoftClipCurve();
      if (m.vinylGain) setP(m.vinylGain.gain, 0);
    } else if (currentAesthetic === "synthwave") {
      setP(m.aesHp.frequency, 32);
      setP(m.aesLp.frequency, 14500);
      m.saturator.curve = getSoftClipCurve();
      if (m.vinylGain) setP(m.vinylGain.gain, 0);
    } else if (currentAesthetic === "chiptune") {
      setP(m.aesHp.frequency, 260);
      setP(m.aesLp.frequency, 4800);
      m.saturator.curve = getBitCrushCurve();
      if (m.vinylGain) setP(m.vinylGain.gain, 0);
    } else {
      setP(m.aesHp.frequency, 20);
      setP(m.aesLp.frequency, 20000);
      m.saturator.curve = getSoftClipCurve();
      if (m.vinylGain) setP(m.vinylGain.gain, 0);
    }

    if (m.xyFilter) {
      if (!kaossState.active || (kaossState.x >= 0.46 && kaossState.x <= 0.54)) {
        m.xyFilter.type = "lowpass";
        setP(m.xyFilter.frequency, 20000);
        setP(m.xyFilter.Q, 0.7);
      } else if (kaossState.x < 0.46) {
        const norm = kaossState.x / 0.46; // 0..1
        const freq = 180 * Math.pow(14000 / 180, norm);
        m.xyFilter.type = "lowpass";
        setP(m.xyFilter.frequency, freq);
        setP(m.xyFilter.Q, 2.8 + (1 - norm) * 2.4);
      } else {
        const norm = (kaossState.x - 0.54) / 0.46; // 0..1
        const freq = 75 * Math.pow(4400 / 75, norm);
        m.xyFilter.type = "highpass";
        setP(m.xyFilter.frequency, freq);
        setP(m.xyFilter.Q, 2.4 + norm * 2.2);
      }
    }
  }

  function applyMasterCharacter(ctx, presetName) {
    currentAesthetic = ["studio", "lofi", "ambient", "synthwave", "chiptune"].includes(presetName) ? presetName : "studio";
    if (state) state.masterCharacter = currentAesthetic;
    if (ctx) getMixer(ctx, state && state.fx);
  }

  function getMasterCharacter() {
    return currentAesthetic;
  }

  function setKaossXY(ctx, x, y, active) {
    kaossState.active = !!active;
    kaossState.x = Math.max(0, Math.min(1, Number.isFinite(x) ? x : 0.5));
    kaossState.y = Math.max(0, Math.min(1, Number.isFinite(y) ? y : 0));
    if (ctx) {
      if (ctx.state === "suspended") ctx.resume().catch(() => {});
      getMixer(ctx, state && state.fx);
    }
  }

  function getKaossState() {
    return { ...kaossState };
  }

  // Sintetizador Kaossillator XY en tiempo real (enrutado a melodyIn con Reverb/Delay)
  let kaossVoice = null;

  function updateKaossSynth(ctx, freq, y) {
    if (!ctx) return;
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    const t = ctx.currentTime;
    const ny = Math.max(0, Math.min(1, Number.isFinite(y) ? y : 0.5));
    const cutoff = 280 * Math.pow(9600 / 280, ny);
    const qVal = 2.0 + ny * 5.2;

    if (!kaossVoice || kaossVoice.ctx !== ctx) {
      stopKaossSynth();
      const mixer = getMixer(ctx, state && state.fx);
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const sub = ctx.createOscillator();
      osc1.type = "sawtooth";
      osc2.type = "sawtooth";
      sub.type = "triangle";
      osc1.frequency.setValueAtTime(freq, t);
      osc2.frequency.setValueAtTime(freq, t);
      osc2.detune.setValueAtTime(7, t);
      sub.frequency.setValueAtTime(freq * 0.5, t);

      const g1 = ctx.createGain(); g1.gain.value = 0.22;
      const g2 = ctx.createGain(); g2.gain.value = 0.18;
      const gSub = ctx.createGain(); gSub.gain.value = 0.24;

      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(cutoff, t);
      filter.Q.setValueAtTime(qVal, t);

      const amp = ctx.createGain();
      amp.gain.setValueAtTime(0.0005, t);
      amp.gain.setTargetAtTime(0.55, t, 0.018);

      osc1.connect(g1); g1.connect(filter);
      osc2.connect(g2); g2.connect(filter);
      sub.connect(gSub); gSub.connect(filter);
      filter.connect(amp);
      amp.connect(mixer.melodyIn);

      osc1.start(t);
      osc2.start(t);
      sub.start(t);
      kaossVoice = { ctx, osc1, osc2, sub, filter, amp };
    } else {
      try {
        kaossVoice.osc1.frequency.setTargetAtTime(freq, t, 0.02);
        kaossVoice.osc2.frequency.setTargetAtTime(freq, t, 0.02);
        kaossVoice.sub.frequency.setTargetAtTime(freq * 0.5, t, 0.02);
        kaossVoice.filter.frequency.setTargetAtTime(cutoff, t, 0.025);
        kaossVoice.filter.Q.setTargetAtTime(qVal, t, 0.025);
        kaossVoice.amp.gain.setTargetAtTime(0.55, t, 0.018);
      } catch (_) {}
    }
  }

  function stopKaossSynth() {
    if (!kaossVoice) return;
    const v = kaossVoice;
    kaossVoice = null;
    try {
      const t = v.ctx.currentTime;
      v.amp.gain.cancelScheduledValues(t);
      v.amp.gain.setTargetAtTime(0.0001, t, 0.035);
      setTimeout(() => {
        try { v.osc1.stop(); v.osc2.stop(); v.sub.stop(); } catch (_) {}
        try { v.amp.disconnect(); } catch (_) {}
      }, 180);
    } catch (_) {}
  }

  // Overdub de audio real (voz/guitarra sincronizada)
  function setOverdubBuffer(audioBuffer) {
    stopOverdub();
    overdubState.buffer = audioBuffer || null;
  }
  function getOverdubState() {
    return { hasBuffer: !!overdubState.buffer, duration: overdubState.buffer ? overdubState.buffer.duration : 0, volume: overdubState.volume, muted: overdubState.muted, buffer: overdubState.buffer };
  }
  function setOverdubVolume(v) {
    overdubState.volume = Math.max(0, Math.min(1.5, v));
    if (typeof audioCtx !== "undefined" && audioCtx) {
      const m = mixerCache.get(audioCtx);
      if (m && m.overdubIn) m.overdubIn.gain.value = overdubState.muted ? 0 : overdubState.volume;
    }
  }
  function setOverdubMuted(muted) {
    overdubState.muted = !!muted;
    if (typeof audioCtx !== "undefined" && audioCtx) {
      const m = mixerCache.get(audioCtx);
      if (m && m.overdubIn) m.overdubIn.gain.value = overdubState.muted ? 0 : overdubState.volume;
    }
  }
  function stopOverdub() {
    if (overdubState.activeSource) {
      try { overdubState.activeSource.stop(); } catch (_) {}
      overdubState.activeSource = null;
    }
  }
  function playOverdubAt(ctx, when, offsetSec = 0) {
    if (!overdubState.buffer || overdubState.muted || !ctx) return;
    const isLive = !(ctx instanceof (window.OfflineAudioContext || window.webkitOfflineAudioContext || function(){}));
    if (isLive) stopOverdub();
    const m = getMixer(ctx, state && state.fx);
    if (!m || !m.overdubIn) return;
    m.overdubIn.gain.value = overdubState.muted ? 0 : overdubState.volume;
    if (offsetSec >= overdubState.buffer.duration) return;
    const src = ctx.createBufferSource();
    src.buffer = overdubState.buffer;
    src.connect(m.overdubIn);
    src.start(Math.max(0, when), Math.max(0, offsetSec));
    if (isLive) {
      overdubState.activeSource = src;
      src.onended = () => { if (overdubState.activeSource === src) overdubState.activeSource = null; };
    }
  }

  function getFxBus(ctx, fxSettings) {
    return getMixer(ctx, fxSettings).chordsIn;
  }

  function getExistingMixer(ctx) {
    return ctx ? (mixerCache.get(ctx) || null) : null;
  }

  // Sidechain suave en estilos electrónicos/pop/hip-hop al golpear el bombo
  function triggerSidechainDuck(ctx, mixer, time, styleName) {
    if (!mixer || !styleName) return;
    const isElectronic = /^(Pop [125]|Disco|Hip hop)/.test(styleName);
    if (!isElectronic) return;
    const tSafe = Math.max((ctx && ctx.currentTime ? ctx.currentTime : 0) + 0.002, time);
    [mixer.chordsSidechain.gain, mixer.bassSidechain.gain].forEach((param, i) => {
      const dip = i === 0 ? 0.8 : 0.72;
      try {
        param.setTargetAtTime(dip, tSafe, 0.006);
        param.setTargetAtTime(1.0, tSafe + 0.02, 0.048);
      } catch (_) {}
    });
  }

  // ============================================================
  // 3. REPRODUCCIÓN HÍBRIDA (SAMPLE HD + SÍNTESIS PRO OFFLINE)
  // ============================================================
  function playSampledNote(ctx, dest, bankId, midiNote, startTime, duration, velocity, pan = 0) {
    if (state && state.useRealSamples === false) return false;
    const match = findClosestSample(ctx, bankId, midiNote);
    if (!match) return false;

    const src = ctx.createBufferSource();
    src.buffer = match.buffer;
    src.playbackRate.setValueAtTime(match.rate, startTime);

    const gain = ctx.createGain();
    const peak = Math.max(0.01, Math.min(1.25, velocity * match.bank.gain));
    const dur = Math.max(0.07, duration);
    const atk = match.bank.attack || 0.006;
    const rel = match.bank.release || 0.35;

    gain.gain.setValueAtTime(0.0008, startTime);
    gain.gain.linearRampToValueAtTime(peak, startTime + Math.min(atk, dur * 0.45));
    gain.gain.setValueAtTime(peak * 0.92, startTime + dur);
    gain.gain.exponentialRampToValueAtTime(0.0008, startTime + dur + rel);

    const panner = createPanner(ctx, pan);
    src.connect(gain);
    gain.connect(panner);
    panner.connect(dest);

    src.start(startTime);
    src.stop(startTime + dur + rel + 0.05);
    return true;
  }

  // Síntesis avanzada de respaldo (FM Rhodes, Grand Aditivo, Guitarra con púa, Pad cálido)
  function playProSynthSingleNote(ctx, dest, midiNote, startTime, duration, velocity, soundType, pan = 0) {
    const dur = Math.max(0.07, duration);
    const freq = midiToFreq(midiNote);
    const panner = createPanner(ctx, pan);
    panner.connect(dest);

    if (soundType === "epiano") {
      // Síntesis FM auténtica tipo Fender Rhodes (tine metálico + cuerpo cálido)
      const carrier = ctx.createOscillator();
      const mod = ctx.createOscillator();
      const modGain = ctx.createGain();
      const body2 = ctx.createOscillator();
      const env = ctx.createGain();

      carrier.type = "sine";
      carrier.frequency.setValueAtTime(freq, startTime);
      mod.type = "sine";
      mod.frequency.setValueAtTime(freq * 7, startTime);
      modGain.gain.setValueAtTime(freq * 1.45 * velocity, startTime);
      modGain.gain.exponentialRampToValueAtTime(0.01, startTime + 0.14);

      body2.type = "triangle";
      body2.frequency.setValueAtTime(freq * 2, startTime);
      const b2Gain = ctx.createGain();
      b2Gain.gain.setValueAtTime(0.12 * velocity, startTime);
      b2Gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.25);

      env.gain.setValueAtTime(0.0008, startTime);
      env.gain.linearRampToValueAtTime(0.28 * velocity, startTime + 0.008);
      env.gain.exponentialRampToValueAtTime(0.0008, startTime + dur + 0.24);

      mod.connect(modGain);
      modGain.connect(carrier.frequency);
      carrier.connect(env);
      body2.connect(b2Gain);
      b2Gain.connect(env);
      env.connect(panner);

      carrier.start(startTime); mod.start(startTime); body2.start(startTime);
      carrier.stop(startTime + dur + 0.3); mod.stop(startTime + dur + 0.3); body2.stop(startTime + dur + 0.3);
    } else if (soundType === "guitar" || soundType === "steel" || soundType === "pluck") {
      // Cuerda con transiente de púa (10ms) + armónicos amortiguados
      const osc = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const env = ctx.createGain();

      osc.type = "sawtooth";
      osc2.type = "triangle";
      osc.frequency.setValueAtTime(freq, startTime);
      osc2.frequency.setValueAtTime(freq * 1.002, startTime);

      filter.type = "lowpass";
      filter.Q.value = 1.4;
      filter.frequency.setValueAtTime(Math.min(5800, freq * (soundType === "steel" ? 9 : 6.5)), startTime);
      filter.frequency.exponentialRampToValueAtTime(Math.max(380, freq * 1.6), startTime + Math.min(dur, 0.55));

      env.gain.setValueAtTime(0.0008, startTime);
      env.gain.linearRampToValueAtTime(0.24 * velocity, startTime + 0.005);
      env.gain.exponentialRampToValueAtTime(0.0008, startTime + Math.min(dur + 0.25, 1.35));

      osc.connect(filter); osc2.connect(filter);
      filter.connect(env); env.connect(panner);
      osc.start(startTime); osc2.start(startTime);
      osc.stop(startTime + dur + 0.35); osc2.stop(startTime + dur + 0.35);

      // Micro-transiente de púa
      const noise = ctx.createBufferSource();
      noise.buffer = getNoiseBuffer(ctx);
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass"; bp.frequency.setValueAtTime(2600, startTime);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.065 * velocity, startTime);
      ng.gain.exponentialRampToValueAtTime(0.0008, startTime + 0.012);
      noise.connect(bp); bp.connect(ng); ng.connect(panner);
      noise.start(startTime); noise.stop(startTime + 0.018);
    } else if (soundType === "pad") {
      // Pad estéreo analógico desafinado
      const o1 = ctx.createOscillator();
      const o2 = ctx.createOscillator();
      const o3 = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const env = ctx.createGain();

      o1.type = "sawtooth"; o2.type = "sawtooth"; o3.type = "triangle";
      o1.frequency.setValueAtTime(freq * 0.996, startTime);
      o2.frequency.setValueAtTime(freq * 1.004, startTime);
      o3.frequency.setValueAtTime(freq * 0.5, startTime);

      filter.type = "lowpass";
      filter.frequency.setValueAtTime(620, startTime);
      filter.frequency.linearRampToValueAtTime(1450, startTime + Math.min(0.45, dur * 0.5));
      filter.frequency.exponentialRampToValueAtTime(520, startTime + dur + 0.35);

      env.gain.setValueAtTime(0.0008, startTime);
      env.gain.linearRampToValueAtTime(0.14 * velocity, startTime + Math.min(0.28, dur * 0.4));
      env.gain.exponentialRampToValueAtTime(0.0008, startTime + dur + 0.4);

      o1.connect(filter); o2.connect(filter); o3.connect(filter);
      filter.connect(env); env.connect(panner);
      o1.start(startTime); o2.start(startTime); o3.start(startTime);
      o1.stop(startTime + dur + 0.45); o2.stop(startTime + dur + 0.45); o3.stop(startTime + dur + 0.45);
    } else {
      // Piano de Cola aditivo pro (fundamental + 2º + 3º armónico + golpe de martillo)
      const o1 = ctx.createOscillator();
      const o2 = ctx.createOscillator();
      const o3 = ctx.createOscillator();
      const g2 = ctx.createGain();
      const g3 = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      const env = ctx.createGain();

      o1.type = "triangle"; o2.type = "sine"; o3.type = "sine";
      o1.frequency.setValueAtTime(freq, startTime);
      o2.frequency.setValueAtTime(freq * 2, startTime);
      o3.frequency.setValueAtTime(freq * 3, startTime);
      g2.gain.value = 0.34;
      g3.gain.value = 0.12;

      filter.type = "lowpass";
      filter.frequency.setValueAtTime(Math.min(5200, freq * (5 + velocity * 5)), startTime);
      filter.frequency.exponentialRampToValueAtTime(Math.max(460, freq * 1.8), startTime + dur);

      env.gain.setValueAtTime(0.0008, startTime);
      env.gain.linearRampToValueAtTime(0.26 * velocity, startTime + 0.007);
      env.gain.exponentialRampToValueAtTime(0.0008, startTime + dur + 0.28);

      o1.connect(filter); o2.connect(g2); g2.connect(filter); o3.connect(g3); g3.connect(filter);
      filter.connect(env); env.connect(panner);
      o1.start(startTime); o2.start(startTime); o3.start(startTime);
      o1.stop(startTime + dur + 0.32); o2.stop(startTime + dur + 0.32); o3.stop(startTime + dur + 0.32);
    }
  }

  // Reproducir un acorde completo con panorama estéreo natural y rasgueo real
  function playChordHybrid(ctx, dest, midiNotes, startTime, duration, velocity = 0.85, soundType = "grand", stagger = 0.012, upstroke = false) {
    if (!midiNotes.length || velocity <= 0.001) return;
    const ordered = upstroke ? [...midiNotes].reverse() : midiNotes;
    const bankId = SAMPLE_BANKS[soundType] ? soundType : null;
    const polyScale = 1 / Math.pow(Math.max(1.5, midiNotes.length), 0.38);

    ordered.forEach((midi, idx) => {
      const t0 = startTime + idx * stagger;
      const pan = Math.max(-0.55, Math.min(0.55, (midi - 62) / 26));
      const vNote = velocity * polyScale * (idx === 0 ? 1.04 : (0.94 + Math.random() * 0.08));
      const usedSample = bankId ? playSampledNote(ctx, dest, bankId, midi, t0, duration, vNote, pan) : false;
      if (!usedSample) {
        playProSynthSingleNote(ctx, dest, midi, t0, duration, vNote, soundType, pan);
      }
    });
  }

  // Bajo híbrido multi-timbre (Finger / Pick / Fretless / Slap / Contrabajo / Synth + respaldo síntesis)
  function triggerBassSynthFallback(ctx, dest, m, startTime, duration, velocity, timbre) {
    if (timbre === "contrabass" || timbre === "bass_fretless") {
      const osc = ctx.createOscillator();
      const sub = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const g = ctx.createGain();
      const freq = midiToFreq(m);
      const dur = Math.max(0.12, duration);
      osc.type = "triangle";
      sub.type = "sine";
      osc.frequency.setValueAtTime(freq, startTime);
      sub.frequency.setValueAtTime(freq * 0.5, startTime);
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(timbre === "contrabass" ? 680 : 920, startTime);
      filter.frequency.exponentialRampToValueAtTime(220, startTime + dur * 0.85);
      g.gain.setValueAtTime(0.001, startTime);
      g.gain.linearRampToValueAtTime(0.60 * velocity, startTime + (timbre === "contrabass" ? 0.022 : 0.03));
      g.gain.exponentialRampToValueAtTime(0.001, startTime + dur + 0.14);
      osc.connect(filter); sub.connect(filter); filter.connect(g); g.connect(dest);
      osc.start(startTime); sub.start(startTime);
      osc.stop(startTime + dur + 0.16); sub.stop(startTime + dur + 0.16);
      return;
    }
    if (timbre === "bass_synth" || timbre === "bass_pick" || timbre === "bass_slap") {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const g = ctx.createGain();
      const freq = midiToFreq(m);
      const dur = Math.max(0.08, duration);
      osc.type = timbre === "bass_synth" ? "sawtooth" : "triangle";
      osc.frequency.setValueAtTime(freq, startTime);
      filter.type = "lowpass";
      filter.Q.value = timbre === "bass_synth" ? 4.5 : 2.2;
      filter.frequency.setValueAtTime(timbre === "bass_slap" ? 2800 : 2100, startTime);
      filter.frequency.exponentialRampToValueAtTime(340, startTime + Math.min(0.24, dur));
      g.gain.setValueAtTime(0.001, startTime);
      g.gain.linearRampToValueAtTime(0.56 * velocity, startTime + 0.005);
      g.gain.exponentialRampToValueAtTime(0.001, startTime + dur + 0.08);
      osc.connect(filter); filter.connect(g); g.connect(dest);
      osc.start(startTime); osc.stop(startTime + dur + 0.10);
      return;
    }
    triggerBassNote(ctx, dest, m, startTime, duration, Math.min(1.5, velocity * 1.35));
  }

  function playBassHybrid(ctx, dest, midiNote, startTime, duration, velocity = 0.85, bassTimbre = null) {
    if (velocity <= 0.001) return;
    const timbre = bassTimbre || (state && state.bassTimbre) || "bass";
    const bankId = SAMPLE_BANKS[timbre] ? timbre : "bass";
    // Registro completo de bajo de 5 cuerdas / contrabajo (B0..G3 = MIDI 23..55)
    let m = midiNote;
    while (m > 55) m -= 12;
    while (m < 23) m += 12;
    const usedSample = playSampledNote(ctx, dest, bankId, m, startTime, duration, velocity * 1.18, 0)
      || (bankId !== "bass" && playSampledNote(ctx, dest, "bass", m, startTime, duration, velocity * 1.18, 0));
    if (!usedSample) {
      triggerBassSynthFallback(ctx, dest, m, startTime, duration, velocity, timbre);
    }
  }

  // Batería acústica híbrida (Samples reales + síntesis metálica de 6 osciladores para platos)
  const CYMBAL_RATIOS = [1, 1.342, 1.2312, 1.6532, 1.9523, 2.1523];

  function playDrumHybrid(ctx, dest, type, startTime, velocity = 0.75) {
    if (velocity <= 0.001) return;
    const panMap = { kick: 0, snare: -0.05, rim: -0.14, clap: 0.12, tom: -0.22, hat: 0.28, openHat: 0.3, ride: -0.32, crash: -0.38, click: 0 };
    const pan = panMap[type] || 0;

    if (state && state.useRealSamples !== false && type !== "click" && type !== "rim" && type !== "ride" && type !== "clap" && type !== "crash") {
      const kit = SAMPLE_BANKS.drums.kit;
      const url = kit[type];
      if (url) {
        const buf = getCtxDecodeMap(ctx).get(url);
        if (buf) {
          const src = ctx.createBufferSource();
          src.buffer = buf;
          // Micro-variación de afinación ±1.5% para evitar efecto "ametralladora"
          src.playbackRate.setValueAtTime(0.985 + Math.random() * 0.03, startTime);
          const g = ctx.createGain();
          const gainScale = type === "kick" ? 1.05 : ((type === "snare" || type === "tom") ? 0.86 : 0.54);
          g.gain.setValueAtTime(velocity * gainScale, startTime);
          if (type === "hat") {
            g.gain.setValueAtTime(velocity * gainScale, startTime + 0.05);
            g.gain.exponentialRampToValueAtTime(0.001, startTime + 0.14);
          }
          const panner = createPanner(ctx, pan);
          src.connect(g); g.connect(panner); panner.connect(dest);
          src.start(startTime);
          return;
        }
      }
    }

    // Síntesis pro de respaldo (bombo con click de mazo, caja doble, platos metálicos 6-osc)
    const panner = createPanner(ctx, pan);
    panner.connect(dest);

    if (type === "kick") {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(155, startTime);
      osc.frequency.exponentialRampToValueAtTime(43, startTime + 0.11);
      g.gain.setValueAtTime(0.5 * velocity, startTime);
      g.gain.exponentialRampToValueAtTime(0.001, startTime + 0.28);
      osc.connect(g); g.connect(panner);
      osc.start(startTime); osc.stop(startTime + 0.3);

      // Click de mazo en 2.4kHz
      const click = ctx.createOscillator();
      const cg = ctx.createGain();
      click.type = "triangle"; click.frequency.setValueAtTime(2400, startTime);
      cg.gain.setValueAtTime(0.14 * velocity, startTime);
      cg.gain.exponentialRampToValueAtTime(0.001, startTime + 0.01);
      click.connect(cg); cg.connect(panner);
      click.start(startTime); click.stop(startTime + 0.014);
    } else if (type === "snare") {
      const noise = ctx.createBufferSource();
      noise.buffer = getNoiseBuffer(ctx);
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass"; bp.frequency.setValueAtTime(1900, startTime); bp.Q.value = 0.7;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.28 * velocity, startTime);
      ng.gain.exponentialRampToValueAtTime(0.001, startTime + 0.19);
      noise.connect(bp); bp.connect(ng); ng.connect(panner);
      noise.start(startTime); noise.stop(startTime + 0.21);

      [185, 315].forEach((f, idx) => {
        const b = ctx.createOscillator();
        const bg = ctx.createGain();
        b.type = "triangle"; b.frequency.setValueAtTime(f, startTime);
        b.frequency.exponentialRampToValueAtTime(f * 0.65, startTime + 0.08);
        bg.gain.setValueAtTime((idx === 0 ? 0.2 : 0.08) * velocity, startTime);
        bg.gain.exponentialRampToValueAtTime(0.001, startTime + 0.1);
        b.connect(bg); bg.connect(panner);
        b.start(startTime); b.stop(startTime + 0.12);
      });
    } else if (type === "hat" || type === "openHat" || type === "ride" || type === "crash") {
      const isCrash = type === "crash";
      const decay = type === "hat" ? 0.055 : (type === "openHat" ? 0.26 : (isCrash ? 0.90 : 0.38));
      const baseFreq = isCrash ? 355 : (type === "ride" ? 390 : 320);
      const hp = ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.setValueAtTime(isCrash ? 3400 : (type === "ride" ? 4800 : 7200), startTime);
      const env = ctx.createGain();
      env.gain.setValueAtTime((isCrash ? 0.14 : (type === "ride" ? 0.09 : 0.12)) * velocity, startTime);
      env.gain.exponentialRampToValueAtTime(0.0008, startTime + decay);
      hp.connect(env); env.connect(panner);

      CYMBAL_RATIOS.forEach(r => {
        const o = ctx.createOscillator();
        o.type = "square";
        o.frequency.setValueAtTime(baseFreq * r, startTime);
        o.connect(hp);
        o.start(startTime); o.stop(startTime + decay + 0.03);
      });
      if (isCrash) {
        const cNoise = ctx.createBufferSource();
        cNoise.buffer = getNoiseBuffer(ctx);
        const cHp = ctx.createBiquadFilter();
        cHp.type = "highpass";
        cHp.frequency.setValueAtTime(4200, startTime);
        const cg = ctx.createGain();
        cg.gain.setValueAtTime(0.16 * velocity, startTime);
        cg.gain.exponentialRampToValueAtTime(0.0008, startTime + 0.85);
        cNoise.connect(cHp); cHp.connect(cg); cg.connect(panner);
        cNoise.start(startTime); cNoise.stop(startTime + 0.88);
      }
    } else if (type === "clap") {
      const nBuf = getNoiseBuffer(ctx);
      [0, 0.011, 0.022].forEach((off, idx) => {
        const src = ctx.createBufferSource();
        src.buffer = nBuf;
        const bp = ctx.createBiquadFilter();
        bp.type = "bandpass";
        bp.frequency.setValueAtTime(1350 + idx * 140, startTime + off);
        bp.Q.value = 1.4;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.24 * velocity, startTime + off);
        g.gain.exponentialRampToValueAtTime(0.001, startTime + off + 0.03);
        src.connect(bp); bp.connect(g); g.connect(panner);
        src.start(startTime + off); src.stop(startTime + off + 0.034);
      });
      const tail = ctx.createBufferSource();
      tail.buffer = nBuf;
      const tbp = ctx.createBiquadFilter();
      tbp.type = "bandpass";
      tbp.frequency.setValueAtTime(1150, startTime + 0.024);
      tbp.Q.value = 0.9;
      const tg = ctx.createGain();
      tg.gain.setValueAtTime(0.22 * velocity, startTime + 0.024);
      tg.gain.exponentialRampToValueAtTime(0.001, startTime + 0.22);
      tail.connect(tbp); tbp.connect(tg); tg.connect(panner);
      tail.start(startTime + 0.024); tail.stop(startTime + 0.24);
    } else if (type === "rim") {
      const osc = ctx.createOscillator();
      const og = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(1750, startTime);
      osc.frequency.exponentialRampToValueAtTime(540, startTime + 0.025);
      og.gain.setValueAtTime(0.28 * velocity, startTime);
      og.gain.exponentialRampToValueAtTime(0.001, startTime + 0.032);
      osc.connect(og); og.connect(panner);
      osc.start(startTime); osc.stop(startTime + 0.036);
      const rn = ctx.createBufferSource();
      rn.buffer = getNoiseBuffer(ctx);
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(3200, startTime);
      bp.Q.value = 2.2;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.18 * velocity, startTime);
      ng.gain.exponentialRampToValueAtTime(0.001, startTime + 0.032);
      rn.connect(bp); bp.connect(ng); ng.connect(panner);
      rn.start(startTime); rn.stop(startTime + 0.036);
    } else if (type === "tom") {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(175, startTime);
      osc.frequency.exponentialRampToValueAtTime(82, startTime + 0.16);
      g.gain.setValueAtTime(0.42 * velocity, startTime);
      g.gain.exponentialRampToValueAtTime(0.001, startTime + 0.22);
      osc.connect(g); g.connect(panner);
      osc.start(startTime); osc.stop(startTime + 0.24);
    } else {
      triggerDrumHit(ctx, panner, type, startTime, velocity);
    }
  }

  // Sintetizador / Sampler HD de Melodía (Piano Roll)
  function triggerMelodyNote(ctx, dest, midiNote, startTime, duration, velocity = 0.85, timbre = "piano") {
    if (velocity <= 0.01) return;
    const bankMap = {
      piano: "grand",
      epiano: "epiano",
      guitar: "guitar",
      flute: "flute",
      violin: "violin",
      sax: "sax",
      bell: "bell"
    };
    const bankId = bankMap[timbre];
    if (bankId && playSampledNote(ctx, dest, bankId, midiNote, startTime, duration, velocity * 0.96, -0.08)) {
      return;
    }

    // Respaldo / Lead Analógico Pro (3 osciladores desafinados + vibrato expresivo + filtro cálido)
    if (timbre === "epiano" || timbre === "guitar" || timbre === "piano") {
      playProSynthSingleNote(ctx, dest, midiNote, startTime, duration, velocity * 0.95, timbre === "piano" ? "grand" : timbre, -0.08);
      return;
    }

    const dur = Math.max(0.08, duration);
    const freq = midiToFreq(midiNote);
    const o1 = ctx.createOscillator();
    const o2 = ctx.createOscillator();
    const oSub = ctx.createOscillator();
    const subGain = ctx.createGain();
    const vibLfo = ctx.createOscillator();
    const vibGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    o1.frequency.setValueAtTime(freq * 0.9985, startTime);
    o2.frequency.setValueAtTime(freq * 1.0015, startTime);
    oSub.frequency.setValueAtTime(freq * 0.5, startTime);
    subGain.gain.value = 0.22;

    // Vibrato sutil que entra tras 120ms para expresividad humana (afinación estable)
    vibLfo.type = "sine";
    vibLfo.frequency.setValueAtTime(5.0, startTime);
    vibGain.gain.setValueAtTime(0, startTime);
    vibGain.gain.linearRampToValueAtTime(freq * 0.0035, startTime + Math.min(0.28, dur * 0.7));
    vibLfo.connect(vibGain);
    vibGain.connect(o1.frequency);
    vibGain.connect(o2.frequency);

    if (timbre === "bell") {
      o1.type = "sine"; o2.type = "triangle"; oSub.type = "sine";
      o2.frequency.setValueAtTime(freq * 2.0, startTime);
      filter.type = "lowpass"; filter.frequency.setValueAtTime(4200, startTime);
      gain.gain.setValueAtTime(0.0008, startTime);
      gain.gain.linearRampToValueAtTime(0.2 * velocity, startTime + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0008, startTime + dur + 0.35);
    } else if (timbre === "flute" || timbre === "violin" || timbre === "sax") {
      o1.type = timbre === "flute" ? "sine" : "sawtooth";
      o2.type = "triangle";
      oSub.type = "sine";
      filter.type = "lowpass";
      filter.Q.value = 1.1;
      const peakF = timbre === "flute" ? 2100 : (timbre === "sax" ? 1900 : 2800);
      filter.frequency.setValueAtTime(750, startTime);
      filter.frequency.linearRampToValueAtTime(peakF, startTime + Math.min(0.1, dur * 0.4));
      filter.frequency.exponentialRampToValueAtTime(950, startTime + dur + 0.14);
      gain.gain.setValueAtTime(0.0008, startTime);
      gain.gain.linearRampToValueAtTime(0.18 * velocity, startTime + Math.min(0.06, dur * 0.35));
      gain.gain.setValueAtTime(0.16 * velocity, startTime + dur);
      gain.gain.exponentialRampToValueAtTime(0.0008, startTime + dur + 0.18);
    } else {
      // Sintetizador Lead Analógico cálido (estilo Moog/Prophet)
      o1.type = "sawtooth"; o2.type = "triangle"; oSub.type = "sine";
      filter.type = "lowpass";
      filter.Q.value = 2.2;
      filter.frequency.setValueAtTime(650, startTime);
      filter.frequency.linearRampToValueAtTime(Math.min(3600, freq * 5.5), startTime + 0.045);
      filter.frequency.exponentialRampToValueAtTime(Math.max(700, freq * 2.2), startTime + dur + 0.12);
      gain.gain.setValueAtTime(0.0008, startTime);
      gain.gain.linearRampToValueAtTime(0.17 * velocity, startTime + 0.018);
      gain.gain.setValueAtTime(0.15 * velocity, startTime + dur);
      gain.gain.exponentialRampToValueAtTime(0.0008, startTime + dur + 0.18);
    }

    o1.connect(filter); o2.connect(filter); oSub.connect(subGain); subGain.connect(filter);
    filter.connect(gain); gain.connect(dest);
    o1.start(startTime); o2.start(startTime); oSub.start(startTime); vibLfo.start(startTime);
    const stopAt = startTime + dur + 0.4;
    o1.stop(stopAt); o2.stop(stopAt); oSub.stop(stopAt); vibLfo.stop(stopAt);
  }

  function playSinglePianoNote(midiNote, velocity = 0.88, duration = 0.85) {
    const ctx = getAudioCtx();
    const mixer = getMixer(ctx, state.fx);
    const soundType = document.getElementById("soundSelect")?.value || "grand";
    playChordHybrid(ctx, mixer.chordsIn, [midiNote], ctx.currentTime, duration, velocity, soundType, 0, false);
  }

  // ============================================================
  // 4. COMPASES, DINÁMICA MÉTRICA Y SCHEDULER ESTUDIO
  // ============================================================
  const TIME_SIG_META = {
    "4/4": { num: 4, den: 4, beatsPerBar: 4,   barSteps: 16, eighthsPerBar: 8,  denPow: 2, pulseStep: 4, strongSteps: [0, 8] },
    "2/4": { num: 2, den: 4, beatsPerBar: 2,   barSteps: 8,  eighthsPerBar: 4,  denPow: 2, pulseStep: 4, strongSteps: [0] },
    "2/2": { num: 2, den: 2, beatsPerBar: 4,   barSteps: 16, eighthsPerBar: 8,  denPow: 1, pulseStep: 8, strongSteps: [0, 8] },
    "3/4": { num: 3, den: 4, beatsPerBar: 3,   barSteps: 12, eighthsPerBar: 6,  denPow: 2, pulseStep: 4, strongSteps: [0] },
    "3/8": { num: 3, den: 8, beatsPerBar: 1.5, barSteps: 6,  eighthsPerBar: 3,  denPow: 3, pulseStep: 2, strongSteps: [0] },
    "5/4": { num: 5, den: 4, beatsPerBar: 5,   barSteps: 20, eighthsPerBar: 10, denPow: 2, pulseStep: 4, strongSteps: [0, 12] },
    "6/8": { num: 6, den: 8, beatsPerBar: 3,   barSteps: 12, eighthsPerBar: 6,  denPow: 3, pulseStep: 2, strongSteps: [0, 6] },
    "7/8": { num: 7, den: 8, beatsPerBar: 3.5, barSteps: 14, eighthsPerBar: 7,  denPow: 3, pulseStep: 2, strongSteps: [0, 4, 8] }
  };

  const METER_GROOVES = {
    "2/4": {
      chords: [[0, 4, 0.92], [4, 4, 0.78]],
      bass:   [[0, 0, 4, 0.92], [4, 7, 4, 0.78]],
      drums:  { kick: [0], snare: [4], hat: [0, 2, 4, 6] }
    },
    "3/4": {
      chords: [[0, 4, 0.92], [4, 3, 0.68], [8, 3, 0.68]],
      bass:   [[0, 0, 4, 0.92], [8, 7, 4, 0.72]],
      drums:  { kick: [0], rim: [8], hat: [4, 8] }
    },
    "3/8": {
      chords: [[0, 2, 0.92], [2, 2, 0.66], [4, 2, 0.68]],
      bass:   [[0, 0, 4, 0.92], [4, 7, 2, 0.72]],
      drums:  { kick: [0], rim: [4], hat: [0, 2, 4] }
    },
    "5/4": {
      chords: [[0, 6, 0.92], [6, 6, 0.74], [12, 4, 0.86], [16, 4, 0.72]],
      bass:   [[0, 0, 6, 0.92], [8, 7, 4, 0.78], [12, 0, 4, 0.88], [16, 7, 4, 0.76]],
      drums:  { kick: [0, 8, 12], snare: [4, 16], hat: [0, 2, 4, 6, 8, 10, 12, 14, 16, 18] }
    },
    "6/8": {
      chords: [[0, 6, 0.92], [6, 6, 0.78]],
      bass:   [[0, 0, 6, 0.92], [6, 7, 6, 0.80]],
      drums:  { kick: [0], snare: [6], hat: [0, 2, 4, 6, 8, 10] }
    },
    "7/8": {
      chords: [[0, 4, 0.92], [4, 4, 0.78], [8, 6, 0.86]],
      bass:   [[0, 0, 4, 0.92], [4, 7, 4, 0.78], [8, 0, 6, 0.88]],
      drums:  { kick: [0, 8], snare: [4, 10], hat: [0, 2, 4, 6, 8, 10, 12] }
    }
  };

  function getTimeSigMeta(timeSig) {
    return TIME_SIG_META[timeSig] || TIME_SIG_META["4/4"];
  }

  function getBeatsPerBar(timeSig) {
    return getTimeSigMeta(timeSig).beatsPerBar;
  }

  function getBarSteps(timeSig) {
    return getTimeSigMeta(timeSig).barSteps;
  }

  function getMeterChordHits(timeSig, pattern) {
    const g = METER_GROOVES[timeSig];
    return g ? g.chords : ((pattern && pattern.chords) || [[0, 8, 0.9], [8, 8, 0.78]]);
  }

  function getMeterBassHits(timeSig, pattern) {
    const g = METER_GROOVES[timeSig];
    return g ? g.bass : ((pattern && pattern.bass) || [[0, 0, 8, 0.9], [8, 7, 8, 0.8]]);
  }

  // Adapta un offset de bajo del patrón de estilo a la calidad real del acorde (evita 3ª mayor sobre menor, 5ª justa sobre dim/aug, etc.)
  function adaptBassOffsetForChord(offset, chord) {
    if (!chord) return offset;
    const hasSlashOrInv = (typeof chord.bass === "number" && chord.bass >= 0 && chord.bass < 12) || ((chord.inversion || 0) > 0);
    if (hasSlashOrInv) {
      return offset === 12 ? 12 : 0;
    }
    if (offset === 0 || offset === 12) return offset;
    const q = String(chord.quality || "maj");
    const isMinor = /^(min|m7|m6|m9|m11|mMaj7|dim|dim7|m7b5)$/.test(q);
    const isDim = /^(dim|dim7|m7b5)$/.test(q);
    const isAug = q === "aug";
    const third = q === "sus2" ? 2 : (q === "sus4" ? 5 : (q === "11" ? 5 : (isMinor ? 3 : 4)));
    const fifth = isDim ? 6 : (isAug ? 8 : 7);
    const seventh = /maj7|maj9|mMaj7/.test(q) ? 11 : (/^(6|m6|dim7)$/.test(q) ? 9 : (/^(7|m7|9|m9|11|13|m7b5|7b9)$/.test(q) ? 10 : fifth));

    if (offset === 3 || offset === 4) return third;
    if (offset === 7) return fifth;
    if (offset === 10 || offset === 11) return seventh;
    if (offset === 5) return (isMinor || q === "sus4" || q === "11") ? 5 : fifth;
    if (offset === 9) return (q === "m6" || q === "6" || q === "dim7" || (!isMinor && !isDim && !isAug)) ? 9 : fifth;
    return offset;
  }

  // Generador inteligente de líneas de bajo (Estilo / Walking Bass / Arpegio / Slap / Reggae)
  function getSmartBassEvents(bassStyle, timeSig, chord, nextRoot, pattern, chordDurationBeats = 4) {
    if (!bassStyle || bassStyle === "style") {
      return getMeterBassHits(timeSig, pattern);
    }
    const meta = getTimeSigMeta(timeSig);
    const barSteps = meta.barSteps;
    const chordSteps = Math.max(2, Math.round((chordDurationBeats || 4) * 4));
    const q = (chord && chord.quality) || "maj";
    const isMinor = /^(min|m7|m6|m9|m11|mMaj7|dim|dim7|m7b5)/.test(q);
    const isDim = /^(dim|dim7|m7b5)/.test(q);
    const isAug = q === "aug";
    const third = q === "sus2" ? 2 : (q === "sus4" || q === "11" ? 5 : (isMinor ? 3 : 4));
    const fifth = isDim ? 6 : (isAug ? 8 : 7);
    const seventh = /maj7|maj9|mMaj7/.test(q) ? 11 : (/^(6|m6|dim7)$/.test(q) ? 9 : (/^(7|m7|9|m9|11|13|m7b5|7b9)$/.test(q) ? 10 : fifth));

    // Aproximación hacia la raíz del siguiente acorde evitando choques de semitono contra la 3ª o raíz del acorde actual
    const rootPc = chord ? mod12(chord.root) : 0;
    const nextPc = typeof nextRoot === "number" ? mod12(nextRoot) : rootPc;
    let diff = mod12(nextPc - rootPc);
    if (diff > 6) diff -= 12; // -5..+6
    let approach = diff === 0 ? fifth : (diff > 0 ? diff - 1 : diff + 1);
    const appRel = mod12(approach);
    const clashesThird = appRel !== third && (mod12(appRel - third) === 1 || mod12(third - appRel) === 1);
    const clashesRoot = appRel === 1 || appRel === 11;
    if (clashesThird || (clashesRoot && !/maj7|maj9|mMaj7/.test(q))) {
      // Buscar paso de aproximación alternativo (±2 semitonos hacia nextPc) o 5ª del acorde actual
      const alt = diff > 0 ? diff - 2 : diff + 2;
      const altRel = mod12(alt);
      const altClashesThird = altRel !== third && (mod12(altRel - third) === 1 || mod12(third - altRel) === 1);
      approach = (!altClashesThird && altRel !== 1) ? alt : fifth;
    }

    if (bassStyle === "walking") {
      const pulse = meta.den === 8 ? 2 : 4;
      const walkSpan = Math.min(barSteps, chordSteps);
      const numPulses = Math.max(1, Math.round(walkSpan / pulse));
      const tones = [0, third, fifth, seventh, 12];
      const out = [];
      for (let i = 0; i < numPulses; i++) {
        const st = i * pulse;
        const off = (numPulses >= 2 && i === numPulses - 1) ? approach : tones[i % tones.length];
        out.push([st, off, pulse, i === 0 ? 0.94 : (i === numPulses - 1 ? 0.86 : 0.82)]);
      }
      return out;
    }

    if (bassStyle === "arpeggio") {
      const seq = [0, third, fifth, 12, fifth, third, 0, fifth, 12, fifth];
      const out = [];
      for (let st = 0, idx = 0; st < barSteps; st += 2, idx++) {
        out.push([st, seq[idx % seq.length], 2, st === 0 ? 0.92 : 0.78]);
      }
      return out;
    }

    if (bassStyle === "slap") {
      const base = [[0, 0, 2, 0.96], [3, 12, 1, 0.84], [6, 0, 2, 0.88], [8, seventh, 2, 0.82], [10, 12, 2, 0.86], [14, fifth, 2, 0.84], [16, 0, 2, 0.9], [18, 12, 2, 0.84]];
      return base.filter(([st]) => st < barSteps);
    }

    if (bassStyle === "reggae") {
      const base = [[4, 0, 4, 0.92], [8, fifth, 2, 0.82], [10, 12, 2, 0.78], [12, 0, 4, 0.88], [16, fifth, 4, 0.8]];
      const filtered = base.filter(([st]) => st < barSteps);
      return filtered.length ? filtered : [[0, 0, Math.min(4, barSteps), 0.9]];
    }

    if (bassStyle === "bossa") {
      const base = [[0, 0, 6, 0.92], [6, fifth, 2, 0.78], [8, fifth, 6, 0.86], [14, 0, 2, 0.76], [16, 0, 4, 0.88]];
      return base.filter(([st]) => st < barSteps);
    }

    if (bassStyle === "motown") {
      const base = [[0, 0, 3, 0.94], [3, third, 3, 0.80], [6, fifth, 2, 0.84], [8, 0, 4, 0.90], [12, fifth, 2, 0.82], [14, approach, 2, 0.84]];
      return base.filter(([st]) => st < barSteps);
    }

    if (bassStyle === "disco") {
      const out = [];
      for (let st = 0, idx = 0; st < barSteps; st += 2, idx++) {
        out.push([st, idx % 2 === 0 ? 0 : 12, 2, idx % 2 === 0 ? 0.94 : 0.82]);
      }
      return out;
    }

    if (bassStyle === "rock8") {
      const out = [];
      for (let st = 0, idx = 0; st < barSteps; st += 2, idx++) {
        const isLast = st + 2 >= barSteps;
        out.push([st, isLast ? fifth : 0, 2, st === 0 ? 0.96 : (idx % 2 === 0 ? 0.88 : 0.76)]);
      }
      return out;
    }

    if (bassStyle === "latin") {
      const base = [[0, 0, 4, 0.92], [6, fifth, 4, 0.84], [12, 0, 2, 0.88], [14, fifth, 2, 0.84], [18, 0, 2, 0.86]];
      return base.filter(([st]) => st < barSteps);
    }

    return getMeterBassHits(timeSig, pattern);
  }

  function getMeterDrumPattern(timeSig, pattern) {
    const g = METER_GROOVES[timeSig];
    return g ? g.drums : ((pattern && pattern.drums) || {});
  }

  function humanize(time, vel, amount, minTime = 0) {
    if (!amount || amount <= 0.01) return { time: Math.max(minTime, time), vel };
    const tJitter = (Math.random() - 0.5) * 0.016 * amount;
    const vJitter = 1 + (Math.random() - 0.5) * 0.16 * amount;
    return {
      time: Math.max(minTime, time + tJitter),
      vel: Math.max(0.05, Math.min(1.15, vel * vJitter))
    };
  }

  // Acento métrico natural según compás (evita sonido plano/robótico)
  function metricAccent(barStep, timeSig) {
    if (barStep === 0) return 1.08;
    const meta = getTimeSigMeta(timeSig);
    if (meta.strongSteps.includes(barStep)) return 0.97;
    if (barStep % meta.pulseStep === 0) return 0.91;
    if (barStep % 2 === 0) return 0.82;
    return 0.73;
  }

  const DYNAMICS_GAIN = { pp: 0.48, p: 0.68, mf: 0.92, f: 1.06, ff: 1.2 };

  function scheduleEnhancedStep(ctx, rawDest, planItem, stepInChord, globalSecStep, time, beatSec, styleName, soundType, volumes, metronome, timeSig, fx, melodyTimbre, prevVoicingRef, stemMask = null) {
    const mixer = getMixer(ctx, fx);
    const pattern = STYLE_PATTERNS[styleName] || STYLE_PATTERNS["Pop 1"];
    const tsMeta = getTimeSigMeta(timeSig);
    const barSteps = tsMeta.barSteps;
    // Posición real dentro del compás (evita reiniciar batería/acento a medio compás con acordes de 1-2 tiempos)
    const barStep = ((globalSecStep % barSteps) + barSteps) % barSteps;
    const chordBarStep = stepInChord % barSteps;
    const variation = planItem.variation || 1;
    const stepSec = beatSec / 4;
    const humAmt = (fx && fx.humanize) || 0;
    const accent = metricAccent(barStep, timeSig);

    const secObj = (state && state.sections && state.sections[planItem.secIdx]) || {};
    const secMute = secObj.mute || {};
    const dynScale = DYNAMICS_GAIN[secObj.dynamics || "mf"] || 0.92;
    const mot = (state && state.motions) || { density: 50, octave: 0, syncopation: 25 };
    const motDensity = Number.isFinite(Number(mot.density)) ? Number(mot.density) : 50;
    const motOctShift = Math.max(-1, Math.min(1, Math.round(Number(mot.octave) || 0))) * 12;
    const motSync = Number.isFinite(Number(mot.syncopation)) ? Number(mot.syncopation) : 25;

    let swingOffset = 0;
    if (pattern.swing && (barStep % 4 === 2) && motSync >= 10) {
      swingOffset = stepSec * pattern.swing * 2 * Math.max(0.4, motSync / 35);
    }
    const baseT = time + swingOffset;

    // Metrónomo con acento de compás (adaptado a 4/4, 2/4, 2/2, 3/4, 3/8, 5/4, 6/8, 7/8)
    if (metronome && !stemMask && (barStep % tsMeta.pulseStep === 0)) {
      const clickVel = barStep === 0 ? 0.9 : (tsMeta.strongSteps.includes(barStep) ? 0.64 : (tsMeta.den === 8 ? 0.32 : 0.44));
      playDrumHybrid(ctx, mixer.drumsIn, "click", time, clickVel);
    }

    // Aplicar Pedal Tone si está activo en la sección (mantiene bajo fijo mientras cambian acordes arriba)
    const effectiveItem = (typeof secObj.pedalTone === "number" && secObj.pedalTone >= 0 && secObj.pedalTone < 12)
      ? { ...planItem, bass: secObj.pedalTone }
      : planItem;

    // Calcular voicing UNA sola vez al iniciar cada acorde (evita saltos a mitad de compás en Open Voicing)
    const chordSig = `${planItem.secIdx}:${planItem.chordIdx}:${effectiveItem.root}:${effectiveItem.quality}:${effectiveItem.inversion}:${effectiveItem.bass}:${!!state.voiceLeading}:${!!state.openVoicing}`;
    let voiced;
    if (prevVoicingRef && stepInChord > 0 && prevVoicingRef.currentChordSig === chordSig && prevVoicingRef.currentVoiced) {
      voiced = prevVoicingRef.currentVoiced;
    } else {
      voiced = StudioTheory.getVoicedChord(effectiveItem, prevVoicingRef && prevVoicingRef.lastUpper, !!state.voiceLeading, !!state.openVoicing);
      if (prevVoicingRef) {
        prevVoicingRef.lastUpper = voiced.upperNotes;
        prevVoicingRef.currentVoiced = voiced;
        prevVoicingRef.currentChordSig = chordSig;
      }
    }

    const allowChords = (!stemMask || stemMask === "chords") && !secMute.chords;
    const allowBass   = (!stemMask || stemMask === "bass") && !secMute.bass;
    const allowDrums  = (!stemMask || stemMask === "drums") && !secMute.drums;
    const allowMelody = (!stemMask || stemMask === "melody") && !secMute.melody;

    const isLiveAudio = !(ctx instanceof (window.OfflineAudioContext || window.webkitOfflineAudioContext || function(){}));
    const dawBridge = (isLiveAudio && !stemMask && window.StudioDawBridge) ? window.StudioDawBridge : null;
    const sendDawMidi = !!(dawBridge && dawBridge.isMidiOutActive());
    const muteInternal = !!(dawBridge && dawBridge.isInternalMuted());
    const emitMidi = (ch, notes, tWhen, durSec, vel01) => {
      if (!sendDawMidi) return;
      const delayMs = Math.max(0, (tWhen - ctx.currentTime) * 1000);
      const durMs = Math.max(40, durSec * 1000);
      const velByte = Math.max(18, Math.min(127, Math.round(vel01 * 112)));
      notes.forEach(n => dawBridge.scheduleMidiNote(ch, n, velByte, delayMs, durMs));
    };
    const GM_DRUM_NOTE = { kick: 36, snare: 38, rim: 37, clap: 39, tom: 45, hat: 42, openHat: 46, crash: 49, ride: 51 };
    const fireDrum = (type, tWhen, vel01) => {
      if (!muteInternal) playDrumHybrid(ctx, mixer.drumsIn, type, tWhen, vel01);
      if (sendDawMidi && GM_DRUM_NOTE[type]) emitMidi(9, [GM_DRUM_NOTE[type]], tWhen, 0.08, vel01);
    };

    const chordVol  = allowChords ? volumes.chords * dynScale : 0;
    const bassVol   = allowBass ? volumes.bass * dynScale : 0;
    const drumVol   = allowDrums ? ((pattern.noDrums && variation === 1 && !secObj.customDrums) ? 0 : volumes.drums * dynScale) : 0;
    const melodyVol = allowMelody ? (typeof volumes.melody === "number" ? volumes.melody : 0.8) * Math.max(0.75, dynScale) : 0;

    const rawUpper = voiced.upperNotes;
    const upperNotes = motOctShift
      ? rawUpper.map(n => Math.max(48, Math.min(84, n + motOctShift)))
      : rawUpper;
    const bassRootMidi = voiced.bassMidi;
    const isGuitarLike = soundType === "guitar" || soundType === "steel" || soundType === "pluck";

    // 1. ACORDES (con rasgueo alternado en guitarra + dinámica métrica + Motions + MIDI Out Ch1)
    if (chordVol > 0.01 && upperNotes.length) {
      // Emite un golpe de piano: notas, duración en pasos de 1/16 y velocidad relativa
      const playPianoEvent = (notesIn, lenSteps, vel, strumGap = 0.01, upstroke = false) => {
        const notesToPlay = (notesIn || []).filter(n => typeof n === "number" && isFinite(n));
        if (!notesToPlay.length) return;
        const maxDurSteps = Math.min(lenSteps, (planItem.duration * 4) - stepInChord);
        if (maxDurSteps <= 0) return;
        const noteDur = Math.max(stepSec * 0.9, maxDurSteps * stepSec);
        const h = humanize(baseT, Math.min(1.25, vel * accent * chordVol), humAmt);
        if (!muteInternal) playChordHybrid(ctx, mixer.chordsIn, notesToPlay, h.time, noteDur * 0.98, h.vel, soundType, strumGap, upstroke);
        emitMidi(0, notesToPlay, h.time, noteDur * 0.95, h.vel);
      };
      const beatSteps = Math.max(1, tsMeta.pulseStep);
      const pianoLow = Math.max(36, Math.min(60, bassRootMidi + 12));
      const upperAt = (i) => upperNotes[Math.max(0, Math.min(upperNotes.length - 1, i))];

      if (variation === 5) {
        // Balada: bajo en el tiempo 1 + acordes en 2 y 4
        if (barStep === 0) playPianoEvent([pianoLow, ...upperNotes], beatSteps * 2, 0.82, 0.014);
        else if (barStep === beatSteps * 2) playPianoEvent(upperNotes, beatSteps * 2, 0.70, 0.014);
      } else if (variation === 6) {
        // Alberti: bajo–alto–medio–alto en corcheas
        if (barStep % 2 === 0) {
          const mid = upperAt(1);
          const top = upperAt(Math.min(2, upperNotes.length - 1));
          const alb = [pianoLow, top, mid, top];
          playPianoEvent([alb[(barStep / 2) % 4]], 2, 0.74);
        }
      } else if (variation === 7) {
        // Stride: bajo en 1 y 3, acorde en 2 y 4
        if (barStep === 0 || barStep === beatSteps * 2) playPianoEvent([pianoLow], beatSteps * 2, 0.90, 0);
        else if (barStep === beatSteps || barStep === beatSteps * 3) playPianoEvent(upperNotes, beatSteps, 0.74, 0.012);
      } else if (variation === 8) {
        // Vals: bajo en 1 y acordes en 2 y 3 (en 4/4 se añade el 4)
        if (barStep === 0) playPianoEvent([pianoLow], beatSteps * 2, 0.90, 0);
        else if (barStep === beatSteps || barStep === beatSteps * 2 ||
          (barStep === beatSteps * 3 && barSteps > beatSteps * 3)) {
          playPianoEvent(upperNotes, beatSteps, 0.72, 0.01);
        }
      } else if (variation === 9) {
        // Rítmico: acorde en 1 y stabs cortos a contratiempo
        const offbeat = Math.max(1, Math.floor(beatSteps / 2));
        if (barStep === 0) playPianoEvent(upperNotes, Math.max(2, beatSteps - 1), 0.86, 0.008);
        else if (barStep % beatSteps === offbeat) playPianoEvent(upperNotes, Math.max(1, offbeat), 0.60, 0.006);
      } else if (variation === 10) {
        // Octavas: raíz duplicada en negras
        if (barStep % beatSteps === 0) {
          const n = upperAt(0);
          playPianoEvent([Math.max(36, n - 12), n, n + 12], Math.max(2, beatSteps - 1), 0.80, 0.008);
        }
      } else if (variation === 4) {
        if (barStep % 2 === 0 && (motDensity >= 35 || barStep % 4 === 0)) {
          const arpSeq = [0, 1, 2, upperNotes.length - 1, 2, 1];
          const nIdx = arpSeq[(barStep / 2) % arpSeq.length] % upperNotes.length;
          const h = humanize(baseT, 0.76 * accent * chordVol, humAmt);
          if (!muteInternal) playChordHybrid(ctx, mixer.chordsIn, [upperNotes[nIdx]], h.time, stepSec * 2.5, h.vel, soundType, 0, false);
          emitMidi(0, [upperNotes[nIdx]], h.time, stepSec * 2.3, h.vel);
        }
      } else {
        const chordHits = getMeterChordHits(timeSig, pattern);
        let hit = chordHits.find(c => c[0] === barStep);
        // Garantizar ataque limpio al cambiar de acorde en medio del compás (ej. cambios cada 2 tiempos en estilos sincopados)
        if (!hit && stepInChord === 0 && pattern.chordMode !== "skank") {
          const nextPatHit = chordHits.find(c => c[0] > barStep);
          const spanToNext = nextPatHit ? (nextPatHit[0] - barStep) : Math.min(barSteps - barStep, planItem.duration * 4);
          hit = [barStep, Math.max(2, Math.min(spanToNext, planItem.duration * 4)), 0.84];
        }
        // Motion Síncopa alta: anticipación rítmica en contratiempos
        if (!hit && motSync >= 60 && (barStep === 6 || barStep === 14) && stepInChord > 0) {
          hit = [barStep, 2, 0.62];
        }

        const thinByDensity = motDensity < 38 && stepInChord > 0 && !tsMeta.strongSteps.includes(barStep);
        if (hit && !thinByDensity) {
          const [, lenSteps, vel] = hit;
          const skipInVar2 = variation === 2 && stepInChord > 0 && !tsMeta.strongSteps.includes(barStep);
          if (!skipInVar2) {
            const vScale = variation === 2 ? 0.76 : (variation === 3 ? 1.06 : 1.0);
            const maxDurSteps = Math.min(lenSteps, (planItem.duration * 4) - stepInChord);
            const noteDur = Math.max(stepSec * 0.9, maxDurSteps * stepSec);
            const h = humanize(baseT, vel * vScale * accent * chordVol, humAmt);
            const effectiveMode = pattern.chordMode;

            if (effectiveMode === "alberti") {
              const alb = [0, 2, 1, 2];
              const idx = alb[Math.floor(barStep / 2) % 4] % upperNotes.length;
              if (!muteInternal) playChordHybrid(ctx, mixer.chordsIn, [upperNotes[idx]], h.time, noteDur * 1.15, h.vel, soundType, 0, false);
              emitMidi(0, [upperNotes[idx]], h.time, noteDur, h.vel);
            } else if (effectiveMode === "arp") {
              const idx = Math.floor(barStep / 2) % upperNotes.length;
              const notesToPlay = barStep === 0 ? upperNotes : [upperNotes[idx]];
              if (!muteInternal) playChordHybrid(ctx, mixer.chordsIn, notesToPlay, h.time, noteDur * 1.15, h.vel, soundType, 0.018, false);
              emitMidi(0, notesToPlay, h.time, noteDur, h.vel);
            } else {
              const notesOut = variation === 3 ? [...upperNotes, upperNotes[0] + 12] : upperNotes;
              const durFactor = effectiveMode === "skank" ? 0.55 : 0.96;
              const strumGap = isGuitarLike ? (effectiveMode === "skank" ? 0.008 : 0.022) : (effectiveMode === "skank" ? 0.005 : 0.011);
              const upstroke = isGuitarLike && (barStep % 4 !== 0);
              if (!muteInternal) playChordHybrid(ctx, mixer.chordsIn, notesOut, h.time, noteDur * durFactor, h.vel, soundType, strumGap, upstroke);
              emitMidi(0, notesOut, h.time, noteDur * durFactor, h.vel);
            }
          }
        } else if (!hit && motDensity >= 70 && barStep % 2 === 0 && stepInChord > 0 && upperNotes.length) {
          // Motion Densidad alta: relleno arpegiado sutil entre golpes principales
          const arpNote = upperNotes[(barStep / 2) % upperNotes.length];
          const h = humanize(baseT, 0.54 * accent * chordVol, humAmt);
          if (!muteInternal) playChordHybrid(ctx, mixer.chordsIn, [arpNote], h.time, stepSec * 1.8, h.vel, soundType, 0, false);
          emitMidi(0, [arpNote], h.time, stepSec * 1.6, h.vel);
        }
      }
    }

    // 2. BAJO MULTI-TIMBRE (Editor manual customBass o Líneas Inteligentes + Pedal Tone + MIDI Out Ch3)
    if (bassVol > 0.01) {
      if (Array.isArray(secObj.customBass) && secObj.customBass.length > 0) {
        const customHits = secObj.customBass.filter(n => n.step16 === globalSecStep);
        customHits.forEach(n => {
          const noteVel = (typeof n.vel === "number" ? n.vel : 0.90) * accent * bassVol;
          const h = humanize(baseT, noteVel, humAmt);
          const bDur = Math.max(stepSec, (n.len16 || 2) * stepSec * 0.92);
          if (!muteInternal) playBassHybrid(ctx, mixer.bassIn, n.midi, h.time, bDur, h.vel);
          emitMidi(2, [n.midi], h.time, bDur, h.vel);
        });
      } else {
        const bassStyle = secObj.bassStyle || "style";
        const bassEvents = getSmartBassEvents(bassStyle, timeSig, effectiveItem, planItem.nextRoot, pattern, planItem.duration);
        const lookupStep = bassStyle === "walking" ? chordBarStep : barStep;
        let bHit = bassEvents.find(b => b[0] === lookupStep);
        // Garantizar ataque del bajo al cambiar de acorde a mitad de compás si el patrón no cae justo en ese paso
        if (!bHit && stepInChord === 0 && bassStyle !== "reggae") {
          const nextB = bassEvents.find(b => b[0] > lookupStep);
          const span = nextB ? (nextB[0] - lookupStep) : Math.min(barSteps - lookupStep, planItem.duration * 4);
          bHit = [lookupStep, 0, Math.max(2, Math.min(span, planItem.duration * 4)), 0.88];
        }

        if (bHit) {
          const [, offset, lenSteps, vel] = bHit;
          const skipVar2 = variation === 2 && stepInChord > 0 && !tsMeta.strongSteps.includes(barStep);
          if (!skipVar2) {
            const maxDurSteps = Math.min(lenSteps, (planItem.duration * 4) - stepInChord);
            const h = humanize(baseT, vel * accent * bassVol, humAmt);
            const hasPedal = typeof secObj.pedalTone === "number" && secObj.pedalTone >= 0 && secObj.pedalTone < 12;
            const chordRootBassMidi = 36 + mod12(effectiveItem.root);
            let targetBassMidi;
            if (hasPedal) {
              targetBassMidi = bassRootMidi + (offset === 12 ? 12 : 0);
            } else if (bassStyle === "walking") {
              const hasSlashOrInv = (typeof effectiveItem.bass === "number" && effectiveItem.bass >= 0 && effectiveItem.bass < 12) || ((effectiveItem.inversion || 0) > 0);
              targetBassMidi = (hasSlashOrInv && stepInChord === 0) ? bassRootMidi : (chordRootBassMidi + offset);
            } else {
              const actualOffset = adaptBassOffsetForChord(offset, effectiveItem);
              targetBassMidi = bassRootMidi + actualOffset;
            }
            const bDur = Math.max(stepSec, maxDurSteps * stepSec * 0.92);
            if (!muteInternal) playBassHybrid(ctx, mixer.bassIn, targetBassMidi, h.time, bDur, h.vel);
            emitMidi(2, [targetBassMidi], h.time, bDur, h.vel);
          }
        }
      }
    }

    // 3. BATERÍA ACÚSTICA + PATRÓN PERSONALIZADO + FILLS + MIDI Out Ch10 (GM)
    if (drumVol > 0.01) {
      const dScale = variation === 2 ? 0.72 : (variation === 3 ? 1.08 : 1.0);
      const minLiveT = ctx.currentTime ? ctx.currentTime + 0.002 : 0;
      const h = humanize(baseT, drumVol * dScale, humAmt * 0.55, minLiveT);

      // Fill automático en los últimos 2 tiempos antes de cambiar a la siguiente sección
      const isTransitionFill = !!(secObj.drumFill !== false && planItem.isLastChordInSection && planItem.hasNextSection && (planItem.duration * 4 - stepInChord) <= 8);
      if (isTransitionFill) {
        const rem = planItem.duration * 4 - stepInChord; // 8..1
        if (rem === 8 || rem === 6) fireDrum("snare", h.time, 0.65 * h.vel);
        if (rem === 5 || rem === 4) fireDrum("tom", h.time, 0.78 * h.vel);
        if (rem === 3 || rem === 2) fireDrum("snare", h.time, (rem === 2 ? 0.92 : 0.72) * h.vel);
        if (rem === 1) fireDrum("openHat", h.time, 0.78 * h.vel);
      } else if (secObj.customDrums) {
        const cd = secObj.customDrums;
        if (cd.kick && cd.kick.includes(barStep)) {
          fireDrum("kick", h.time, 0.94 * h.vel);
          if (!muteInternal) triggerSidechainDuck(ctx, mixer, h.time, styleName);
        }
        if (cd.snare && cd.snare.includes(barStep)) fireDrum("snare", h.time, 0.86 * h.vel);
        if (cd.clap && cd.clap.includes(barStep)) fireDrum("clap", h.time, 0.78 * h.vel);
        if (cd.rim && cd.rim.includes(barStep)) fireDrum("rim", h.time, 0.72 * h.vel);
        if (cd.tom && cd.tom.includes(barStep)) fireDrum("tom", h.time, 0.80 * h.vel);
        if (cd.openHat && cd.openHat.includes(barStep)) fireDrum("openHat", h.time, 0.68 * h.vel);
        else if (cd.hat && cd.hat.includes(barStep)) fireDrum("hat", h.time, (barStep % 4 === 0 ? 0.72 : 0.48) * h.vel);
        if (cd.ride && cd.ride.includes(barStep)) fireDrum("ride", h.time, 0.66 * h.vel);
        if (cd.crash && cd.crash.includes(barStep)) fireDrum("crash", h.time, 0.78 * h.vel);
      } else if (pattern.drums) {
        if (planItem.isFirstChordInSection && stepInChord === 0 && planItem.secIdx > 0) {
          fireDrum("openHat", h.time, 0.72 * h.vel);
        }
        const d = getMeterDrumPattern(timeSig, pattern);
        const isCustomMeter = !!METER_GROOVES[timeSig];
        if (d.kick && d.kick.includes(barStep)) {
          fireDrum("kick", h.time, (barStep === 0 ? 0.95 : 0.82) * h.vel);
          if (!muteInternal) triggerSidechainDuck(ctx, mixer, h.time, styleName);
        }
        if (d.snare && d.snare.includes(barStep) && (variation !== 2 || isCustomMeter || barStep === 12 || barStep === 8)) {
          fireDrum("snare", h.time, 0.86 * h.vel);
        } else if (!isCustomMeter && variation === 3 && d.snare && (barStep === 7 || barStep === 15)) {
          fireDrum("snare", h.time, 0.24 * h.vel);
        }
        if (d.rim && d.rim.includes(barStep) && (variation !== 2 || barStep === 0)) {
          fireDrum("rim", h.time, 0.72 * h.vel);
        }
        if (d.openHat && d.openHat.includes(barStep) && variation !== 2) {
          fireDrum("openHat", h.time, 0.68 * h.vel);
        } else if (d.hat && d.hat.includes(barStep)) {
          if (variation !== 2 || barStep % tsMeta.pulseStep === 0) {
            const hatDyn = (barStep % tsMeta.pulseStep === 0) ? 0.7 : 0.45;
            fireDrum("hat", h.time, hatDyn * h.vel);
          }
        }
        if (d.ride && d.ride.includes(barStep)) {
          fireDrum("ride", h.time, (barStep % tsMeta.pulseStep === 0 ? 0.76 : 0.54) * h.vel);
        }
      }
    }

    // 4. MELODÍA + 2ª VOZ ARMÓNICA (MIDI Out Ch2)
    if (melodyVol > 0.01 && (globalSecStep % 2 === 0)) {
      if (secObj && Array.isArray(secObj.melody) && secObj.melody.length) {
        const eighthStep = Math.floor(globalSecStep / 2);
        const notesAtStep = secObj.melody.filter(n => n.step === eighthStep);
        const harmIv = secObj.harmonyInterval || 0;
        notesAtStep.forEach(n => {
          const noteVel = (typeof n.vel === "number" ? n.vel : 0.88) * accent * melodyVol;
          const h = humanize(baseT, noteVel, humAmt);
          const legatoDur = stepSec * 2 * (n.len || 1) * 1.05;
          if (!muteInternal) triggerMelodyNote(ctx, mixer.melodyIn, n.midi, h.time, legatoDur, h.vel, melodyTimbre || "piano");
          emitMidi(1, [n.midi], h.time, legatoDur * 0.92, h.vel);
          if (harmIv) {
            const hMidi = StudioTheory.getHarmonyMidiNote(n.midi, harmIv, effectiveItem);
            if (hMidi) {
              if (!muteInternal) triggerMelodyNote(ctx, mixer.melodyIn, hMidi, h.time + 0.008, legatoDur, h.vel * 0.68, melodyTimbre || "piano");
              emitMidi(1, [hMidi], h.time + 0.008, legatoDur * 0.92, h.vel * 0.7);
            }
          }
        });
      }
    }
  }

  // Exportar MIDI multipista DAW (4 pistas: Acordes, Bajo, Batería GM Ch10 y Melodía)
  function encodeTrackNameMeta(name) {
    const chars = Array.from(name).map(ch => ch.charCodeAt(0) & 0x7F);
    return [0x00, 0xFF, 0x03, ...toVLQ(chars.length), ...chars];
  }

  function buildTrackFromRawEvents(name, programBytes, rawEvents) {
    const out = [...encodeTrackNameMeta(name), ...programBytes];
    rawEvents.sort((a, b) => a.tick - b.tick || a.order - b.order);
    let lastTick = 0;
    rawEvents.forEach(ev => {
      const dt = Math.max(0, ev.tick - lastTick);
      out.push(...toVLQ(dt), ev.type, ev.note, ev.vel);
      lastTick = ev.tick;
    });
    out.push(0x00, 0xFF, 0x2F, 0x00);
    return out;
  }

  function buildMidiFileBytes(trackFilter = "all") {
    const plan = buildPlaybackPlan(null);
    if (!plan.items.length) return null;

    const ticksPerQuarter = 480;
    const ticksPer16th = ticksPerQuarter / 4; // 120 ticks
    const tempoUs = Math.round(60000000 / state.bpm);
    const ts = state.timeSignature || "4/4";
    const tsMeta = getTimeSigMeta(ts);
    const barSteps = tsMeta.barSteps;
    const pat = STYLE_PATTERNS[state.style] || STYLE_PATTERNS["Pop 1"];

    const chordRaw = [];
    const bassRaw = [];
    const drumRaw = [];
    let prevUpper = null;

    plan.items.forEach(item => {
      const secObj = (state.sections && state.sections[item.secIdx]) || {};
      const secMute = secObj.mute || {};
      const effectiveItem = (typeof secObj.pedalTone === "number" && secObj.pedalTone >= 0 && secObj.pedalTone < 12)
        ? { ...item, bass: secObj.pedalTone }
        : item;
      const voiced = StudioTheory.getVoicedChord(effectiveItem, prevUpper, !!state.voiceLeading, !!state.openVoicing);
      prevUpper = voiced.upperNotes;

      const startTick = Math.round(item.startBeat * ticksPerQuarter);
      const chordSteps = Math.max(1, Math.round(item.duration * 4));

      if (!secMute.chords && (trackFilter === "all" || trackFilter === "chords")) {
        const endTick = Math.round((item.startBeat + item.duration) * ticksPerQuarter) - 8;
        voiced.upperNotes.forEach(n => {
          chordRaw.push({ tick: startTick, order: 1, type: 0x90, note: n, vel: 0x58 });
          chordRaw.push({ tick: Math.max(startTick + 30, endTick), order: 0, type: 0x80, note: n, vel: 0x00 });
        });
      }

      const bassStyle = secObj.bassStyle || "style";
      const bassEvents = (trackFilter === "all" || trackFilter === "bass")
        ? getSmartBassEvents(bassStyle, ts, effectiveItem, item.nextRoot, pat, item.duration)
        : [];
      const drumMuted = secMute.drums || (pat.noDrums && (item.variation || 1) === 1 && !secObj.customDrums);
      const drumPat = (trackFilter === "all" || trackFilter === "drums") ? (secObj.customDrums || getMeterDrumPattern(ts, pat)) : null;
      const secStepStart = Math.round((item.secBeatOffset || 0) * 4);

      for (let s = 0; s < chordSteps; s++) {
        const barStep = ((secStepStart + s) % barSteps + barSteps) % barSteps;
        const chordBarStep = s % barSteps;
        const stepTick = startTick + s * ticksPer16th;

        if (!secMute.bass) {
          const secStep16 = secStepStart + s;
          if (Array.isArray(secObj.customBass) && secObj.customBass.length > 0) {
            secObj.customBass.filter(n => n.step16 === secStep16).forEach(n => {
              const note = Math.max(28, Math.min(64, n.midi));
              const durTicks = Math.max(60, (n.len16 || 2) * ticksPer16th - 10);
              const vByte = Math.max(30, Math.min(127, Math.round((n.vel || 0.88) * 105)));
              bassRaw.push({ tick: stepTick, order: 1, type: 0x92, note, vel: vByte });
              bassRaw.push({ tick: stepTick + durTicks, order: 0, type: 0x82, note, vel: 0x00 });
            });
          } else if (bassEvents.length) {
            const lookupS = bassStyle === "walking" ? chordBarStep : barStep;
            let bHit = bassEvents.find(b => b[0] === lookupS);
            if (!bHit && s === 0 && bassStyle !== "reggae") bHit = [lookupS, 0, Math.min(4, chordSteps), 0.88];
            if (bHit) {
              const [, off, lenS, vel] = bHit;
              const effOff = bassStyle === "walking"
                ? ((typeof effectiveItem.bass === "number" && s === 0) ? 0 : off)
                : adaptBassOffsetForChord(off, effectiveItem);
              const note = Math.max(28, Math.min(64, voiced.bassMidi + effOff));
              const durTicks = Math.max(60, Math.min(lenS || 4, chordSteps - s) * ticksPer16th - 10);
              const vByte = Math.max(30, Math.min(127, Math.round((vel || 0.85) * 105)));
              bassRaw.push({ tick: stepTick, order: 1, type: 0x92, note, vel: vByte });
              bassRaw.push({ tick: stepTick + durTicks, order: 0, type: 0x82, note, vel: 0x00 });
            }
          }
        }

        if (!drumMuted && drumPat) {
          const addHit = (gmNote, velByte) => {
            drumRaw.push({ tick: stepTick, order: 1, type: 0x99, note: gmNote, vel: velByte });
            drumRaw.push({ tick: stepTick + 60, order: 0, type: 0x89, note: gmNote, vel: 0x00 });
          };
          if (drumPat.kick && drumPat.kick.includes(barStep)) addHit(36, barStep === 0 ? 110 : 94);
          if (drumPat.snare && drumPat.snare.includes(barStep)) addHit(38, 100);
          if (drumPat.clap && drumPat.clap.includes(barStep)) addHit(39, 92);
          if (drumPat.rim && drumPat.rim.includes(barStep)) addHit(37, 82);
          if (drumPat.tom && drumPat.tom.includes(barStep)) addHit(45, 88);
          if (drumPat.openHat && drumPat.openHat.includes(barStep)) addHit(46, 80);
          else if (drumPat.hat && drumPat.hat.includes(barStep)) addHit(42, barStep % tsMeta.pulseStep === 0 ? 78 : 54);
          if (drumPat.ride && drumPat.ride.includes(barStep)) addHit(51, 76);
          if (drumPat.crash && drumPat.crash.includes(barStep)) addHit(49, 96);
        }
      }
    });

    const melRaw = [];
    if (trackFilter === "all" || trackFilter === "melody") {
      let secOffsetBeats = 0;
      state.sections.forEach(sec => {
        const secBeats = sec.chords.reduce((a, c) => a + c.duration, 0);
        if (!secBeats) return;
        const melMuted = sec.mute && sec.mute.melody;
        for (let r = 0; r < sec.repeat; r++) {
          if (!melMuted && Array.isArray(sec.melody)) {
            const harmIv = sec.harmonyInterval || 0;
            sec.melody.forEach(n => {
              const startTick = Math.round((secOffsetBeats + n.step * 0.5) * ticksPerQuarter);
              const endTick = startTick + Math.round((n.len || 1) * 0.5 * ticksPerQuarter * 0.92);
              melRaw.push({ tick: startTick, order: 1, type: 0x91, note: n.midi, vel: 0x64 });
              melRaw.push({ tick: endTick, order: 0, type: 0x81, note: n.midi, vel: 0x00 });
              if (harmIv) {
                let chordAtNote = null;
                let acc8 = 0;
                for (const c of (sec.chords || [])) {
                  const c8 = (c.duration || 4) * 2;
                  if (n.step >= acc8 && n.step < acc8 + c8) { chordAtNote = c; break; }
                  acc8 += c8;
                }
                const hm = StudioTheory.getHarmonyMidiNote(n.midi, harmIv, chordAtNote);
                if (hm) {
                  melRaw.push({ tick: startTick, order: 1, type: 0x91, note: hm, vel: 0x4A });
                  melRaw.push({ tick: endTick, order: 0, type: 0x81, note: hm, vel: 0x00 });
                }
              }
            });
          }
          secOffsetBeats += secBeats;
        }
      });
    }

    const metaPrefix = [
      0x00, 0xFF, 0x58, 0x04, tsMeta.num, tsMeta.denPow, 0x18, 0x08,
      0x00, 0xFF, 0x51, 0x03, (tempoUs >> 16) & 0xFF, (tempoUs >> 8) & 0xFF, tempoUs & 0xFF
    ];

    const tracks = [];
    const pushTrack = (name, progBytes, raw, withMeta) => {
      const prefix = withMeta ? [...metaPrefix, ...progBytes] : progBytes;
      tracks.push(buildTrackFromRawEvents(name, prefix, raw));
    };

    if (trackFilter === "all") {
      pushTrack("Acordes", [0x00, 0xC0, 0x00], chordRaw, true);
      if (melRaw.length) pushTrack("Melodia", [0x00, 0xC1, 0x04], melRaw, false);
      if (bassRaw.length) pushTrack("Bajo", [0x00, 0xC2, 0x21], bassRaw, false);
      if (drumRaw.length) pushTrack("Bateria GM", [], drumRaw, false);
    } else if (trackFilter === "chords") {
      if (!chordRaw.length) return null;
      pushTrack("Acordes", [0x00, 0xC0, 0x00], chordRaw, true);
    } else if (trackFilter === "melody") {
      if (!melRaw.length) return null;
      pushTrack("Melodia", [0x00, 0xC1, 0x04], melRaw, true);
    } else if (trackFilter === "bass") {
      if (!bassRaw.length) return null;
      pushTrack("Bajo", [0x00, 0xC2, 0x21], bassRaw, true);
    } else if (trackFilter === "drums") {
      if (!drumRaw.length) return null;
      pushTrack("Bateria GM", [], drumRaw, true);
    }

    if (!tracks.length) return null;
    const fmt = tracks.length > 1 ? 1 : 0;
    const header = [0x4D, 0x54, 0x68, 0x64, 0x00, 0x00, 0x00, 0x06, 0x00, fmt, 0x00, tracks.length, 0x01, 0xE0];
    const bytes = [...header];
    tracks.forEach(tr => {
      const len = tr.length;
      bytes.push(0x4D, 0x54, 0x72, 0x6B, (len >> 24) & 0xFF, (len >> 16) & 0xFF, (len >> 8) & 0xFF, len & 0xFF, ...tr);
    });
    return { bytes: new Uint8Array(bytes), trackCount: tracks.length };
  }

  function exportMultiTrackMIDI(trackFilter = "all") {
    const built = buildMidiFileBytes(trackFilter);
    if (!built) {
      showToast(trackFilter === "melody" ? "No hay notas de melodía para exportar" : "Añade al menos un acorde antes de exportar a MIDI");
      return;
    }
    const keyTag = CIRCLE_DATA[state.selectedIndex].majAng.replace("/", "-");
    const suffix = trackFilter === "all" ? "4pistas" : trackFilter;
    const blob = new Blob([built.bytes], { type: "audio/midi" });
    triggerDownload(blob, `compositor-${keyTag}-${suffix}.mid`);
    showToast(trackFilter === "all"
      ? `MIDI multipista (${built.trackCount} pistas DAW) descargado`
      : `MIDI pista "${trackFilter}" descargado`);
  }

  // Tap Tempo
  let tapTimes = [];
  function handleTapTempo() {
    const now = performance.now();
    if (tapTimes.length && now - tapTimes[tapTimes.length - 1] > 2200) tapTimes = [];
    tapTimes.push(now);
    if (tapTimes.length > 6) tapTimes.shift();
    if (tapTimes.length >= 2) {
      let sum = 0;
      for (let i = 1; i < tapTimes.length; i++) sum += tapTimes[i] - tapTimes[i - 1];
      const avgMs = sum / (tapTimes.length - 1);
      const bpm = Math.max(40, Math.min(220, Math.round((60000 / avgMs) * 100) / 100));
      state.bpm = bpm;
      const inp = document.getElementById("seqTempoInput");
      if (inp) inp.value = bpm.toFixed(2);
      if (state.isPlaying) restartPlaybackSmooth();
      return bpm;
    }
    return state.bpm;
  }

  // ============================================================
  // 5. WEB MIDI API (Teclado USB + Detector de Acordes en vivo)
  // ============================================================
  let midiAccess = null;
  const activeMidiNotes = new Set();
  let midiRecordDebounce = null;
  let lastRecordedSig = "";

  function updateMidiListeners(onStateChange) {
    if (!midiAccess) return;
    const names = [];
    for (const input of midiAccess.inputs.values()) {
      names.push(input.name || "Dispositivo MIDI");
      input.onmidimessage = (msg) => {
        const [status, note, vel] = msg.data;
        const cmd = status & 0xF0;
        if (cmd === 0x90 && vel > 0) {
          activeMidiNotes.add(note);
          playSinglePianoNote(note, Math.max(0.25, vel / 127), 0.85);
          if (window.StudioCompose) window.StudioCompose.captureLiveNote(note);
        } else if (cmd === 0x80 || (cmd === 0x90 && vel === 0)) {
          activeMidiNotes.delete(note);
          if (activeMidiNotes.size === 0) lastRecordedSig = "";
        }
        const detected = StudioTheory.detectChordFromMidiNotes([...activeMidiNotes]);
        if (typeof onStateChange === "function") {
          onStateChange({ connected: true, devices: names, notes: [...activeMidiNotes], detected });
        }
        if (state.midiRecord && detected && activeMidiNotes.size >= 3) {
          const sig = `${detected.root}:${detected.quality}:${detected.bass}`;
          if (sig !== lastRecordedSig) {
            clearTimeout(midiRecordDebounce);
            midiRecordDebounce = setTimeout(() => {
              lastRecordedSig = sig;
              if (window.StudioUI && window.StudioUI.pushUndoSnapshot) {
                window.StudioUI.pushUndoSnapshot();
              }
              addChordToActiveSection({
                root: detected.root,
                quality: detected.quality,
                bass: detected.bass,
                duration: 4
              });
            }, 140);
          }
        }
      };
    }
    if (typeof onStateChange === "function") {
      onStateChange({ connected: true, devices: names, notes: [...activeMidiNotes], detected: null });
    }
  }

  async function connectWebMidi(onStateChange) {
    if (!navigator.requestMIDIAccess) {
      showToast("Este navegador no soporta Web MIDI API (usa Chrome o Edge)");
      if (typeof onStateChange === "function") {
        onStateChange({ connected: false, unsupported: true, devices: [], notes: [], detected: null });
      }
      return false;
    }
    try {
      midiAccess = await navigator.requestMIDIAccess();
      midiAccess.onstatechange = () => updateMidiListeners(onStateChange);
      updateMidiListeners(onStateChange);
      showToast("Web MIDI conectado");
      return true;
    } catch (err) {
      showToast("Permiso MIDI denegado o no disponible");
      return false;
    }
  }

  window.StudioAudio = {
    SAMPLE_BANKS,
    loadBank,
    preloadActiveBanks,
    loadBank,
    getMixer,
    getExistingMixer,
    getFxBus,
    TIME_SIG_META,
    getTimeSigMeta,
    getBeatsPerBar,
    getBarSteps,
    getMeterChordHits,
    getMeterBassHits,
    adaptBassOffsetForChord,
    getSmartBassEvents,
    getMeterDrumPattern,
    applyMasterCharacter,
    getMasterCharacter,
    setKaossXY,
    getKaossState,
    updateKaossSynth,
    stopKaossSynth,
    setOverdubBuffer,
    getOverdubState,
    setOverdubVolume,
    setOverdubMuted,
    playOverdubAt,
    stopOverdub,
    humanize,
    playChordHybrid,
    playBassHybrid,
    playDrumHybrid,
    triggerMelodyNote,
    playSinglePianoNote,
    scheduleEnhancedStep,
    buildMidiFileBytes,
    exportMultiTrackMIDI,
    handleTapTempo,
    connectWebMidi
  };
})();
