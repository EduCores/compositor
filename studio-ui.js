// ============================================================
// STUDIO-UI.JS — Piano interactivo + QWERTY, Guitarra/Ukelele,
// Piano Roll Melodía, Letra ChordPro, Undo/Redo, Transpositor,
// Gestor de Proyectos JSON, Web MIDI UI y PWA
// ============================================================
(function () {
  const PROJECTS_KEY = "compositor_projects_v1";
  const undoStack = [];
  const redoStack = [];
  const MAX_HISTORY = 50;

  let activeInstrument = "guitar";
  let activeVoicingIdx = 0;
  let qwertyEnabled = false;
  let deferredInstallPrompt = null;
  let lastLiveChord = null;

  // ============================================================
  // 1. DESHACER / REHACER (Ctrl+Z / Ctrl+Y)
  // ============================================================
  function captureStateJson() {
    return JSON.stringify({
      selectedIndex: state.selectedIndex,
      isMinorCenter: state.isMinorCenter,
      mode: state.mode,
      bpm: state.bpm,
      style: state.style,
      timeSignature: state.timeSignature,
      masterCharacter: state.masterCharacter || "studio",
      sections: state.sections,
      selectedSectionIdx: state.selectedSectionIdx,
      selectedChordIdx: state.selectedChordIdx
    });
  }

  function restoreStateJson(raw) {
    const snap = JSON.parse(raw);
    state.selectedIndex = snap.selectedIndex;
    state.isMinorCenter = snap.isMinorCenter;
    state.mode = snap.mode;
    state.bpm = snap.bpm;
    state.style = snap.style;
    state.timeSignature = snap.timeSignature || "4/4";
    state.masterCharacter = snap.masterCharacter || "studio";
    state.sections = snap.sections;
    state.selectedSectionIdx = snap.selectedSectionIdx;
    state.selectedChordIdx = snap.selectedChordIdx;
    const tsEl = document.getElementById("timeSigSelect");
    if (tsEl) tsEl.value = state.timeSignature;
    if (window.StudioAudio && window.StudioAudio.applyMasterCharacter) {
      window.StudioAudio.applyMasterCharacter(typeof audioCtx !== "undefined" ? audioCtx : null, state.masterCharacter);
    }
    document.querySelectorAll("#aestheticPresetList .aesthetic-btn").forEach(b => {
      b.classList.toggle("active", b.dataset.aes === state.masterCharacter);
    });
    updateUI();
    renderAllStudio();
    if (window.StudioLab) window.StudioLab.renderLabAll();
  }

  function pushUndoSnapshot() {
    const snap = captureStateJson();
    if (undoStack.length && undoStack[undoStack.length - 1] === snap) return;
    undoStack.push(snap);
    if (undoStack.length > MAX_HISTORY) undoStack.shift();
    redoStack.length = 0;
    updateUndoButtons();
  }

  function undo() {
    if (!undoStack.length) return;
    redoStack.push(captureStateJson());
    const prev = undoStack.pop();
    restoreStateJson(prev);
    updateUndoButtons();
    showToast("Deshacer aplicado");
  }

  function redo() {
    if (!redoStack.length) return;
    undoStack.push(captureStateJson());
    const next = redoStack.pop();
    restoreStateJson(next);
    updateUndoButtons();
    showToast("Rehacer aplicado");
  }

  function updateUndoButtons() {
    const u = document.getElementById("btnUndo");
    const r = document.getElementById("btnRedo");
    if (u) u.disabled = undoStack.length === 0;
    if (r) r.disabled = redoStack.length === 0;
  }

  // ============================================================
  // 2. TRANSPOSITOR GLOBAL DE CANCIÓN
  // ============================================================
  function transposeSong(semitones, updateCircle = true) {
    if (!semitones) return;
    pushUndoSnapshot();
    state.sections.forEach(sec => {
      sec.chords.forEach(ch => {
        ch.root = mod12(ch.root + semitones);
        if (typeof ch.bass === "number") ch.bass = mod12(ch.bass + semitones);
      });
      if (Array.isArray(sec.melody)) {
        sec.melody.forEach(n => {
          n.midi = Math.max(48, Math.min(84, n.midi + semitones));
        });
      }
    });
    if (updateCircle) {
      const curRoot = StudioTheory.getActiveTonicRoot();
      const targetRoot = mod12(curRoot + semitones);
      const matchIdx = CIRCLE_DATA.findIndex(item =>
        (state.isMinorCenter ? item.minRoot : item.root) === targetRoot
      );
      if (matchIdx >= 0) state.selectedIndex = matchIdx;
    }
    updateUI();
    renderAllStudio();
    if (state.isPlaying) restartPlaybackSmooth();
    showToast(`Canción transpuesta ${semitones > 0 ? "+" : ""}${semitones} semitono${Math.abs(semitones) === 1 ? "" : "s"}`);
  }

  // ============================================================
  // 3. PIANO VIRTUAL INTERACTIVO (C3–F5) + TECLADO QWERTY
  // ============================================================
  const PIANO_START = 48; // C3
  const PIANO_END = 77;   // F5
  const BLACK_PCS = new Set([1, 3, 6, 8, 10]);

  function getCurrentReferenceChord() {
    if (lastLiveChord) return lastLiveChord;
    const sec = state.sections[state.selectedSectionIdx];
    return (sec && sec.chords[state.selectedChordIdx]) || (sec && sec.chords[0]) || { root: 0, quality: "maj" };
  }

  function renderPiano(highlightChord = null, activeExternalNotes = null) {
    const container = document.getElementById("pianoKeys");
    if (!container) return;

    const chord = highlightChord || getCurrentReferenceChord();
    const voiced = StudioTheory.getVoicedChord(chord, null, false);
    const chordNoteSet = new Set(voiced.upperNotes);
    const bassMidi = voiced.bassMidi;
    const scalePcs = new Set(StudioTheory.getActiveScalePitchClasses());
    const pressedSet = new Set(activeExternalNotes || []);

    const whites = [];
    for (let m = PIANO_START; m <= PIANO_END; m++) {
      if (!BLACK_PCS.has(mod12(m))) whites.push(m);
    }

    container.innerHTML = "";
    const whiteW = 100 / whites.length;

    whites.forEach((midi, idx) => {
      const pc = mod12(midi);
      const key = document.createElement("div");
      key.className = "piano-white"
        + (scalePcs.has(pc) ? " in-scale" : "")
        + (chordNoteSet.has(midi) ? " chord-note" : "")
        + (midi === bassMidi ? " chord-bass" : "")
        + (pressedSet.has(midi) ? " active-press" : "");
      key.dataset.midi = String(midi);
      const oct = Math.floor(midi / 12) - 1;
      key.textContent = pc === 0 ? `${getNoteLabel(pc)}${oct}` : getNoteLabel(pc);
      key.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        key.classList.add("active-press");
        StudioAudio.playSinglePianoNote(midi, 0.9, 0.8);
        if (window.StudioCompose) window.StudioCompose.captureLiveNote(midi);
        setTimeout(() => key.classList.remove("active-press"), 240);
      });
      container.appendChild(key);

      // Tecla negra a la derecha si existe
      const nextMidi = midi + 1;
      if (nextMidi <= PIANO_END && BLACK_PCS.has(mod12(nextMidi))) {
        const bPc = mod12(nextMidi);
        const bKey = document.createElement("div");
        bKey.className = "piano-black"
          + (scalePcs.has(bPc) ? " in-scale" : "")
          + (chordNoteSet.has(nextMidi) ? " chord-note" : "")
          + (nextMidi === bassMidi ? " chord-bass" : "")
          + (pressedSet.has(nextMidi) ? " active-press" : "");
        bKey.style.left = `calc(${(idx + 1) * whiteW}% - ${whiteW * 0.33}%)`;
        bKey.style.width = `${whiteW * 0.66}%`;
        bKey.dataset.midi = String(nextMidi);
        bKey.textContent = getNoteLabel(bPc);
        bKey.addEventListener("pointerdown", (e) => {
          e.preventDefault();
          e.stopPropagation();
          bKey.classList.add("active-press");
          StudioAudio.playSinglePianoNote(nextMidi, 0.9, 0.8);
          if (window.StudioCompose) window.StudioCompose.captureLiveNote(nextMidi);
          setTimeout(() => bKey.classList.remove("active-press"), 240);
        });
        container.appendChild(bKey);
      }
    });

    const lbl = document.getElementById("pianoChordLabel");
    if (lbl) lbl.textContent = StudioTheory.formatFullChordParts(chord).fullText;
  }

  // Mapa de teclado QWERTY -> MIDI (C4..E5)
  const QWERTY_MAP = {
    KeyZ: 60, KeyS: 61, KeyX: 62, KeyD: 63, KeyC: 64, KeyV: 65, KeyG: 66,
    KeyB: 67, KeyH: 68, KeyN: 69, KeyJ: 70, KeyM: 71,
    KeyQ: 60, Digit2: 61, KeyW: 62, Digit3: 63, KeyE: 64, KeyR: 65, Digit5: 66,
    KeyT: 67, Digit6: 68, KeyY: 69, Digit7: 70, KeyU: 71, KeyI: 72, Digit9: 73, KeyO: 74, Digit0: 75, KeyP: 76
  };
  const qwertyDown = new Set();

  document.addEventListener("keydown", (e) => {
    if (!qwertyEnabled || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
    const midi = QWERTY_MAP[e.code];
    if (!midi) return;
    e.preventDefault();
    qwertyDown.add(midi);
    StudioAudio.playSinglePianoNote(midi, 0.88, 0.75);
    if (window.StudioCompose) window.StudioCompose.captureLiveNote(midi);
    const el = document.querySelector(`#pianoKeys [data-midi="${midi}"]`);
    if (el) el.classList.add("active-press");
  });

  document.addEventListener("keyup", (e) => {
    const midi = QWERTY_MAP[e.code];
    if (!midi) return;
    qwertyDown.delete(midi);
    const el = document.querySelector(`#pianoKeys [data-midi="${midi}"]`);
    if (el) el.classList.remove("active-press");
  });

  // ============================================================
  // 4. DIAGRAMAS DE GUITARRA / UKELELE EN VIVO
  // ============================================================
  function renderFretboard(highlightChord = null) {
    const host = document.getElementById("fretboardHost");
    const meta = document.getElementById("fretboardMeta");
    const title = document.getElementById("fretboardChordLabel");
    if (!host) return;
    const chord = highlightChord || getCurrentReferenceChord();
    const res = StudioTheory.renderFretboardSVG(chord, activeInstrument, activeVoicingIdx);
    host.innerHTML = res.svg;
    const realName = StudioTheory.formatFullChordParts(chord).fullText;
    if (title) title.textContent = realName;
    if (meta) {
      const posNum = (activeVoicingIdx % Math.max(1, res.count)) + 1;
      meta.textContent = `${activeInstrument === "guitar" ? "Guitarra (E A D G B e)" : "Ukelele (G C E A)"} · Posición ${posNum}/${Math.max(1, res.count)}`;
    }
  }

  // ============================================================
  // 5. PIANO ROLL DE MELODÍA POR SECCIÓN
  // ============================================================
  const ROLL_HIGH = 79; // G5
  const ROLL_LOW = 60;  // C4

  function getChordAtEighthStep(section, eighthStep) {
    let cursor = 0;
    for (const ch of section.chords) {
      const lenEighths = ch.duration * 2;
      if (eighthStep >= cursor && eighthStep < cursor + lenEighths) {
        return { chord: ch, isStart: eighthStep === cursor };
      }
      cursor += lenEighths;
    }
    return { chord: section.chords[0] || { root: 0, quality: "maj" }, isStart: false };
  }

  function renderPianoRoll() {
    const grid = document.getElementById("melodyRollGrid");
    const info = document.getElementById("rollSectionInfo");
    if (!grid) return;

    ensureSelectionValid();
    const sec = state.sections[state.selectedSectionIdx];
    if (!sec) return;
    if (!Array.isArray(sec.melody)) sec.melody = [];

    const totalBeats = sec.chords.reduce((a, c) => a + c.duration, 0);
    const totalEighths = Math.max(8, totalBeats * 2);
    const tsMeta = StudioAudio.getTimeSigMeta(state.timeSignature || "4/4");
    const eighthsPerBar = tsMeta.eighthsPerBar;
    const scalePcs = new Set(StudioTheory.getActiveScalePitchClasses());
    const tonicPc = StudioTheory.getActiveTonicRoot();

    if (info) {
      info.textContent = `${sec.title || ("Sección " + (state.selectedSectionIdx + 1))} · ${totalBeats} tiempos (${totalEighths} corcheas)`;
    }

    grid.innerHTML = "";
    grid.style.gridTemplateColumns = `56px repeat(${totalEighths}, minmax(26px, 1fr))`;

    // Cabecera de acordes/pasos
    const corner = document.createElement("div");
    corner.className = "roll-header-cell";
    corner.textContent = "Nota";
    grid.appendChild(corner);

    const stepChordCache = [];
    for (let s = 0; s < totalEighths; s++) {
      const infoStep = getChordAtEighthStep(sec, s);
      stepChordCache.push(infoStep);
      const hc = document.createElement("div");
      hc.className = "roll-header-cell" + (infoStep.isStart ? " chord-start" : "");
      hc.textContent = infoStep.isStart ? StudioTheory.formatFullChordParts(infoStep.chord).fullText : (s % 2 === 0 ? `${Math.floor(s / 2) + 1}` : "·");
      grid.appendChild(hc);
    }

    // Filas de notas (de agudo a grave)
    for (let midi = ROLL_HIGH; midi >= ROLL_LOW; midi--) {
      const pc = mod12(midi);
      const oct = Math.floor(midi / 12) - 1;
      const lbl = document.createElement("div");
      lbl.className = "roll-row-label" + (BLACK_PCS.has(pc) ? " is-black" : "") + (pc === tonicPc ? " is-tonic" : "");
      lbl.innerHTML = `<span>${getNoteLabel(pc)}</span><small>${oct}</small>`;
      lbl.addEventListener("click", () => {
        const ctx = getAudioCtx();
        const mixer = StudioAudio.getMixer(ctx, state.fx);
        StudioAudio.triggerMelodyNote(ctx, mixer.melodyIn, midi, ctx.currentTime, 0.55, 0.88, state.melodyTimbre || "piano");
      });
      grid.appendChild(lbl);

      for (let s = 0; s < totalEighths; s++) {
        const cell = document.createElement("div");
        const ch = stepChordCache[s].chord;
        const q = getQualityObj(ch.quality);
        const chordPcs = new Set(q.intervals.map(iv => mod12(ch.root + iv)));
        const headNote = sec.melody.find(n => n.step === s && n.midi === midi);
        const tailNote = !headNote && sec.melody.find(n => n.midi === midi && s > n.step && s < n.step + (n.len || 1));
        const harmIv = sec.harmonyInterval || 0;
        const isHarmony = !headNote && !tailNote && harmIv && sec.melody.some(n =>
          s >= n.step && s < n.step + (n.len || 1) && StudioTheory.getHarmonyMidiNote(n.midi, harmIv) === midi
        );

        cell.className = "roll-cell"
          + (s % eighthsPerBar === 0 ? " bar-start" : "")
          + (chordPcs.has(pc) ? " in-chord" : (scalePcs.has(pc) ? " in-scale" : ""))
          + (headNote ? " has-note" : "")
          + (tailNote ? " has-note-tail" : "")
          + (isHarmony ? " has-harmony" : "");
        cell.dataset.step = String(s);
        cell.dataset.midi = String(midi);

        cell.addEventListener("click", () => {
          pushUndoSnapshot();
          const hitIdx = sec.melody.findIndex(n => n.midi === midi && s >= n.step && s < n.step + (n.len || 1));
          if (hitIdx >= 0) {
            sec.melody.splice(hitIdx, 1);
            renderPianoRoll();
          } else {
            const drawLen = Math.min(state.melodyNoteLen || 2, totalEighths - s);
            if (!state.polyphonicRoll) {
              // Modo monofónico: evitar solapamiento en los pasos ocupados
              sec.melody = sec.melody.filter(n => (n.step + (n.len || 1) <= s) || (n.step >= s + drawLen));
            } else {
              // Modo polifónico: solo evitar duplicado en la misma altura MIDI
              sec.melody = sec.melody.filter(n => n.midi !== midi || (n.step + (n.len || 1) <= s) || (n.step >= s + drawLen));
            }
            sec.melody.push({ step: s, midi, len: drawLen, vel: 0.88 });
            renderPianoRoll();
            const ctx = getAudioCtx();
            const mixer = StudioAudio.getMixer(ctx, state.fx);
            const durSec = (60 / state.bpm) * 0.5 * drawLen;
            StudioAudio.triggerMelodyNote(ctx, mixer.melodyIn, midi, ctx.currentTime, durSec, 0.88, state.melodyTimbre || "piano");
          }
        });
        grid.appendChild(cell);
      }
    }
  }

  // Generador melódico musical con motivos, fraseo natural, notas guía y resolución
  function generateAutoMelody() {
    ensureSelectionValid();
    const sec = state.sections[state.selectedSectionIdx];
    if (!sec || !sec.chords.length) return;
    pushUndoSnapshot();

    const totalEighths = Math.max(8, sec.chords.reduce((a, c) => a + c.duration, 0) * 2);
    const eighthsPerBar = StudioAudio.getTimeSigMeta(state.timeSignature || "4/4").eighthsPerBar;
    const scalePcs = StudioTheory.getActiveScalePitchClasses();
    const tonicPc = StudioTheory.getActiveTonicRoot();
    const scaleMidis = [];
    for (let m = 62; m <= 76; m++) {
      if (scalePcs.includes(mod12(m))) scaleMidis.push(m);
    }
    if (!scaleMidis.length) return;

    const nearestInList = (target, list) => {
      let best = list[0], bestD = 999;
      for (const m of list) {
        const d = Math.abs(m - target);
        if (d < bestD) { bestD = d; best = m; }
      }
      return best;
    };

    const stepScale = (curMidi, steps) => {
      let idx = scaleMidis.indexOf(nearestInList(curMidi, scaleMidis));
      idx = Math.max(0, Math.min(scaleMidis.length - 1, idx + steps));
      return scaleMidis[idx];
    };

    // Plantillas rítmicas reales de 8 corcheas por compás: [offsetCorchea, duraciónCorcheas, velocidad]
    const phraseRhythms = [
      [[0, 2, 0.94], [2, 1, 0.78], [3, 2, 0.88], [5, 2, 0.82]],          // Pop cantable con respiro final
      [[0, 3, 0.94], [3, 1, 0.76], [4, 2, 0.88], [6, 2, 0.8]],           // Balada lírica (negra con puntillo)
      [[0, 2, 0.92], [2, 2, 0.85], [4, 1, 0.78], [5, 3, 0.9]],           // Sincopada moderna
      [[1, 2, 0.86], [3, 2, 0.9],  [5, 2, 0.82]],                        // Entrada anacrúsica expresiva
      [[0, 2, 0.92], [2, 1, 0.76], [3, 1, 0.8],  [4, 3, 0.9]]            // Hook pegadizo con nota larga
    ];

    // Motivo de contorno melódico en pasos de escala (se repite con variación en compases 1-2 y 3-4)
    const motifA = [0, 1, 2, -1];
    const motifB = [1, 1, -1, -2];
    const rA = phraseRhythms[Math.floor(Math.random() * phraseRhythms.length)];
    const rB = phraseRhythms[Math.floor(Math.random() * phraseRhythms.length)];

    const melody = [];
    // Empezar en una nota guía del primer acorde (3ª o 5ª en registro cantante C4-E5)
    const firstChord = sec.chords[0];
    const firstQ = getQualityObj(firstChord.quality);
    const firstGuides = scaleMidis.filter(m => firstQ.intervals.slice(0, 3).map(iv => mod12(firstChord.root + iv)).includes(mod12(m)));
    let curMidi = nearestInList(69, firstGuides.length ? firstGuides : scaleMidis);

    const numBars = Math.ceil(totalEighths / eighthsPerBar);
    for (let bar = 0; bar < numBars; bar++) {
      const barStart = bar * eighthsPerBar;
      const isLastBar = bar === numBars - 1;
      const isReplyBar = bar % 2 === 1;
      const rhythm = isReplyBar ? rB : rA;
      const contour = isReplyBar ? motifB : motifA;

      rhythm.forEach(([off, rawLen, vel], idx) => {
        if (off >= eighthsPerBar) return;
        const s = barStart + off;
        if (s >= totalEighths) return;
        const nextOff = (rhythm[idx + 1] && rhythm[idx + 1][0] < eighthsPerBar) ? rhythm[idx + 1][0] : eighthsPerBar;
        const maxLen = Math.min(rawLen, nextOff - off, totalEighths - s);
        if (maxLen < 1) return;

        const { chord, isStart } = getChordAtEighthStep(sec, s);
        const q = getQualityObj(chord.quality);
        const chordPcs = q.intervals.slice(0, 3).map(iv => mod12(chord.root + iv));
        const chordMidis = scaleMidis.filter(m => chordPcs.includes(mod12(m)));

        let chosen;
        if (isLastBar && idx === rhythm.length - 1) {
          // Resolución limpia a la tónica o 3ª del acorde final (nota larga)
          const tonicMidis = scaleMidis.filter(m => mod12(m) === tonicPc || chordPcs.includes(mod12(m)));
          chosen = nearestInList(curMidi, tonicMidis.length ? tonicMidis : scaleMidis);
          const endLen = Math.min(4, totalEighths - s);
          melody.push({ step: s, midi: chosen, len: Math.max(maxLen, endLen), vel: 0.92 });
          curMidi = chosen;
          return;
        } else if (isStart || off === 0 || off === 4) {
          // Tiempos fuertes: aterrizar suavemente en nota real del acorde actual
          const target = stepScale(curMidi, contour[idx % contour.length]);
          chosen = nearestInList(target, chordMidis.length ? chordMidis : scaleMidis);
        } else {
          // Notas de paso de la escala siguiendo el contorno del motivo
          chosen = stepScale(curMidi, contour[idx % contour.length]);
        }

        // Mantener rango vocal cómodo (D4..E5)
        if (chosen > 76) chosen = stepScale(chosen, -3);
        if (chosen < 62) chosen = stepScale(chosen, 3);

        melody.push({ step: s, midi: chosen, len: maxLen, vel });
        curMidi = chosen;
      });
    }

    sec.melody = melody;
    renderPianoRoll();
    showToast("Melodía musical generada con fraseo y notas guía");
  }

  function highlightRollPlayhead(secIdx, eighthStep) {
    const grid = document.getElementById("melodyRollGrid");
    if (!grid) return;
    grid.querySelectorAll(".roll-cell.playhead").forEach(el => el.classList.remove("playhead"));
    if (secIdx !== state.selectedSectionIdx || eighthStep < 0) return;
    grid.querySelectorAll(`.roll-cell[data-step="${eighthStep}"]`).forEach(el => el.classList.add("playhead"));
  }

  // ============================================================
  // 6. EDITOR DE LETRA Y CIFRADO (CHORDPRO) + PDF CANCIONERO
  // ============================================================
  function parseChordProLine(line) {
    if (!line.trim()) return [{ chord: "", lyric: " " }];
    const regex = /\[([^\]]+)\]/g;
    const chunks = [];
    let lastIdx = 0;
    let curChord = "";
    let m;
    while ((m = regex.exec(line)) !== null) {
      if (m.index > lastIdx || curChord) {
        chunks.push({ chord: curChord, lyric: line.slice(lastIdx, m.index) });
      }
      curChord = m[1];
      lastIdx = regex.lastIndex;
    }
    chunks.push({ chord: curChord, lyric: line.slice(lastIdx) });
    return chunks;
  }

  function renderLyricsEditor() {
    ensureSelectionValid();
    const sec = state.sections[state.selectedSectionIdx];
    const ta = document.getElementById("lyricsTextarea");
    const lbl = document.getElementById("lyricsSectionLabel");
    if (lbl && sec) lbl.textContent = sec.title || `Sección ${state.selectedSectionIdx + 1}`;
    if (ta && sec && document.activeElement !== ta) {
      ta.value = sec.lyrics || "";
    }
    renderLyricsPreview();
  }

  function renderLyricsPreview() {
    const preview = document.getElementById("lyricsPreview");
    if (!preview) return;
    preview.innerHTML = "";

    state.sections.forEach((sec, idx) => {
      const box = document.createElement("div");
      box.className = "chordpro-section";
      const h4 = document.createElement("h4");
      const secName = sec.title || `Sección ${idx + 1}`;
      h4.textContent = `${secName}${sec.repeat > 1 ? ` (×${sec.repeat})` : ""}`;
      box.appendChild(h4);

      const text = (sec.lyrics || "").trim();
      if (!text) {
        const chordLine = sec.chords.map(c => StudioTheory.formatFullChordParts(c).fullText).join("   |   ");
        const p = document.createElement("div");
        p.className = "cp-chord";
        p.style.marginBottom = "6px";
        p.textContent = chordLine || "Sin acordes";
        box.appendChild(p);
      } else {
        text.split(/\r?\n/).forEach(line => {
          const row = document.createElement("div");
          row.className = "chordpro-line";
          parseChordProLine(line).forEach(ch => {
            const sp = document.createElement("span");
            sp.className = "cp-chunk";
            const cEl = document.createElement("span");
            cEl.className = "cp-chord";
            cEl.textContent = ch.chord;
            const lEl = document.createElement("span");
            lEl.className = "cp-lyric";
            lEl.textContent = ch.lyric || " ";
            sp.appendChild(cEl);
            sp.appendChild(lEl);
            row.appendChild(sp);
          });
          box.appendChild(row);
        });
      }
      preview.appendChild(box);
    });
  }

  // ============================================================
  // 7. GESTOR DE PROYECTOS (LOCALSTORAGE + IMPORT/EXPORT JSON)
  // ============================================================
  function getSavedProjects() {
    try {
      const raw = localStorage.getItem(PROJECTS_KEY);
      const list = raw ? JSON.parse(raw) : [];
      return Array.isArray(list) ? list : [];
    } catch (_) {
      return [];
    }
  }

  function setSavedProjects(list) {
    try { localStorage.setItem(PROJECTS_KEY, JSON.stringify(list)); } catch (_) {}
  }

  function renderProjectsList() {
    const listEl = document.getElementById("projectsList");
    if (!listEl) return;
    const projects = getSavedProjects();
    if (!projects.length) {
      listEl.innerHTML = `<div style="color:var(--muted); font-size:0.82rem; padding:10px; text-align:center;">No hay proyectos guardados aún. Ponle nombre y pulsa "Guardar".</div>`;
      return;
    }
    listEl.innerHTML = "";
    projects.forEach((proj, idx) => {
      const row = document.createElement("div");
      row.className = "project-item";
      const secCount = (proj.data && proj.data.s) ? proj.data.s.length : 1;
      const bpm = (proj.data && proj.data.b) ? proj.data.b : 100;
      const style = (proj.data && proj.data.st) ? proj.data.st : "Pop 1";
      row.innerHTML = `
        <div class="project-item-info">
          <strong>${escapeHtml(proj.name)}</strong>
          <small>${style} · ${bpm} BPM · ${secCount} secc. · ${proj.date || ""}</small>
        </div>
        <div class="project-item-actions">
          <button type="button" class="chip-btn primary" data-act="load">Cargar</button>
          <button type="button" class="chip-btn danger" data-act="del">✕</button>
        </div>
      `;
      row.querySelector('[data-act="load"]').addEventListener("click", () => {
        pushUndoSnapshot();
        stopPlayback();
        applySerializedSong(proj.data);
        const inp = document.getElementById("projectNameInput");
        if (inp) inp.value = proj.name;
        updateUI();
        renderAllStudio();
        showToast(`Proyecto "${proj.name}" cargado`);
      });
      row.querySelector('[data-act="del"]').addEventListener("click", () => {
        const next = getSavedProjects();
        next.splice(idx, 1);
        setSavedProjects(next);
        renderProjectsList();
        showToast(`Proyecto "${proj.name}" eliminado`);
      });
      listEl.appendChild(row);
    });
  }

  function escapeHtml(str) {
    return String(str || "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  function saveNamedProject() {
    const inp = document.getElementById("projectNameInput");
    const name = (inp && inp.value.trim()) || `Canción ${new Date().toLocaleDateString()}`;
    const list = getSavedProjects();
    const entry = {
      name,
      date: new Date().toLocaleString([], { dateStyle: "short", timeStyle: "short" }),
      data: serializeSong()
    };
    const existingIdx = list.findIndex(p => p.name.toLowerCase() === name.toLowerCase());
    if (existingIdx >= 0) list[existingIdx] = entry;
    else list.unshift(entry);
    setSavedProjects(list);
    renderProjectsList();
    showToast(`Proyecto "${name}" guardado`);
  }

  function exportProjectJson() {
    const inp = document.getElementById("projectNameInput");
    const name = (inp && inp.value.trim()) || "compositor-proyecto";
    const payload = { app: "CompositorStudio", name, exportedAt: new Date().toISOString(), data: serializeSong() };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    triggerDownload(blob, `${name.toLowerCase().replace(/[^a-z0-9-_]+/gi, "-")}.json`);
    showToast("Proyecto exportado en .json");
  }

  function importProjectJson(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ""));
        const data = parsed.data || parsed;
        pushUndoSnapshot();
        stopPlayback();
        if (applySerializedSong(data)) {
          if (parsed.name) {
            const inp = document.getElementById("projectNameInput");
            if (inp) inp.value = parsed.name;
          }
          updateUI();
          renderAllStudio();
          showToast("Proyecto JSON importado");
        } else {
          showToast("Archivo JSON no válido");
        }
      } catch (_) {
        showToast("Error al leer archivo JSON");
      }
    };
    reader.readAsText(file);
  }

  // ============================================================
  // 8. SINCRONIZACIÓN EN VIVO + SUGERENCIAS + INVERSIONES
  // ============================================================
  let currentSuggestionsList = [];

  function renderInspectorEnhancements() {
    ensureSelectionValid();
    const sec = state.sections[state.selectedSectionIdx];
    const chord = sec && sec.chords[state.selectedChordIdx];

    // Combo box: Inversiones
    const invSel = document.getElementById("inversionSelect");
    if (invSel) {
      invSel.value = chord ? String(chord.inversion || 0) : "0";
      invSel.disabled = !chord;
    }

    // Combo box: Slash bass
    const slashSel = document.getElementById("slashBassSelect");
    if (slashSel) {
      const curBass = (chord && typeof chord.bass === "number") ? String(chord.bass) : "";
      slashSel.innerHTML = `<option value="">Bajo natural</option>`;
      for (let r = 0; r < 12; r++) {
        const opt = document.createElement("option");
        opt.value = String(r);
        opt.textContent = `/${getNoteLabel(r)}`;
        if (curBass === String(r)) opt.selected = true;
        slashSel.appendChild(opt);
      }
      slashSel.disabled = !chord;
    }

    // Combo box: Sugerencias armónicas (+)
    const sugSel = document.getElementById("harmonicSuggestionsSelect");
    if (sugSel) {
      currentSuggestionsList = StudioTheory.getChordSuggestions(chord);
      sugSel.innerHTML = `<option value="">+ Añadir sugerencia...</option>`;
      currentSuggestionsList.forEach((s, idx) => {
        const opt = document.createElement("option");
        opt.value = String(idx);
        opt.textContent = `${s.label} (${s.badge})`;
        sugSel.appendChild(opt);
      });
      sugSel.value = "";
      sugSel.disabled = !sec;
    }
  }

  function isPaneActive(paneId) {
    const el = document.getElementById(paneId);
    return !!(el && el.classList.contains("active"));
  }

  function renderAllStudio() {
    renderInspectorEnhancements();
    if (isPaneActive("paneInstruments")) {
      renderPiano();
      renderFretboard();
    }
    if (isPaneActive("paneMelody")) renderPianoRoll();
    if (isPaneActive("paneLyrics")) renderLyricsEditor();
    if (isPaneActive("paneMidiProjects")) renderProjectsList();
    updateUndoButtons();
    if (window.StudioCompose) window.StudioCompose.renderAllCompose();
    if (window.StudioPro) window.StudioPro.onStudioUpdated();
  }

  function onLivePlaybackChord(activeItem, eighthStepInSection) {
    const instOpen = isPaneActive("paneInstruments");
    const melOpen = isPaneActive("paneMelody");
    const sheetOpen = isPaneActive("paneSheet");
    if (!activeItem) {
      if (lastLiveChord !== null) {
        lastLiveChord = null;
        if (instOpen) { renderPiano(); renderFretboard(); }
        if (sheetOpen && window.StudioPro) window.StudioPro.highlightLiveSheetBar(null, -1);
      }
      if (melOpen) highlightRollPlayhead(-1, -1);
      return;
    }
    const sig = `${activeItem.secIdx}:${activeItem.chordIdx}`;
    if (!lastLiveChord || lastLiveChord._sig !== sig) {
      const sectionChanged = !lastLiveChord || lastLiveChord.secIdx !== activeItem.secIdx;
      lastLiveChord = { ...activeItem, _sig: sig };
      if (instOpen) {
        renderPiano(lastLiveChord);
        renderFretboard(lastLiveChord);
        if (window.StudioPro) window.StudioPro.renderScaleFretboard(lastLiveChord);
      }
      if (sectionChanged && activeItem.secIdx !== state.selectedSectionIdx && melOpen) {
        state.selectedSectionIdx = activeItem.secIdx;
        state.selectedChordIdx = activeItem.chordIdx;
        renderPianoRoll();
      }
    }
    if (melOpen) highlightRollPlayhead(activeItem.secIdx, eighthStepInSection);
    if (sheetOpen && window.StudioPro) window.StudioPro.highlightLiveSheetBar(activeItem, eighthStepInSection);
  }

  // ============================================================
  // 9. INICIALIZACIÓN DE EVENTOS DEL STUDIO Y PWA
  // ============================================================
  function initStudioUI() {
    // Tabs de cada Studio Dock (independientes entre secciones)
    document.querySelectorAll(".studio-tab").forEach(tab => {
      tab.addEventListener("click", () => {
        const target = tab.dataset.tab;
        const scope = tab.closest(".studio-shell") || document;
        scope.querySelectorAll(".studio-tab").forEach(t => t.classList.toggle("active", t === tab));
        scope.querySelectorAll(".studio-pane").forEach(p => p.classList.toggle("active", p.id === target));
        if (target === "paneMelody") renderPianoRoll();
        if (target === "paneLyrics") { renderLyricsEditor(); if (window.StudioCompose) window.StudioCompose.renderLyricsMetrics(); }
        if (target === "paneInstruments") { renderPiano(); renderFretboard(); }
        if (target === "paneArrange" && window.StudioCompose) { window.StudioCompose.renderDrumEditor(); }
        if (target === "paneLabHarmony" && window.StudioCompose) { window.StudioCompose.renderTensionCurve(); }
        if (target === "paneSheet" && window.StudioCompose) window.StudioCompose.renderSheetMusic();
        if (target === "paneMidiProjects") renderProjectsList();
      });
    });

    // Selector de Modo / Escala
    const modeSel = document.getElementById("modeSelect");
    if (modeSel) {
      modeSel.addEventListener("change", (e) => {
        state.mode = e.target.value;
        updateUI();
      });
    }

    // Undo / Redo botones y teclado
    document.getElementById("btnUndo")?.addEventListener("click", undo);
    document.getElementById("btnRedo")?.addEventListener("click", redo);
    document.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) {
        if (e.key.toLowerCase() === "z" && !e.shiftKey) { e.preventDefault(); undo(); }
        else if (e.key.toLowerCase() === "y" || (e.key.toLowerCase() === "z" && e.shiftKey)) { e.preventDefault(); redo(); }
      }
    });

    // Transpositor global -1 / +1
    document.getElementById("btnTransDown")?.addEventListener("click", () => transposeSong(-1, true));
    document.getElementById("btnTransUp")?.addEventListener("click", () => transposeSong(1, true));

    // Compás (4/4, 2/4, 2/2, 3/4, 3/8, 5/4, 6/8, 7/8)
    document.getElementById("timeSigSelect")?.addEventListener("change", (e) => {
      pushUndoSnapshot();
      state.timeSignature = e.target.value;
      renderSequencer();
      renderPianoRoll();
      if (window.StudioCompose) {
        window.StudioCompose.renderDrumEditor();
        window.StudioCompose.renderSheetMusic();
      }
      if (window.StudioLab) window.StudioLab.renderLabAll();
      if (state.isPlaying) restartPlaybackSmooth();
      showToast(`Compás cambiado a ${state.timeSignature}`);
    });

    // Tap Tempo
    const tapBtn = document.getElementById("btnTapTempo");
    if (tapBtn) {
      tapBtn.addEventListener("click", () => {
        const bpm = StudioAudio.handleTapTempo();
        tapBtn.classList.add("tapped");
        setTimeout(() => tapBtn.classList.remove("tapped"), 140);
        showToast(`Tap Tempo: ${bpm} BPM`);
      });
    }

    // FX y ajustes avanzados
    document.getElementById("fxReverb")?.addEventListener("input", (e) => { state.fx.reverb = e.target.value / 100; });
    document.getElementById("fxChorus")?.addEventListener("input", (e) => { state.fx.chorus = e.target.value / 100; });
    document.getElementById("fxHumanize")?.addEventListener("input", (e) => { state.fx.humanize = e.target.value / 100; });
    document.getElementById("volMelody")?.addEventListener("input", (e) => { state.volumes.melody = e.target.value / 100; });
    document.getElementById("chkVoiceLeading")?.addEventListener("change", (e) => { state.voiceLeading = e.target.checked; });
    document.getElementById("chkRealSamples")?.addEventListener("change", (e) => {
      state.useRealSamples = e.target.checked;
      if (state.useRealSamples) StudioAudio.preloadActiveBanks(audioCtx);
      else {
        const badge = document.getElementById("audioEngineBadge");
        if (badge) { badge.textContent = "🎹 Motor Síntesis Pro"; badge.classList.remove("is-hd"); }
      }
      showToast(state.useRealSamples ? "Samples reales HD activados" : "Modo Síntesis Pro activado");
    });
    document.getElementById("soundSelect")?.addEventListener("change", () => {
      if (state.useRealSamples) StudioAudio.preloadActiveBanks(audioCtx);
    });
    document.getElementById("chkAutoTranspose")?.addEventListener("change", (e) => { state.autoTransposeCircle = e.target.checked; });

    // Combo boxes: Inversiones, Bajo Slash y Sugerencias (+)
    document.getElementById("inversionSelect")?.addEventListener("change", (e) => {
      const sec = state.sections[state.selectedSectionIdx];
      const ch = sec && sec.chords[state.selectedChordIdx];
      if (!ch) return;
      pushUndoSnapshot();
      ch.inversion = parseInt(e.target.value, 10) || 0;
      ch.bass = null;
      playChordSound(ch.root, ch.quality, 0.95, ch.bass, ch.inversion);
      renderSequencer();
      renderAllStudio();
    });

    document.getElementById("slashBassSelect")?.addEventListener("change", (e) => {
      const sec = state.sections[state.selectedSectionIdx];
      const ch = sec && sec.chords[state.selectedChordIdx];
      if (!ch) return;
      pushUndoSnapshot();
      ch.bass = e.target.value === "" ? null : parseInt(e.target.value, 10);
      playChordSound(ch.root, ch.quality, 0.95, ch.bass, ch.inversion);
      renderSequencer();
      renderAllStudio();
    });

    document.getElementById("harmonicSuggestionsSelect")?.addEventListener("change", (e) => {
      const idx = parseInt(e.target.value, 10);
      e.target.value = "";
      if (isNaN(idx) || !currentSuggestionsList[idx]) return;
      const s = currentSuggestionsList[idx];
      const sec = state.sections[state.selectedSectionIdx];
      if (!sec) return;
      pushUndoSnapshot();
      playChordSound(s.root, s.quality, 0.9, s.bass);
      const insertAt = state.selectedChordIdx >= 0 ? state.selectedChordIdx + 1 : sec.chords.length;
      sec.chords.splice(insertAt, 0, {
        root: s.root,
        quality: s.quality,
        bass: typeof s.bass === "number" ? s.bass : null,
        inversion: 0,
        duration: 4
      });
      state.selectedChordIdx = insertAt;
      renderSequencer();
      renderAllStudio();
      if (typeof syncLivePlaybackPlan === "function") syncLivePlaybackPlan();
      showToast(`Añadido ${s.label} (${s.badge})`);
    });

    // Piano QWERTY toggle
    document.getElementById("btnQwertyToggle")?.addEventListener("click", (e) => {
      qwertyEnabled = !qwertyEnabled;
      e.currentTarget.classList.toggle("active", qwertyEnabled);
      e.currentTarget.textContent = qwertyEnabled ? "Teclado PC: ON" : "Teclado PC: OFF";
      showToast(qwertyEnabled ? "Toca el piano con teclas Z–M y Q–P" : "Teclado PC desactivado");
    });

    // Guitarra / Ukelele switch y posición
    document.getElementById("btnInstGuitar")?.addEventListener("click", (e) => {
      activeInstrument = "guitar"; activeVoicingIdx = 0;
      e.currentTarget.classList.add("active");
      document.getElementById("btnInstUkulele")?.classList.remove("active");
      renderFretboard();
    });
    document.getElementById("btnInstUkulele")?.addEventListener("click", (e) => {
      activeInstrument = "ukulele"; activeVoicingIdx = 0;
      e.currentTarget.classList.add("active");
      document.getElementById("btnInstGuitar")?.classList.remove("active");
      renderFretboard();
    });
    document.getElementById("btnNextVoicing")?.addEventListener("click", () => {
      activeVoicingIdx++;
      renderFretboard();
    });

    // Piano Roll melodía
    document.getElementById("melodyTimbreSelect")?.addEventListener("change", (e) => {
      state.melodyTimbre = e.target.value;
      if (state.useRealSamples) StudioAudio.preloadActiveBanks(audioCtx);
    });
    document.getElementById("melodyNoteLenSelect")?.addEventListener("change", (e) => {
      state.melodyNoteLen = parseInt(e.target.value, 10) || 2;
    });
    document.getElementById("btnGenMelody")?.addEventListener("click", generateAutoMelody);
    document.getElementById("btnClearMelody")?.addEventListener("click", () => {
      const sec = state.sections[state.selectedSectionIdx];
      if (!sec) return;
      pushUndoSnapshot();
      sec.melody = [];
      renderPianoRoll();
      showToast("Melodía de la sección limpiada");
    });

    // Letra y ChordPro
    document.getElementById("lyricsTextarea")?.addEventListener("input", (e) => {
      const sec = state.sections[state.selectedSectionIdx];
      if (!sec) return;
      sec.lyrics = e.target.value;
      renderLyricsPreview();
      if (window.StudioCompose) window.StudioCompose.renderLyricsMetrics();
    });
    document.getElementById("btnInsertChordsLyrics")?.addEventListener("click", () => {
      const sec = state.sections[state.selectedSectionIdx];
      const ta = document.getElementById("lyricsTextarea");
      if (!sec || !ta) return;
      const line = sec.chords.map(c => `[${StudioTheory.formatFullChordParts(c).fullText}] `).join("    ");
      sec.lyrics = (sec.lyrics ? `${sec.lyrics}\n` : "") + line;
      ta.value = sec.lyrics;
      renderLyricsPreview();
      ta.focus();
    });
    document.getElementById("btnPrintSongbook")?.addEventListener("click", () => {
      renderLyricsPreview();
      document.body.classList.add("print-songbook");
      const cleanup = () => {
        document.body.classList.remove("print-songbook");
        window.removeEventListener("afterprint", cleanup);
      };
      window.addEventListener("afterprint", cleanup);
      window.print();
    });

    // Web MIDI
    let lastMidiDetected = null;
    document.getElementById("btnConnectMidi")?.addEventListener("click", () => {
      StudioAudio.connectWebMidi((info) => {
        const statusEl = document.getElementById("midiStatusText");
        const chordEl = document.getElementById("midiDetectedChord");
        const notesEl = document.getElementById("midiActiveNotes");
        if (statusEl) {
          if (info.unsupported) statusEl.textContent = "Navegador sin Web MIDI (usa Chrome/Edge)";
          else statusEl.textContent = info.devices.length ? `Conectado: ${info.devices.join(", ")}` : "Conectado (conecta un teclado MIDI USB)";
        }
        if (notesEl) {
          notesEl.textContent = info.notes.length ? info.notes.map(n => getNoteLabel(n)).join(" · ") : "Toca notas en tu teclado MIDI...";
        }
        if (info.detected) {
          lastMidiDetected = info.detected;
          if (chordEl) chordEl.textContent = info.detected.label;
        }
        renderPiano(info.detected || null, info.notes);
      });
    });

    document.getElementById("chkMidiRecord")?.addEventListener("change", (e) => {
      state.midiRecord = e.target.checked;
      showToast(state.midiRecord ? "Grabación MIDI activa: toca acordes de 3+ notas" : "Grabación MIDI desactivada");
    });

    document.getElementById("btnInsertMidiChord")?.addEventListener("click", () => {
      if (!lastMidiDetected) {
        showToast("Aún no se ha detectado ningún acorde MIDI");
        return;
      }
      pushUndoSnapshot();
      addChordToActiveSection({
        root: lastMidiDetected.root,
        quality: lastMidiDetected.quality,
        bass: lastMidiDetected.bass,
        duration: 4
      });
    });

    // Gestor de proyectos + JSON
    document.getElementById("btnSaveProjectNamed")?.addEventListener("click", saveNamedProject);
    document.getElementById("btnExportJson")?.addEventListener("click", exportProjectJson);
    const importInput = document.getElementById("importJsonInput");
    document.getElementById("btnImportJson")?.addEventListener("click", () => importInput && importInput.click());
    importInput?.addEventListener("change", (e) => {
      if (e.target.files && e.target.files[0]) importProjectJson(e.target.files[0]);
      e.target.value = "";
    });

    // PWA Service Worker + botón instalar
    if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    }
    window.addEventListener("beforeinstallprompt", (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
      const btn = document.getElementById("btnInstallPwa");
      if (btn) btn.style.display = "inline-block";
    });
    document.getElementById("btnInstallPwa")?.addEventListener("click", async () => {
      if (!deferredInstallPrompt) return;
      deferredInstallPrompt.prompt();
      await deferredInstallPrompt.userChoice;
      deferredInstallPrompt = null;
      const btn = document.getElementById("btnInstallPwa");
      if (btn) btn.style.display = "none";
    });

    // Precargar samples HD en segundo plano (y decodificar en el primer gesto del usuario)
    StudioAudio.preloadActiveBanks(null);
    const unlockAndDecode = () => {
      if (state.useRealSamples) StudioAudio.preloadActiveBanks(getAudioCtx());
      window.removeEventListener("pointerdown", unlockAndDecode);
      window.removeEventListener("keydown", unlockAndDecode);
    };
    window.addEventListener("pointerdown", unlockAndDecode, { once: true });
    window.addEventListener("keydown", unlockAndDecode, { once: true });

    renderAllStudio();
  }

  window.StudioUI = {
    pushUndoSnapshot,
    undo,
    redo,
    transposeSong,
    renderAllStudio,
    onLivePlaybackChord,
    initStudioUI
  };
})();

