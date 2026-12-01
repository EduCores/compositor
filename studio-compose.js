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
    const clampedMidi = Math.max(60, Math.min(79, midiNote));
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
    while (best < 60) best += 12;
    while (best > 79) best -= 12;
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
  // 7. EDITOR DE PATRÓN DE BATERÍA DE 16 PASOS POR SECCIÓN
  // ============================================================
  function getEffectiveDrumsForSection(sec) {
    if (sec.customDrums) return sec.customDrums;
    const patObj = STYLE_PATTERNS[state.style] || STYLE_PATTERNS["Pop 1"];
    const pat = StudioAudio.getMeterDrumPattern(state.timeSignature || "4/4", patObj);
    return {
      kick: [...(pat.kick || [])],
      snare: [...(pat.snare || [])],
      hat: [...(pat.hat || [])],
      openHat: [...(pat.openHat || [])]
    };
  }

  function renderDrumEditor() {
    const grid = document.getElementById("drumGridHost");
    const lbl = document.getElementById("drumSectionLabel");
    const chkFill = document.getElementById("chkSectionDrumFill");
    if (!grid) return;

    ensureSelectionValid();
    const sec = state.sections[state.selectedSectionIdx];
    if (!sec) return;

    if (lbl) lbl.textContent = `${sec.title || ("Sección " + (state.selectedSectionIdx + 1))}${sec.customDrums ? " (Personalizada)" : ` (Estilo ${state.style})`}`;
    if (chkFill) chkFill.checked = sec.drumFill !== false;

    const tsMeta = StudioAudio.getTimeSigMeta(state.timeSignature || "4/4");
    const steps = tsMeta.barSteps;
    const pulseStep = tsMeta.pulseStep;
    const cur = getEffectiveDrumsForSection(sec);
    const rows = [
      { key: "openHat", label: "Open Hat" },
      { key: "hat",     label: "Hi-Hat" },
      { key: "snare",   label: "Caja" },
      { key: "kick",    label: "Bombo" }
    ];

    grid.innerHTML = "";
    grid.style.gridTemplateColumns = `72px repeat(${steps}, minmax(22px, 1fr))`;

    // Cabecera de números de paso
    const corner = document.createElement("div");
    corner.className = "drum-lbl";
    corner.textContent = "Paso";
    grid.appendChild(corner);
    for (let s = 0; s < steps; s++) {
      const h = document.createElement("div");
      const isPulse = s % pulseStep === 0;
      h.className = "drum-step-hdr" + (isPulse ? " beat-one" : "");
      h.textContent = isPulse ? `${s / pulseStep + 1}` : "·";
      grid.appendChild(h);
    }

    rows.forEach(r => {
      const rl = document.createElement("div");
      rl.className = "drum-lbl";
      rl.textContent = r.label;
      grid.appendChild(rl);

      for (let s = 0; s < steps; s++) {
        const pad = document.createElement("button");
        pad.type = "button";
        const active = (cur[r.key] || []).includes(s);
        pad.className = "drum-pad" + (s % pulseStep === 0 ? " beat-start" : "") + (active ? " on" : "");
        pad.setAttribute("aria-label", `${r.label} paso ${s + 1}`);
        pad.addEventListener("click", () => {
          if (window.StudioUI) window.StudioUI.pushUndoSnapshot();
          if (!sec.customDrums) sec.customDrums = getEffectiveDrumsForSection(sec);
          const arr = sec.customDrums[r.key] || (sec.customDrums[r.key] = []);
          const idx = arr.indexOf(s);
          if (idx >= 0) {
            arr.splice(idx, 1);
          } else {
            arr.push(s);
            arr.sort((a, b) => a - b);
            const ctx = getAudioCtx();
            const mixer = StudioAudio.getMixer(ctx, state.fx);
            StudioAudio.playDrumHybrid(ctx, mixer.drumsIn, r.key, ctx.currentTime, 0.85);
          }
          renderDrumEditor();
        });
        grid.appendChild(pad);
      }
    });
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

        // Eventos rítmicos de bajo según estilo/compás/pedal/walking bass
        const nextChordInSec = sec.chords[(chordIdxForBar + 1) % sec.chords.length];
        const nextRoot = nextChordInSec ? nextChordInSec.root : (effectiveChord ? effectiveChord.root : 0);
        const bassHitsRaw = StudioAudio.getSmartBassEvents(sec.bassStyle || "style", ts, effectiveChord, nextRoot, pat);
        const hasFixedBass = !!(effectiveChord && typeof effectiveChord.bass === "number");
        const bassNotes = (sec.mute && sec.mute.bass) ? [] : bassHitsRaw
          .filter(([st]) => st < barSteps)
          .map(([st, off, lenS]) => {
            let bMidi = voiced.bassMidi + (hasFixedBass ? 0 : off);
            while (bMidi > 55) bMidi -= 12;
            while (bMidi < 36) bMidi += 12;
            return { step16: st, len16: lenS || 4, midi: bMidi };
          });

        // Eventos de batería según patrón custom o compás/estilo
        const drumMuted = (sec.mute && sec.mute.drums) || (pat.noDrums && (sec.variation || 1) === 1 && !sec.customDrums);
        const drumHits = [];
        if (!drumMuted) {
          for (let st = 0; st < barSteps; st++) {
            const at = { step16: st, kick: false, snare: false, hat: false, openHat: false, ride: false };
            if ((secDrums.kick || []).includes(st)) at.kick = true;
            if ((secDrums.snare || []).includes(st)) at.snare = true;
            if ((secDrums.openHat || []).includes(st)) at.openHat = true;
            else if ((secDrums.hat || []).includes(st)) at.hat = true;
            if ((pat.drums && pat.drums.ride || []).includes(st) && !sec.customDrums && (ts === "4/4" || ts === "2/2")) at.ride = true;
            if (at.kick || at.snare || at.hat || at.openHat || at.ride) drumHits.push(at);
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

  function drawLedgerLines(nx, step, yBottom, lineGap) {
    let out = "";
    if (step <= -2) {
      for (let st = -2; st >= step; st -= 2) {
        const ly = yBottom - st * (lineGap / 2);
        out += `<line x1="${(nx - 7.5).toFixed(1)}" y1="${ly}" x2="${(nx + 7.5).toFixed(1)}" y2="${ly}" stroke="#0f172a" stroke-width="1"/>`;
      }
    }
    if (step >= 10) {
      for (let st = 10; st <= step; st += 2) {
        const ly = yBottom - st * (lineGap / 2);
        out += `<line x1="${(nx - 7.5).toFixed(1)}" y1="${ly}" x2="${(nx + 7.5).toFixed(1)}" y2="${ly}" stroke="#0f172a" stroke-width="1"/>`;
      }
    }
    return out;
  }

  function renderSheetMusic() {
    const host = document.getElementById("sheetMusicHost");
    if (!host) return;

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
    const systemPadTop = 38;
    const systemGap = 28;
    const totalSysH = systemBodyH + systemGap;

    const w = 920;
    const h = Math.max(165, systemPadTop + systems * totalSysH + 14);
    const leftMargin = 72;
    const staffEnd = w - 18;

    let svg = `<svg class="sheet-svg" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg">`;
    svg += `<rect width="${w}" height="${h}" rx="10" fill="#ffffff"/>`;

    for (let sys = 0; sys < systems; sys++) {
      const sysBaseY = systemPadTop + sys * totalSysH;
      const sysBars = measures.slice(sys * barsPerSystem, (sys + 1) * barsPerSystem);
      const firstStaffTop = sysBaseY;
      const lastStaff = staves[staves.length - 1];
      const lastStaffTop = sysBaseY + systemBodyH - lastStaff.height;
      const lastStaffBottom = lastStaffTop + (lastStaff.lines - 1) * lastStaff.gap;

      // Corchete izquierdo conectando todos los pentagramas del sistema
      if (staves.length > 1) {
        svg += `<line x1="${leftMargin}" y1="${firstStaffTop}" x2="${leftMargin}" y2="${lastStaffBottom}" stroke="#0f172a" stroke-width="2.4"/>`;
        svg += `<path d="M ${leftMargin - 5} ${firstStaffTop - 3} Q ${leftMargin - 10} ${firstStaffTop} ${leftMargin - 6} ${firstStaffTop + 8}" fill="none" stroke="#0f172a" stroke-width="2"/>`;
        svg += `<path d="M ${leftMargin - 5} ${lastStaffBottom + 3} Q ${leftMargin - 10} ${lastStaffBottom} ${leftMargin - 6} ${lastStaffBottom - 8}" fill="none" stroke="#0f172a" stroke-width="2"/>`;
      }

      let curStaffY = sysBaseY;
      staves.forEach((st, staffIdx) => {
        const yTop = curStaffY;
        const gap = st.gap;
        const yBottom = yTop + (st.lines - 1) * gap;

        // Etiqueta del instrumento a la izquierda
        svg += `<text x="${leftMargin - 10}" y="${(yTop + yBottom) / 2 + 4}" text-anchor="end" font-size="10.5" font-weight="800" fill="#334155">${st.label}</text>`;

        // Líneas del pentagrama / tablatura
        for (let l = 0; l < st.lines; l++) {
          const ly = yTop + l * gap;
          svg += `<line x1="${leftMargin}" y1="${ly}" x2="${staffEnd}" y2="${ly}" stroke="#475569" stroke-width="0.95"/>`;
        }

        // Clave, armadura y compás
        let contentX = leftMargin + 34;
        if (st.clef === "treble") {
          svg += `<text x="${leftMargin + 4}" y="${yBottom - 2}" font-size="34" fill="#0f172a" font-family="serif">𝄞</text>`;
        } else if (st.clef === "bass") {
          svg += `<text x="${leftMargin + 4}" y="${yTop + 26}" font-size="29" fill="#0f172a" font-family="serif">𝄢</text>`;
        } else if (st.clef === "perc") {
          svg += `<rect x="${leftMargin + 10}" y="${yTop + gap}" width="4" height="${gap * 2}" fill="#0f172a"/>`;
          svg += `<rect x="${leftMargin + 17}" y="${yTop + gap}" width="4" height="${gap * 2}" fill="#0f172a"/>`;
        } else {
          const midY = (yTop + yBottom) / 2;
          svg += `<text x="${leftMargin + 14}" y="${midY - 8}" text-anchor="middle" font-size="10.5" font-weight="900" fill="#0f172a">T</text>`;
          svg += `<text x="${leftMargin + 14}" y="${midY + 3}" text-anchor="middle" font-size="10.5" font-weight="900" fill="#0f172a">A</text>`;
          svg += `<text x="${leftMargin + 14}" y="${midY + 14}" text-anchor="middle" font-size="10.5" font-weight="900" fill="#0f172a">B</text>`;
        }

        if ((st.clef === "treble" || st.clef === "bass") && accCount > 0) {
          svg += `<text x="${contentX}" y="${yTop + 13}" font-size="12" font-weight="700" fill="#0f172a">${accSym.repeat(Math.min(5, accCount))}</text>`;
          contentX += Math.min(5, accCount) * 7.5 + 6;
        }
        if (sys === 0 && st.clef !== "tab6" && st.clef !== "tab4") {
          const [num, den] = ts.split("/");
          svg += `<text x="${contentX}" y="${yTop + 14}" font-size="13.5" font-weight="800" fill="#0f172a">${num}</text>`;
          svg += `<text x="${contentX}" y="${yTop + 30}" font-size="13.5" font-weight="800" fill="#0f172a">${den}</text>`;
          contentX += 18;
        }

        const barW = (staffEnd - contentX) / Math.max(1, sysBars.length);

        sysBars.forEach((m, bIdx) => {
          const bx = contentX + bIdx * barW;
          const isFinalBar = (sys === systems - 1 && bIdx === sysBars.length - 1);
          svg += `<line x1="${(bx + barW).toFixed(1)}" y1="${yTop}" x2="${(bx + barW).toFixed(1)}" y2="${yBottom}" stroke="#0f172a" stroke-width="${isFinalBar ? 2.4 : 0.95}"/>`;

          // Encabezado de sección y cifrado americano sobre el primer pentagrama del sistema
          if (staffIdx === 0) {
            if (m.secTitle) {
              svg += `<text x="${(bx + 4).toFixed(1)}" y="${yTop - 21}" font-size="9.5" font-weight="800" fill="#b45309">${m.secTitle.toUpperCase()}</text>`;
            }
            if (m.chordLabel) {
              svg += `<text x="${(bx + 6).toFixed(1)}" y="${yTop - 8}" font-size="11.5" font-weight="800" fill="#0369a1">${m.chordLabel}</text>`;
            }
          }

          // --- PENTAGRAMA 1: MELODÍA (+ 2ª VOZ) ---
          if (st.id === "melody") {
            if (m.melodyMuted || !m.melodyNotes.length) {
              svg += `<rect x="${(bx + barW / 2 - 6).toFixed(1)}" y="${yTop + gap}" width="12" height="4" fill="#64748b"/>`;
            } else {
              m.melodyNotes.forEach(n => {
                const relS = n.step - m.startEighth;
                const nx = bx + 15 + (relS / m.eighthsPerBar) * (barW - 24);
                const pos = midiToTreblePos(n.midi);
                const ny = yBottom - pos.step * (gap / 2);
                svg += drawLedgerLines(nx, pos.step, yBottom, gap);
                if (pos.accSym) svg += `<text x="${(nx - 11).toFixed(1)}" y="${(ny + 3.5).toFixed(1)}" font-size="10.5" font-weight="700" fill="#0f172a">${pos.accSym}</text>`;
                const isHollow = (n.len || 1) >= 4;
                svg += `<ellipse cx="${nx.toFixed(1)}" cy="${ny.toFixed(1)}" rx="4.7" ry="3.4" transform="rotate(-18 ${nx.toFixed(1)} ${ny.toFixed(1)})" fill="${isHollow ? "#fff" : "#0f172a"}" stroke="#0f172a" stroke-width="1.4"/>`;
                const stemDown = pos.step >= 4;
                const sx = stemDown ? nx - 4 : nx + 4;
                const sy2 = stemDown ? ny + 22 : ny - 22;
                svg += `<line x1="${sx.toFixed(1)}" y1="${ny.toFixed(1)}" x2="${sx.toFixed(1)}" y2="${sy2.toFixed(1)}" stroke="#0f172a" stroke-width="1.2"/>`;
                if ((n.len || 1) === 1) {
                  svg += `<path d="M ${sx.toFixed(1)} ${sy2.toFixed(1)} q 6 ${stemDown ? -5 : 5} 4 ${stemDown ? -10 : 10}" fill="none" stroke="#0f172a" stroke-width="1.3"/>`;
                }
                // 2ª voz armónica si está activa
                if (m.harmonyInterval) {
                  const hm = StudioTheory.getHarmonyMidiNote(n.midi, m.harmonyInterval);
                  if (hm) {
                    const hp = midiToTreblePos(hm);
                    const hy = yBottom - hp.step * (gap / 2);
                    svg += drawLedgerLines(nx, hp.step, yBottom, gap);
                    svg += `<ellipse cx="${nx.toFixed(1)}" cy="${hy.toFixed(1)}" rx="4.3" ry="3.1" transform="rotate(-18 ${nx.toFixed(1)} ${hy.toFixed(1)})" fill="${isHollow ? "#fff" : "#6d28d9"}" stroke="#6d28d9" stroke-width="1.3"/>`;
                  }
                }
              });
            }
          }

          // --- PENTAGRAMA 2: ACORDES / PIANO (NOTAS APILADAS) ---
          if (st.id === "chords") {
            if (m.chordsMuted || !m.voiced.upperNotes.length) {
              svg += `<rect x="${(bx + barW / 2 - 6).toFixed(1)}" y="${yTop + gap}" width="12" height="4" fill="#64748b"/>`;
            } else {
              const positions = m.voiced.upperNotes.map(midi => midiToTreblePos(midi));
              const hitXs = m.beatsPerBar >= 4 ? [bx + 20, bx + barW * 0.54] : [bx + 22];
              hitXs.forEach(nx => {
                let minY = 9999, maxY = -9999;
                positions.forEach(pos => {
                  const ny = yBottom - pos.step * (gap / 2);
                  minY = Math.min(minY, ny);
                  maxY = Math.max(maxY, ny);
                  svg += drawLedgerLines(nx, pos.step, yBottom, gap);
                  if (pos.accSym) svg += `<text x="${(nx - 11).toFixed(1)}" y="${(ny + 3.5).toFixed(1)}" font-size="10" font-weight="700" fill="#0f172a">${pos.accSym}</text>`;
                  svg += `<ellipse cx="${nx.toFixed(1)}" cy="${ny.toFixed(1)}" rx="4.6" ry="3.3" transform="rotate(-18 ${nx.toFixed(1)} ${ny.toFixed(1)})" fill="#ffffff" stroke="#0f172a" stroke-width="1.5"/>`;
                });
                const sx = nx + 4.3;
                svg += `<line x1="${sx.toFixed(1)}" y1="${maxY.toFixed(1)}" x2="${sx.toFixed(1)}" y2="${(minY - 20).toFixed(1)}" stroke="#0f172a" stroke-width="1.2"/>`;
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
                  svg += `<rect x="${(nx - 6).toFixed(1)}" y="${(ty - 5).toFixed(1)}" width="12" height="10" fill="#ffffff"/>`;
                  svg += `<text x="${nx.toFixed(1)}" y="${(ty + 3.2).toFixed(1)}" text-anchor="middle" font-size="9.5" font-weight="800" fill="#0f172a">${f}</text>`;
                }
              });
            }
          }

          // --- PENTAGRAMA 4: BAJO ELÉCTRICO (CLAVE DE FA) ---
          if (st.id === "bass") {
            if (!m.bassNotes.length) {
              svg += `<rect x="${(bx + barW / 2 - 6).toFixed(1)}" y="${yTop + gap}" width="12" height="4" fill="#64748b"/>`;
            } else {
              m.bassNotes.forEach(bn => {
                const nx = bx + 15 + (bn.step16 / m.barSteps) * (barW - 24);
                const pos = midiToBassPos(bn.midi);
                const ny = yBottom - pos.step * (gap / 2);
                svg += drawLedgerLines(nx, pos.step, yBottom, gap);
                if (pos.accSym) svg += `<text x="${(nx - 11).toFixed(1)}" y="${(ny + 3.5).toFixed(1)}" font-size="10" font-weight="700" fill="#0f172a">${pos.accSym}</text>`;
                const isHollow = bn.len16 >= 8;
                svg += `<ellipse cx="${nx.toFixed(1)}" cy="${ny.toFixed(1)}" rx="4.7" ry="3.4" transform="rotate(-18 ${nx.toFixed(1)} ${ny.toFixed(1)})" fill="${isHollow ? "#fff" : "#0f172a"}" stroke="#0f172a" stroke-width="1.4"/>`;
                const stemDown = pos.step >= 4;
                const sx = stemDown ? nx - 4 : nx + 4;
                const sy2 = stemDown ? ny + 21 : ny - 21;
                svg += `<line x1="${sx.toFixed(1)}" y1="${ny.toFixed(1)}" x2="${sx.toFixed(1)}" y2="${sy2.toFixed(1)}" stroke="#0f172a" stroke-width="1.2"/>`;
              });
            }
          }

          // --- PENTAGRAMA 5: BATERÍA (CLAVE DE PERCUSIÓN) ---
          if (st.id === "drums") {
            if (!m.drumHits.length) {
              svg += `<rect x="${(bx + barW / 2 - 6).toFixed(1)}" y="${yTop + gap}" width="12" height="4" fill="#64748b"/>`;
            } else {
              m.drumHits.forEach(dh => {
                const nx = bx + 13 + (dh.step16 / m.barSteps) * (barW - 22);
                // Bombo (espacio 1, plica hacia abajo)
                if (dh.kick) {
                  const ky = yBottom - 1 * (gap / 2);
                  svg += `<ellipse cx="${nx.toFixed(1)}" cy="${ky.toFixed(1)}" rx="4.2" ry="3.1" fill="#0f172a"/>`;
                  svg += `<line x1="${(nx - 3.8).toFixed(1)}" y1="${ky.toFixed(1)}" x2="${(nx - 3.8).toFixed(1)}" y2="${(ky + 16).toFixed(1)}" stroke="#0f172a" stroke-width="1.15"/>`;
                }
                // Caja (espacio 3) + Hi-Hat / Open Hat / Ride (× arriba, plica hacia arriba)
                let topY = null;
                if (dh.snare) {
                  const sy = yBottom - 5 * (gap / 2);
                  topY = sy;
                  svg += `<ellipse cx="${nx.toFixed(1)}" cy="${sy.toFixed(1)}" rx="4.2" ry="3.1" fill="#0f172a"/>`;
                }
                if (dh.hat || dh.openHat || dh.ride) {
                  const hy = yBottom - (dh.ride ? 8 : 9) * (gap / 2);
                  topY = topY !== null ? Math.min(topY, hy) : hy;
                  svg += `<text x="${nx.toFixed(1)}" y="${(hy + 3.2).toFixed(1)}" text-anchor="middle" font-size="11" font-weight="800" fill="#0f172a">×</text>`;
                  if (dh.openHat) {
                    svg += `<circle cx="${nx.toFixed(1)}" cy="${(hy - 7).toFixed(1)}" r="2.6" fill="none" stroke="#0f172a" stroke-width="1.1"/>`;
                  }
                }
                if (topY !== null) {
                  const bottomUp = dh.snare ? (yBottom - 5 * (gap / 2)) : topY;
                  svg += `<line x1="${(nx + 3.8).toFixed(1)}" y1="${bottomUp.toFixed(1)}" x2="${(nx + 3.8).toFixed(1)}" y2="${(topY - 15).toFixed(1)}" stroke="#0f172a" stroke-width="1.1"/>`;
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
            const hm = StudioTheory.getHarmonyMidiNote(n.midi, m.harmonyInterval);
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
        if (dh.snare) voices.push(["C", 5, "normal"]);
        if (dh.hat || dh.openHat || dh.ride) voices.push([dh.ride ? "F" : "G", 5, "x"]);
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
  async function exportStemsWAV() {
    const plan = buildPlaybackPlan(null);
    if (!plan.items.length) {
      showToast("Añade al menos un acorde antes de exportar Stems");
      return;
    }
    const stems = [
      { id: "chords", label: "acordes" },
      { id: "bass",   label: "bajo" },
      { id: "drums",  label: "bateria" },
      { id: "melody", label: "melodia" }
    ];
    const overdubInfo = window.StudioAudio && StudioAudio.getOverdubState ? StudioAudio.getOverdubState() : { hasBuffer: false };
    const totalStemCount = stems.length + (overdubInfo.hasBuffer ? 1 : 0);
    showToast(`Renderizando ${totalStemCount} stems separados en WAV...`);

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
      if (overdubInfo.hasBuffer && overdubInfo.buffer) {
        const wavOverdub = encodeWavFromAudioBuffer(overdubInfo.buffer);
        triggerDownload(wavOverdub, `${baseName}-overdub.wav`);
      }
      showToast(`${totalStemCount} Stems WAV descargados`);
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
      pedalSel.innerHTML = `<option value="">Pedal: OFF</option>`;
      for (let r = 0; r < 12; r++) {
        const opt = document.createElement("option");
        opt.value = String(r);
        opt.textContent = `Pedal: ${getNoteLabel(r)}`;
        if (curP === String(r)) opt.selected = true;
        pedalSel.appendChild(opt);
      }
    }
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
      modulateActiveSection(semi, pivot);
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

    // Batería: Fill automático y restaurar preset
    document.getElementById("chkSectionDrumFill")?.addEventListener("change", (e) => {
      const sec = state.sections[state.selectedSectionIdx];
      if (sec) sec.drumFill = e.target.checked;
    });
    document.getElementById("btnResetDrums")?.addEventListener("click", () => {
      const sec = state.sections[state.selectedSectionIdx];
      if (!sec) return;
      if (window.StudioUI) window.StudioUI.pushUndoSnapshot();
      sec.customDrums = null;
      renderDrumEditor();
      showToast("Batería restaurada al patrón del estilo");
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

    // Partitura SVG: Cambio de instrumento, Imprimir y Exportar MusicXML
    document.getElementById("sheetPartSelect")?.addEventListener("change", renderSheetMusic);
    document.getElementById("btnPrintSheet")?.addEventListener("click", () => {
      renderSheetMusic();
      document.body.classList.add("print-sheet");
      const cleanup = () => {
        document.body.classList.remove("print-sheet");
        window.removeEventListener("afterprint", cleanup);
      };
      window.addEventListener("afterprint", cleanup);
      window.print();
    });
    document.getElementById("btnExportMusicXml")?.addEventListener("click", exportMusicXML);

    // Exportar Stems WAV
    document.getElementById("btnExportStems")?.addEventListener("click", exportStemsWAV);

    renderAllCompose();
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
    renderLyricsMetrics,
    renderSheetMusic,
    exportMusicXML,
    exportStemsWAV,
    renderAllCompose,
    initCompose
  };
})();

