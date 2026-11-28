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
    const beatsPerBar = StudioAudio.getBeatsPerBar(state.timeSignature || "4/4");
    const beatSec = 60 / state.bpm;
    const t0 = ctx.currentTime + 0.08;

    // Cuenta atrás 1-2-3-4 audible y visual
    for (let b = 0; b < beatsPerBar; b++) {
      StudioAudio.playDrumHybrid(ctx, mixer.drumsIn, "click", t0 + b * beatSec, b === 0 ? 0.95 : 0.6);
      setTimeout(() => {
        if (liveRecActive) updateRecButtonUI(`⏱ Cuenta atrás: ${b + 1}...`);
      }, Math.round(b * beatSec * 1000));
    }

    liveRecTimer = setTimeout(() => {
      if (!liveRecActive) return;
      updateRecButtonUI("⏺ Grabando... (toca piano/PC/MIDI)");
      liveRecStartTime = ctx.currentTime + 0.06;
      startPlayback(secIdx);
    }, Math.round(beatsPerBar * beatSec * 1000));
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
    const pat = (STYLE_PATTERNS[state.style] || STYLE_PATTERNS["Pop 1"]).drums || {};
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

    const steps = StudioAudio.getBarSteps(state.timeSignature || "4/4");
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
      h.className = "drum-step-hdr" + (s % 4 === 0 ? " beat-one" : "");
      h.textContent = s % 4 === 0 ? `${s / 4 + 1}` : "·";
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
        pad.className = "drum-pad" + (s % 4 === 0 ? " beat-start" : "") + (active ? " on" : "");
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
  // 9. PARTITURA VECTORIAL SVG + EXPORTAR MUSICXML (.musicxml)
  // ============================================================
  const DIATONIC_STEP_FROM_C = [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6];
  const IS_ACCIDENTAL_PC = [false, true, false, true, false, false, true, false, true, false, true, false];

  function midiToStaffPosition(midi) {
    const oct = Math.floor(midi / 12) - 1;
    const pc = mod12(midi);
    // E4 (MIDI 64) = paso 0 (primera línea inferior de clave de Sol)
    const diat = (oct - 4) * 7 + DIATONIC_STEP_FROM_C[pc] - 2;
    return { step: diat, acc: IS_ACCIDENTAL_PC[pc] };
  }

  function renderSheetMusic() {
    const host = document.getElementById("sheetMusicHost");
    if (!host) return;

    const ts = state.timeSignature || "4/4";
    const beatsPerBar = StudioAudio.getBeatsPerBar(ts);
    const eighthsPerBar = beatsPerBar * 2;
    const itemKey = CIRCLE_DATA[state.selectedIndex];
    const accCount = itemKey.accCount || 0;
    const accSym = (state.selectedIndex === 6 && state.useFlatTritone) ? "♭" : (itemKey.accType === "b" ? "♭" : "♯");

    // Construir lista de compases de toda la canción
    const measures = [];
    state.sections.forEach((sec, sIdx) => {
      const secBeats = sec.chords.reduce((a, c) => a + c.duration, 0);
      const numM = Math.max(1, Math.ceil(secBeats / beatsPerBar));
      for (let m = 0; m < numM; m++) {
        const startBeat = m * beatsPerBar;
        const startEighth = m * eighthsPerBar;
        const endEighth = startEighth + eighthsPerBar;

        // Acorde al inicio de este compás
        let curB = 0, chordForBar = sec.chords[0];
        for (const ch of sec.chords) {
          if (startBeat >= curB && startBeat < curB + ch.duration) { chordForBar = ch; break; }
          curB += ch.duration;
        }
        const notes = (sec.melody || [])
          .filter(n => n.step >= startEighth && n.step < endEighth)
          .sort((a, b) => a.step - b.step);

        measures.push({
          secTitle: m === 0 ? (sec.title || `Sección ${sIdx + 1}`) : "",
          chordLabel: chordForBar ? StudioTheory.formatFullChordParts(chordForBar).fullText : "",
          notes,
          startEighth,
          eighthsPerBar
        });
      }
    });

    const barsPerSystem = 4;
    const systems = Math.ceil(measures.length / barsPerSystem);
    const sysH = 128;
    const w = 880;
    const h = Math.max(150, systems * sysH + 34);
    const lineGap = 9;
    const leftMargin = 22;

    let svg = `<svg class="sheet-svg" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg">`;
    svg += `<rect width="${w}" height="${h}" rx="10" fill="#ffffff"/>`;

    for (let sys = 0; sys < systems; sys++) {
      const yTop = 44 + sys * sysH; // línea 5 (Fa5)
      const yBottom = yTop + 4 * lineGap; // línea 1 (Mi4)
      const staffStart = leftMargin;
      const staffEnd = w - 22;

      // 5 líneas de pentagrama
      for (let l = 0; l < 5; l++) {
        const ly = yTop + l * lineGap;
        svg += `<line x1="${staffStart}" y1="${ly}" x2="${staffEnd}" y2="${ly}" stroke="#334155" stroke-width="1"/>`;
      }
      // Clave de Sol + Compás en primer sistema
      svg += `<text x="${staffStart + 4}" y="${yBottom - 3}" font-size="38" fill="#0f172a" font-family="serif">𝄞</text>`;
      let contentX = staffStart + 38;
      if (accCount > 0) {
        svg += `<text x="${contentX}" y="${yTop + 13}" font-size="13" font-weight="700" fill="#0f172a">${accSym.repeat(Math.min(6, accCount))}</text>`;
        contentX += Math.min(6, accCount) * 8 + 8;
      }
      if (sys === 0) {
        const [num, den] = ts.split("/");
        svg += `<text x="${contentX}" y="${yTop + 15}" font-size="15" font-weight="800" fill="#0f172a">${num}</text>`;
        svg += `<text x="${contentX}" y="${yTop + 33}" font-size="15" font-weight="800" fill="#0f172a">${den}</text>`;
        contentX += 20;
      }

      const sysBars = measures.slice(sys * barsPerSystem, (sys + 1) * barsPerSystem);
      const barW = (staffEnd - contentX) / Math.max(1, sysBars.length);

      sysBars.forEach((m, bIdx) => {
        const bx = contentX + bIdx * barW;
        // Barra divisoria derecha
        svg += `<line x1="${(bx + barW).toFixed(1)}" y1="${yTop}" x2="${(bx + barW).toFixed(1)}" y2="${yBottom}" stroke="#0f172a" stroke-width="${(sys === systems - 1 && bIdx === sysBars.length - 1) ? 2.5 : 1}"/>`;

        // Nombre de sección y cifrado americano
        if (m.secTitle) {
          svg += `<text x="${(bx + 4).toFixed(1)}" y="${yTop - 22}" font-size="10" font-weight="800" fill="#b45309">${m.secTitle.toUpperCase()}</text>`;
        }
        if (m.chordLabel) {
          svg += `<text x="${(bx + 6).toFixed(1)}" y="${yTop - 8}" font-size="12" font-weight="800" fill="#0369a1">${m.chordLabel}</text>`;
        }

        if (!m.notes.length) {
          // Silencio de compás completo
          svg += `<rect x="${(bx + barW / 2 - 6).toFixed(1)}" y="${yTop + lineGap}" width="12" height="4.5" fill="#475569"/>`;
        } else {
          m.notes.forEach(n => {
            const relS = n.step - m.startEighth;
            const nx = bx + 16 + (relS / m.eighthsPerBar) * (barW - 26);
            const pos = midiToStaffPosition(n.midi);
            const ny = yBottom - pos.step * (lineGap / 2);

            // Líneas adicionales (ej. Do4 central)
            if (pos.step <= -2) {
              for (let st = -2; st >= pos.step; st -= 2) {
                const ly = yBottom - st * (lineGap / 2);
                svg += `<line x1="${(nx - 8).toFixed(1)}" y1="${ly}" x2="${(nx + 8).toFixed(1)}" y2="${ly}" stroke="#0f172a" stroke-width="1"/>`;
              }
            }
            if (pos.step >= 10) {
              for (let st = 10; st <= pos.step; st += 2) {
                const ly = yBottom - st * (lineGap / 2);
                svg += `<line x1="${(nx - 8).toFixed(1)}" y1="${ly}" x2="${(nx + 8).toFixed(1)}" y2="${ly}" stroke="#0f172a" stroke-width="1"/>`;
              }
            }
            if (pos.acc) {
              svg += `<text x="${(nx - 12).toFixed(1)}" y="${(ny + 4).toFixed(1)}" font-size="11" font-weight="700" fill="#0f172a">♯</text>`;
            }

            const isHollow = (n.len || 1) >= 4;
            svg += `<ellipse cx="${nx.toFixed(1)}" cy="${ny.toFixed(1)}" rx="5.2" ry="3.8" transform="rotate(-18 ${nx.toFixed(1)} ${ny.toFixed(1)})" fill="${isHollow ? "#ffffff" : "#0f172a"}" stroke="#0f172a" stroke-width="1.5"/>`;
            // Plica
            const stemDown = pos.step >= 4;
            const sx = stemDown ? nx - 4.5 : nx + 4.5;
            const sy2 = stemDown ? ny + 26 : ny - 26;
            svg += `<line x1="${sx.toFixed(1)}" y1="${ny.toFixed(1)}" x2="${sx.toFixed(1)}" y2="${sy2.toFixed(1)}" stroke="#0f172a" stroke-width="1.3"/>`;
            // Corchete si es corchea (len === 1)
            if ((n.len || 1) === 1) {
              svg += `<path d="M ${sx.toFixed(1)} ${sy2.toFixed(1)} q 7 ${stemDown ? -6 : 6} 5 ${stemDown ? -12 : 12}" fill="none" stroke="#0f172a" stroke-width="1.4"/>`;
            }
          });
        }
      });
    }

    svg += `</svg>`;
    host.innerHTML = svg;
  }

  // Exportar MusicXML 3.1 (compatible con MuseScore, Sibelius, Finale, Dorico)
  const XML_STEP = ["C", "C", "D", "D", "E", "F", "F", "G", "G", "A", "A", "B"];
  const XML_ALT  = [0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0];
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
    const beatsPerBar = StudioAudio.getBeatsPerBar(ts);
    const eighthsPerBar = beatsPerBar * 2;
    const item = CIRCLE_DATA[state.selectedIndex];
    const fifths = (state.selectedIndex === 6 && state.useFlatTritone) ? -6 : (item.accType === "b" ? -item.accCount : item.accCount);

    let xml = `<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE score-partwise PUBLIC "-//Recordare//DTD MusicXML 3.1 Partwise//EN" "http://www.musicxml.org/dtds/partwise.dtd">\n`;
    xml += `<score-partwise version="3.1"><work><work-title>Compositor v1</work-title></work>`;
    xml += `<part-list><score-part id="P1"><part-name>Melodía y Acordes</part-name></score-part></part-list><part id="P1">`;

    let mNum = 1;
    state.sections.forEach(sec => {
      const secBeats = sec.chords.reduce((a, c) => a + c.duration, 0);
      const numM = Math.max(1, Math.ceil(secBeats / beatsPerBar));
      for (let m = 0; m < numM; m++) {
        xml += `<measure number="${mNum}">`;
        if (mNum === 1) {
          xml += `<attributes><divisions>2</divisions><key><fifths>${fifths}</fifths></key><time><beats>${tsNum}</beats><beat-type>${tsDen}</beat-type></time><clef><sign>G</sign><line>2</line></clef></attributes>`;
          xml += `<direction placement="above"><sound tempo="${state.bpm}"/></direction>`;
        }
        const startBeat = m * beatsPerBar;
        const startE = m * eighthsPerBar;
        let curB = 0, ch = sec.chords[0];
        for (const c of sec.chords) {
          if (startBeat >= curB && startBeat < curB + c.duration) { ch = c; break; }
          curB += c.duration;
        }
        if (ch) {
          const r = mod12(ch.root);
          xml += `<harmony><root><root-step>${XML_STEP[r]}</root-step>${XML_ALT[r] ? `<root-alter>${XML_ALT[r]}</root-alter>` : ""}</root><kind>${XML_KIND[ch.quality] || "major"}</kind></harmony>`;
        }
        let cursor = startE;
        const endE = startE + eighthsPerBar;
        const barNotes = (sec.melody || []).filter(n => n.step >= startE && n.step < endE).sort((a, b) => a.step - b.step);
        const typeForDur = (d) => d >= 4 ? "half" : (d >= 2 ? "quarter" : "eighth");

        barNotes.forEach(n => {
          if (n.step > cursor) {
            const gap = n.step - cursor;
            xml += `<note><rest/><duration>${gap}</duration><type>${typeForDur(gap)}</type></note>`;
            cursor = n.step;
          }
          const dur = Math.min(n.len || 1, endE - cursor);
          if (dur > 0) {
            const pc = mod12(n.midi);
            const oct = Math.floor(n.midi / 12) - 1;
            xml += `<note><pitch><step>${XML_STEP[pc]}</step>${XML_ALT[pc] ? `<alter>${XML_ALT[pc]}</alter>` : ""}<octave>${oct}</octave></pitch><duration>${dur}</duration><type>${typeForDur(dur)}</type></note>`;
            cursor += dur;
          }
        });
        if (cursor < endE) {
          const rem = endE - cursor;
          xml += `<note><rest/><duration>${rem}</duration><type>${typeForDur(rem)}</type></note>`;
        }
        xml += `</measure>`;
        mNum++;
      }
    });

    xml += `</part></score-partwise>`;
    const blob = new Blob([xml], { type: "application/vnd.recordare.musicxml+xml" });
    triggerDownload(blob, `compositor-partitura.musicxml`);
    showToast("Partitura MusicXML descargada (compatible con MuseScore/Finale/Sibelius)");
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
    showToast("Renderizando 4 stems separados en WAV...");

    try {
      const sampleRate = 44100;
      const beatSec = 60 / state.bpm;
      const stepSec = beatSec / 4;
      const totalSec = plan.totalBeats * beatSec + 1.2;
      const OfflineCtx = window.OfflineAudioContext || window.webkitOfflineAudioContext;
      const soundType = document.getElementById("soundSelect").value;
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
      showToast("4 Stems WAV descargados (Acordes, Bajo, Batería, Melodía)");
    } catch (err) {
      console.error(err);
      showToast("Error al renderizar stems");
    }
  }

  // ============================================================
  // 11. ACTUALIZACIÓN GENERAL E INICIALIZACIÓN DE EVENTOS
  // ============================================================
  function renderAllCompose() {
    renderTensionCurve();
    renderDrumEditor();
    renderLyricsMetrics();
    renderSheetMusic();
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

    // Partitura SVG: Imprimir y Exportar MusicXML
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
    captureLiveNote,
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

