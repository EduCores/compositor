// ============================================================
// STUDIO-COMPOSE.JS — Herramientas Avanzadas de Composición:
// 1. Plantillas de estructura completa de canción (1 clic)
// 2. Modulación por sección con acorde pivote V7 automático
// 3. Curva visual SVG de tensión armónica
// 4. Grabación de melodía en vivo (1-2-3-4) + Micrófono Pitch (YIN)
// 5. Reharmonizer inverso (Melodía -> 3 armonizaciones)
// 6. Editor de batería de 16 pasos por sección
// 7. Contador de sílabas y rima en español (ChordPro)
// 8. Partitura vectorial SVG + Exportar MusicXML (.musicxml)
// 9. Exportar 4 Stems WAV separados (Acordes, Bajo, Batería, Melodía)
// ============================================================
(function () {
  // ============================================================
  // 1. PLANTILLAS DE ESTRUCTURA COMPLETA DE CANCIÓN
  // ============================================================
  function applySongStructure(templateId) {
    if (window.StudioUI) window.StudioUI.pushUndoSnapshot();
    const diatonic = window.StudioTheory ? window.StudioTheory.getModeDiatonicChords() : getDiatonicChords();
    const tonic = StudioTheory.getActiveTonicRoot();
    const d = (idx, qOverride = null, dur = 4, bass = null) => {
      const base = diatonic[idx] || diatonic[0];
      return { root: base.root, quality: qOverride || base.quality, duration: dur, inversion: 0, bass };
    };
    const mkSec = (title, repeat, variation, dynamics, mute, pedalTone, chords) => ({
      id: `sec-${nextSectionUid++}`,
      title,
      repeat,
      variation,
      dynamics,
      mute: { chords: false, bass: false, drums: false, melody: false, ...mute },
      pedalTone: typeof pedalTone === "number" ? pedalTone : null,
      modulatePivot: true,
      drumFill: true,
      customDrums: null,
      harmonyInterval: 0,
      lyrics: "",
      melody: [],
      chords
    });

    if (templateId === "pop_full") {
      state.sections = [
        mkSec("Intro", 1, 2, "p", { drums: true }, tonic, [d(0, "add9"), d(5, "m7"), d(3, "add9"), d(4)]),
        mkSec("Verso", 1, 2, "mf", {}, null, [d(0), d(4), d(5), d(3)]),
        mkSec("Pre-estribillo", 1, 1, "mf", {}, null, [d(1, "m7"), d(3), d(5), d(4, "7")]),
        mkSec("Estribillo", 2, 3, "f", {}, null, [d(0), d(4), d(5), d(3)]),
        mkSec("Puente", 1, 2, "p", { drums: true }, null, [
          d(3, "maj7"),
          { root: mod12(tonic + 5), quality: "min", duration: 4, inversion: 0, bass: null }, // préstamo iv
          d(0, "add9"),
          { root: mod12(tonic + 2 + 7), quality: "7", duration: 4, inversion: 0, bass: null } // V7 del estribillo modulado +2st
        ]),
        mkSec("Estribillo Final (+2st)", 1, 3, "ff", {}, null, [d(0), d(4), d(5), d(3)].map(c => ({ ...c, root: mod12(c.root + 2) }))),
        mkSec("Cierre", 1, 2, "p", { drums: true }, mod12(tonic + 2), [d(3), d(0, "maj9")].map(c => ({ ...c, root: mod12(c.root + 2) })))
      ];
    } else if (templateId === "ballad") {
      state.sections = [
        mkSec("Intro", 1, 2, "pp", { drums: true, bass: true }, tonic, [d(0, "maj9"), d(3, "maj7")]),
        mkSec("Verso", 1, 2, "p", { drums: true }, null, [d(0, "add9"), d(2, "m7"), d(5, "m9"), d(3, "maj7")]),
        mkSec("Estribillo", 2, 1, "f", {}, null, [d(3, "maj7"), d(4), d(2, "m7"), d(5, "m7")]),
        mkSec("Puente", 1, 3, "mf", {}, null, [
          { root: mod12(tonic + 8), quality: "maj7", duration: 4, inversion: 0, bass: null },
          { root: mod12(tonic + 10), quality: "add9", duration: 4, inversion: 0, bass: null },
          d(0, "add9"),
          d(4, "sus4")
        ]),
        mkSec("Cierre", 1, 2, "pp", { drums: true }, tonic, [d(3, "maj7"), d(0, "maj9")])
      ];
    } else if (templateId === "rock") {
      state.sections = [
        mkSec("Intro", 1, 1, "mf", {}, tonic, [d(0), d(0), { root: mod12(tonic + 10), quality: "maj", duration: 4, inversion: 0, bass: null }, d(3)]),
        mkSec("Verso", 1, 2, "mf", {}, null, [d(0), d(5), d(3), d(4)]),
        mkSec("Estribillo", 2, 3, "f", {}, null, [d(3), d(4), d(0), d(5)]),
        mkSec("Solo", 1, 3, "ff", {}, null, [d(5), d(3), d(0), d(4)]),
        mkSec("Cierre", 1, 1, "f", {}, null, [d(3), d(4), d(0)])
      ];
    } else if (templateId === "jazz_aaba") {
      state.sections = [
        mkSec("Sección A1", 1, 1, "mf", {}, null, [d(0, "maj9"), d(5, "m9"), d(1, "m9"), d(4, "9")]),
        mkSec("Sección A2", 1, 1, "mf", {}, null, [d(2, "m7"), { root: mod12(tonic + 9), quality: "7b9", duration: 4, inversion: 0, bass: null }, d(1, "m9"), d(4, "13")]),
        mkSec("Puente B (Mod. IV)", 1, 2, "f", {}, null, [
          { root: mod12(tonic + 7), quality: "m9", duration: 4, inversion: 0, bass: null },
          { root: mod12(tonic), quality: "9", duration: 4, inversion: 0, bass: null },
          { root: mod12(tonic + 5), quality: "maj9", duration: 4, inversion: 0, bass: null },
          { root: mod12(tonic + 7), quality: "7b9", duration: 4, inversion: 0, bass: null }
        ]),
        mkSec("Sección A3 (Final)", 1, 1, "mf", {}, null, [d(0, "maj9"), d(1, "m9"), d(4, "9"), d(0, "maj9")])
      ];
    }

    state.selectedSectionIdx = 0;
    state.selectedChordIdx = 0;
    if (state.isPlaying) {
      state.playingOnlySection = null;
      syncLivePlaybackPlan();
    }
    renderSequencer();
    renderAllCompose();
    showToast("Estructura completa de canción generada");
  }

  // ============================================================
  // 2. MODULACIÓN DE SECCIÓN + ACORDE PIVOTE V7 AUTOMÁTICO
  // ============================================================
  function modulateActiveSection(semitones, insertPivot = true) {
    ensureSelectionValid();
    const secIdx = state.selectedSectionIdx;
    const sec = state.sections[secIdx];
    if (!sec || !semitones) return;
    if (window.StudioUI) window.StudioUI.pushUndoSnapshot();

    sec.chords.forEach(ch => {
      ch.root = mod12(ch.root + semitones);
      if (typeof ch.bass === "number") ch.bass = mod12(ch.bass + semitones);
    });
    if (typeof sec.pedalTone === "number") sec.pedalTone = mod12(sec.pedalTone + semitones);
    if (typeof sec.tonicRoot === "number") sec.tonicRoot = mod12(sec.tonicRoot + semitones);
    if (Array.isArray(sec.melody)) {
      sec.melody.forEach(n => { n.midi = Math.max(48, Math.min(84, n.midi + semitones)); });
    }

    // Insertar dominante puente V7 al final de la sección anterior para una modulación suave
    if (insertPivot && secIdx > 0 && sec.chords.length) {
      const prevSec = state.sections[secIdx - 1];
      const newTonic = sec.chords[0].root;
      const pivotDomRoot = mod12(newTonic + 7);
      if (prevSec && prevSec.chords.length) {
        const lastPrev = prevSec.chords[prevSec.chords.length - 1];
        if (lastPrev.duration >= 4) {
          lastPrev.duration = 2;
          prevSec.chords.push({ root: pivotDomRoot, quality: "7", duration: 2, inversion: 0, bass: null });
        } else {
          prevSec.chords.push({ root: pivotDomRoot, quality: "7", duration: 2, inversion: 0, bass: null });
        }
      }
    }

    renderSequencer();
    renderAllCompose();
    if (state.isPlaying) syncLivePlaybackPlan();
    showToast(`Sección modulada ${semitones > 0 ? "+" : ""}${semitones}st${insertPivot && secIdx > 0 ? " con acorde puente V7" : ""}`);
  }

  // ============================================================
  // 3. CURVA VISUAL SVG DE TENSIÓN ARMÓNICA
  // ============================================================
  function renderTensionCurve() {
    const host = document.getElementById("tensionCurveHost");
    if (!host) return;
    const points = [];
    state.sections.forEach((sec, secIdx) => {
      sec.chords.forEach((ch, chordIdx) => {
        points.push({
          secIdx,
          chordIdx,
          secTitle: sec.title || `S${secIdx + 1}`,
          label: StudioTheory.formatFullChordParts(ch).fullText,
          tension: StudioTheory.getChordTension(ch)
        });
      });
    });
    if (!points.length) {
      host.innerHTML = `<div style="color:var(--muted); font-size:0.8rem; padding:12px;">Añade acordes para ver la curva de tensión armónica.</div>`;
      return;
    }

    const w = Math.max(540, points.length * 64);
    const h = 132;
    const padL = 32, padR = 24, padT = 22, padB = 28;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;
    const stepX = points.length > 1 ? plotW / (points.length - 1) : plotW / 2;

    const coords = points.map((p, i) => ({
      ...p,
      x: points.length > 1 ? padL + i * stepX : padL + plotW / 2,
      y: padT + plotH * (1 - p.tension / 100)
    }));

    let pathD = "";
    coords.forEach((pt, i) => {
      if (i === 0) pathD += `M ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`;
      else {
        const prev = coords[i - 1];
        const cx = ((prev.x + pt.x) / 2).toFixed(1);
        pathD += ` C ${cx} ${prev.y.toFixed(1)}, ${cx} ${pt.y.toFixed(1)}, ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`;
      }
    });
    const areaD = `${pathD} L ${coords[coords.length - 1].x.toFixed(1)} ${padT + plotH} L ${coords[0].x.toFixed(1)} ${padT + plotH} Z`;

    let svg = `<svg class="tension-svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="tensFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#f59e0b" stop-opacity="0.35"/>
          <stop offset="55%" stop-color="#a78bfa" stop-opacity="0.18"/>
          <stop offset="100%" stop-color="#38bdf8" stop-opacity="0.04"/>
        </linearGradient>
      </defs>`;

    // Guías horizontales (Clímax / Movimiento / Reposo)
    [[20, "Reposo", "#38bdf8"], [55, "Mov.", "#a78bfa"], [88, "Tensión", "#f59e0b"]].forEach(([val, txt, col]) => {
      const y = padT + plotH * (1 - val / 100);
      svg += `<line x1="${padL}" y1="${y}" x2="${w - padR}" y2="${y}" stroke="${col}" stroke-opacity="0.22" stroke-dasharray="4 4"/>`;
      svg += `<text x="4" y="${y + 3}" fill="${col}" font-size="8.5" font-weight="700" opacity="0.85">${txt}</text>`;
    });

    // Separadores de sección
    let prevSec = -1;
    coords.forEach((pt) => {
      if (pt.secIdx !== prevSec) {
        if (prevSec !== -1) {
          svg += `<line x1="${(pt.x - stepX / 2).toFixed(1)}" y1="${padT - 8}" x2="${(pt.x - stepX / 2).toFixed(1)}" y2="${padT + plotH}" stroke="#475569" stroke-width="1.2"/>`;
        }
        svg += `<text x="${pt.x.toFixed(1)}" y="12" fill="#94a3b8" font-size="9.5" font-weight="700">${pt.secTitle}</text>`;
        prevSec = pt.secIdx;
      }
    });

    svg += `<path d="${areaD}" fill="url(#tensFill)"/>`;
    svg += `<path d="${pathD}" fill="none" stroke="#38bdf8" stroke-width="2.4" stroke-linecap="round"/>`;

    coords.forEach((pt) => {
      const isSel = pt.secIdx === state.selectedSectionIdx && pt.chordIdx === state.selectedChordIdx;
      const dotCol = pt.tension >= 75 ? "#f59e0b" : (pt.tension >= 45 ? "#a78bfa" : "#38bdf8");
      svg += `<g class="tension-pt" data-s="${pt.secIdx}" data-c="${pt.chordIdx}" style="cursor:pointer;">
        <circle cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="${isSel ? 6.5 : 4.5}" fill="${dotCol}" stroke="#0f172a" stroke-width="2"/>
        <text x="${pt.x.toFixed(1)}" y="${h - 8}" text-anchor="middle" fill="${isSel ? "#f8fafc" : "#cbd5e1"}" font-size="10" font-weight="${isSel ? "800" : "600"}">${pt.label}</text>
      </g>`;
    });
    svg += `</svg>`;
    host.innerHTML = svg;

    host.querySelectorAll(".tension-pt").forEach(g => {
      g.addEventListener("click", () => {
        state.selectedSectionIdx = parseInt(g.dataset.s, 10);
        state.selectedChordIdx = parseInt(g.dataset.c, 10);
        const ch = state.sections[state.selectedSectionIdx]?.chords[state.selectedChordIdx];
        if (ch) playChordSound(ch.root, ch.quality, 0.85, ch.bass, ch.inversion);
        renderSequencer();
        renderAllCompose();
      });
    });
  }

  // ============================================================
  // 4. GRABACIÓN DE MELODÍA EN VIVO (CUENTA ATRÁS 1-2-3-4)
  // ============================================================
  let liveRecActive = false;
  let liveRecStartTime = 0;
  let liveRecTimer = null;

  function updateRecButtonUI(label) {
    const btn = document.getElementById("btnLiveRecMelody");
    if (!btn) return;
    btn.classList.toggle("danger", liveRecActive);
    btn.classList.toggle("primary", !liveRecActive);
    btn.textContent = label || (liveRecActive ? "⏹ Detener grabación" : "⏺ Grabar (1-2-3-4)");
  }

  function stopLiveMelodyRec() {
    liveRecActive = false;
    clearTimeout(liveRecTimer);
    liveRecTimer = null;
    updateRecButtonUI();
  }

  function toggleLiveMelodyRec() {
    if (liveRecActive) {
      stopLiveMelodyRec();
      stopPlayback();
      showToast("Grabación de melodía finalizada");
      return;
    }
    ensureSelectionValid();
    const secIdx = state.selectedSectionIdx;
    const sec = state.sections[secIdx];
    if (!sec || !sec.chords.length) {
      showToast("Añade acordes antes de grabar melodía");
      return;
    }
    stopPlayback();
    if (window.StudioUI) window.StudioUI.pushUndoSnapshot();
    liveRecActive = true;

    const ctx = getAudioCtx();
    const mixer = StudioAudio.getMixer(ctx, state.fx);
    const tsMeta = StudioAudio.getTimeSigMeta(state.timeSignature || "4/4");
    const beatSec = 60 / state.bpm;
    const pulseSec = (beatSec / 4) * tsMeta.pulseStep;
    const countClicks = Math.max(2, Math.round(tsMeta.barSteps / tsMeta.pulseStep));
    const t0 = ctx.currentTime + 0.08;

    // Cuenta atrás audible y visual adaptada al compás activo
    for (let b = 0; b < countClicks; b++) {
      StudioAudio.playDrumHybrid(ctx, mixer.drumsIn, "click", t0 + b * pulseSec, b === 0 ? 0.95 : 0.6);
      setTimeout(() => {
        if (liveRecActive) updateRecButtonUI(`⏱ Cuenta atrás: ${b + 1}...`);
      }, Math.round(b * pulseSec * 1000));
    }

    liveRecTimer = setTimeout(() => {
      if (!liveRecActive) return;
      updateRecButtonUI("⏺ Grabando... (toca piano/PC/MIDI)");
      liveRecStartTime = ctx.currentTime + 0.06;
      startPlayback(secIdx);
    }, Math.round(countClicks * pulseSec * 1000));
  }

  function captureLiveNote(midiNote) {
    if (!liveRecActive) return;
    const ctx = getAudioCtx();
    const sec = state.sections[state.selectedSectionIdx];
    if (!sec || !sec.chords.length) return;
    if (!Array.isArray(sec.melody)) sec.melody = [];

    const totalEighths = Math.max(8, sec.chords.reduce((a, c) => a + c.duration, 0) * 2);
    const beatSec = 60 / state.bpm;
    const elapsedBeats = Math.max(0, (ctx.currentTime - liveRecStartTime) / beatSec);
    const quantizedStep = Math.round(elapsedBeats * 2) % totalEighths;
    const clampedMidi = Math.max(57, Math.min(81, midiNote));
    const drawLen = Math.min(state.melodyNoteLen || 2, totalEighths - quantizedStep);

    sec.melody = sec.melody.filter(n => n.step !== quantizedStep);
    sec.melody.push({ step: quantizedStep, midi: clampedMidi, len: Math.max(1, drawLen), vel: 0.92 });
    if (window.StudioUI) window.StudioUI.renderAllStudio();
  }

  // ============================================================
  // 5. MICRÓFONO: TARAREAR / CANTAR MELODÍA (PITCH DETECTION YIN)
  // ============================================================
  let micActive = false;
  let micStream = null;
  let micAnalyser = null;
  let micRaf = null;
  let micBuf = null;
  let lastMicMidi = null;
  let micHoldFrames = 0;
  let micFreeCursor = 0;

  function detectPitchHz(buf, sampleRate) {
    const size = buf.length;
    let rms = 0;
    for (let i = 0; i < size; i++) rms += buf[i] * buf[i];
    rms = Math.sqrt(rms / size);
    if (rms < 0.022) return -1;

    const minLag = Math.floor(sampleRate / 950);
    const maxLag = Math.floor(sampleRate / 110);
    let bestLag = -1;
    let bestCorr = 0;

    for (let lag = minLag; lag < Math.min(maxLag, size / 2); lag++) {
      let sum = 0, norm1 = 0, norm2 = 0;
      for (let i = 0; i < size / 2; i++) {
        sum += buf[i] * buf[i + lag];
        norm1 += buf[i] * buf[i];
        norm2 += buf[i + lag] * buf[i + lag];
      }
      const denom = Math.sqrt(norm1 * norm2);
      const corr = denom > 0 ? sum / denom : 0;
      if (corr > bestCorr) {
        bestCorr = corr;
        bestLag = lag;
      }
    }
    return bestCorr > 0.72 && bestLag > 0 ? sampleRate / bestLag : -1;
  }

  function snapMidiToActiveScale(rawMidi) {
    const scalePcs = StudioTheory.getActiveScalePitchClasses();
    let best = Math.round(rawMidi);
    if (!scalePcs.includes(mod12(best))) {
      for (let d = 1; d <= 2; d++) {
        if (scalePcs.includes(mod12(best + d))) { best += d; break; }
        if (scalePcs.includes(mod12(best - d))) { best -= d; break; }
      }
    }
    while (best < 57) best += 12;
    while (best > 81) best -= 12;
    return best;
  }

  function stopMicCapture() {
    micActive = false;
    cancelAnimationFrame(micRaf);
    micRaf = null;
    if (micStream) {
      micStream.getTracks().forEach(t => t.stop());
      micStream = null;
    }
    const btn = document.getElementById("btnMicMelody");
    if (btn) { btn.classList.remove("danger"); btn.textContent = "🎤 Tararear (Mic)"; }
    const out = document.getElementById("micPitchReadout");
    if (out) out.textContent = "";
  }

  async function toggleMicPitchCapture() {
    if (micActive) {
      stopMicCapture();
      showToast("Micrófono detenido");
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showToast("Tu navegador no permite micrófono en este contexto (usa HTTPS o localhost)");
      return;
    }
    try {
      const ctx = getAudioCtx();
      micStream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      const src = ctx.createMediaStreamSource(micStream);
      micAnalyser = ctx.createAnalyser();
      micAnalyser.fftSize = 2048;
      src.connect(micAnalyser);
      micBuf = new Float32Array(micAnalyser.fftSize);
      micActive = true;
      micFreeCursor = 0;
      lastMicMidi = null;
      micHoldFrames = 0;

      const btn = document.getElementById("btnMicMelody");
      if (btn) { btn.classList.add("danger"); btn.textContent = "⏹ Detener Mic"; }
      showToast("Tararea o canta una melodía; se ajustará a la escala activa");

      const loop = () => {
        if (!micActive) return;
        micAnalyser.getFloatTimeDomainData(micBuf);
        const hz = detectPitchHz(micBuf, ctx.sampleRate);
        const out = document.getElementById("micPitchReadout");

        if (hz > 0) {
          const rawMidi = 69 + 12 * Math.log2(hz / 440);
          const snapped = snapMidiToActiveScale(rawMidi);
          const oct = Math.floor(snapped / 12) - 1;
          if (out) out.textContent = `🎤 ${getNoteLabel(snapped)}${oct} (${Math.round(hz)} Hz)`;

          if (snapped === lastMicMidi) {
            micHoldFrames++;
            if (micHoldFrames === 8) {
              // Nota estable (~130ms): capturar en Piano Roll
              const sec = state.sections[state.selectedSectionIdx];
              if (sec && sec.chords.length) {
                if (!Array.isArray(sec.melody)) sec.melody = [];
                const totalEighths = Math.max(8, sec.chords.reduce((a, c) => a + c.duration, 0) * 2);
                const step = liveRecActive
                  ? (Math.round(Math.max(0, (ctx.currentTime - liveRecStartTime) / (60 / state.bpm)) * 2) % totalEighths)
                  : (micFreeCursor % totalEighths);
                const len = Math.min(state.melodyNoteLen || 2, totalEighths - step);
                sec.melody = sec.melody.filter(n => n.step !== step);
                sec.melody.push({ step, midi: snapped, len: Math.max(1, len), vel: 0.88 });
                if (!liveRecActive) micFreeCursor += Math.max(1, len);
                if (window.StudioUI) window.StudioUI.renderAllStudio();
              }
            }
          } else {
            lastMicMidi = snapped;
            micHoldFrames = 1;
          }
        } else {
          lastMicMidi = null;
          micHoldFrames = 0;
          if (out) out.textContent = "🎤 Escuchando...";
        }
        micRaf = requestAnimationFrame(loop);
      };
      micRaf = requestAnimationFrame(loop);
    } catch (err) {
      showToast("No se pudo acceder al micrófono");
      stopMicCapture();
    }
  }

  // ============================================================
  // 6. REHARMONIZER (MELODÍA -> 3 ARMONIZACIONES)
  // ============================================================
  function renderReharmonizerOptions() {
    const host = document.getElementById("reharmonizerPanel");
    if (!host) return;
    ensureSelectionValid();
    const sec = state.sections[state.selectedSectionIdx];
    if (!sec || !Array.isArray(sec.melody) || !sec.melody.length) {
      host.innerHTML = `<div style="font-size:0.8rem; color:var(--muted);">Dibuja, graba o genera una melodía primero para proponer armonizaciones.</div>`;
      host.classList.add("open");
      return;
    }
    const totalBeats = sec.chords.reduce((a, c) => a + c.duration, 0) || 16;
    const options = StudioTheory.reharmonizeMelody(sec.melody, totalBeats);
    host.innerHTML = "";
    host.classList.add("open");

    options.forEach(opt => {
      const card = document.createElement("div");
      card.className = "reharm-card";
      const chordNames = opt.chords.map(c => StudioTheory.formatFullChordParts(c).fullText).join(" → ");
      card.innerHTML = `
        <div>
          <strong>${opt.name}</strong>
          <small>${chordNames}</small>
        </div>
        <button type="button" class="chip-btn primary">Aplicar</button>
      `;
      card.querySelector("button").addEventListener("click", () => {
        if (window.StudioUI) window.StudioUI.pushUndoSnapshot();
        sec.chords = opt.chords.map(c => ({ ...c }));
        state.selectedChordIdx = 0;
        renderSequencer();
        renderAllCompose();
        if (state.isPlaying) syncLivePlaybackPlan();
        showToast(`Armonización "${opt.name}" aplicada`);
      });
      host.appendChild(card);
    });
  }

  // ============================================================
  // 7. EDITOR DE BATERÍA (9 PIEZAS, ESTILOS Y VISOR/EDITOR 3D)
  // ============================================================
  const DRUM_KIT_VOICES = [
    { key: "crash",   label: "Crash",    hex: "#f472b6", rgb: [244, 114, 182], r: 0.98, y:  0.58, apexY:  0.40 },
    { key: "ride",    label: "Ride",     hex: "#34d399", rgb: [52, 211, 153],  r: 0.90, y:  0.43, apexY:  0.26 },
    { key: "openHat", label: "Open Hat", hex: "#2dd4bf", rgb: [45, 212, 191],  r: 0.83, y:  0.29, apexY:  0.12 },
    { key: "hat",     label: "Hi-Hat",   hex: "#a78bfa", rgb: [167, 139, 250], r: 0.76, y:  0.14, apexY: -0.02 },
    { key: "clap",    label: "Clap",     hex: "#fb7185", rgb: [251, 113, 133], r: 0.69, y:  0.00, apexY: -0.15 },
    { key: "rim",     label: "Rimshot",  hex: "#fb923c", rgb: [251, 146, 60],  r: 0.62, y: -0.14, apexY: -0.29 },
    { key: "tom",     label: "Tom",      hex: "#60a5fa", rgb: [96, 165, 250],  r: 0.55, y: -0.29, apexY: -0.44 },
    { key: "snare",   label: "Caja",     hex: "#fbbf24", rgb: [251, 191, 36],  r: 0.48, y: -0.44, apexY: -0.58 },
    { key: "kick",    label: "Bombo",    hex: "#38e8ff", rgb: [56, 232, 255],  r: 0.40, y: -0.59, apexY: -0.75 }
  ];

  const DRUM_STYLE_PRESETS = {
    pop:       { label: "Pop Moderno",        kick: [0, 6, 8, 10], snare: [4, 12], hat: [0, 2, 4, 6, 8, 10, 12, 14], openHat: [14], clap: [12], crash: [0] },
    rock:      { label: "Rock Clásico",       kick: [0, 3, 8, 10], snare: [4, 12], hat: [0, 2, 4, 6, 8, 10, 12, 14], openHat: [14], tom: [15], crash: [0] },
    funk:      { label: "Funk Sincopado",     kick: [0, 3, 6, 10, 14], snare: [4, 7, 9, 12, 15], rim: [2, 11], clap: [4, 12], hat: [0, 1, 2, 4, 5, 6, 8, 9, 10, 12, 13, 14], openHat: [6, 14] },
    reggaeton: { label: "Reggaetón / Dembow", kick: [0, 4, 8, 12], snare: [3, 6, 11, 14], rim: [3, 11], clap: [6, 14], hat: [0, 2, 4, 6, 8, 10, 12, 14] },
    trap:      { label: "Trap / Hip-Hop",     kick: [0, 6, 10, 13], snare: [8], clap: [8], rim: [3, 14], hat: [0, 2, 4, 5, 6, 7, 8, 10, 11, 12, 14, 15], openHat: [12] },
    house:     { label: "House / Club",       kick: [0, 4, 8, 12], clap: [4, 12], hat: [0, 4, 8, 12], openHat: [2, 6, 10, 14], ride: [2, 6, 10, 14] },
    disco:     { label: "Disco / Nu-Disco",   kick: [0, 4, 8, 12], snare: [4, 12], clap: [4, 12], hat: [0, 2, 4, 6, 8, 10, 12, 14], openHat: [2, 6, 10, 14] },
    rnb:       { label: "R&B / Neo-Soul",     kick: [0, 7, 10], snare: [4, 12], rim: [2, 9, 15], hat: [0, 2, 4, 6, 8, 10, 12, 14], openHat: [14] },
    jazz:      { label: "Jazz Swing",         kick: [0, 10], snare: [4, 12], rim: [7], ride: [0, 4, 7, 8, 12, 15], hat: [4, 12] },
    bossa:     { label: "Bossa Nova",         kick: [0, 3, 8, 11], rim: [0, 3, 6, 10, 12], hat: [0, 2, 4, 6, 8, 10, 12, 14], ride: [0, 4, 8, 12] },
    afrobeat:  { label: "Afrobeat / Cumbia",  kick: [0, 6, 8, 14], rim: [2, 5, 10, 13], snare: [4, 12], tom: [7, 15], hat: [0, 2, 4, 6, 8, 10, 12, 14] },
    dnb:       { label: "Drum & Bass",        kick: [0, 10], snare: [4, 12], rim: [7, 14], hat: [0, 2, 4, 6, 8, 10, 12, 14], crash: [0] },
    lofi:      { label: "Lo-Fi Chill",        kick: [0, 5, 10], snare: [4, 12], rim: [7, 15], clap: [12], hat: [0, 2, 4, 6, 8, 10, 12, 14] },
    metal:     { label: "Metal Doble Bombo",  kick: [0, 1, 2, 3, 4, 6, 8, 9, 10, 11, 12, 14], snare: [4, 12], tom: [13, 15], crash: [0, 8], ride: [0, 2, 4, 6, 8, 10, 12, 14] }
  };

  let drumViewMode = "3d";
  let drumSelectedVoice = "kick";
  let drumPreviewTimer = null;
  let drumPreviewStep = -1;
  let drum3dCanvas = null;
  let drum3dCtx = null;
  let drum3dRafId = null;
  let drum3dInViewport = true;
  let drum3dLastIdleTs = 0;
  let drum3dRotX = 0.56;
  let drum3dRotY = -0.34;
  let drum3dVelX = 0;
  let drum3dVelY = 0;
  let drum3dDragging = false;
  let drum3dMoved = false;
  let drum3dDownX = 0;
  let drum3dDownY = 0;
  let drum3dLastX = 0;
  let drum3dLastY = 0;
  let drum3dHoverNode = null;
  let drum3dHitNodes = [];
  let drumVoiceRot = {};
  let drum3dAutoSpin = true;

  function computeDrumEuclidean(k, n, rot = 0) {
    if (window.StudioLab && typeof window.StudioLab.euclideanRhythm === "function") {
      return window.StudioLab.euclideanRhythm(k, n, rot);
    }
    if (k <= 0 || n <= 0) return [];
    if (k >= n) return Array.from({ length: n }, (_, i) => i);
    const out = [];
    for (let i = 0; i < n; i++) {
      if (Math.floor(((i + 1) * k) / n) > Math.floor((i * k) / n)) out.push(i);
    }
    const r = ((rot % n) + n) % n;
    return out.map(s => (s + r) % n).sort((a, b) => a - b);
  }

  function syncRangeFaderPct(el) {
    if (!el) return;
    const min = parseFloat(el.min || "0");
    const max = parseFloat(el.max || "16");
    const val = parseFloat(el.value || "0");
    const pct = max > min ? ((val - min) / (max - min)) * 100 : 0;
    el.style.setProperty("--fader-pct", `${Math.max(0, Math.min(100, pct)).toFixed(1)}%`);
  }

  function syncDrum2dPadsOnly() {
    ensureSelectionValid();
    const sec = state.sections[state.selectedSectionIdx];
    const grid = document.getElementById("drumGridHost");
    if (!sec || !grid) return;
    const cur = getEffectiveDrumsForSection(sec);
    grid.querySelectorAll(".drum-pad").forEach(pad => {
      const v = pad.dataset.voice;
      const st = parseInt(pad.dataset.step, 10);
      pad.classList.toggle("on", (cur[v] || []).includes(st));
    });
  }

  function emptyDrumsMap() {
    const map = {};
    DRUM_KIT_VOICES.forEach(v => { map[v.key] = []; });
    return map;
  }

  function getEffectiveDrumsForSection(sec) {
    const out = emptyDrumsMap();
    if (sec.customDrums) {
      DRUM_KIT_VOICES.forEach(v => {
        out[v.key] = Array.isArray(sec.customDrums[v.key]) ? [...sec.customDrums[v.key]] : [];
      });
      return out;
    }
    const patObj = STYLE_PATTERNS[state.style] || STYLE_PATTERNS["Pop 1"];
    const pat = StudioAudio.getMeterDrumPattern(state.timeSignature || "4/4", patObj);
    DRUM_KIT_VOICES.forEach(v => {
      out[v.key] = Array.isArray(pat[v.key]) ? [...pat[v.key]] : [];
    });
    return out;
  }

  function applyDrumStylePreset(styleKey) {
    ensureSelectionValid();
    const sec = state.sections[state.selectedSectionIdx];
    if (!sec) return;
    if (window.StudioUI) window.StudioUI.pushUndoSnapshot();
    drumVoiceRot = {};
    if (!styleKey || !DRUM_STYLE_PRESETS[styleKey]) {
      sec.customDrums = null;
      delete sec.drumStyleKey;
      drumVoiceRot = {};
      renderDrumEditor();
      renderSheetMusic();
      showToast("Batería sincronizada con el estilo de la canción");
      return;
    }
    const preset = DRUM_STYLE_PRESETS[styleKey];
    const tsMeta = StudioAudio.getTimeSigMeta(state.timeSignature || "4/4");
    const steps = tsMeta.barSteps;
    const next = emptyDrumsMap();
    DRUM_KIT_VOICES.forEach(v => {
      const srcArr = Array.isArray(preset[v.key]) ? preset[v.key] : [];
      next[v.key] = srcArr.filter(s => s >= 0 && s < steps);
    });
    sec.customDrums = next;
    sec.drumStyleKey = styleKey;
    renderDrumEditor();
    renderSheetMusic();
    showToast(`🥁 Estilo de batería: ${preset.label}`);
  }

  function toggleDrumStepHit(voiceKey, stepIdx, playSound = true) {
    ensureSelectionValid();
    const sec = state.sections[state.selectedSectionIdx];
    if (!sec) return;
    if (window.StudioUI) window.StudioUI.pushUndoSnapshot();
    if (!sec.customDrums) sec.customDrums = getEffectiveDrumsForSection(sec);
    const arr = sec.customDrums[voiceKey] || (sec.customDrums[voiceKey] = []);
    const idx = arr.indexOf(stepIdx);
    let added = false;
    if (idx >= 0) {
      arr.splice(idx, 1);
    } else {
      arr.push(stepIdx);
      arr.sort((a, b) => a - b);
      added = true;
      if (playSound) {
        const ctx = getAudioCtx();
        const mixer = StudioAudio.getMixer(ctx, state.fx);
        StudioAudio.playDrumHybrid(ctx, mixer.drumsIn, voiceKey, ctx.currentTime, 0.88);
      }
    }
    renderDrumEditor();
    if (typeof scheduleSheetRefresh === "function") scheduleSheetRefresh();
    return added;
  }

  function highlightDrumPreviewStep(stepIdx) {
    drumPreviewStep = stepIdx;
    const grid = document.getElementById("drumGridHost");
    if (grid) {
      grid.querySelectorAll(".drum-pad.is-playing").forEach(el => el.classList.remove("is-playing"));
      if (stepIdx >= 0) {
        grid.querySelectorAll(`.drum-pad[data-step="${stepIdx}"]`).forEach(el => el.classList.add("is-playing"));
      }
    }
    if (drumViewMode === "2d") renderDrum2dRadial();
  }

  function syncDrumPreviewButtons(playing) {
    ["btnDrumPreview", "btnDrum3dPreview"].forEach(id => {
      const btn = document.getElementById(id);
      if (btn) {
        btn.classList.toggle("active", playing);
        btn.textContent = playing ? "⏹ Detener" : "▶ Probar";
      }
    });
  }

  function stopDrumPreview() {
    if (drumPreviewTimer) {
      clearInterval(drumPreviewTimer);
      drumPreviewTimer = null;
    }
    highlightDrumPreviewStep(-1);
    syncDrumPreviewButtons(false);
  }

  function toggleDrumPreview() {
    if (drumPreviewTimer) {
      stopDrumPreview();
      return;
    }
    ensureSelectionValid();
    const ctx = getAudioCtx();
    const mixer = StudioAudio.getMixer(ctx, state.fx);
    const tsMeta = StudioAudio.getTimeSigMeta(state.timeSignature || "4/4");
    const steps = tsMeta.barSteps;
    const stepMs = (60 / Math.max(40, state.bpm || 100) / 4) * 1000;
    let curStep = 0;

    const triggerCur = () => {
      const pane = document.getElementById("paneArrange");
      const card = document.getElementById("drumSectionCard");
      const paneVisible = !!(pane && pane.classList.contains("active"));
      const cardVisible = !!(card && card.offsetParent !== null);
      if (!paneVisible && !cardVisible) {
        stopDrumPreview();
        return;
      }
      const sec = state.sections[state.selectedSectionIdx];
      if (!sec) { stopDrumPreview(); return; }
      const pat = getEffectiveDrumsForSection(sec);
      const now = ctx.currentTime + 0.01;
      DRUM_KIT_VOICES.forEach(v => {
        if ((pat[v.key] || []).includes(curStep)) {
          const vel = v.key === "kick" ? 0.94 : (v.key === "snare" || v.key === "clap" ? 0.85 : 0.72);
          StudioAudio.playDrumHybrid(ctx, mixer.drumsIn, v.key, now, vel);
        }
      });
      highlightDrumPreviewStep(curStep);
      if (drumViewMode === "3d") startDrum3dLoop();
      curStep = (curStep + 1) % steps;
    };

    syncDrumPreviewButtons(true);
    triggerCur();
    drumPreviewTimer = setInterval(triggerCur, stepMs);
  }

  function isDrum3dVisible() {
    if (drumViewMode !== "3d" || !drum3dCanvas || !drum3dInViewport || document.hidden) return false;
    if (drum3dCanvas.offsetParent === null) return false;
    return true;
  }

  function stopDrum3dLoop() {
    if (drum3dRafId) {
      cancelAnimationFrame(drum3dRafId);
      drum3dRafId = null;
    }
  }

  function startDrum3dLoop() {
    if (!drum3dRafId && isDrum3dVisible()) {
      drum3dRafId = requestAnimationFrame(renderDrum3dFrame);
    }
  }

  function projectDrum3dPt(pt, rx, ry, cx, cy, scale) {
    const cy1 = Math.cos(ry), sy1 = Math.sin(ry);
    const x1 = pt[0] * cy1 + pt[2] * sy1;
    const z1 = -pt[0] * sy1 + pt[2] * cy1;
    const cx1 = Math.cos(rx), sx1 = Math.sin(rx);
    const y2 = pt[1] * cx1 - z1 * sx1;
    const z2 = pt[1] * sx1 + z1 * cx1;
    const persp = 3.2 / (3.2 - z2 * 0.65);
    return {
      x: cx + x1 * scale * persp,
      y: cy + y2 * scale * persp,
      z: z2,
      persp
    };
  }

  function renderDrum3dFrame(ts) {
    drum3dRafId = null;
    if (!isDrum3dVisible()) return;
    ensureSelectionValid();
    const sec = state.sections[state.selectedSectionIdx];
    if (!sec) return;

    const tsMeta = StudioAudio.getTimeSigMeta(state.timeSignature || "4/4");
    const n = Math.max(1, tsMeta.barSteps);
    const pulseStep = tsMeta.pulseStep || 4;
    const pat = getEffectiveDrumsForSection(sec);

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cssW = Math.max(280, drum3dCanvas.clientWidth || 450);
    const cssH = Math.max(280, drum3dCanvas.clientHeight || 450);
    const targetW = Math.round(cssW * dpr);
    const targetH = Math.round(cssH * dpr);
    if (drum3dCanvas.width !== targetW || drum3dCanvas.height !== targetH) {
      drum3dCanvas.width = targetW;
      drum3dCanvas.height = targetH;
    }

    const ctx = drum3dCtx;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssW, cssH);

    const cx = cssW * 0.5;
    const cy = cssH * 0.51;
    const scale = Math.min(cssW, cssH) * 0.48;

    const activeAnimating = drum3dDragging || drum3dAutoSpin || drumPreviewStep >= 0 || Math.abs(drum3dVelX) > 0.0005 || Math.abs(drum3dVelY) > 0.0005;
    if (!drum3dDragging) {
      const idleSpin = drum3dAutoSpin ? (drumPreviewStep >= 0 ? 0.0032 : 0.0018) : 0;
      drum3dRotY += drum3dVelY + idleSpin;
      drum3dRotX = Math.max(-1.18, Math.min(1.18, drum3dRotX + drum3dVelX));
      drum3dVelX *= 0.91;
      drum3dVelY *= 0.91;
    }

    // Cursor vivo en 3D siguiendo exactamente la superficie cónica de los 9 anillos
    if (drumPreviewStep >= 0) {
      const pAng = ((drumPreviewStep % n) / n) * Math.PI * 2 - Math.PI / 2;
      const cosA = Math.cos(pAng);
      const sinA = Math.sin(pAng);
      const apexPt = projectDrum3dPt([0, -0.75, 0], drum3dRotX, drum3dRotY, cx, cy, scale);
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(apexPt.x, apexPt.y);
      for (let i = DRUM_KIT_VOICES.length - 1; i >= 0; i--) {
        const v = DRUM_KIT_VOICES[i];
        const pt = projectDrum3dPt([v.r * cosA, v.y, v.r * sinA], drum3dRotX, drum3dRotY, cx, cy, scale);
        ctx.lineTo(pt.x, pt.y);
      }
      ctx.strokeStyle = "rgba(56, 232, 255, 0.64)";
      ctx.lineWidth = 2.6;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.stroke();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.1;
      ctx.stroke();
      ctx.restore();
    }

    // Ordenar capas por profundidad Z proyectada para translucidez cristalina
    const tiers = DRUM_KIT_VOICES.map((voice, vIdx) => {
      const pts = [];
      for (let s = 0; s < n; s++) {
        const ang = (s / n) * Math.PI * 2 - Math.PI / 2;
        const p3 = [Math.cos(ang) * voice.r, voice.y, Math.sin(ang) * voice.r];
        const pj = projectDrum3dPt(p3, drum3dRotX, drum3dRotY, cx, cy, scale);
        pts.push(pj);
      }
      const center = projectDrum3dPt([0, voice.y, 0], drum3dRotX, drum3dRotY, cx, cy, scale);
      const apex = projectDrum3dPt([0, voice.apexY, 0], drum3dRotX, drum3dRotY, cx, cy, scale);
      return { voice, vIdx, pts, center, apex, depth: center.z };
    });
    tiers.sort((a, b) => a.depth - b.depth);

    const nextHitNodes = [];

    tiers.forEach(({ voice, pts, apex }) => {
      const isSelected = drumSelectedVoice === voice.key;
      const activeSet = new Set(pat[voice.key] || []);
      const [rr, gg, bb] = voice.rgb;

      // Disco translúcido cristalino con color marcado por pieza
      ctx.beginPath();
      pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.closePath();
      ctx.fillStyle = `rgba(${rr}, ${gg}, ${bb}, ${isSelected ? 0.24 : 0.10})`;
      ctx.fill();
      ctx.strokeStyle = `rgba(${rr}, ${gg}, ${bb}, ${isSelected ? 0.92 : 0.55})`;
      ctx.lineWidth = isSelected ? 2.1 : 1.3;
      ctx.stroke();

      // Facetas y polígono luminoso entre golpes activos + aristas al ápice 3D
      const activePts = pts.filter((_, idx) => activeSet.has(idx));
      if (activePts.length >= 2) {
        ctx.beginPath();
        activePts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
        if (activePts.length >= 3) ctx.closePath();
        ctx.fillStyle = `rgba(${rr}, ${gg}, ${bb}, ${isSelected ? 0.38 : 0.24})`;
        if (activePts.length >= 3) ctx.fill();
        ctx.strokeStyle = voice.hex;
        ctx.globalAlpha = isSelected ? 1.0 : 0.85;
        ctx.lineWidth = isSelected ? 2.5 : 1.75;
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      if (activePts.length >= 1) {
        ctx.beginPath();
        activePts.forEach(p => {
          ctx.moveTo(apex.x, apex.y);
          ctx.lineTo(p.x, p.y);
        });
        ctx.strokeStyle = `rgba(${rr}, ${gg}, ${bb}, ${isSelected ? 0.42 : 0.22})`;
        ctx.lineWidth = isSelected ? 1.15 : 0.85;
        ctx.stroke();
      }

      // Nodos clicables en cada paso con halo de color
      pts.forEach((p, s) => {
        const on = activeSet.has(s);
        const isPlay = s === drumPreviewStep;
        const isHover = !!(drum3dHoverNode && drum3dHoverNode.voiceKey === voice.key && drum3dHoverNode.step === s);
        const isBeat = s % pulseStep === 0;
        const baseR = on ? (isSelected ? 7.8 : 6.2) : (isSelected ? 4.2 : (isBeat ? 3.2 : 2.4));
        const nodeR = baseR * (0.88 + (p.z + 1) * 0.12) + (isPlay ? 2.4 : (isHover ? 1.9 : 0));

        if (on) {
          ctx.beginPath();
          ctx.arc(p.x, p.y, nodeR * 1.85, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${rr}, ${gg}, ${bb}, ${isPlay ? 0.46 : (isSelected ? 0.34 : 0.22)})`;
          ctx.fill();
        }

        ctx.beginPath();
        ctx.arc(p.x, p.y, nodeR, 0, Math.PI * 2);
        if (on) {
          ctx.fillStyle = isPlay ? "#ffffff" : voice.hex;
          ctx.fill();
          ctx.strokeStyle = isHover || isPlay ? "#ffffff" : "rgba(255,255,255,0.82)";
          ctx.lineWidth = isHover || isPlay ? 1.9 : 1.15;
          ctx.stroke();
        } else {
          ctx.fillStyle = isHover ? `rgba(${rr}, ${gg}, ${bb}, 0.88)` : `rgba(226, 232, 240, ${isSelected ? 0.36 : (isBeat ? 0.22 : 0.12)})`;
          ctx.fill();
          if (isHover || isSelected) {
            ctx.strokeStyle = isHover ? "#ffffff" : `rgba(${rr}, ${gg}, ${bb}, 0.72)`;
            ctx.lineWidth = 1.0;
            ctx.stroke();
          }
        }
        nextHitNodes.push({ x: p.x, y: p.y, z: p.z, voiceKey: voice.key, voiceLabel: voice.label, step: s, on, r: Math.max(11, nodeR + 6) });
      });
    });

    // Ordenar para hit-testing: frente primero (z más alto gana)
    nextHitNodes.sort((a, b) => b.z - a.z);
    drum3dHitNodes = nextHitNodes;

    if (drum3dDragging || drumPreviewStep >= 0 || Math.abs(drum3dVelX) > 0.0005 || Math.abs(drum3dVelY) > 0.0005) {
      drum3dRafId = requestAnimationFrame(renderDrum3dFrame);
    } else if (drum3dAutoSpin) {
      const now = ts || performance.now();
      if (now - drum3dLastIdleTs >= 32) drum3dLastIdleTs = now;
      setTimeout(() => {
        if (isDrum3dVisible() && !drum3dRafId) drum3dRafId = requestAnimationFrame(renderDrum3dFrame);
      }, 33);
    }
  }

  function findDrum3dNodeAt(clientX, clientY) {
    if (!drum3dCanvas || !drum3dHitNodes.length) return null;
    const rect = drum3dCanvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    let best = null;
    let bestScore = Infinity;
    for (let i = 0; i < drum3dHitNodes.length; i++) {
      const nd = drum3dHitNodes[i];
      const dx = nd.x - x;
      const dy = nd.y - y;
      const dist = Math.hypot(dx, dy);
      if (dist <= nd.r) {
        const bias = nd.voiceKey === drumSelectedVoice ? -2.5 : 0;
        const score = dist + bias - nd.z * 1.2;
        if (score < bestScore) {
          bestScore = score;
          best = nd;
        }
      }
    }
    return best;
  }

  function updateDrum3dTooltip(node) {
    const tip = document.getElementById("drum3dTooltip");
    if (!tip || !drum3dCanvas) return;
    if (!node) {
      tip.classList.remove("visible");
      return;
    }
    tip.textContent = `${node.voiceLabel} · Paso ${node.step + 1}${node.on ? " (Activo)" : ""}`;
    tip.style.left = `${Math.round(node.x)}px`;
    tip.style.top = `${Math.max(18, Math.round(node.y - 16))}px`;
    tip.classList.add("visible");
  }

  function ensureDrum3dCanvas() {
    if (drum3dCanvas) return;
    const canvas = document.getElementById("drum3dCanvas");
    if (!canvas) return;
    drum3dCanvas = canvas;
    drum3dCtx = canvas.getContext("2d");

    canvas.addEventListener("pointerdown", (ev) => {
      drum3dDragging = true;
      drum3dMoved = false;
      drum3dDownX = ev.clientX;
      drum3dDownY = ev.clientY;
      drum3dLastX = ev.clientX;
      drum3dLastY = ev.clientY;
      drum3dVelX = 0;
      drum3dVelY = 0;
      canvas.setPointerCapture?.(ev.pointerId);
    });

    canvas.addEventListener("pointermove", (ev) => {
      if (drum3dDragging) {
        const dx = ev.clientX - drum3dLastX;
        const dy = ev.clientY - drum3dLastY;
        if (Math.hypot(ev.clientX - drum3dDownX, ev.clientY - drum3dDownY) > 5) drum3dMoved = true;
        drum3dLastX = ev.clientX;
        drum3dLastY = ev.clientY;
        drum3dVelY = dx * 0.011;
        drum3dVelX = dy * 0.011;
        drum3dRotY += drum3dVelY;
        drum3dRotX = Math.max(-1.18, Math.min(1.18, drum3dRotX + drum3dVelX));
        startDrum3dLoop();
        return;
      }
      const hit = findDrum3dNodeAt(ev.clientX, ev.clientY);
      drum3dHoverNode = hit;
      canvas.style.cursor = hit ? "pointer" : "grab";
      updateDrum3dTooltip(hit);
    });

    const onPointerUp = (ev) => {
      const wasClick = drum3dDragging && !drum3dMoved;
      drum3dDragging = false;
      if (wasClick) {
        const hit = findDrum3dNodeAt(ev.clientX, ev.clientY);
        if (hit) {
          drumSelectedVoice = hit.voiceKey;
          toggleDrumStepHit(hit.voiceKey, hit.step, true);
          drum3dHoverNode = findDrum3dNodeAt(ev.clientX, ev.clientY);
          updateDrum3dTooltip(drum3dHoverNode);
          startDrum3dLoop();
        }
      }
    };
    canvas.addEventListener("pointerup", onPointerUp);
    canvas.addEventListener("pointercancel", () => { drum3dDragging = false; });
    canvas.addEventListener("pointerleave", () => {
      drum3dHoverNode = null;
      updateDrum3dTooltip(null);
    });

    if (typeof IntersectionObserver !== "undefined") {
      const io = new IntersectionObserver((entries) => {
        drum3dInViewport = entries.some(en => en.isIntersecting);
        if (drum3dInViewport) startDrum3dLoop();
        else stopDrum3dLoop();
      }, { threshold: 0.05 });
      io.observe(canvas);
    }
  }

  function renderDrum3dSidebar() {
    const list = document.getElementById("drum3dVoiceList");
    const pill = document.getElementById("drum3dStepsPill");
    if (!list) return;
    ensureSelectionValid();
    const sec = state.sections[state.selectedSectionIdx];
    if (!sec) return;
    const tsMeta = StudioAudio.getTimeSigMeta(state.timeSignature || "4/4");
    const steps = Math.max(1, tsMeta.barSteps);
    if (pill) pill.textContent = `n=${steps}`;
    const cur = getEffectiveDrumsForSection(sec);

    if (list.dataset.steps !== String(steps) || list.children.length !== DRUM_KIT_VOICES.length) {
      const frag = document.createDocumentFragment();
      DRUM_KIT_VOICES.forEach(v => {
        const row = document.createElement("div");
        row.className = "euc-row";
        row.dataset.voice = v.key;

        const tag = document.createElement("span");
        tag.setAttribute("role", "button");
        tag.setAttribute("tabindex", "0");
        tag.className = `euc-tag drum-tag--${v.key}`;
        tag.title = `Escuchar y resaltar ${v.label}`;
        tag.textContent = v.label;
        const selectVoice = () => {
          drumSelectedVoice = v.key;
          const ctx = getAudioCtx();
          const mixer = StudioAudio.getMixer(ctx, state.fx);
          StudioAudio.playDrumHybrid(ctx, mixer.drumsIn, v.key, ctx.currentTime, 0.88);
          updateDrum3dRowStates();
          if (drumViewMode === "2d") renderDrum2dRadial();
          else startDrum3dLoop();
        };
        tag.addEventListener("click", selectVoice);
        tag.addEventListener("keydown", (ev) => {
          if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); selectVoice(); }
        });

        const lblK = document.createElement("label");
        lblK.append("k: ");
        const rngK = document.createElement("input");
        rngK.type = "range";
        rngK.className = "drum-fader-k";
        rngK.min = "0";
        rngK.max = String(steps);
        rngK.value = "0";
        const valK = document.createElement("b");
        valK.className = "drum-val-k";
        valK.textContent = "0";
        lblK.append(rngK, valK);

        const lblR = document.createElement("label");
        lblR.append("Rotar: ");
        const rngR = document.createElement("input");
        rngR.type = "range";
        rngR.className = "drum-fader-r";
        rngR.min = "0";
        rngR.max = String(Math.max(0, steps - 1));
        rngR.value = "0";
        const valR = document.createElement("b");
        valR.className = "drum-val-r";
        valR.textContent = "0";
        lblR.append(rngR, valR);

        rngK.addEventListener("input", () => {
          ensureSelectionValid();
          const sCur = state.sections[state.selectedSectionIdx];
          if (!sCur) return;
          if (!sCur.customDrums) sCur.customDrums = getEffectiveDrumsForSection(sCur);
          const kVal = parseInt(rngK.value, 10) || 0;
          const rVal = drumVoiceRot[v.key] || 0;
          sCur.customDrums[v.key] = computeDrumEuclidean(kVal, steps, rVal);
          drumSelectedVoice = v.key;
          valK.textContent = String(kVal);
          syncRangeFaderPct(rngK);
          updateDrum3dRowStates();
          syncDrum2dPadsOnly();
          if (drumViewMode === "2d") renderDrum2dRadial();
          else startDrum3dLoop();
        });
        rngK.addEventListener("change", () => {
          if (window.StudioUI) window.StudioUI.pushUndoSnapshot();
          if (typeof scheduleSheetRefresh === "function") scheduleSheetRefresh();
        });

        rngR.addEventListener("input", () => {
          ensureSelectionValid();
          const sCur = state.sections[state.selectedSectionIdx];
          if (!sCur) return;
          if (!sCur.customDrums) sCur.customDrums = getEffectiveDrumsForSection(sCur);
          const newRot = parseInt(rngR.value, 10) || 0;
          const prevRot = drumVoiceRot[v.key] || 0;
          const delta = newRot - prevRot;
          drumVoiceRot[v.key] = newRot;
          if (delta !== 0) {
            const arr = sCur.customDrums[v.key] || [];
            sCur.customDrums[v.key] = [...new Set(arr.map(st => ((st + delta) % steps + steps) % steps))].sort((a, b) => a - b);
          }
          drumSelectedVoice = v.key;
          valR.textContent = String(newRot);
          syncRangeFaderPct(rngR);
          updateDrum3dRowStates();
          syncDrum2dPadsOnly();
          if (drumViewMode === "2d") renderDrum2dRadial();
          else startDrum3dLoop();
        });
        rngR.addEventListener("change", () => {
          if (window.StudioUI) window.StudioUI.pushUndoSnapshot();
          if (typeof scheduleSheetRefresh === "function") scheduleSheetRefresh();
        });

        row.append(tag, lblK, lblR);
        frag.appendChild(row);
      });
      list.innerHTML = "";
      list.dataset.steps = String(steps);
      list.appendChild(frag);
    }

    updateDrum3dRowStates(cur, steps);
  }

  function updateDrum3dRowStates(curMap = null, barSteps = null) {
    const list = document.getElementById("drum3dVoiceList");
    if (!list) return;
    ensureSelectionValid();
    const sec = state.sections[state.selectedSectionIdx];
    if (!sec) return;
    const steps = barSteps || Math.max(1, StudioAudio.getTimeSigMeta(state.timeSignature || "4/4").barSteps);
    const cur = curMap || getEffectiveDrumsForSection(sec);

    list.querySelectorAll(".euc-row").forEach(row => {
      const key = row.dataset.voice;
      const count = (cur[key] || []).length;
      const rot = Math.max(0, Math.min(steps - 1, drumVoiceRot[key] || 0));
      const tag = row.querySelector(".euc-tag");
      const rngK = row.querySelector(".drum-fader-k");
      const valK = row.querySelector(".drum-val-k");
      const rngR = row.querySelector(".drum-fader-r");
      const valR = row.querySelector(".drum-val-r");
      if (tag) tag.classList.toggle("active", drumSelectedVoice === key);
      if (rngK && document.activeElement !== rngK) {
        rngK.max = String(steps);
        rngK.value = String(Math.min(steps, count));
      }
      if (valK) valK.textContent = String(Math.min(steps, count));
      syncRangeFaderPct(rngK);
      if (rngR && document.activeElement !== rngR) {
        rngR.max = String(Math.max(0, steps - 1));
        rngR.value = String(rot);
      }
      if (valR) valR.textContent = String(rot);
      syncRangeFaderPct(rngR);
    });
  }

  function renderDrum2dRadial() {
    const host = document.getElementById("drum2dRadialHost");
    if (!host || drumViewMode !== "2d") return;
    ensureSelectionValid();
    const sec = state.sections[state.selectedSectionIdx];
    if (!sec) return;
    const tsMeta = StudioAudio.getTimeSigMeta(state.timeSignature || "4/4");
    const n = Math.max(1, tsMeta.barSteps);
    const pulseStep = tsMeta.pulseStep || 4;
    const pat = getEffectiveDrumsForSection(sec);

    const cx = 180, cy = 180;
    const isLight = document.body.classList.contains("theme-light");
    const outerR = 158;
    const voiceRings = DRUM_KIT_VOICES.map((v, idx) => ({
      ...v,
      rad: 38 + (DRUM_KIT_VOICES.length - 1 - idx) * 15
    }));

    let svg = `<svg class="drum-2d-radial-svg" viewBox="0 0 360 360" xmlns="http://www.w3.org/2000/svg">`;

    // Guías radiales de pasos y haz activo
    for (let s = 0; s < n; s++) {
      const ang = (s / n) * Math.PI * 2 - Math.PI / 2;
      const x1 = cx + Math.cos(ang) * 28;
      const y1 = cy + Math.sin(ang) * 28;
      const x2 = cx + Math.cos(ang) * outerR;
      const y2 = cy + Math.sin(ang) * outerR;
      const isPulse = s % pulseStep === 0;
      const isPlay = s === drumPreviewStep;
      svg += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${isPlay ? "rgba(255,255,255,0.72)" : (isPulse ? (isLight ? "rgba(15,23,42,0.20)" : "rgba(255,255,255,0.16)") : (isLight ? "rgba(15,23,42,0.08)" : "rgba(255,255,255,0.06)"))}" stroke-width="${isPlay ? 2.2 : (isPulse ? 1.15 : 0.75)}"/>`;
    }

    // Anillos concéntricos + polígonos de golpes + nodos clicables
    voiceRings.forEach(v => {
      const isSel = drumSelectedVoice === v.key;
      const hits = pat[v.key] || [];
      const activeSet = new Set(hits);
      const [rr, gg, bb] = v.rgb;
      svg += `<circle cx="${cx}" cy="${cy}" r="${v.rad}" fill="none" stroke="rgba(${rr},${gg},${bb},${isSel ? 0.52 : 0.20})" stroke-width="${isSel ? 1.5 : 0.9}"/>`;

      if (hits.length >= 2) {
        const pts = hits.map(st => {
          const a = (st / n) * Math.PI * 2 - Math.PI / 2;
          return `${(cx + Math.cos(a) * v.rad).toFixed(1)},${(cy + Math.sin(a) * v.rad).toFixed(1)}`;
        }).join(" ");
        svg += `<polygon points="${pts}" fill="rgba(${rr},${gg},${bb},${isSel ? 0.16 : 0.07})" stroke="${v.hex}" stroke-opacity="${isSel ? 0.86 : 0.45}" stroke-width="${isSel ? 1.6 : 1.0}" stroke-linejoin="round"/>`;
      }

      for (let s = 0; s < n; s++) {
        const a = (s / n) * Math.PI * 2 - Math.PI / 2;
        const nx = cx + Math.cos(a) * v.rad;
        const ny = cy + Math.sin(a) * v.rad;
        const on = activeSet.has(s);
        const isPlay = s === drumPreviewStep;
        const rNode = on ? (isSel ? 5.6 : 4.5) : (isSel ? 3.2 : 2.3);
        const fill = on ? (isPlay ? "#ffffff" : v.hex) : (isLight ? "rgba(15,23,42,0.14)" : `rgba(226,232,240,${isSel ? 0.28 : 0.12})`);
        const stroke = on ? (isPlay ? "#ffffff" : "rgba(255,255,255,0.68)") : (isSel ? v.hex : "none");
        svg += `<circle class="drum-2d-node" cx="${nx.toFixed(1)}" cy="${ny.toFixed(1)}" r="${(isPlay && on) ? rNode + 1.4 : rNode}" fill="${fill}" stroke="${stroke}" stroke-width="${on ? 1.0 : 0.7}" data-voice="${v.key}" data-label="${v.label}" data-step="${s}" data-on="${on ? "1" : "0"}" style="cursor:pointer;"><title>${v.label} · Paso ${s + 1}${on ? " (Activo)" : ""}</title></circle>`;
      }
    });

    svg += `</svg>`;
    host.innerHTML = svg;

    if (host.dataset.delegated !== "1") {
      host.dataset.delegated = "1";
      host.addEventListener("click", (ev) => {
        const nd = ev.target.closest?.(".drum-2d-node");
        if (!nd) return;
        const vKey = nd.dataset.voice;
        const stepIdx = parseInt(nd.dataset.step, 10);
        if (!vKey || Number.isNaN(stepIdx)) return;
        drumSelectedVoice = vKey;
        toggleDrumStepHit(vKey, stepIdx, true);
      });
    }
  }

  function setDrumViewMode(mode) {
    drumViewMode = mode === "2d" ? "2d" : "3d";
    const c3d = document.getElementById("drum3dCanvas");
    const r2d = document.getElementById("drum2dRadialHost");
    const bSpin = document.getElementById("btnDrum3dAutoSpin");
    const bReset = document.getElementById("btnDrum3dResetView");
    const bView = document.getElementById("btnDrum3dViewMode");
    if (c3d) c3d.style.display = drumViewMode === "3d" ? "" : "none";
    if (r2d) r2d.style.display = drumViewMode === "2d" ? "" : "none";
    if (bSpin) bSpin.style.display = drumViewMode === "3d" ? "" : "none";
    if (bReset) bReset.style.display = drumViewMode === "3d" ? "" : "none";
    if (bView) bView.textContent = drumViewMode === "3d" ? "3D" : "2D";
    updateDrum3dTooltip(null);
    if (drumViewMode === "3d") {
      ensureDrum3dCanvas();
      renderDrum3dSidebar();
      startDrum3dLoop();
    } else {
      stopDrum3dLoop();
      renderDrum2dRadial();
    }
  }

  function syncDrumMetaAnd3D() {
    ensureSelectionValid();
    const sec = state.sections[state.selectedSectionIdx];
    if (!sec) return;

    const styleLabel = sec.drumStyleKey && DRUM_STYLE_PRESETS[sec.drumStyleKey]
      ? DRUM_STYLE_PRESETS[sec.drumStyleKey].label
      : (sec.drumStyleKey === "euclidean" ? "Euclidiano" : (sec.customDrums ? "Personalizada" : `Estilo ${state.style}`));
    const fullTitle = `${sec.title || ("Sección " + (state.selectedSectionIdx + 1))} (${styleLabel})`;

    const lbl = document.getElementById("drumSectionLabel");
    const lbl3d = document.getElementById("drum3dSectionLabel");
    const chkFill = document.getElementById("chkSectionDrumFill");
    const styleSel = document.getElementById("drumStyleSelect");
    const styleSel2d = document.getElementById("drumStyleSelect2d");
    const selVal = sec.drumStyleKey && DRUM_STYLE_PRESETS[sec.drumStyleKey] ? sec.drumStyleKey : "";

    if (lbl) lbl.textContent = fullTitle;
    if (lbl3d) lbl3d.textContent = fullTitle;
    if (chkFill) chkFill.checked = sec.drumFill !== false;
    if (styleSel) styleSel.value = selVal;
    if (styleSel2d) styleSel2d.value = selVal;

    renderDrum3dSidebar();
    if (drumViewMode === "2d") {
      renderDrum2dRadial();
    } else {
      ensureDrum3dCanvas();
      startDrum3dLoop();
    }
  }

  function renderDrumEditor() {
    syncDrumMetaAnd3D();
    const grid = document.getElementById("drumGridHost");
    if (!grid) return;

    const sec = state.sections[state.selectedSectionIdx];
    if (!sec) return;

    const tsMeta = StudioAudio.getTimeSigMeta(state.timeSignature || "4/4");
    const steps = tsMeta.barSteps;
    const pulseStep = tsMeta.pulseStep;
    const cur = getEffectiveDrumsForSection(sec);

    const frag = document.createDocumentFragment();
    grid.style.gridTemplateColumns = `92px repeat(${steps}, minmax(22px, 1fr))`;

    // Cabecera de números de paso
    const corner = document.createElement("div");
    corner.className = "drum-lbl";
    corner.textContent = "Pieza";
    frag.appendChild(corner);
    for (let s = 0; s < steps; s++) {
      const h = document.createElement("div");
      const isPulse = s % pulseStep === 0;
      h.className = "drum-step-hdr" + (isPulse ? " beat-one" : "");
      h.textContent = isPulse ? `${s / pulseStep + 1}` : "·";
      frag.appendChild(h);
    }

    DRUM_KIT_VOICES.forEach(r => {
      const rl = document.createElement("button");
      rl.type = "button";
      rl.className = `drum-lbl drum-lbl--${r.key}`;
      rl.title = `Escuchar ${r.label}`;
      rl.innerHTML = `<span class="drum-led-dot"></span><span>${r.label}</span>`;
      rl.addEventListener("click", () => {
        drumSelectedVoice = r.key;
        const ctx = getAudioCtx();
        const mixer = StudioAudio.getMixer(ctx, state.fx);
        StudioAudio.playDrumHybrid(ctx, mixer.drumsIn, r.key, ctx.currentTime, 0.9);
        if (drumViewMode === "3d") renderDrum3dSidebar();
      });
      frag.appendChild(rl);

      for (let s = 0; s < steps; s++) {
        const pad = document.createElement("button");
        pad.type = "button";
        const active = (cur[r.key] || []).includes(s);
        const beatGrpAlt = Math.floor(s / Math.max(1, pulseStep)) % 2 === 1;
        pad.className = `drum-pad drum-pad--${r.key}`
          + (s % pulseStep === 0 ? " beat-start" : "")
          + (beatGrpAlt ? " beat-grp-alt" : "")
          + (active ? " on" : "")
          + (s === drumPreviewStep ? " is-playing" : "");
        pad.dataset.voice = r.key;
        pad.dataset.step = String(s);
        pad.setAttribute("aria-label", `${r.label} paso ${s + 1}`);
        pad.addEventListener("click", () => toggleDrumStepHit(r.key, s, true));
        frag.appendChild(pad);
      }
    });

    grid.innerHTML = "";
    grid.appendChild(frag);
  }

  // ============================================================
  // 8. CONTADOR DE SÍLABAS Y ESQUEMA DE RIMA (ESPAÑOL)
  // ============================================================
  function countSpanishSyllables(line) {
    const clean = line
      .replace(/\[[^\]]+\]/g, " ")
      .toLowerCase()
      .normalize("NFD").replace(/[\u0300-\u036f]/g, (m, off, str) => {
        // Conservar tilde en í/ú para detectar hiato
        const prev = str[off - 1] || "";
        return (m === "\u0301" && (prev === "i" || prev === "u")) ? "\u0301" : "";
      })
      .replace(/[^a-zñáéíóúü\u0301\s]/g, " ")
      .trim();
    if (!clean) return 0;

    // Grupos vocálicos: diptongo cuenta 1, hiato (vocales fuertes juntas o í/ú tónica) cuenta 2
    const words = clean.split(/\s+/);
    let total = 0;
    words.forEach(w => {
      const normalized = w.replace(/qu([ei])/g, "k$1").replace(/gu([ei])/g, "g$1");
      const groups = normalized.match(/[aeiouü\u0301]+/g) || [];
      groups.forEach(g => {
        if (g.length === 1) total += 1;
        else {
          // Contar hiatos (dos vocales fuertes a/e/o juntas o i/u con tilde)
          let syl = 1;
          for (let i = 0; i < g.length - 1; i++) {
            const a = g[i], b = g[i + 1];
            const strongA = /[aeo]/.test(a);
            const strongB = /[aeo]/.test(b);
            if (strongA && strongB) syl++;
          }
          total += syl;
        }
      });
    });
    return total;
  }

  function getRhymeKey(line) {
    const clean = line
      .replace(/\[[^\]]+\]/g, " ")
      .toLowerCase()
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-zñ\s]/g, " ")
      .trim();
    if (!clean) return "";
    const lastWord = clean.split(/\s+/).pop() || "";
    const m = lastWord.match(/([aeiou][^aeiou]*[aeiou]?[^aeiou]*)$/);
    return m ? m[1].slice(-3) : lastWord.slice(-2);
  }

  function renderLyricsMetrics() {
    const host = document.getElementById("lyricsMetricsBox");
    if (!host) return;
    const sec = state.sections[state.selectedSectionIdx];
    const text = (sec && sec.lyrics) || "";
    const lines = text.split(/\r?\n/).filter(l => l.trim().length > 0);
    if (!lines.length) {
      host.innerHTML = `<span style="color:var(--muted); font-size:0.75rem;">Escribe versos arriba para ver contador de sílabas y esquema de rima.</span>`;
      return;
    }
    const rhymeMap = new Map();
    const letters = "ABCDEFGH";
    let nextL = 0;
    host.innerHTML = lines.map((line, i) => {
      const syl = countSpanishSyllables(line);
      const rk = getRhymeKey(line);
      let letter = "·";
      if (rk) {
        if (!rhymeMap.has(rk)) rhymeMap.set(rk, letters[nextL++ % letters.length]);
        letter = rhymeMap.get(rk);
      }
      return `<span class="metric-pill">L${i + 1}: <strong>${syl} síl.</strong> <em>${letter}</em></span>`;
    }).join("");
  }

  // ============================================================
  // 9. PARTITURA MULTI-INSTRUMENTO SVG (MELODÍA, ACORDES, TAB, BAJO, BATERÍA)
  //    + EXPORTAR MUSICXML 3.1 MULTI-PARTE (CON ENARMONÍA Y ARMADURA EXACTAS)
  // ============================================================
  const LETTER_TO_STEP = { C: 0, D: 1, E: 2, F: 3, G: 4, A: 5, B: 6 };
  const NATURAL_PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const SHARP_SPELLINGS = [
    ["C", 0], ["C", 1], ["D", 0], ["D", 1], ["E", 0], ["F", 0],
    ["F", 1], ["G", 0], ["G", 1], ["A", 0], ["A", 1], ["B", 0]
  ];
  const FLAT_SPELLINGS = [
    ["C", 0], ["D", -1], ["D", 0], ["E", -1], ["E", 0], ["F", 0],
    ["G", -1], ["G", 0], ["A", -1], ["A", 0], ["B", -1], ["B", 0]
  ];
  const KEY_SHARP_LETTERS = ["F", "C", "G", "D", "A", "E", "B"];
  const KEY_FLAT_LETTERS  = ["B", "E", "A", "D", "G", "C", "F"];

  let cachedKeyCtxKey = "";
  let cachedKeyCtxVal = null;

  function getActiveKeyContext() {
    const cacheKey = `${state.selectedIndex}:${state.useFlatTritone ? 1 : 0}`;
    if (cachedKeyCtxKey === cacheKey && cachedKeyCtxVal) return cachedKeyCtxVal;
    const item = CIRCLE_DATA[state.selectedIndex] || CIRCLE_DATA[0];
    const isFlatTritone = state.selectedIndex === 6 && !!state.useFlatTritone;
    const accType = isFlatTritone ? "b" : item.accType;
    const accCount = item.accCount || 0;
    const useFlats = accType === "b";
    const keyAlter = { C: 0, D: 0, E: 0, F: 0, G: 0, A: 0, B: 0 };
    if (accType === "#") {
      for (let i = 0; i < accCount; i++) keyAlter[KEY_SHARP_LETTERS[i]] = 1;
    } else if (accType === "b") {
      for (let i = 0; i < accCount; i++) keyAlter[KEY_FLAT_LETTERS[i]] = -1;
    }
    const scaleAng = isFlatTritone && item.altScaleAng ? item.altScaleAng : item.scaleAng;
    const scaleByPc = new Map();
    if (Array.isArray(scaleAng)) {
      scaleAng.forEach(tok => {
        const letter = tok[0];
        const alter = tok.includes("#") || tok.includes("♯") ? 1 : (tok.includes("b") || tok.includes("♭") ? -1 : 0);
        const pc = mod12((NATURAL_PC[letter] || 0) + alter);
        scaleByPc.set(pc, [letter, alter]);
      });
    }
    cachedKeyCtxKey = cacheKey;
    cachedKeyCtxVal = { useFlats, keyAlter, scaleByPc };
    return cachedKeyCtxVal;
  }

  function spellMidiForActiveKey(midi) {
    const pc = mod12(midi);
    const kctx = getActiveKeyContext();
    const pair = kctx.scaleByPc.get(pc) || (kctx.useFlats ? FLAT_SPELLINGS[pc] : SHARP_SPELLINGS[pc]);
    const [letter, alter] = pair;
    const oct = Math.round((midi - NATURAL_PC[letter] - alter) / 12) - 1;
    const sigAlt = kctx.keyAlter[letter] || 0;
    let accSym = "";
    if (alter !== sigAlt) {
      accSym = alter === 1 ? "♯" : (alter === -1 ? "♭" : "♮");
    }
    return { letter, alter, oct, accSym };
  }

  function midiToTreblePos(midi) {
    const sp = spellMidiForActiveKey(midi);
    // E4 (MIDI 64) = paso 0 (línea inferior clave de Sol)
    return { step: (sp.oct - 4) * 7 + LETTER_TO_STEP[sp.letter] - 2, accSym: sp.accSym };
  }

  function midiToBassPos(midi) {
    let m = midi;
    while (m > 57) m -= 12;
    while (m < 36) m += 12;
    const sp = spellMidiForActiveKey(m);
    // G2 (MIDI 43) = paso 0 (línea inferior clave de Fa)
    return { step: (sp.oct - 2) * 7 + LETTER_TO_STEP[sp.letter] - 4, accSym: sp.accSym };
  }

  function buildScoreMeasures() {
    const ts = state.timeSignature || "4/4";
    const tsMeta = StudioAudio.getTimeSigMeta(ts);
    const beatsPerBar = tsMeta.beatsPerBar;
    const eighthsPerBar = tsMeta.eighthsPerBar;
    const barSteps = tsMeta.barSteps;
    const pat = STYLE_PATTERNS[state.style] || STYLE_PATTERNS["Pop 1"];

    const measures = [];
    let prevUpper = null;

    state.sections.forEach((sec, sIdx) => {
      const secBeats = sec.chords.reduce((a, c) => a + c.duration, 0);
      const numM = Math.max(1, Math.ceil(secBeats / beatsPerBar));
      const secDrums = getEffectiveDrumsForSection(sec);

      for (let m = 0; m < numM; m++) {
        const startBeat = m * beatsPerBar;
        const startEighth = m * eighthsPerBar;
        const endEighth = startEighth + eighthsPerBar;

        // Acorde principal de este compás (y su índice para clic en partitura)
        let curB = 0, chordForBar = sec.chords[0], chordIdxForBar = 0;
        for (let ci = 0; ci < sec.chords.length; ci++) {
          const ch = sec.chords[ci];
          if (startBeat >= curB && startBeat < curB + ch.duration) { chordForBar = ch; chordIdxForBar = ci; break; }
          curB += ch.duration;
        }
        const effectiveChord = (chordForBar && typeof sec.pedalTone === "number")
          ? { ...chordForBar, bass: sec.pedalTone }
          : chordForBar;

        const voiced = effectiveChord
          ? StudioTheory.getVoicedChord(effectiveChord, prevUpper, !!state.voiceLeading, !!state.openVoicing)
          : { bassMidi: 48, upperNotes: [60, 64, 67], allNotes: [48, 60, 64, 67] };
        prevUpper = voiced.upperNotes;

        // Notas de melodía + 2ª voz
        const melodyNotes = (sec.melody || [])
          .filter(n => n.step >= startEighth && n.step < endEighth)
          .sort((a, b) => a.step - b.step);

        // Eventos rítmicos de bajo según editor manual (customBass) o estilo/compás/pedal/walking bass
        const start16 = m * barSteps;
        const end16 = start16 + barSteps;
        const hasCustomBass = Array.isArray(sec.customBass) && sec.customBass.length > 0;
        const nextChordInSec = sec.chords[(chordIdxForBar + 1) % sec.chords.length];
        const nextRoot = nextChordInSec ? nextChordInSec.root : (effectiveChord ? effectiveChord.root : 0);
        const bassHitsRaw = hasCustomBass ? [] : StudioAudio.getSmartBassEvents(sec.bassStyle || "style", ts, effectiveChord, nextRoot, pat);
        const hasFixedBass = !!(effectiveChord && typeof effectiveChord.bass === "number");
        const bassNotes = (sec.mute && sec.mute.bass) ? [] : (
          hasCustomBass
            ? sec.customBass
                .filter(n => n.step16 >= start16 && n.step16 < end16)
                .map(n => ({ step16: n.step16 - start16, len16: n.len16 || 2, midi: n.midi }))
            : bassHitsRaw
                .filter(([st]) => st < barSteps)
                .map(([st, off, lenS]) => {
                  let bMidi = voiced.bassMidi + (hasFixedBass ? 0 : off);
                  while (bMidi > 55) bMidi -= 12;
                  while (bMidi < 36) bMidi += 12;
                  return { step16: st, len16: lenS || 4, midi: bMidi };
                })
        );

        // Eventos de batería según patrón custom o compás/estilo
        const drumMuted = (sec.mute && sec.mute.drums) || (pat.noDrums && (sec.variation || 1) === 1 && !sec.customDrums);
        const drumHits = [];
        if (!drumMuted) {
          for (let st = 0; st < barSteps; st++) {
            const at = { step16: st, kick: false, snare: false, clap: false, rim: false, tom: false, hat: false, openHat: false, ride: false, crash: false };
            if ((secDrums.kick || []).includes(st)) at.kick = true;
            if ((secDrums.snare || []).includes(st)) at.snare = true;
            if ((secDrums.clap || []).includes(st)) at.clap = true;
            if ((secDrums.rim || []).includes(st)) at.rim = true;
            if ((secDrums.tom || []).includes(st)) at.tom = true;
            if ((secDrums.openHat || []).includes(st)) at.openHat = true;
            else if ((secDrums.hat || []).includes(st)) at.hat = true;
            if ((secDrums.ride || []).includes(st)) at.ride = true;
            else if ((pat.drums && pat.drums.ride || []).includes(st) && !sec.customDrums && (ts === "4/4" || ts === "2/2")) at.ride = true;
            if ((secDrums.crash || []).includes(st)) at.crash = true;
            if (at.kick || at.snare || at.clap || at.rim || at.tom || at.hat || at.openHat || at.ride || at.crash) drumHits.push(at);
          }
        }

        measures.push({
          secIdx: sIdx,
          barInSec: m,
          chordIdx: chordIdxForBar,
          secTitle: m === 0 ? (sec.title || `Sección ${sIdx + 1}`) : "",
          chord: effectiveChord,
          chordLabel: effectiveChord ? StudioTheory.formatFullChordParts(effectiveChord).fullText : "",
          voiced,
          chordsMuted: !!(sec.mute && sec.mute.chords),
          melodyMuted: !!(sec.mute && sec.mute.melody),
          harmonyInterval: sec.harmonyInterval || 0,
          melodyNotes,
          bassNotes,
          drumHits,
          guitarFrets: effectiveChord ? StudioTheory.renderFretboardSVG(effectiveChord, "guitar", 0).frets : [],
          ukuleleFrets: effectiveChord ? StudioTheory.renderFretboardSVG(effectiveChord, "ukulele", 0).frets : [],
          startEighth,
          eighthsPerBar,
          barSteps,
          beatsPerBar
        });
      }
    });
    return measures;
  }

  function drawLedgerLines(nx, step, yBottom, lineGap, strokeColor = "#0f172a") {
    let out = "";
    if (step <= -2) {
      for (let st = -2; st >= step; st -= 2) {
        const ly = yBottom - st * (lineGap / 2);
        out += `<line x1="${(nx - 7.5).toFixed(1)}" y1="${ly}" x2="${(nx + 7.5).toFixed(1)}" y2="${ly}" stroke="${strokeColor}" stroke-width="1"/>`;
      }
    }
    if (step >= 10) {
      for (let st = 10; st <= step; st += 2) {
        const ly = yBottom - st * (lineGap / 2);
        out += `<line x1="${(nx - 7.5).toFixed(1)}" y1="${ly}" x2="${(nx + 7.5).toFixed(1)}" y2="${ly}" stroke="${strokeColor}" stroke-width="1"/>`;
      }
    }
    return out;
  }

  let sheetDirty = false;

  function renderSheetMusic(force = false) {
    const host = document.getElementById("sheetMusicHost");
    if (!host) return;
    if (!force && !isComposePaneActive("paneSheet")) {
      sheetDirty = true;
      return;
    }
    sheetDirty = false;

    const partMode = document.getElementById("sheetPartSelect")?.value || "all";
    const ts = state.timeSignature || "4/4";
    const itemKey = CIRCLE_DATA[state.selectedIndex];
    const accCount = itemKey.accCount || 0;
    const accSym = (state.selectedIndex === 6 && state.useFlatTritone) ? "♭" : (itemKey.accType === "b" ? "♭" : "♯");
    const measures = buildScoreMeasures();

    const partSpecsAll = [
      { id: "melody",  label: "Melodía",  clef: "treble", lines: 5, gap: 8,  height: 76 },
      { id: "chords",  label: "Acordes",  clef: "treble", lines: 5, gap: 8,  height: 76 },
      { id: "guitar",  label: "Guit. TAB", clef: "tab6",  lines: 6, gap: 8,  height: 78 },
      { id: "bass",    label: "Bajo",     clef: "bass",   lines: 5, gap: 8,  height: 76 },
      { id: "drums",   label: "Batería",  clef: "perc",   lines: 5, gap: 8,  height: 76 }
    ];
    const singleSpecs = {
      melody:  [{ id: "melody",  label: "Melodía",   clef: "treble", lines: 5, gap: 9, height: 96 }],
      chords:  [{ id: "chords",  label: "Acordes",   clef: "treble", lines: 5, gap: 9, height: 96 }],
      guitar:  [{ id: "guitar",  label: "Guit. TAB", clef: "tab6",   lines: 6, gap: 9, height: 98 }],
      ukulele: [{ id: "ukulele", label: "Uke. TAB",  clef: "tab4",   lines: 4, gap: 10, height: 84 }],
      bass:    [{ id: "bass",    label: "Bajo",      clef: "bass",   lines: 5, gap: 9, height: 96 }],
      drums:   [{ id: "drums",   label: "Batería",   clef: "perc",   lines: 5, gap: 9, height: 96 }]
    };

    const staves = partMode === "all" ? partSpecsAll : (singleSpecs[partMode] || singleSpecs.melody);
    const barsPerSystem = 4;
    const systems = Math.max(1, Math.ceil(measures.length / barsPerSystem));
    const systemBodyH = staves.reduce((a, s) => a + s.height, 0);
    const systemPadTop = 54;
    const systemGap = 46;
    const totalSysH = systemBodyH + systemGap;

    const w = 920;
    const h = Math.max(180, systemPadTop + systems * totalSysH + 14);
    const leftMargin = 72;
    const staffEnd = w - 18;

    const isPrinting = typeof document !== "undefined" && document.body && (
      document.body.classList.contains("print-sheet") ||
      document.body.classList.contains("print-songbook")
    );
    const chkDark = typeof document !== "undefined" ? document.getElementById("chkSheetDark") : null;
    const isDark = !isPrinting && !!(chkDark && chkDark.checked);
    const isLight = !isDark;
    const pal = {
      bg: isLight ? "#ffffff" : "#0b101b",
      ink: isLight ? "#0f172a" : "#f1f5f9",
      staffLine: isLight ? "#475569" : "rgba(148, 163, 184, 0.42)",
      label: isLight ? "#334155" : "#94a3b8",
      rest: "#64748b",
      secTitle: isLight ? "#0f172a" : "#ffffff",
      chordLabel: isLight ? "#0f172a" : "#ffffff",
      harmony: isLight ? "#6d28d9" : "#a78bfa"
    };

    let svg = `<svg class="sheet-svg" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg">`;
    svg += `<rect width="${w}" height="${h}" rx="10" fill="${pal.bg}"/>`;

    for (let sys = 0; sys < systems; sys++) {
      const sysBaseY = systemPadTop + sys * totalSysH;
      const sysBars = measures.slice(sys * barsPerSystem, (sys + 1) * barsPerSystem);
      const firstStaffTop = sysBaseY;
      const lastStaff = staves[staves.length - 1];
      const lastStaffTop = sysBaseY + systemBodyH - lastStaff.height;
      const lastStaffBottom = lastStaffTop + (lastStaff.lines - 1) * lastStaff.gap;

      // Corchete izquierdo conectando todos los pentagramas del sistema
      if (staves.length > 1) {
        svg += `<line x1="${leftMargin}" y1="${firstStaffTop}" x2="${leftMargin}" y2="${lastStaffBottom}" stroke="${pal.ink}" stroke-width="2.4"/>`;
        svg += `<path d="M ${leftMargin - 5} ${firstStaffTop - 3} Q ${leftMargin - 10} ${firstStaffTop} ${leftMargin - 6} ${firstStaffTop + 8}" fill="none" stroke="${pal.ink}" stroke-width="2"/>`;
        svg += `<path d="M ${leftMargin - 5} ${lastStaffBottom + 3} Q ${leftMargin - 10} ${lastStaffBottom} ${leftMargin - 6} ${lastStaffBottom - 8}" fill="none" stroke="${pal.ink}" stroke-width="2"/>`;
      }

      let curStaffY = sysBaseY;
      staves.forEach((st, staffIdx) => {
        const yTop = curStaffY;
        const gap = st.gap;
        const yBottom = yTop + (st.lines - 1) * gap;

        // Etiqueta del instrumento a la izquierda
        svg += `<text x="${leftMargin - 10}" y="${(yTop + yBottom) / 2 + 4}" text-anchor="end" font-size="10.5" font-weight="800" fill="${pal.label}">${st.label}</text>`;

        // Líneas del pentagrama / tablatura
        for (let l = 0; l < st.lines; l++) {
          const ly = yTop + l * gap;
          svg += `<line x1="${leftMargin}" y1="${ly}" x2="${staffEnd}" y2="${ly}" stroke="${pal.staffLine}" stroke-width="0.95"/>`;
        }

        // Clave, armadura y compás
        let contentX = leftMargin + 34;
        if (st.clef === "treble") {
          svg += `<text x="${leftMargin + 4}" y="${yBottom - 2}" font-size="34" fill="${pal.ink}" font-family="serif">𝄞</text>`;
        } else if (st.clef === "bass") {
          svg += `<text x="${leftMargin + 4}" y="${yTop + 26}" font-size="29" fill="${pal.ink}" font-family="serif">𝄢</text>`;
        } else if (st.clef === "perc") {
          svg += `<rect x="${leftMargin + 10}" y="${yTop + gap}" width="4" height="${gap * 2}" fill="${pal.ink}"/>`;
          svg += `<rect x="${leftMargin + 17}" y="${yTop + gap}" width="4" height="${gap * 2}" fill="${pal.ink}"/>`;
        } else {
          const midY = (yTop + yBottom) / 2;
          svg += `<text x="${leftMargin + 14}" y="${midY - 8}" text-anchor="middle" font-size="10.5" font-weight="900" fill="${pal.ink}">T</text>`;
          svg += `<text x="${leftMargin + 14}" y="${midY + 3}" text-anchor="middle" font-size="10.5" font-weight="900" fill="${pal.ink}">A</text>`;
          svg += `<text x="${leftMargin + 14}" y="${midY + 14}" text-anchor="middle" font-size="10.5" font-weight="900" fill="${pal.ink}">B</text>`;
        }

        if ((st.clef === "treble" || st.clef === "bass") && accCount > 0) {
          svg += `<text x="${contentX}" y="${yTop + 13}" font-size="12" font-weight="700" fill="${pal.ink}">${accSym.repeat(Math.min(5, accCount))}</text>`;
          contentX += Math.min(5, accCount) * 7.5 + 6;
        }
        if (sys === 0 && st.clef !== "tab6" && st.clef !== "tab4") {
          const [num, den] = ts.split("/");
          svg += `<text x="${contentX}" y="${yTop + 14}" font-size="13.5" font-weight="800" fill="${pal.ink}">${num}</text>`;
          svg += `<text x="${contentX}" y="${yTop + 30}" font-size="13.5" font-weight="800" fill="${pal.ink}">${den}</text>`;
          contentX += 18;
        }

        const barW = (staffEnd - contentX) / Math.max(1, sysBars.length);

        sysBars.forEach((m, bIdx) => {
          const bx = contentX + bIdx * barW;
          const isFinalBar = (sys === systems - 1 && bIdx === sysBars.length - 1);
          svg += `<line x1="${(bx + barW).toFixed(1)}" y1="${yTop}" x2="${(bx + barW).toFixed(1)}" y2="${yBottom}" stroke="${pal.ink}" stroke-width="${isFinalBar ? 2.4 : 0.95}"/>`;

          // Encabezado de sección y cifrado americano sobre el primer pentagrama del sistema
          if (staffIdx === 0) {
            if (m.secTitle) {
              svg += `<text x="${(bx + 4).toFixed(1)}" y="${yTop - 37}" font-size="9.5" font-weight="800" fill="${pal.secTitle}">${m.secTitle.toUpperCase()}</text>`;
            }
            if (m.chordLabel) {
              svg += `<text x="${(bx + 6).toFixed(1)}" y="${yTop - 24}" font-size="11.5" font-weight="800" fill="${pal.chordLabel}">${m.chordLabel}</text>`;
            }
          }

          // --- PENTAGRAMA 1: MELODÍA (+ 2ª VOZ) ---
          if (st.id === "melody") {
            if (m.melodyMuted || !m.melodyNotes.length) {
              svg += `<rect x="${(bx + barW / 2 - 6).toFixed(1)}" y="${yTop + gap}" width="12" height="4" fill="${pal.rest}"/>`;
            } else {
              m.melodyNotes.forEach(n => {
                const relS = n.step - m.startEighth;
                const nx = bx + 15 + (relS / m.eighthsPerBar) * (barW - 24);
                const pos = midiToTreblePos(n.midi);
                const ny = yBottom - pos.step * (gap / 2);
                svg += drawLedgerLines(nx, pos.step, yBottom, gap, pal.ink);
                if (pos.accSym) svg += `<text x="${(nx - 11).toFixed(1)}" y="${(ny + 3.5).toFixed(1)}" font-size="10.5" font-weight="700" fill="${pal.ink}">${pos.accSym}</text>`;
                const isHollow = (n.len || 1) >= 4;
                svg += `<ellipse cx="${nx.toFixed(1)}" cy="${ny.toFixed(1)}" rx="4.7" ry="3.4" transform="rotate(-18 ${nx.toFixed(1)} ${ny.toFixed(1)})" fill="${isHollow ? pal.bg : pal.ink}" stroke="${pal.ink}" stroke-width="1.4"/>`;
                const stemDown = pos.step >= 4;
                const sx = stemDown ? nx - 4 : nx + 4;
                const sy2 = stemDown ? ny + 22 : ny - 22;
                svg += `<line x1="${sx.toFixed(1)}" y1="${ny.toFixed(1)}" x2="${sx.toFixed(1)}" y2="${sy2.toFixed(1)}" stroke="${pal.ink}" stroke-width="1.2"/>`;
                if ((n.len || 1) === 1) {
                  svg += `<path d="M ${sx.toFixed(1)} ${sy2.toFixed(1)} q 6 ${stemDown ? -5 : 5} 4 ${stemDown ? -10 : 10}" fill="none" stroke="${pal.ink}" stroke-width="1.3"/>`;
                }
                // 2ª voz armónica si está activa
                if (m.harmonyInterval) {
                  const hm = StudioTheory.getHarmonyMidiNote(n.midi, m.harmonyInterval, m.chord);
                  if (hm) {
                    const hp = midiToTreblePos(hm);
                    const hy = yBottom - hp.step * (gap / 2);
                    svg += drawLedgerLines(nx, hp.step, yBottom, gap, pal.ink);
                    svg += `<ellipse cx="${nx.toFixed(1)}" cy="${hy.toFixed(1)}" rx="4.3" ry="3.1" transform="rotate(-18 ${nx.toFixed(1)} ${hy.toFixed(1)})" fill="${isHollow ? pal.bg : pal.harmony}" stroke="${pal.harmony}" stroke-width="1.3"/>`;
                  }
                }
              });
            }
          }

          // --- PENTAGRAMA 2: ACORDES / PIANO (NOTAS APILADAS) ---
          if (st.id === "chords") {
            if (m.chordsMuted || !m.voiced.upperNotes.length) {
              svg += `<rect x="${(bx + barW / 2 - 6).toFixed(1)}" y="${yTop + gap}" width="12" height="4" fill="${pal.rest}"/>`;
            } else {
              const positions = m.voiced.upperNotes.map(midi => midiToTreblePos(midi));
              const hitXs = m.beatsPerBar >= 4 ? [bx + 20, bx + barW * 0.54] : [bx + 22];
              hitXs.forEach(nx => {
                let minY = 9999, maxY = -9999;
                positions.forEach(pos => {
                  const ny = yBottom - pos.step * (gap / 2);
                  minY = Math.min(minY, ny);
                  maxY = Math.max(maxY, ny);
                  svg += drawLedgerLines(nx, pos.step, yBottom, gap, pal.ink);
                  if (pos.accSym) svg += `<text x="${(nx - 11).toFixed(1)}" y="${(ny + 3.5).toFixed(1)}" font-size="10" font-weight="700" fill="${pal.ink}">${pos.accSym}</text>`;
                  svg += `<ellipse cx="${nx.toFixed(1)}" cy="${ny.toFixed(1)}" rx="4.6" ry="3.3" transform="rotate(-18 ${nx.toFixed(1)} ${ny.toFixed(1)})" fill="${pal.bg}" stroke="${pal.ink}" stroke-width="1.5"/>`;
                });
                const stemDown = staffIdx === 0 && minY <= yTop + 4;
                const sx = stemDown ? nx - 4.3 : nx + 4.3;
                const sy1 = stemDown ? minY : maxY;
                const sy2 = stemDown ? maxY + 20 : minY - 20;
                svg += `<line x1="${sx.toFixed(1)}" y1="${sy1.toFixed(1)}" x2="${sx.toFixed(1)}" y2="${sy2.toFixed(1)}" stroke="${pal.ink}" stroke-width="1.2"/>`;
              });
            }
          }

          // --- PENTAGRAMA 3: TABLATURA GUITARRA (6c) / UKELELE (4c) ---
          if (st.id === "guitar" || st.id === "ukulele") {
            const frets = st.id === "guitar" ? m.guitarFrets : m.ukuleleFrets;
            const nStr = st.lines;
            if (!m.chordsMuted && frets.length === nStr) {
              const strumXs = m.beatsPerBar >= 4 ? [bx + 22, bx + barW * 0.55] : [bx + 24];
              strumXs.forEach(nx => {
                for (let s = 0; s < nStr; s++) {
                  const f = frets[s];
                  if (f < 0) continue;
                  // En TAB, cuerda aguda arriba (índice nStr - 1) y grave abajo (índice 0)
                  const lineIdx = (nStr - 1) - s;
                  const ty = yTop + lineIdx * gap;
                  svg += `<rect x="${(nx - 6).toFixed(1)}" y="${(ty - 5).toFixed(1)}" width="12" height="10" fill="${pal.bg}"/>`;
                  svg += `<text x="${nx.toFixed(1)}" y="${(ty + 3.2).toFixed(1)}" text-anchor="middle" font-size="9.5" font-weight="800" fill="${pal.ink}">${f}</text>`;
                }
              });
            }
          }

          // --- PENTAGRAMA 4: BAJO ELÉCTRICO (CLAVE DE FA) ---
          if (st.id === "bass") {
            if (!m.bassNotes.length) {
              svg += `<rect x="${(bx + barW / 2 - 6).toFixed(1)}" y="${yTop + gap}" width="12" height="4" fill="${pal.rest}"/>`;
            } else {
              m.bassNotes.forEach(bn => {
                const nx = bx + 15 + (bn.step16 / m.barSteps) * (barW - 24);
                const pos = midiToBassPos(bn.midi);
                const ny = yBottom - pos.step * (gap / 2);
                svg += drawLedgerLines(nx, pos.step, yBottom, gap, pal.ink);
                if (pos.accSym) svg += `<text x="${(nx - 11).toFixed(1)}" y="${(ny + 3.5).toFixed(1)}" font-size="10" font-weight="700" fill="${pal.ink}">${pos.accSym}</text>`;
                const isHollow = bn.len16 >= 8;
                svg += `<ellipse cx="${nx.toFixed(1)}" cy="${ny.toFixed(1)}" rx="4.7" ry="3.4" transform="rotate(-18 ${nx.toFixed(1)} ${ny.toFixed(1)})" fill="${isHollow ? pal.bg : pal.ink}" stroke="${pal.ink}" stroke-width="1.4"/>`;
                const stemDown = pos.step >= 4;
                const sx = stemDown ? nx - 4 : nx + 4;
                const sy2 = stemDown ? ny + 21 : ny - 21;
                svg += `<line x1="${sx.toFixed(1)}" y1="${ny.toFixed(1)}" x2="${sx.toFixed(1)}" y2="${sy2.toFixed(1)}" stroke="${pal.ink}" stroke-width="1.2"/>`;
              });
            }
          }

          // --- PENTAGRAMA 5: BATERÍA (CLAVE DE PERCUSIÓN) ---
          if (st.id === "drums") {
            if (!m.drumHits.length) {
              svg += `<rect x="${(bx + barW / 2 - 6).toFixed(1)}" y="${yTop + gap}" width="12" height="4" fill="${pal.rest}"/>`;
            } else {
              m.drumHits.forEach(dh => {
                const nx = bx + 13 + (dh.step16 / m.barSteps) * (barW - 22);
                // Bombo / Tom (espacio inferior, plica hacia abajo)
                if (dh.kick || dh.tom) {
                  const ky = yBottom - (dh.kick ? 1 : 3) * (gap / 2);
                  svg += `<ellipse cx="${nx.toFixed(1)}" cy="${ky.toFixed(1)}" rx="4.2" ry="3.1" fill="${pal.ink}"/>`;
                  svg += `<line x1="${(nx - 3.8).toFixed(1)}" y1="${ky.toFixed(1)}" x2="${(nx - 3.8).toFixed(1)}" y2="${(ky + 16).toFixed(1)}" stroke="${pal.ink}" stroke-width="1.15"/>`;
                }
                // Caja / Clap / Rim + Hi-Hat / Open Hat / Ride / Crash (× arriba, plica hacia arriba)
                let topY = null;
                if (dh.snare || dh.clap || dh.rim) {
                  const sy = yBottom - 5 * (gap / 2);
                  topY = sy;
                  svg += `<ellipse cx="${nx.toFixed(1)}" cy="${sy.toFixed(1)}" rx="4.2" ry="3.1" fill="${pal.ink}"/>`;
                }
                if (dh.hat || dh.openHat || dh.ride || dh.crash) {
                  const hy = yBottom - (dh.crash ? 10 : (dh.ride ? 8 : 9)) * (gap / 2);
                  topY = topY !== null ? Math.min(topY, hy) : hy;
                  svg += `<text x="${nx.toFixed(1)}" y="${(hy + 3.2).toFixed(1)}" text-anchor="middle" font-size="11" font-weight="800" fill="${pal.ink}">×</text>`;
                  if (dh.openHat || dh.crash) {
                    svg += `<circle cx="${nx.toFixed(1)}" cy="${(hy - 7).toFixed(1)}" r="2.6" fill="none" stroke="${pal.ink}" stroke-width="1.1"/>`;
                  }
                }
                if (topY !== null) {
                  const bottomUp = (dh.snare || dh.clap || dh.rim) ? (yBottom - 5 * (gap / 2)) : topY;
                  svg += `<line x1="${(nx + 3.8).toFixed(1)}" y1="${bottomUp.toFixed(1)}" x2="${(nx + 3.8).toFixed(1)}" y2="${(topY - 15).toFixed(1)}" stroke="${pal.ink}" stroke-width="1.1"/>`;
                }
              });
            }
          }
        });

        curStaffY += st.height;
      });
      // Zonas interactivas por compás (cursor en vivo + clic para reproducir desde este compás)
      const firstBarContentX = leftMargin + 34 + (accCount > 0 ? Math.min(5, accCount) * 7.5 + 6 : 0) + (sys === 0 ? 18 : 0);
      const hitBarW = (staffEnd - firstBarContentX) / Math.max(1, sysBars.length);
      sysBars.forEach((m, bIdx) => {
        const bx = firstBarContentX + bIdx * hitBarW;
        svg += `<rect class="sheet-bar-hit" data-sec="${m.secIdx}" data-bar="${m.barInSec}" data-chord="${m.chordIdx}" x="${bx.toFixed(1)}" y="${(firstStaffTop - 4).toFixed(1)}" width="${hitBarW.toFixed(1)}" height="${(lastStaffBottom - firstStaffTop + 10).toFixed(1)}" rx="4" fill="transparent" style="cursor:pointer;"><title>Clic para reproducir desde ${m.chordLabel || "este compás"}</title></rect>`;
      });
    }

    svg += `</svg>`;
    host.innerHTML = svg;

    host.querySelectorAll(".sheet-bar-hit").forEach(rect => {
      rect.addEventListener("click", () => {
        const sIdx = parseInt(rect.dataset.sec, 10) || 0;
        const cIdx = parseInt(rect.dataset.chord, 10) || 0;
        state.selectedSectionIdx = sIdx;
        state.selectedChordIdx = cIdx;
        startPlayback(null, { secIdx: sIdx, chordIdx: cIdx });
        showToast(`Reproduciendo desde Sección ${sIdx + 1} · Compás ${cIdx + 1}`);
      });
    });
  }

  // Exportar MusicXML 3.1 Multi-Parte (P1 Melodía, P2 Acordes/Piano, P3 Bajo Clave de Fa, P4 Batería)
  const XML_KIND = {
    maj: "major", min: "minor", "7": "dominant", maj7: "major-seventh", m7: "minor-seventh",
    dim: "diminished", aug: "augmented", sus2: "suspended-second", sus4: "suspended-fourth",
    add9: "major", "6": "major-sixth", m6: "minor-sixth", maj9: "major-ninth",
    m9: "minor-ninth", "9": "dominant-ninth", "11": "dominant-11th", "13": "dominant-13th",
    m7b5: "half-diminished", "7b9": "dominant"
  };

  function exportMusicXML() {
    const ts = state.timeSignature || "4/4";
    const [tsNum, tsDen] = ts.split("/");
    const item = CIRCLE_DATA[state.selectedIndex];
    const fifths = (state.selectedIndex === 6 && state.useFlatTritone) ? -6 : (item.accType === "b" ? -item.accCount : item.accCount);
    const measures = buildScoreMeasures();
    const DIV4_TOKENS = [
      [16, "whole", false], [12, "half", true], [8, "half", false],
      [6, "quarter", true], [4, "quarter", false], [3, "eighth", true],
      [2, "eighth", false], [1, "16th", false]
    ];
    const splitDiv4 = (total) => {
      const parts = [];
      let rem = Math.max(1, Math.round(total));
      while (rem > 0) {
        const tok = DIV4_TOKENS.find(([v]) => v <= rem) || [1, "16th", false];
        parts.push(tok);
        rem -= tok[0];
      }
      return parts;
    };
    const restXml = (total) => splitDiv4(total).map(([d, tp, dot]) =>
      `<note><rest/><duration>${d}</duration><type>${tp}</type>${dot ? "<dot/>" : ""}</note>`
    ).join("");
    const pitchedXml = (midis, total) => {
      const parts = splitDiv4(total);
      return parts.map(([d, tp, dot], pi) => {
        const tieStart = pi < parts.length - 1 ? '<tie type="start"/>' : "";
        const tieStop = pi > 0 ? '<tie type="stop"/>' : "";
        return midis.map((midi, ni) =>
          `<note>${ni > 0 ? "<chord/>" : ""}${pitchXml(midi)}<duration>${d}</duration>${tieStop}${tieStart}<type>${tp}</type>${dot ? "<dot/>" : ""}</note>`
        ).join("");
      }).join("");
    };

    let xml = `<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE score-partwise PUBLIC "-//Recordare//DTD MusicXML 3.1 Partwise//EN" "http://www.musicxml.org/dtds/partwise.dtd">\n`;
    xml += `<score-partwise version="3.1"><work><work-title>Compositor v1 — Partitura General</work-title></work>`;
    xml += `<part-list>`
      + `<score-part id="P1"><part-name>Melodía</part-name></score-part>`
      + `<score-part id="P2"><part-name>Acordes / Piano</part-name></score-part>`
      + `<score-part id="P3"><part-name>Bajo Eléctrico</part-name></score-part>`
      + `<score-part id="P4"><part-name>Batería</part-name></score-part>`
      + `</part-list>`;

    const pitchXml = (midi) => {
      const sp = spellMidiForActiveKey(midi);
      return `<pitch><step>${sp.letter}</step>${sp.alter ? `<alter>${sp.alter}</alter>` : ""}<octave>${sp.oct}</octave></pitch>`;
    };

    // P1: Melodía + Cifrado (divisions = 4 semicorcheas por negra)
    xml += `<part id="P1">`;
    measures.forEach((m, idx) => {
      xml += `<measure number="${idx + 1}">`;
      if (idx === 0) {
        xml += `<attributes><divisions>4</divisions><key><fifths>${fifths}</fifths></key><time><beats>${tsNum}</beats><beat-type>${tsDen}</beat-type></time><clef><sign>G</sign><line>2</line></clef></attributes>`;
        xml += `<direction placement="above"><sound tempo="${state.bpm}"/></direction>`;
      }
      if (m.chord) {
        const spR = spellMidiForActiveKey(60 + mod12(m.chord.root));
        xml += `<harmony><root><root-step>${spR.letter}</root-step>${spR.alter ? `<root-alter>${spR.alter}</root-alter>` : ""}</root><kind>${XML_KIND[m.chord.quality] || "major"}</kind></harmony>`;
      }
      let cursor = 0;
      const barDivs = m.barSteps;
      (m.melodyMuted ? [] : m.melodyNotes).forEach(n => {
        const s16 = (n.step - m.startEighth) * 2;
        if (s16 > cursor) {
          xml += restXml(s16 - cursor);
          cursor = s16;
        }
        const dur16 = Math.min((n.len || 1) * 2, barDivs - cursor);
        if (dur16 > 0) {
          const noteMidis = [n.midi];
          if (m.harmonyInterval) {
            const hm = StudioTheory.getHarmonyMidiNote(n.midi, m.harmonyInterval, m.chord);
            if (hm) noteMidis.push(hm);
          }
          xml += pitchedXml(noteMidis, dur16);
          cursor += dur16;
        }
      });
      if (cursor < barDivs) xml += restXml(barDivs - cursor);
      xml += `</measure>`;
    });
    xml += `</part>`;

    // P2: Acordes / Piano
    xml += `<part id="P2">`;
    measures.forEach((m, idx) => {
      xml += `<measure number="${idx + 1}">`;
      if (idx === 0) {
        xml += `<attributes><divisions>4</divisions><key><fifths>${fifths}</fifths></key><time><beats>${tsNum}</beats><beat-type>${tsDen}</beat-type></time><clef><sign>G</sign><line>2</line></clef></attributes>`;
      }
      if (m.chordsMuted || !m.voiced.upperNotes.length) {
        xml += restXml(m.barSteps);
      } else {
        xml += pitchedXml(m.voiced.upperNotes, m.barSteps);
      }
      xml += `</measure>`;
    });
    xml += `</part>`;

    // P3: Bajo Eléctrico (Clave de Fa)
    xml += `<part id="P3">`;
    measures.forEach((m, idx) => {
      xml += `<measure number="${idx + 1}">`;
      if (idx === 0) {
        xml += `<attributes><divisions>4</divisions><key><fifths>${fifths}</fifths></key><time><beats>${tsNum}</beats><beat-type>${tsDen}</beat-type></time><clef><sign>F</sign><line>4</line></clef></attributes>`;
      }
      let cursor = 0;
      m.bassNotes.forEach((bn, bIdx) => {
        if (bn.step16 > cursor) {
          xml += restXml(bn.step16 - cursor);
          cursor = bn.step16;
        }
        const nextSt = m.bassNotes[bIdx + 1] ? m.bassNotes[bIdx + 1].step16 : m.barSteps;
        const dur = Math.max(1, Math.min(bn.len16, nextSt - cursor));
        xml += pitchedXml([bn.midi], dur);
        cursor += dur;
      });
      if (cursor < m.barSteps) xml += restXml(m.barSteps - cursor);
      xml += `</measure>`;
    });
    xml += `</part>`;

    // P4: Batería (Clave de Percusión)
    xml += `<part id="P4">`;
    measures.forEach((m, idx) => {
      xml += `<measure number="${idx + 1}">`;
      if (idx === 0) {
        xml += `<attributes><divisions>4</divisions><time><beats>${tsNum}</beats><beat-type>${tsDen}</beat-type></time><clef><sign>percussion</sign><line>2</line></clef></attributes>`;
      }
      let cursor = 0;
      m.drumHits.forEach((dh, dIdx) => {
        if (dh.step16 > cursor) {
          xml += restXml(dh.step16 - cursor);
          cursor = dh.step16;
        }
        const nextSt = m.drumHits[dIdx + 1] ? m.drumHits[dIdx + 1].step16 : m.barSteps;
        const dur = Math.max(1, Math.min(2, nextSt - cursor));
        const [dVal, dType, dDot] = splitDiv4(dur)[0];
        const voices = [];
        if (dh.kick) voices.push(["F", 4, "normal"]);
        if (dh.tom) voices.push(["A", 4, "normal"]);
        if (dh.snare || dh.clap || dh.rim) voices.push(["C", 5, "normal"]);
        if (dh.hat || dh.openHat || dh.ride || dh.crash) voices.push([dh.ride ? "F" : "G", 5, "x"]);
        voices.forEach(([ds, doct, head], vi) => {
          xml += `<note>${vi > 0 ? "<chord/>" : ""}<unpitched><display-step>${ds}</display-step><display-octave>${doct}</display-octave></unpitched><duration>${dVal}</duration><type>${dType}</type>${dDot ? "<dot/>" : ""}${head === "x" ? "<notehead>x</notehead>" : ""}</note>`;
        });
        cursor += dur;
      });
      if (cursor < m.barSteps) xml += restXml(m.barSteps - cursor);
      xml += `</measure>`;
    });
    xml += `</part></score-partwise>`;

    const blob = new Blob([xml], { type: "application/vnd.recordare.musicxml+xml" });
    triggerDownload(blob, `compositor-partitura-general.musicxml`);
    showToast("Partitura General MusicXML (4 instrumentos) descargada");
  }

  // ============================================================
  // 10. EXPORTAR 4 STEMS SEPARADOS (ACORDES / BAJO / BATERÍA / MELODÍA)
  // ============================================================
  async function exportStemsWAV(stemFilter = "all") {
    const plan = buildPlaybackPlan(null);
    if (!plan.items.length) {
      showToast("Añade al menos un acorde antes de exportar WAV");
      return;
    }
    const allStems = [
      { id: "chords", label: "acordes" },
      { id: "bass",   label: "bajo" },
      { id: "drums",  label: "bateria" },
      { id: "melody", label: "melodia" }
    ];
    const stems = stemFilter === "mix"
      ? [{ id: null, label: "mix" }]
      : (stemFilter && stemFilter !== "all" ? allStems.filter(s => s.id === stemFilter) : allStems);
    if (!stems.length) return;
    const overdubInfo = window.StudioAudio && StudioAudio.getOverdubState ? StudioAudio.getOverdubState() : { hasBuffer: false };
    const includeOverdub = stemFilter === "all" && overdubInfo.hasBuffer && overdubInfo.buffer;
    const totalStemCount = stems.length + (includeOverdub ? 1 : 0);
    showToast(totalStemCount === 1
      ? `Renderizando ${stems[0].label}.wav...`
      : `Renderizando ${totalStemCount} stems separados en WAV...`);

    try {
      const sampleRate = 44100;
      const beatSec = 60 / state.bpm;
      const stepSec = beatSec / 4;
      const totalSec = plan.totalBeats * beatSec + 1.2;
      const OfflineCtx = window.OfflineAudioContext || window.webkitOfflineAudioContext;
      const soundType = document.getElementById("soundSelect")?.value || "grand";
      const totalSteps = plan.totalBeats * 4;
      const baseName = `compositor-stem-${state.bpm}bpm`;

      for (const st of stems) {
        const offCtx = new OfflineCtx(2, Math.ceil(totalSec * sampleRate), sampleRate);
        if (window.StudioAudio && window.StudioAudio.preloadActiveBanks) {
          await window.StudioAudio.preloadActiveBanks(offCtx);
        }
        const prevVoicingRef = { lastUpper: null };
        for (let step = 0; step < totalSteps; step++) {
          const curBeat = step / 4;
          const item = plan.items.find(it => curBeat >= it.startBeat - 1e-6 && curBeat < it.endBeat - 1e-6);
          if (item) {
            const stepInChord = Math.max(0, Math.round(step - item.startBeat * 4));
            const globalSecStep = Math.round(item.secBeatOffset * 4) + stepInChord;
            StudioAudio.scheduleEnhancedStep(offCtx, offCtx.destination, item, stepInChord, globalSecStep, 0.04 + step * stepSec, beatSec, state.style, soundType, state.volumes, false, state.timeSignature, state.fx, state.melodyTimbre, prevVoicingRef, st.id);
          }
        }
        const rendered = await offCtx.startRendering();
        const wavBlob = encodeWavFromAudioBuffer(rendered);
        triggerDownload(wavBlob, `${baseName}-${st.label}.wav`);
      }
      if (includeOverdub) {
        const wavOverdub = encodeWavFromAudioBuffer(overdubInfo.buffer);
        triggerDownload(wavOverdub, `${baseName}-overdub.wav`);
      }
      showToast(totalStemCount === 1 ? `WAV (${stems[0].label}) descargado` : `${totalStemCount} Stems WAV descargados`);
    } catch (err) {
      console.error(err);
      showToast("Error al renderizar stems");
    }
  }

  // ============================================================
  // 11. ACTUALIZACIÓN GENERAL E INICIALIZACIÓN DE EVENTOS
  // ============================================================
  function isComposePaneActive(paneId) {
    const el = document.getElementById(paneId);
    return !!(el && el.classList.contains("active"));
  }

  function renderAllCompose() {
    if (isComposePaneActive("paneArrange")) {
      renderDrumEditor();
    } else {
      syncDrumMetaAnd3D();
    }
    const labDet = document.getElementById("labCollapsible");
    if ((!labDet || labDet.open) && isComposePaneActive("paneLabHarmony")) {
      renderTensionCurve();
    }
    if (isComposePaneActive("paneLyrics")) renderLyricsMetrics();
    if (isComposePaneActive("paneSheet")) renderSheetMusic();
    // Sincronizar selector de 2ª voz y pedal tone de la sección activa
    const sec = state.sections[state.selectedSectionIdx];
    const harmSel = document.getElementById("harmonyVoiceSelect");
    if (harmSel && sec) harmSel.value = String(sec.harmonyInterval || 0);
    const pedalSel = document.getElementById("sectionPedalSelect");
    if (pedalSel && sec) {
      const curP = typeof sec.pedalTone === "number" ? String(sec.pedalTone) : "";
      if (typeof window.fillNoteSelect === "function") {
        window.fillNoteSelect(pedalSel, { offLabel: "OFF", current: curP });
      }
    }
    const pivotChk = document.getElementById("chkModulatePivot");
    if (pivotChk && sec) pivotChk.checked = sec.modulatePivot !== false;
    updateModulationPreview(sec);
  }

  // Muestra la tonalidad de destino junto al selector de modulación
  function updateModulationPreview(sec) {
    const el = document.getElementById("modulateTargetPreview");
    const sel = document.getElementById("modulateSemiSelect");
    if (!el || !sel || !state) return;
    const semi = parseInt(sel.value, 10);
    if (!sec || !Number.isFinite(semi) || semi === 0) {
      el.textContent = "";
      return;
    }
    const base = typeof sec.tonicRoot === "number"
      ? sec.tonicRoot
      : (window.StudioTheory && StudioTheory.getActiveTonicRoot ? StudioTheory.getActiveTonicRoot() : 0);
    const target = mod12(base + semi);
    const isMinor = !!(state && (state.isMinorCenter || state.mode === "minor"));
    el.textContent = `${semi > 0 ? "+" : ""}${semi} → ${getNoteLabel(target)} ${isMinor ? "menor" : "mayor"}`;
  }

  function initCompose() {
    // Plantillas de canción completa
    document.querySelectorAll("[data-song-template]").forEach(btn => {
      btn.addEventListener("click", () => applySongStructure(btn.dataset.songTemplate));
    });

    // Modulación por sección
    document.getElementById("btnModulateSection")?.addEventListener("click", () => {
      const semi = parseInt(document.getElementById("modulateSemiSelect")?.value || "2", 10);
      const pivot = !!document.getElementById("chkModulatePivot")?.checked;
      const sec = state.sections[state.selectedSectionIdx];
      if (sec) sec.modulatePivot = pivot;
      modulateActiveSection(semi, pivot);
    });

    // Recordar la preferencia de Puente V7 por sección
    document.getElementById("chkModulatePivot")?.addEventListener("change", (e) => {
      const sec = state.sections[state.selectedSectionIdx];
      if (sec) sec.modulatePivot = !!e.target.checked;
    });

    // Previsualización de tonalidad al cambiar el intervalo
    document.getElementById("modulateSemiSelect")?.addEventListener("change", () => {
      updateModulationPreview(state.sections[state.selectedSectionIdx]);
    });

    // Restablecer nota pedal y modulación de la sección activa
    document.getElementById("btnResetSectionFx")?.addEventListener("click", () => {
      const sec = state.sections[state.selectedSectionIdx];
      if (!sec) return;
      if (window.StudioUI) window.StudioUI.pushUndoSnapshot();
      sec.pedalTone = null;
      sec.modulatePivot = true;
      const modSel = document.getElementById("modulateSemiSelect");
      if (modSel) modSel.value = modSel.options[0]?.value || "2";
      const pivotChk = document.getElementById("chkModulatePivot");
      if (pivotChk) pivotChk.checked = true;
      renderAllCompose();
      showToast("Nota pedal y controles de modulación restablecidos");
    });

    // Pedal Tone por sección
    document.getElementById("sectionPedalSelect")?.addEventListener("change", (e) => {
      const sec = state.sections[state.selectedSectionIdx];
      if (!sec) return;
      if (window.StudioUI) window.StudioUI.pushUndoSnapshot();
      sec.pedalTone = e.target.value === "" ? null : parseInt(e.target.value, 10);
      showToast(sec.pedalTone !== null ? `Nota pedal fijada en ${getNoteLabel(sec.pedalTone)}` : "Nota pedal desactivada");
    });

    // Open Voicing Drop-2 toggle
    document.getElementById("chkOpenVoicing")?.addEventListener("change", (e) => {
      state.openVoicing = e.target.checked;
      if (window.StudioUI) window.StudioUI.renderAllStudio();
      showToast(state.openVoicing ? "Open Voicing (Drop-2) activado" : "Voicing cerrado estándar");
    });

    // Batería: Fill automático, Estilos, Preview, Cristal 3D y restaurar preset
    const onDrumStyleChange = (e) => applyDrumStylePreset(e.target.value);
    document.getElementById("drumStyleSelect")?.addEventListener("change", onDrumStyleChange);
    document.getElementById("drumStyleSelect2d")?.addEventListener("change", onDrumStyleChange);
    document.getElementById("btnDrumPreview")?.addEventListener("click", toggleDrumPreview);
    document.getElementById("btnDrum3dPreview")?.addEventListener("click", toggleDrumPreview);
    document.getElementById("btnJumpDrum3d")?.addEventListener("click", () => {
      const card = document.getElementById("drumSectionCard");
      if (card && card.offsetParent === null && typeof setWorkspaceMode === "function") {
        setWorkspaceMode("all");
      }
      requestAnimationFrame(() => {
        document.getElementById("drumSectionCard")?.scrollIntoView({ behavior: "smooth", block: "center" });
        startDrum3dLoop();
      });
    });
    document.getElementById("btnDrum3dClearVoice")?.addEventListener("click", () => {
      ensureSelectionValid();
      const sec = state.sections[state.selectedSectionIdx];
      if (!sec) return;
      if (window.StudioUI) window.StudioUI.pushUndoSnapshot();
      if (!sec.customDrums) sec.customDrums = getEffectiveDrumsForSection(sec);
      sec.customDrums[drumSelectedVoice] = [];
      drumVoiceRot[drumSelectedVoice] = 0;
      renderDrumEditor();
      renderSheetMusic();
    });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        stopDrumPreview();
        stopDrum3dLoop();
      } else {
        startDrum3dLoop();
      }
    });
    document.getElementById("chkSectionDrumFill")?.addEventListener("change", (e) => {
      const sec = state.sections[state.selectedSectionIdx];
      if (sec) sec.drumFill = e.target.checked;
    });
    const resetDrumsAction = () => {
      const sec = state.sections[state.selectedSectionIdx];
      if (!sec) return;
      if (window.StudioUI) window.StudioUI.pushUndoSnapshot();
      sec.customDrums = null;
      delete sec.drumStyleKey;
      drumVoiceRot = {};
      renderDrumEditor();
      renderSheetMusic();
      showToast("Batería restaurada al patrón del estilo");
    };
    document.getElementById("btnResetDrums")?.addEventListener("click", resetDrumsAction);
    document.getElementById("btnDrum3dReset")?.addEventListener("click", resetDrumsAction);
    document.getElementById("btnDrum3dAutoSpin")?.addEventListener("click", (e) => {
      drum3dAutoSpin = !drum3dAutoSpin;
      e.currentTarget.classList.toggle("active", drum3dAutoSpin);
      if (drum3dAutoSpin) startDrum3dLoop();
    });
    document.getElementById("btnDrum3dResetView")?.addEventListener("click", () => {
      drum3dRotX = 0.56;
      drum3dRotY = -0.34;
      drum3dVelX = 0;
      drum3dVelY = 0;
      startDrum3dLoop();
    });
    document.getElementById("btnDrum3dViewMode")?.addEventListener("click", () => {
      setDrumViewMode(drumViewMode === "3d" ? "2d" : "3d");
    });
    document.getElementById("btnDrum3dApply")?.addEventListener("change", (ev) => {
      const sel = ev.currentTarget;
      const idx = parseInt(sel.value, 10);
      if (Number.isNaN(idx) || !state.sections[idx]) { sel.value = ""; return; }
      ensureSelectionValid();
      const srcSec = state.sections[state.selectedSectionIdx];
      const targetSec = state.sections[idx];
      if (!srcSec || !targetSec) { sel.value = ""; return; }
      if (window.StudioUI) window.StudioUI.pushUndoSnapshot();
      const eff = getEffectiveDrumsForSection(srcSec);
      const cloned = {};
      DRUM_KIT_VOICES.forEach(v => { cloned[v.key] = [...(eff[v.key] || [])]; });
      targetSec.customDrums = cloned;
      if (srcSec.drumStyleKey) targetSec.drumStyleKey = srcSec.drumStyleKey;
      state.selectedSectionIdx = idx;
      if (typeof renderSequencer === "function") renderSequencer();
      renderDrumEditor();
      renderSheetMusic();
      if (typeof syncLivePlaybackPlan === "function") syncLivePlaybackPlan();
      sel.value = "";
      showToast(`🥁 Patrón aplicado a ${targetSec.title || ("Sección " + (idx + 1))}`);
    });

    // Piano Roll: 2ª Voz, Grabación en vivo, Micrófono y Reharmonizer
    document.getElementById("harmonyVoiceSelect")?.addEventListener("change", (e) => {
      const sec = state.sections[state.selectedSectionIdx];
      if (!sec) return;
      if (window.StudioUI) window.StudioUI.pushUndoSnapshot();
      sec.harmonyInterval = parseInt(e.target.value, 10) || 0;
      if (window.StudioUI) window.StudioUI.renderAllStudio();
      showToast(sec.harmonyInterval ? "2ª voz armónica activada" : "2ª voz desactivada");
    });
    document.getElementById("btnLiveRecMelody")?.addEventListener("click", toggleLiveMelodyRec);
    document.getElementById("btnMicMelody")?.addEventListener("click", toggleMicPitchCapture);
    document.getElementById("btnReharmonize")?.addEventListener("click", renderReharmonizerOptions);

    // Partitura SVG: Cambio de instrumento, tema claro/oscuro, Guardar PDF / Imprimir y Exportar MusicXML
    document.getElementById("sheetPartSelect")?.addEventListener("change", () => renderSheetMusic(true));
    document.getElementById("chkSheetDark")?.addEventListener("change", (e) => {
      const lbl = document.getElementById("sheetThemeLbl");
      if (lbl) lbl.textContent = e.target.checked ? "Oscuro" : "Claro";
      renderSheetMusic(true);
    });
    const printSheet = () => {
      document.body.classList.add("print-sheet");
      renderSheetMusic(true);
      const cleanup = () => {
        document.body.classList.remove("print-sheet");
        renderSheetMusic(true);
        window.removeEventListener("afterprint", cleanup);
      };
      window.addEventListener("afterprint", cleanup);
      window.print();
    };
    document.getElementById("btnPrintSheet")?.addEventListener("click", printSheet);
    // Guardar PDF vive ahora en la sección de partitura: usa el mismo flujo de impresión de la partitura
    document.getElementById("btnPdf")?.addEventListener("click", printSheet);
    document.getElementById("btnExportMusicXml")?.addEventListener("click", exportMusicXML);

    // Exportar Stems / WAV
    document.getElementById("btnExportStems")?.addEventListener("click", () => exportStemsWAV("all"));
    document.getElementById("wavExportSelect")?.addEventListener("change", (e) => {
      const val = e.target.value;
      if (!val) return;
      e.target.value = "";
      exportStemsWAV(val);
    });

    // Asegurar partitura actualizada antes de imprimir aunque la pestaña estuviera oculta
    window.addEventListener("beforeprint", () => { if (sheetDirty) renderSheetMusic(true); });

    renderAllCompose();
    requestAnimationFrame(() => {
      ensureDrum3dCanvas();
      renderDrum3dSidebar();
      startDrum3dLoop();
    });
  }

  window.StudioCompose = {
    applySongStructure,
    modulateActiveSection,
    renderTensionCurve,
    toggleLiveMelodyRec,
    stopLiveMelodyRec,
    isLiveRecording: () => liveRecActive,
    captureLiveNote,
    spellMidiForActiveKey,
    toggleMicPitchCapture,
    renderReharmonizerOptions,
    renderDrumEditor,
    startDrum3dLoop,
    setDrumViewMode,
    stopDrumPreview,
    renderLyricsMetrics,
    renderSheetMusic,
    exportMusicXML,
    exportStemsWAV,
    renderAllCompose,
    initCompose
  };
})();

