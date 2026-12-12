/* ============================================================
   STUDIO-DAW-BRIDGE.JS — PUENTE DAW (WEB MIDI OUT 4 CANALES + JUCE VST3)
   Ch 1: Acordes · Ch 2: Melodía · Ch 3: Bajo · Ch 10: Batería GM
   Exportación / Drag & Drop por pista individual y Sync con DAW Host
   ============================================================ */
(function () {
  "use strict";

  let midiAccess = null;
  let selectedOutput = null;
  let midiOutEnabled = false;
  let muteInternalAudio = false;
  let pendingNoteOffTimers = [];

  function isJuceHost() {
    return typeof window !== "undefined" && !!(window.__JUCE__ && window.__JUCE__.backend);
  }

  function isMidiOutActive() {
    if (!midiOutEnabled) return false;
    return isJuceHost() || !!selectedOutput;
  }

  function isInternalMuted() {
    return isMidiOutActive() && muteInternalAudio;
  }

  function uint8ToBase64(u8) {
    let bin = "";
    for (let i = 0; i < u8.length; i++) bin += String.fromCharCode(u8[i]);
    return btoa(bin);
  }

  function sendRawMidiNow(status, d1, d2) {
    if (isJuceHost()) {
      try {
        window.__JUCE__.backend.emitEvent("midiOut", { status, d1, d2 });
      } catch (_) {}
      return;
    }
    if (selectedOutput) {
      try { selectedOutput.send([status, d1, d2]); } catch (_) {}
    }
  }

  function scheduleMidiNote(channel, midiNote, velocity, delayMs, durationMs) {
    if (!isMidiOutActive()) return;
    const ch = Math.max(0, Math.min(15, channel | 0));
    const note = Math.max(0, Math.min(127, Math.round(midiNote)));
    const vel = Math.max(1, Math.min(127, Math.round(velocity)));

    if (isJuceHost()) {
      const tOn = setTimeout(() => sendRawMidiNow(0x90 | ch, note, vel), Math.max(0, delayMs));
      const tOff = setTimeout(() => sendRawMidiNow(0x80 | ch, note, 0), Math.max(20, delayMs + durationMs));
      pendingNoteOffTimers.push(tOn, tOff);
      return;
    }

    if (selectedOutput) {
      const now = performance.now();
      try {
        selectedOutput.send([0x90 | ch, note, vel], now + Math.max(0, delayMs));
        selectedOutput.send([0x80 | ch, note, 0], now + Math.max(20, delayMs + durationMs));
      } catch (_) {}
    }
  }

  function allNotesOff() {
    pendingNoteOffTimers.forEach(id => clearTimeout(id));
    pendingNoteOffTimers = [];
    if (!isJuceHost() && !selectedOutput) return;
    [0, 1, 2, 9].forEach(ch => {
      sendRawMidiNow(0xB0 | ch, 123, 0); // CC 123 All Notes Off
      sendRawMidiNow(0xB0 | ch, 120, 0); // CC 120 All Sound Off
    });
  }

  function setDawStatus(el, msg) {
    if (!el) return;
    if (el.classList && el.classList.contains("info-icon-btn")) {
      el.setAttribute("title", msg);
      el.setAttribute("aria-label", msg);
    } else {
      el.textContent = msg;
    }
  }

  function refreshMidiOutList() {
    const sel = document.getElementById("midiOutSelect");
    const status = document.getElementById("dawBridgeStatus");
    if (!sel) return;

    if (isJuceHost()) {
      sel.innerHTML = `<option value="__juce__" selected>VST3 Host MIDI Out (Nativo)</option>`;
      sel.disabled = true;
      setDawStatus(status, "🎛️ Ejecutando dentro de DAW (VST3 Nativo) · Ch1 Acordes · Ch2 Melodía · Ch3 Bajo · Ch10 Batería");
      return;
    }

    const prevId = sel.value;
    sel.innerHTML = "";
    const outs = midiAccess ? Array.from(midiAccess.outputs.values()) : [];
    if (!outs.length) {
      sel.innerHTML = `<option value="">Sin salidas MIDI (usa loopMIDI / IAC)</option>`;
      selectedOutput = null;
      setDawStatus(status, "Pulsa \"Detectar puertos\" con loopMIDI (Windows) o IAC Driver (macOS) activo.");
      return;
    }

    outs.forEach((out, idx) => {
      const opt = document.createElement("option");
      opt.value = out.id;
      opt.textContent = out.name || `MIDI Out ${idx + 1}`;
      if (out.id === prevId || (!prevId && idx === 0)) opt.selected = true;
      sel.appendChild(opt);
    });
    selectedOutput = outs.find(o => o.id === sel.value) || outs[0] || null;
    if (selectedOutput) {
      setDawStatus(status, `Salida lista: ${selectedOutput.name} · Ch1 Acordes · Ch2 Melodía · Ch3 Bajo · Ch10 Batería`);
    }
  }

  async function scanMidiOutputs() {
    if (isJuceHost()) {
      refreshMidiOutList();
      showToast("Conectado a salida MIDI nativa VST3");
      return true;
    }
    if (!navigator.requestMIDIAccess) {
      showToast("Web MIDI Out requiere Chrome / Edge / Opera");
      return false;
    }
    try {
      midiAccess = await navigator.requestMIDIAccess();
      midiAccess.onstatechange = refreshMidiOutList;
      refreshMidiOutList();
      const count = midiAccess.outputs.size;
      showToast(count ? `${count} puerto(s) MIDI Out detectados` : "Sin puertos MIDI Out (abre loopMIDI)");
      return count > 0;
    } catch (_) {
      showToast("Permiso MIDI denegado");
      return false;
    }
  }

  function triggerDawTrackExport(trackFilter) {
    if (!window.StudioAudio || !StudioAudio.buildMidiFileBytes) return;
    const built = StudioAudio.buildMidiFileBytes(trackFilter);
    if (!built) {
      showToast(trackFilter === "melody" ? "No hay notas de melodía para exportar" : "Añade al menos un acorde primero");
      return;
    }
    const keyTag = (typeof CIRCLE_DATA !== "undefined" && CIRCLE_DATA[state.selectedIndex])
      ? CIRCLE_DATA[state.selectedIndex].majAng.replace("/", "-")
      : "C";
    const fileName = `compositor-${keyTag}-${trackFilter === "all" ? "4pistas" : trackFilter}.mid`;

    if (isJuceHost()) {
      try {
        window.__JUCE__.backend.emitEvent("dragMidi", {
          fileName,
          base64: uint8ToBase64(built.bytes)
        });
        showToast(`Arrastrando ${fileName} al DAW...`);
        return;
      } catch (_) {}
    }

    StudioAudio.exportMultiTrackMIDI(trackFilter);
  }

  // Hooks invocados por el wrapper C++ JUCE VST3 (Sync DAW + Estado del proyecto)
  function onHostTransport(info) {
    if (!info || typeof info !== "object") return;
    if (typeof info.bpm === "number" && info.bpm >= 40 && info.bpm <= 220) {
      const rounded = Math.round(info.bpm);
      if (rounded !== state.bpm) {
        state.bpm = rounded;
        const inp = document.getElementById("seqTempoInput");
        if (inp) inp.value = String(rounded);
      }
    }
    if (typeof info.timeSig === "string" && window.StudioAudio && StudioAudio.TIME_SIG_META && StudioAudio.TIME_SIG_META[info.timeSig]) {
      if (info.timeSig !== state.timeSignature) {
        state.timeSignature = info.timeSig;
        const tsEl = document.getElementById("timeSigSelect");
        if (tsEl) tsEl.value = info.timeSig;
        if (typeof renderSequencer === "function") renderSequencer();
      }
    }
    if (typeof info.isPlaying === "boolean") {
      if (info.isPlaying && !state.isPlaying && typeof startPlayback === "function") {
        startPlayback(null);
      } else if (!info.isPlaying && state.isPlaying && typeof stopPlayback === "function") {
        stopPlayback();
      }
    }
  }

  function getPluginStateJson() {
    try {
      return typeof serializeSong === "function" ? JSON.stringify(serializeSong()) : "{}";
    } catch (_) {
      return "{}";
    }
  }

  function setPluginStateJson(raw) {
    try {
      const data = typeof raw === "string" ? JSON.parse(raw) : raw;
      if (typeof applySerializedSong === "function" && applySerializedSong(data)) {
        if (typeof updateUI === "function") updateUI();
        return true;
      }
    } catch (_) {}
    return false;
  }

  function notifyHostStateChanged() {
    if (!isJuceHost()) return;
    try {
      window.__JUCE__.backend.emitEvent("stateChanged", { json: getPluginStateJson() });
    } catch (_) {}
  }

  function initDawBridge() {
    const outSel = document.getElementById("midiOutSelect");
    const scanBtn = document.getElementById("btnScanMidiOut");
    const enChk = document.getElementById("chkMidiOutEnabled");
    const muteChk = document.getElementById("chkMidiOutMuteInternal");

    if (isJuceHost()) {
      midiOutEnabled = true;
      if (enChk) enChk.checked = true;
      refreshMidiOutList();
      // Registrar callbacks desde JUCE C++
      try {
        window.__JUCE__.backend.addEventListener("hostTransport", onHostTransport);
        window.__JUCE__.backend.addEventListener("loadPluginState", (ev) => setPluginStateJson(ev && ev.json));
      } catch (_) {}
    }

    scanBtn?.addEventListener("click", scanMidiOutputs);
    outSel?.addEventListener("change", () => {
      if (!midiAccess) return;
      selectedOutput = Array.from(midiAccess.outputs.values()).find(o => o.id === outSel.value) || null;
      refreshMidiOutList();
    });
    enChk?.addEventListener("change", async () => {
      midiOutEnabled = enChk.checked;
      if (midiOutEnabled && !isJuceHost() && !selectedOutput) {
        await scanMidiOutputs();
      }
      if (!midiOutEnabled) allNotesOff();
      showToast(midiOutEnabled ? "🎛️ MIDI Out 4 canales activado (Ch1/2/3/10)" : "MIDI Out desactivado");
    });
    muteChk?.addEventListener("change", () => {
      muteInternalAudio = muteChk.checked;
      showToast(muteInternalAudio ? "Audio interno silenciado (sonando solo en DAW)" : "Audio interno reactivado");
    });

    document.querySelectorAll("[data-daw-track]").forEach(btn => {
      btn.addEventListener("click", () => triggerDawTrackExport(btn.dataset.dawTrack));
    });
    document.getElementById("dawExportSelect")?.addEventListener("change", (e) => {
      const track = e.target.value;
      if (!track) return;
      e.target.value = "";
      triggerDawTrackExport(track);
    });
  }

  window.StudioDawBridge = {
    initDawBridge,
    isJuceHost,
    isMidiOutActive,
    isInternalMuted,
    scheduleMidiNote,
    allNotesOff,
    scanMidiOutputs,
    triggerDawTrackExport,
    onHostTransport,
    getPluginStateJson,
    setPluginStateJson,
    notifyHostStateChanged
  };
})();

