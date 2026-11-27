// ============================================================
// STUDIO-AUDIO.JS — Bus FX Web Audio (Reverb, Chorus, Calidez),
// Humanización, Compases (4/4, 3/4, 6/8), Melodía, MIDI 2 pistas y Web MIDI
// ============================================================
(function () {
  const fxBusCache = new WeakMap();
  const impulseCache = new WeakMap();

  function createReverbImpulse(ctx, seconds = 2.1, decay = 2.6) {
    if (impulseCache.has(ctx)) return impulseCache.get(ctx);
    const rate = ctx.sampleRate;
    const len = Math.floor(rate * seconds);
    const buf = ctx.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
      }
    }
    impulseCache.set(ctx, buf);
    return buf;
  }

  function getFxBus(ctx, fxSettings) {
    let bus = fxBusCache.get(ctx);
    if (!bus) {
      const input = ctx.createGain();
      const warmth = ctx.createBiquadFilter();
      warmth.type = "lowpass";
      warmth.frequency.value = 12000;

      const dryGain = ctx.createGain();
      dryGain.gain.value = 0.92;

      // Reverb Convolver
      const convolver = ctx.createConvolver();
      convolver.buffer = createReverbImpulse(ctx);
      const revGain = ctx.createGain();
      revGain.gain.value = 0.2;

      // Chorus (Delay + LFO)
      const chorusDelay = ctx.createDelay(0.08);
      chorusDelay.delayTime.value = 0.018;
      const chorusLfo = ctx.createOscillator();
      chorusLfo.type = "sine";
      chorusLfo.frequency.value = 0.85;
      const chorusDepth = ctx.createGain();
      chorusDepth.gain.value = 0.004;
      const chorusGain = ctx.createGain();
      chorusGain.gain.value = 0.0;
      chorusLfo.connect(chorusDepth);
      chorusDepth.connect(chorusDelay.delayTime);
      try { chorusLfo.start(0); } catch (_) {}

      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -10;
      comp.knee.value = 18;
      comp.ratio.value = 4;
      comp.attack.value = 0.004;
      comp.release.value = 0.14;

      input.connect(warmth);
      warmth.connect(dryGain);
      dryGain.connect(comp);

      warmth.connect(convolver);
      convolver.connect(revGain);
      revGain.connect(comp);

      warmth.connect(chorusDelay);
      chorusDelay.connect(chorusGain);
      chorusGain.connect(comp);

      comp.connect(ctx.destination);
      bus = { input, warmth, revGain, chorusGain, comp };
      fxBusCache.set(ctx, bus);
    }

    const fx = fxSettings || (state && state.fx) || { reverb: 0.22, chorus: 0.12, humanize: 0.25 };
    bus.revGain.gain.value = Math.max(0, Math.min(0.85, fx.reverb || 0));
    bus.chorusGain.gain.value = Math.max(0, Math.min(0.55, fx.chorus || 0));
    return bus.input;
  }

  function getBeatsPerBar(timeSig) {
    if (timeSig === "3/4") return 3;
    if (timeSig === "6/8") return 3; // 6 corcheas = 3 pulsos de negra (12 semicorcheas)
    return 4;
  }

  function getBarSteps(timeSig) {
    return getBeatsPerBar(timeSig) * 4; // 16 para 4/4, 12 para 3/4 y 6/8
  }

  function humanize(time, vel, amount) {
    if (!amount || amount <= 0.01) return { time, vel };
    const tJitter = (Math.random() - 0.5) * 0.022 * amount;
    const vJitter = 1 + (Math.random() - 0.5) * 0.22 * amount;
    return {
      time: Math.max(0, time + tJitter),
      vel: Math.max(0.05, Math.min(1.15, vel * vJitter))
    };
  }

  // Sintetizador de melodía (Piano Roll)
  function triggerMelodyNote(ctx, dest, midiNote, startTime, duration, velocity = 0.85, timbre = "lead") {
    if (velocity <= 0.01) return;
    const dur = Math.max(0.07, duration);
    const freq = midiToFreq(midiNote);
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.frequency.setValueAtTime(freq, startTime);
    osc2.frequency.setValueAtTime(freq * (timbre === "bell" ? 2.0 : 1.002), startTime);

    if (timbre === "bell") {
      osc.type = "sine"; osc2.type = "triangle";
      filter.type = "lowpass"; filter.frequency.setValueAtTime(4800, startTime);
      gain.gain.setValueAtTime(0.0008, startTime);
      gain.gain.linearRampToValueAtTime(0.2 * velocity, startTime + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0008, startTime + dur + 0.18);
    } else if (timbre === "flute") {
      osc.type = "sine"; osc2.type = "sine";
      filter.type = "lowpass"; filter.frequency.setValueAtTime(2200, startTime);
      gain.gain.setValueAtTime(0.0008, startTime);
      gain.gain.linearRampToValueAtTime(0.18 * velocity, startTime + 0.045);
      gain.gain.exponentialRampToValueAtTime(0.0008, startTime + dur + 0.08);
    } else if (timbre === "piano") {
      osc.type = "triangle"; osc2.type = "sawtooth";
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(3400, startTime);
      filter.frequency.exponentialRampToValueAtTime(650, startTime + dur);
      gain.gain.setValueAtTime(0.0008, startTime);
      gain.gain.linearRampToValueAtTime(0.18 * velocity, startTime + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0008, startTime + dur);
    } else {
      osc.type = "triangle"; osc2.type = "sine";
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(2600, startTime);
      filter.frequency.exponentialRampToValueAtTime(900, startTime + dur);
      gain.gain.setValueAtTime(0.0008, startTime);
      gain.gain.linearRampToValueAtTime(0.2 * velocity, startTime + 0.016);
      gain.gain.exponentialRampToValueAtTime(0.0008, startTime + dur + 0.06);
    }

    osc.connect(filter); osc2.connect(filter);
    filter.connect(gain); gain.connect(dest);
    osc.start(startTime); osc2.start(startTime);
    osc.stop(startTime + dur + 0.25); osc2.stop(startTime + dur + 0.25);
  }

  // Nota individual para piano virtual / Web MIDI
  function playSinglePianoNote(midiNote, velocity = 0.85, duration = 0.75) {
    const ctx = getAudioCtx();
    const dest = getFxBus(ctx, state.fx);
    const soundType = document.getElementById("soundSelect").value;
    triggerSynthNotes(ctx, dest, [midiNote], ctx.currentTime, duration, velocity, soundType, 0);
  }

  // Adaptador de pasos para compás 3/4 y 6/8 + Voice Leading + Humanización + Melodía
  function scheduleEnhancedStep(ctx, rawDest, planItem, stepInChord, globalSecStep, time, beatSec, styleName, soundType, volumes, metronome, timeSig, fx, melodyTimbre, prevVoicingRef) {
    const dest = getFxBus(ctx, fx);
    const pattern = STYLE_PATTERNS[styleName] || STYLE_PATTERNS["Pop 1"];
    const barSteps = getBarSteps(timeSig);
    const barStep = stepInChord % barSteps;
    const variation = planItem.variation || 1;
    const stepSec = beatSec / 4;
    const humAmt = (fx && fx.humanize) || 0;

    let swingOffset = 0;
    if (pattern.swing && (barStep % 4 === 2)) {
      swingOffset = stepSec * pattern.swing * 2;
    }
    const baseT = time + swingOffset;

    // Metrónomo con acento de compás (4/4, 3/4, 6/8)
    if (metronome) {
      if (timeSig === "6/8" && (barStep % 2 === 0)) {
        triggerDrumHit(ctx, dest, "click", time, barStep === 0 ? 0.92 : (barStep === 6 ? 0.65 : 0.32));
      } else if (timeSig !== "6/8" && (barStep % 4 === 0)) {
        triggerDrumHit(ctx, dest, "click", time, barStep === 0 ? 0.92 : 0.45);
      }
    }

    // Voicing con inversiones / slash / voice leading
    const voiced = StudioTheory.getVoicedChord(planItem, prevVoicingRef && prevVoicingRef.lastUpper, !!state.voiceLeading);
    if (stepInChord === 0 && prevVoicingRef) {
      prevVoicingRef.lastUpper = voiced.upperNotes;
    }

    const chordVol = volumes.chords;
    const bassVol = volumes.bass;
    const drumVol = pattern.noDrums && variation === 1 ? 0 : volumes.drums;
    const melodyVol = typeof volumes.melody === "number" ? volumes.melody : 0.8;

    const upperNotes = voiced.upperNotes;
    const bassRootMidi = voiced.bassMidi;

    // 1. ACORDES
    if (chordVol > 0.01) {
      if (variation === 4) {
        if (barStep % 2 === 0) {
          const arpSeq = [0, 1, 2, upperNotes.length - 1, 2, 1];
          const nIdx = arpSeq[(barStep / 2) % arpSeq.length] % upperNotes.length;
          const h = humanize(baseT, 0.78 * chordVol, humAmt);
          triggerSynthNotes(ctx, dest, [upperNotes[nIdx]], h.time, stepSec * 2.4, h.vel, soundType, 0);
        }
      } else {
        const hit = (timeSig === "3/4")
          ? (barStep === 0 ? [0, 4, 0.9] : (barStep === 4 || barStep === 8 ? [barStep, 3, 0.68] : null))
          : (timeSig === "6/8")
            ? (barStep === 0 ? [0, 6, 0.9] : (barStep === 6 ? [6, 6, 0.78] : null))
            : pattern.chords.find(c => c[0] === barStep);

        if (hit) {
          const [, lenSteps, vel] = hit;
          const skipInVar2 = variation === 2 && barStep !== 0 && barStep !== 6 && barStep !== 8;
          if (!skipInVar2) {
            const vScale = variation === 2 ? 0.78 : (variation === 3 ? 1.08 : 1.0);
            const maxDurSteps = Math.min(lenSteps, (planItem.duration * 4) - stepInChord);
            const noteDur = Math.max(stepSec * 0.85, maxDurSteps * stepSec);
            const h = humanize(baseT, vel * vScale * chordVol, humAmt);
            const effectiveMode = pattern.chordMode;

            if (effectiveMode === "alberti") {
              const alb = [0, 2, 1, 2];
              const idx = alb[Math.floor(barStep / 2) % 4] % upperNotes.length;
              triggerSynthNotes(ctx, dest, [upperNotes[idx]], h.time, noteDur * 1.15, h.vel, soundType, 0);
            } else if (effectiveMode === "arp") {
              const idx = Math.floor(barStep / 2) % upperNotes.length;
              const notesToPlay = barStep === 0 ? upperNotes : [upperNotes[idx]];
              triggerSynthNotes(ctx, dest, notesToPlay, h.time, noteDur * 1.1, h.vel, soundType, 0.015);
            } else {
              const notesOut = variation === 3 ? [...upperNotes, upperNotes[0] + 12] : upperNotes;
              const durFactor = effectiveMode === "skank" ? 0.6 : 0.95;
              triggerSynthNotes(ctx, dest, notesOut, h.time, noteDur * durFactor, h.vel, soundType, effectiveMode === "skank" ? 0.004 : 0.01);
            }
          }
        }
      }
    }

    // 2. BAJO
    if (bassVol > 0.01) {
      const bHit = (timeSig === "3/4")
        ? (barStep === 0 ? [0, 0, 4, 0.92] : (barStep === 8 ? [8, 7, 4, 0.72] : null))
        : (timeSig === "6/8")
          ? (barStep === 0 ? [0, 0, 6, 0.92] : (barStep === 6 ? [6, 7, 6, 0.8] : null))
          : pattern.bass.find(b => b[0] === barStep);

      if (bHit) {
        const [, offset, lenSteps, vel] = bHit;
        const skipVar2 = variation === 2 && barStep !== 0 && barStep !== 6 && barStep !== 8;
        if (!skipVar2) {
          const maxDurSteps = Math.min(lenSteps, (planItem.duration * 4) - stepInChord);
          const h = humanize(baseT, vel * bassVol, humAmt);
          // Si es slash chord, mantener el bajo exacto en el tiempo fuerte
          const actualOffset = (typeof planItem.bass === "number" && barStep === 0) ? 0 : offset;
          triggerBassNote(ctx, dest, bassRootMidi + actualOffset, h.time, Math.max(stepSec, maxDurSteps * stepSec * 0.92), h.vel);
        }
      }
    }

    // 3. BATERÍA
    if (drumVol > 0.01 && pattern.drums) {
      const dScale = variation === 2 ? 0.72 : (variation === 3 ? 1.12 : 1.0);
      if (timeSig === "3/4") {
        if (barStep === 0) triggerDrumHit(ctx, dest, "kick", baseT, 0.9 * drumVol * dScale);
        if (barStep === 4 || barStep === 8) triggerDrumHit(ctx, dest, "hat", baseT, 0.62 * drumVol * dScale);
        if (barStep === 8 && variation !== 2) triggerDrumHit(ctx, dest, "rim", baseT, 0.65 * drumVol * dScale);
      } else if (timeSig === "6/8") {
        if (barStep === 0) triggerDrumHit(ctx, dest, "kick", baseT, 0.9 * drumVol * dScale);
        if (barStep === 6) triggerDrumHit(ctx, dest, "snare", baseT, 0.82 * drumVol * dScale);
        if (barStep % 2 === 0) triggerDrumHit(ctx, dest, "hat", baseT, 0.56 * drumVol * dScale);
      } else {
        const d = pattern.drums;
        const h = humanize(baseT, drumVol * dScale, humAmt * 0.6);
        if (d.kick && d.kick.includes(barStep)) triggerDrumHit(ctx, dest, "kick", h.time, 0.9 * h.vel);
        if (d.snare && d.snare.includes(barStep) && (variation !== 2 || barStep === 12 || barStep === 8)) {
          triggerDrumHit(ctx, dest, "snare", h.time, 0.85 * h.vel);
        }
        if (d.rim && d.rim.includes(barStep)) triggerDrumHit(ctx, dest, "rim", h.time, 0.75 * h.vel);
        if (d.openHat && d.openHat.includes(barStep) && variation !== 2) {
          triggerDrumHit(ctx, dest, "openHat", h.time, 0.7 * h.vel);
        } else if (d.hat && d.hat.includes(barStep)) {
          if (variation !== 2 || barStep % 4 === 0) triggerDrumHit(ctx, dest, "hat", h.time, 0.62 * h.vel);
        }
        if (d.ride && d.ride.includes(barStep)) triggerDrumHit(ctx, dest, "ride", h.time, 0.72 * h.vel);
      }
    }

    // 4. MELODÍA (Piano Roll — 2 pasos por pulso = corcheas)
    if (melodyVol > 0.01 && (globalSecStep % 2 === 0)) {
      const sec = state.sections[planItem.secIdx];
      if (sec && Array.isArray(sec.melody) && sec.melody.length) {
        const eighthStep = Math.floor(globalSecStep / 2);
        const notesAtStep = sec.melody.filter(n => n.step === eighthStep);
        notesAtStep.forEach(n => {
          const h = humanize(baseT, 0.88 * melodyVol, humAmt);
          triggerMelodyNote(ctx, dest, n.midi, h.time, stepSec * 2 * (n.len || 1) * 0.95, h.vel, melodyTimbre || "lead");
        });
      }
    }
  }

  // Exportar MIDI multipista (Pista 0: Acordes + Compás/Tempo, Pista 1: Melodía si existe)
  function exportMultiTrackMIDI() {
    const plan = buildPlaybackPlan(null);
    if (!plan.items.length) {
      showToast("Añade al menos un acorde antes de exportar a MIDI");
      return;
    }
    const ticksPerQuarter = 480;
    const tempoUs = Math.round(60000000 / state.bpm);
    const ts = state.timeSignature || "4/4";
    const tsNum = ts === "3/4" ? 3 : (ts === "6/8" ? 6 : 4);
    const tsDenPow = ts === "6/8" ? 3 : 2; // 2^2=4, 2^3=8

    // Pista 1: Acordes con voice leading / inversiones
    const chordEvents = [
      0x00, 0xFF, 0x58, 0x04, tsNum, tsDenPow, 0x18, 0x08,
      0x00, 0xFF, 0x51, 0x03, (tempoUs >> 16) & 0xFF, (tempoUs >> 8) & 0xFF, tempoUs & 0xFF
    ];
    let prevUpper = null;
    plan.items.forEach(item => {
      const voiced = StudioTheory.getVoicedChord(item, prevUpper, !!state.voiceLeading);
      prevUpper = voiced.upperNotes;
      const chordTicks = ticksPerQuarter * item.duration;
      voiced.allNotes.forEach(n => chordEvents.push(0x00, 0x90, n, 0x58));
      voiced.allNotes.forEach((n, idx) => chordEvents.push(...(idx === 0 ? toVLQ(chordTicks) : [0x00]), 0x80, n, 0x00));
    });
    chordEvents.push(0x00, 0xFF, 0x2F, 0x00);

    // Pista 2: Melodía (corcheas = 240 ticks)
    const melRaw = [];
    let secOffsetBeats = 0;
    state.sections.forEach(sec => {
      const secBeats = sec.chords.reduce((a, c) => a + c.duration, 0);
      if (!secBeats) return;
      for (let r = 0; r < sec.repeat; r++) {
        if (Array.isArray(sec.melody)) {
          sec.melody.forEach(n => {
            const startTick = Math.round((secOffsetBeats + n.step * 0.5) * ticksPerQuarter);
            const endTick = startTick + Math.round((n.len || 1) * 0.5 * ticksPerQuarter * 0.92);
            melRaw.push({ tick: startTick, type: 0x91, note: n.midi, vel: 0x62 });
            melRaw.push({ tick: endTick, type: 0x81, note: n.midi, vel: 0x00 });
          });
        }
        secOffsetBeats += secBeats;
      }
    });

    const tracks = [chordEvents];
    if (melRaw.length) {
      melRaw.sort((a, b) => a.tick - b.tick || a.type - b.type);
      const melEvents = [];
      let lastTick = 0;
      melRaw.forEach(ev => {
        const dt = Math.max(0, ev.tick - lastTick);
        melEvents.push(...toVLQ(dt), ev.type, ev.note, ev.vel);
        lastTick = ev.tick;
      });
      melEvents.push(0x00, 0xFF, 0x2F, 0x00);
      tracks.push(melEvents);
    }

    const fmt = tracks.length > 1 ? 1 : 0;
    const header = [0x4D, 0x54, 0x68, 0x64, 0x00, 0x00, 0x00, 0x06, 0x00, fmt, 0x00, tracks.length, 0x01, 0xE0];
    const bytes = [...header];
    tracks.forEach(tr => {
      const len = tr.length;
      bytes.push(0x4D, 0x54, 0x72, 0x6B, (len >> 24) & 0xFF, (len >> 16) & 0xFF, (len >> 8) & 0xFF, len & 0xFF, ...tr);
    });

    const blob = new Blob([new Uint8Array(bytes)], { type: "audio/midi" });
    triggerDownload(blob, `compositor-${CIRCLE_DATA[state.selectedIndex].majAng.replace("/", "-")}.mid`);
    showToast(tracks.length > 1 ? "MIDI multipista (Acordes + Melodía) descargado" : "Archivo MIDI descargado");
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
      const bpm = Math.max(40, Math.min(220, Math.round(60000 / avgMs)));
      state.bpm = bpm;
      const inp = document.getElementById("seqTempoInput");
      if (inp) inp.value = String(bpm);
      if (state.isPlaying) restartPlaybackSmooth();
      return bpm;
    }
    return state.bpm;
  }

  // ============================================================
  // WEB MIDI API (Teclado USB + Detector de Acordes en vivo)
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
          playSinglePianoNote(note, Math.max(0.25, vel / 127), 0.75);
        } else if (cmd === 0x80 || (cmd === 0x90 && vel === 0)) {
          activeMidiNotes.delete(note);
          if (activeMidiNotes.size === 0) lastRecordedSig = "";
        }
        const detected = StudioTheory.detectChordFromMidiNotes([...activeMidiNotes]);
        if (typeof onStateChange === "function") {
          onStateChange({ connected: true, devices: names, notes: [...activeMidiNotes], detected });
        }
        // Si modo grabación MIDI activo, insertar acorde al estabilizarse
        if (state.midiRecord && detected && activeMidiNotes.size >= 3) {
          const sig = `${detected.root}:${detected.quality}:${detected.bass}`;
          if (sig !== lastRecordedSig) {
            clearTimeout(midiRecordDebounce);
            midiRecordDebounce = setTimeout(() => {
              lastRecordedSig = sig;
              if (typeof window.StudioUI !== "undefined" && window.StudioUI.pushUndoSnapshot) {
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
    getFxBus,
    getBeatsPerBar,
    getBarSteps,
    humanize,
    triggerMelodyNote,
    playSinglePianoNote,
    scheduleEnhancedStep,
    exportMultiTrackMIDI,
    handleTapTempo,
    connectWebMidi
  };
})();

