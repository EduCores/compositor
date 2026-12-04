/* ============================================================
   STUDIO-BASS.JS — ESTUDIO PRO DE BAJO (EDITOR 16-PASOS + DIAPASÓN 5 CUERDAS + TIMBRES HD)
   - Timbres HD: Finger, Púa/Pick, Fretless, Slap, Contrabajo Acústico, Synth Bass
   - 10 estilos rítmicos inteligentes + editor manual (sec.customBass)
   - Diapasón interactivo de Bajo de 5 cuerdas (G–D–A–E–B, 12 trastes · clic para tocar)
   ============================================================ */
(function () {
  "use strict";

  const BASS_HIGH = 55; // G3
  const BASS_LOW = 23;  // B0 (5ª cuerda Si grave)
  const BLACK_PCS = new Set([1, 3, 6, 8, 10]);
  // Afinación estándar bajo de 5 cuerdas (arriba a abajo: G2, D2, A1, E1, B0)
  const BASS_5_TUNING = [43, 38, 33, 28, 23];
  const BASS_5_NAMES = ["G", "D", "A", "E", "B"];

  let bassPreviewTimer = null;
  let bassPreviewActive = false;
  const selectedBassNotes = new Set();

  function syncBassSelectionBtn() {
    const btn = document.getElementById("btnDeleteBassSel");
    if (!btn) return;
    const count = selectedBassNotes.size;
    btn.style.display = count > 0 ? "inline-flex" : "none";
    btn.textContent = count > 0 ? `🗑 Borrar (${count})` : "🗑 Borrar sel.";
  }

  function deleteSelectedBassNotes() {
    if (!selectedBassNotes.size) return;
    ensureSelectionValid();
    const sec = state.sections[state.selectedSectionIdx];
    if (!sec || !Array.isArray(sec.customBass)) return;
    if (window.StudioUI) window.StudioUI.pushUndoSnapshot();
    const nDel = selectedBassNotes.size;
    sec.customBass = sec.customBass.filter(n => !selectedBassNotes.has(n));
    if (!sec.customBass.length) sec.customBass = null;
    selectedBassNotes.clear();
    syncBassSelectionBtn();
    renderBassRoll();
    if (window.StudioCompose) window.StudioCompose.renderSheetMusic();
    if (typeof syncLivePlaybackPlan === "function") syncLivePlaybackPlan();
    showToast(`🗑 ${nDel} nota${nDel === 1 ? "" : "s"} de bajo eliminada${nDel === 1 ? "" : "s"}`);
  }

  function nudgeSelectedBassNotes(dStep, dMidi) {
    if (!selectedBassNotes.size) return;
    ensureSelectionValid();
    const sec = state.sections[state.selectedSectionIdx];
    if (!sec || !Array.isArray(sec.customBass)) return;
    const total16ths = Math.max(8, sec.chords.reduce((a, c) => a + (c.duration || 4), 0) * 4);
    if (window.StudioUI) window.StudioUI.pushUndoSnapshot();
    selectedBassNotes.forEach(n => {
      const len = n.len16 || 1;
      n.step16 = Math.max(0, Math.min(total16ths - len, n.step16 + dStep));
      n.midi = Math.max(BASS_LOW, Math.min(BASS_HIGH, n.midi + dMidi));
    });
    renderBassRoll();
    if (window.StudioCompose) window.StudioCompose.renderSheetMusic();
    if (typeof syncLivePlaybackPlan === "function") syncLivePlaybackPlan();
  }

  function getChordAt16th(sec, step16) {
    if (!sec || !sec.chords || !sec.chords.length) {
      return { chord: { root: 0, quality: "maj" }, nextChord: { root: 0, quality: "maj" }, isStart: false, chordIdx: 0, stepInChord: 0 };
    }
    let acc = 0;
    for (let i = 0; i < sec.chords.length; i++) {
      const ch = sec.chords[i];
      const len16 = Math.max(4, Math.round((ch.duration || 4) * 4));
      if (step16 >= acc && step16 < acc + len16) {
        return {
          chord: ch,
          nextChord: sec.chords[(i + 1) % sec.chords.length] || ch,
          isStart: step16 === acc,
          chordIdx: i,
          stepInChord: step16 - acc
        };
      }
      acc += len16;
    }
    return { chord: sec.chords[0], nextChord: sec.chords[0], isStart: false, chordIdx: 0, stepInChord: 0 };
  }

  function computeAutoBassNotes(sec) {
    if (!sec || !sec.chords || !sec.chords.length || !window.StudioAudio) return [];
    const ts = state.timeSignature || "4/4";
    const meta = StudioAudio.getTimeSigMeta(ts);
    const barSteps = meta.barSteps;
    const pat = (typeof STYLE_PATTERNS !== "undefined" && STYLE_PATTERNS[state.style]) || { bass: [[0, 0, 4, 0.9]] };
    const bassStyle = sec.bassStyle || "style";
    const out = [];
    let secStepOffset = 0;

    sec.chords.forEach((ch, ci) => {
      const nextCh = sec.chords[(ci + 1) % sec.chords.length] || ch;
      const chordSteps = Math.max(4, Math.round((ch.duration || 4) * 4));
      const effectiveChord = (typeof sec.pedalTone === "number" && sec.pedalTone >= 0 && sec.pedalTone < 12)
        ? { ...ch, bass: sec.pedalTone }
        : ch;
      const events = StudioAudio.getSmartBassEvents(bassStyle, ts, effectiveChord, nextCh.root, pat, ch.duration || 4);
      const baseRootPc = (typeof effectiveChord.bass === "number" && effectiveChord.bass >= 0) ? effectiveChord.bass : effectiveChord.root;
      const bassRootMidi = 36 + mod12(baseRootPc);
      const chordRootMidi = 36 + mod12(effectiveChord.root);

      for (let s = 0; s < chordSteps; s++) {
        const globalS = secStepOffset + s;
        const barStep = globalS % barSteps;
        const chordBarStep = s % barSteps;
        const lookup = bassStyle === "walking" ? chordBarStep : barStep;
        let bHit = events.find(b => b[0] === lookup);
        if (!bHit && s === 0 && bassStyle !== "reggae") {
          const nextB = events.find(b => b[0] > lookup);
          const span = nextB ? (nextB[0] - lookup) : Math.min(barSteps - lookup, chordSteps);
          bHit = [lookup, 0, Math.max(2, Math.min(span, chordSteps)), 0.88];
        }
        if (bHit) {
          const [, offset, lenSteps, vel] = bHit;
          let midi;
          if (typeof sec.pedalTone === "number" && sec.pedalTone >= 0) {
            midi = bassRootMidi + (offset === 12 ? 12 : 0);
          } else if (bassStyle === "walking") {
            const hasSlash = (typeof effectiveChord.bass === "number" && effectiveChord.bass >= 0) || ((effectiveChord.inversion || 0) > 0);
            midi = (hasSlash && s === 0) ? bassRootMidi : (chordRootMidi + offset);
          } else {
            midi = bassRootMidi + StudioAudio.adaptBassOffsetForChord(offset, effectiveChord);
          }
          while (midi > BASS_HIGH) midi -= 12;
          while (midi < 28) midi += 12;
          const len16 = Math.max(1, Math.min(lenSteps || 2, chordSteps - s));
          out.push({ step16: globalS, midi, len16, vel: vel || 0.92 });
        }
      }
      secStepOffset += chordSteps;
    });
    return out;
  }

  function flashBassNeckMidi(midi, targetDot = null) {
    const host = document.getElementById("bassNeckHost");
    if (!host) return;
    const dot = targetDot || host.querySelector(`.neck-note-dot[data-midi="${midi}"]`);
    if (!dot) return;
    dot.classList.remove("is-hit");
    void dot.getBoundingClientRect();
    dot.classList.add("is-hit");
    clearTimeout(dot._hitTimer);
    dot._hitTimer = setTimeout(() => dot.classList.remove("is-hit"), 450);
  }

  function playBassPreviewNote(midi, dur = 0.62, vel = 0.95, targetDot = null) {
    if (!window.StudioAudio || typeof getAudioCtx !== "function") return;
    const ctx = getAudioCtx();
    const mixer = StudioAudio.getMixer(ctx, state.fx);
    StudioAudio.playBassHybrid(ctx, mixer.bassIn, midi, ctx.currentTime, dur, vel, state.bassTimbre || "bass");
    flashBassNeckMidi(midi, targetDot);
  }

  function renderBassLineReadout(sec, autoNotes) {
    const box = document.getElementById("bassLinePreviewText");
    if (!box || !sec) return;
    const chord = sec.chords[state.selectedChordIdx] || sec.chords[0];
    if (!chord) {
      box.textContent = "Sin acorde seleccionado.";
      return;
    }
    const isCustom = Array.isArray(sec.customBass) && sec.customBass.length > 0;
    const notes = isCustom ? sec.customBass : autoNotes;
    const shown = notes.slice(0, 14).map(n => {
      const oct = Math.floor(n.midi / 12) - 1;
      return `${getNoteLabel(mod12(n.midi))}${oct}`;
    });
    const modeTag = isCustom
      ? `<span class="bass-mode-badge is-manual">Editado manual (${notes.length} notas)</span>`
      : `<span class="bass-mode-badge">Auto (${sec.bassStyle || "style"})</span>`;
    const chordText = StudioTheory.formatFullChordParts(chord).fullText;
    box.innerHTML = `<div class="bass-readout-top"><span>Línea de sección sobre <strong>${chordText}</strong>:</span> ${modeTag}</div><div class="bass-readout-notes">${shown.length ? shown.join("  →  ") + (notes.length > 14 ? "  …" : "") : "Sin notas en esta sección"}</div>`;
  }

  function bindBassRollDelegation(grid) {
    if (!grid || grid.dataset.bassDelegated === "1") return;
    grid.dataset.bassDelegated = "1";
    let dragState = null;

    const clearMovePreviews = () => {
      grid.querySelectorAll(".roll-cell.is-move-preview").forEach(c => c.classList.remove("is-move-preview"));
    };

    const showMovePreview = (notes, dStep, dMidi, total16ths) => {
      clearMovePreviews();
      notes.forEach(n => {
        const len = n.len16 || 1;
        const ns = Math.max(0, Math.min(total16ths - len, n.step16 + dStep));
        const nm = Math.max(BASS_LOW, Math.min(BASS_HIGH, n.midi + dMidi));
        for (let k = 0; k < len; k++) {
          const target = grid.querySelector(`.roll-cell[data-step16="${ns + k}"][data-midi="${nm}"]`);
          if (target) target.classList.add("is-move-preview");
        }
      });
    };

    const onBassPointerMove = (ev) => {
      if (!dragState) return;
      const dx = ev.clientX - dragState.startX;
      const dy = ev.clientY - dragState.startY;
      if (!dragState.moved && Math.hypot(dx, dy) > 5) {
        dragState.moved = true;
        if (dragState.type === "marquee") {
          const box = document.createElement("div");
          box.className = "roll-marquee-box";
          grid.appendChild(box);
          dragState.box = box;
          dragState.gRect = grid.getBoundingClientRect();
          const curArr = Array.isArray(dragState.sec.customBass) ? dragState.sec.customBass : [];
          dragState.noteRects = [];
          grid.querySelectorAll(".roll-cell.has-bass-note, .roll-cell.has-bass-tail").forEach(c => {
            const cs = parseInt(c.dataset.step16, 10);
            const cm = parseInt(c.dataset.midi, 10);
            const noteObj = curArr.find(n => n.midi === cm && cs >= n.step16 && cs < n.step16 + (n.len16 || 1));
            if (noteObj) dragState.noteRects.push({ el: c, rect: c.getBoundingClientRect(), note: noteObj });
          });
        }
      }
      if (!dragState.moved) return;

      if (dragState.type === "marquee" && dragState.box) {
        const gRect = dragState.gRect || grid.getBoundingClientRect();
        const x1 = Math.min(dragState.startX, ev.clientX) - gRect.left;
        const y1 = Math.min(dragState.startY, ev.clientY) - gRect.top;
        const x2 = Math.max(dragState.startX, ev.clientX) - gRect.left;
        const y2 = Math.max(dragState.startY, ev.clientY) - gRect.top;
        dragState.box.style.left = `${x1}px`;
        dragState.box.style.top = `${y1}px`;
        dragState.box.style.width = `${Math.max(2, x2 - x1)}px`;
        dragState.box.style.height = `${Math.max(2, y2 - y1)}px`;

        const rx1 = Math.min(dragState.startX, ev.clientX);
        const ry1 = Math.min(dragState.startY, ev.clientY);
        const rx2 = Math.max(dragState.startX, ev.clientX);
        const ry2 = Math.max(dragState.startY, ev.clientY);
        if (!ev.shiftKey) selectedBassNotes.clear();
        dragState.noteRects.forEach(item => {
          const cr = item.rect;
          if (!(cr.right < rx1 || cr.left > rx2 || cr.bottom < ry1 || cr.top > ry2)) {
            selectedBassNotes.add(item.note);
          }
        });
        dragState.noteRects.forEach(item => {
          item.el.classList.toggle("is-selected", selectedBassNotes.has(item.note));
        });
        syncBassSelectionBtn();
      } else if (dragState.type === "move") {
        const dStep = Math.round(dx / Math.max(12, dragState.cellW));
        const dMidi = Math.round(-dy / Math.max(12, dragState.cellH));
        if (dStep !== dragState.dStep || dMidi !== dragState.dMidi) {
          dragState.dStep = dStep;
          dragState.dMidi = dMidi;
          showMovePreview(dragState.notes, dStep, dMidi, dragState.total16ths);
        }
      }
    };

    const onBassPointerUp = (ev) => {
      if (!dragState) return;
      const st = dragState;
      dragState = null;
      window.removeEventListener("pointermove", onBassPointerMove);
      window.removeEventListener("pointerup", onBassPointerUp);
      window.removeEventListener("pointercancel", onBassPointerUp);
      if (st.box) st.box.remove();
      clearMovePreviews();

      const sec = st.sec;
      const total16ths = st.total16ths;
      if (st.type === "move") {
        if (st.moved && (st.dStep !== 0 || st.dMidi !== 0)) {
          if (window.StudioUI) window.StudioUI.pushUndoSnapshot();
          st.notes.forEach(n => {
            const len = n.len16 || 1;
            n.step16 = Math.max(0, Math.min(total16ths - len, n.step16 + st.dStep));
            n.midi = Math.max(BASS_LOW, Math.min(BASS_HIGH, n.midi + st.dMidi));
          });
          if (st.notes[0]) playBassPreviewNote(st.notes[0].midi, 0.36, 0.94);
          renderBassRoll();
          if (window.StudioCompose) window.StudioCompose.renderSheetMusic();
          if (typeof syncLivePlaybackPlan === "function") syncLivePlaybackPlan();
        } else if (!st.moved) {
          if (ev.shiftKey) {
            if (selectedBassNotes.has(st.hitNote)) selectedBassNotes.delete(st.hitNote);
            else selectedBassNotes.add(st.hitNote);
            syncBassSelectionBtn();
            renderBassRoll();
          } else {
            if (window.StudioUI) window.StudioUI.pushUndoSnapshot();
            if (Array.isArray(sec.customBass)) {
              const idx = sec.customBass.indexOf(st.hitNote);
              if (idx >= 0) sec.customBass.splice(idx, 1);
              if (!sec.customBass.length) sec.customBass = null;
            }
            selectedBassNotes.delete(st.hitNote);
            syncBassSelectionBtn();
            renderBassRoll();
            if (window.StudioCompose) window.StudioCompose.renderSheetMusic();
            if (typeof syncLivePlaybackPlan === "function") syncLivePlaybackPlan();
          }
        }
      } else if (st.type === "marquee") {
        if (!st.moved) {
          if (selectedBassNotes.size > 0) {
            selectedBassNotes.clear();
            syncBassSelectionBtn();
            renderBassRoll();
          } else {
            if (window.StudioUI) window.StudioUI.pushUndoSnapshot();
            if (!Array.isArray(sec.customBass)) sec.customBass = [];
            sec.customBass = sec.customBass.filter(n => n.step16 !== st.step16);
            sec.customBass.push({ step16: st.step16, midi: st.midi, len16: 1, vel: 0.94 });
            const durSec = Math.max(0.28, (60 / state.bpm) * 0.5);
            playBassPreviewNote(st.midi, durSec, 0.96);
            renderBassRoll();
            if (window.StudioCompose) window.StudioCompose.renderSheetMusic();
            if (typeof syncLivePlaybackPlan === "function") syncLivePlaybackPlan();
          }
        } else {
          syncBassSelectionBtn();
        }
      }
    };

    grid.addEventListener("pointerdown", (ev) => {
      if (ev.button !== 0) return;
      const lbl = ev.target.closest(".roll-row-label");
      if (lbl && lbl.dataset.midi) {
        playBassPreviewNote(parseInt(lbl.dataset.midi, 10), 0.72, 0.96);
        return;
      }
      const cell = ev.target.closest(".roll-cell");
      if (!cell || !cell.dataset.step16) return;
      ev.preventDefault();
      ensureSelectionValid();
      const sec = state.sections[state.selectedSectionIdx];
      if (!sec) return;
      const total16ths = Math.max(8, sec.chords.reduce((a, c) => a + (c.duration || 4), 0) * 4);
      const s = parseInt(cell.dataset.step16, 10);
      const midi = parseInt(cell.dataset.midi, 10);
      const curArr = Array.isArray(sec.customBass) ? sec.customBass : [];
      const activeNote = curArr.find(n => n.midi === midi && s >= n.step16 && s < n.step16 + (n.len16 || 1)) || null;
      const cRect = cell.getBoundingClientRect();

      if (activeNote) {
        dragState = {
          type: "move",
          sec,
          total16ths,
          hitNote: activeNote,
          notes: selectedBassNotes.has(activeNote) ? [...selectedBassNotes] : [activeNote],
          startX: ev.clientX,
          startY: ev.clientY,
          cellW: cRect.width,
          cellH: cRect.height,
          dStep: 0,
          dMidi: 0,
          moved: false
        };
      } else {
        dragState = {
          type: "marquee",
          sec,
          total16ths,
          step16: s,
          midi,
          startX: ev.clientX,
          startY: ev.clientY,
          moved: false,
          box: null,
          gRect: null,
          noteRects: []
        };
      }
      window.addEventListener("pointermove", onBassPointerMove);
      window.addEventListener("pointerup", onBassPointerUp);
      window.addEventListener("pointercancel", onBassPointerUp);
    });
  }

  function renderBassRoll() {
    const grid = document.getElementById("bassRollGrid");
    const info = document.getElementById("bassSectionInfo");
    if (!grid) return;

    ensureSelectionValid();
    const sec = state.sections[state.selectedSectionIdx];
    if (!sec) return;
    bindBassRollDelegation(grid);

    const totalBeats = sec.chords.reduce((a, c) => a + (c.duration || 4), 0);
    const total16ths = Math.max(8, totalBeats * 4);
    const tsMeta = StudioAudio.getTimeSigMeta(state.timeSignature || "4/4");
    const barSteps = tsMeta.barSteps;
    const scalePcs = new Set(StudioTheory.getActiveScalePitchClasses());
    const tonicPc = StudioTheory.getActiveTonicRoot();

    const isCustom = Array.isArray(sec.customBass) && sec.customBass.length > 0;
    const autoNotes = computeAutoBassNotes(sec);
    const activeNotes = isCustom ? sec.customBass : [];

    if (info) {
      info.textContent = `${sec.title || ("Sección " + (state.selectedSectionIdx + 1))} · ${totalBeats} tiempos`;
    }

    renderBassLineReadout(sec, autoNotes);

    grid.style.gridTemplateColumns = `54px repeat(${total16ths}, minmax(20px, 1fr))`;

    const frag = document.createDocumentFragment();
    const corner = document.createElement("div");
    corner.className = "roll-header-cell";
    corner.textContent = "Bajo";
    frag.appendChild(corner);

    const stepChordPcs = [];
    for (let s = 0; s < total16ths; s++) {
      const infoStep = getChordAt16th(sec, s);
      const q = getQualityObj(infoStep.chord.quality);
      stepChordPcs.push(new Set(q.intervals.map(iv => mod12(infoStep.chord.root + iv))));
      const hc = document.createElement("div");
      hc.className = "roll-header-cell" + (infoStep.isStart ? " chord-start" : "");
      if (infoStep.isStart) {
        hc.innerHTML = `<span class="roll-chord-tag">${StudioTheory.formatFullChordParts(infoStep.chord).fullText}</span>`;
      } else {
        hc.textContent = s % 4 === 0 ? `${Math.floor(s / 4) + 1}` : (s % 2 === 0 ? "·" : "");
      }
      frag.appendChild(hc);
    }

    [...selectedBassNotes].forEach(n => { if (!activeNotes.includes(n)) selectedBassNotes.delete(n); });
    syncBassSelectionBtn();

    const customMap = new Map();
    if (isCustom) {
      activeNotes.forEach(n => {
        const len = n.len16 || 1;
        for (let k = 0; k < len; k++) {
          const st = n.step16 + k;
          if (st >= 0 && st < total16ths) {
            customMap.set(`${st}:${n.midi}`, {
              head: k === 0,
              tail: k > 0,
              note: n,
              hasTailNext: k === 0 && len > 1,
              isTailEnd: k > 0 && k === len - 1
            });
          }
        }
      });
    }

    const ghostMap = new Map();
    if (!isCustom) {
      autoNotes.forEach(n => {
        const len = n.len16 || 1;
        for (let k = 0; k < len; k++) {
          const st = n.step16 + k;
          if (st >= 0 && st < total16ths) {
            const key = `${st}:${n.midi}`;
            if (k === 0 || !ghostMap.has(key)) ghostMap.set(key, k === 0 ? "head" : "tail");
          }
        }
      });
    }

    for (let midi = BASS_HIGH; midi >= BASS_LOW; midi--) {
      const pc = mod12(midi);
      const oct = Math.floor(midi / 12) - 1;
      const lbl = document.createElement("div");
      lbl.className = "roll-row-label" + (BLACK_PCS.has(pc) ? " is-black" : "") + (pc === tonicPc ? " is-tonic" : "");
      lbl.dataset.midi = String(midi);
      lbl.innerHTML = `<span>${getNoteLabel(pc)}</span><small>${oct}</small>`;
      frag.appendChild(lbl);

      const inScalePc = scalePcs.has(pc);
      for (let s = 0; s < total16ths; s++) {
        const cell = document.createElement("div");
        const key = `${s}:${midi}`;
        const entry = isCustom ? customMap.get(key) : null;
        const ghostKind = !isCustom ? ghostMap.get(key) : null;
        const isSel = !!(entry && selectedBassNotes.has(entry.note));

        cell.className = "roll-cell bass-roll-cell"
          + (s % barSteps === 0 ? " bar-start" : "")
          + (stepChordPcs[s].has(pc) ? " in-chord" : (inScalePc ? " in-scale" : ""))
          + (entry ? (entry.head ? " has-note has-bass-note" : " has-note-tail has-bass-tail") : "")
          + (entry && entry.hasTailNext ? " is-note-joined-right" : "")
          + (entry && entry.isTailEnd ? " is-note-tail-end" : "")
          + (isSel ? " is-selected" : "")
          + (ghostKind === "head" ? " has-bass-ghost" : (ghostKind === "tail" ? " has-bass-ghost-tail" : ""));
        cell.dataset.step16 = String(s);
        cell.dataset.midi = String(midi);
        frag.appendChild(cell);
      }
    }
    grid.replaceChildren(frag);
  }

  // ============================================================
  // 2. DIAPASÓN DE BAJO 5 CUERDAS (G–D–A–E–B · 12 TRASTES · CLIC PARA TOCAR)
  // ============================================================
  function renderBassFretboard(activeChord = null) {
    const host = document.getElementById("bassNeckHost");
    if (!host) return;

    const scalePcs = new Set(StudioTheory.getActiveScalePitchClasses());
    const tonicPc = StudioTheory.getActiveTonicRoot();
    ensureSelectionValid();
    const sec = state.sections[state.selectedSectionIdx];
    const ch = activeChord || (sec && sec.chords[state.selectedChordIdx]) || { root: tonicPc, quality: "maj" };
    const chordPcs = new Set(getQualityObj(ch.quality).intervals.map(iv => mod12(ch.root + iv)));

    const numFrets = 12;
    const w = 780, h = 158;
    const padL = 40, padR = 16, padT = 20, padB = 24;
    const gridW = w - padL - padR;
    const gridH = h - padT - padB;
    const fretW = gridW / numFrets;
    const strGap = gridH / 4; // 5 cuerdas -> 4 espacios

    let svg = `<svg class="scale-neck-svg bass-neck-svg" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg">`;
    svg += `<rect x="${padL}" y="${padT}" width="${gridW}" height="${gridH}" rx="4" fill="#0f172a" stroke="#334155"/>`;

    // Marcadores de traste (3, 5, 7, 9, 12)
    [3, 5, 7, 9, 12].forEach(f => {
      const cx = padL + (f - 0.5) * fretW;
      if (f === 12) {
        svg += `<circle cx="${cx}" cy="${padT + gridH * 0.28}" r="4.2" fill="#334155"/>`;
        svg += `<circle cx="${cx}" cy="${padT + gridH * 0.72}" r="4.2" fill="#334155"/>`;
      } else {
        svg += `<circle cx="${cx}" cy="${padT + gridH * 0.5}" r="4.6" fill="#334155"/>`;
      }
    });

    // Cejuela + Trastes verticales + números
    svg += `<line x1="${padL}" y1="${padT}" x2="${padL}" y2="${padT + gridH}" stroke="#f8fafc" stroke-width="4.2"/>`;
    for (let f = 1; f <= numFrets; f++) {
      const x = padL + f * fretW;
      svg += `<line x1="${x.toFixed(1)}" y1="${padT}" x2="${x.toFixed(1)}" y2="${padT + gridH}" stroke="#475569" stroke-width="1.2"/>`;
      svg += `<text x="${(x - fretW / 2).toFixed(1)}" y="${h - 6}" text-anchor="middle" fill="#94a3b8" font-size="9.5" font-weight="700">${f}</text>`;
    }

    // 5 Cuerdas horizontales (calibre progresivo de bajo: G fina -> B grave gruesa)
    for (let s = 0; s < 5; s++) {
      const y = padT + s * strGap;
      svg += `<line x1="${padL}" y1="${y}" x2="${padL + gridW}" y2="${y}" stroke="#64748b" stroke-width="${(1.3 + s * 0.36).toFixed(2)}"/>`;
      svg += `<text x="11" y="${y + 3.5}" text-anchor="middle" fill="#94a3b8" font-size="11" font-weight="800">${BASS_5_NAMES[s]}</text>`;
    }

    // Todas las notas cromáticas clicables (misma estética del diapasón de guitarra)
    for (let s = 0; s < 5; s++) {
      const y = padT + s * strGap;
      for (let f = 0; f <= numFrets; f++) {
        const midi = BASS_5_TUNING[s] + f;
        const pc = mod12(midi);
        const oct = Math.floor(midi / 12) - 1;
        const isScale = scalePcs.has(pc);
        const isTonic = pc === tonicPc;
        const isChord = chordPcs.has(pc);
        const isChromatic = !isScale && !isChord;
        const label = getNoteLabel(pc);
        const nx = f === 0 ? padL - 13 : padL + (f - 0.5) * fretW;

        const fill = isTonic
          ? "#f59e0b"
          : (isChord ? "#38bdf8" : (isScale ? "#8b5cf6" : "rgba(30, 41, 59, 0.88)"));
        const stroke = isChromatic ? "rgba(148, 163, 184, 0.42)" : "#0f172a";
        const strokeW = isChromatic ? "1" : "1.4";
        const txtCol = (isTonic || isChord) ? "#0f172a" : (isScale ? "#f8fafc" : "#94a3b8");
        const radius = isChromatic ? "9.0" : "10.6";
        const fontSize = label.length <= 2 ? "8.2" : (label.length === 3 ? "6.8" : "5.8");
        const dotCls = isChromatic ? "neck-note-dot is-chromatic" : "neck-note-dot";

        svg += `<g class="${dotCls}" data-midi="${midi}" data-str="${s}" data-fret="${f}" style="cursor:pointer;">
          <title>${label}${oct} (traste ${f}, cuerda ${BASS_5_NAMES[s]})</title>
          <circle cx="${nx.toFixed(1)}" cy="${y.toFixed(1)}" r="${radius}" fill="${fill}" stroke="${stroke}" stroke-width="${strokeW}"/>
          <text x="${nx.toFixed(1)}" y="${(y + 2.6).toFixed(1)}" text-anchor="middle" fill="${txtCol}" font-size="${fontSize}" font-weight="800">${label}</text>
        </g>`;
      }
    }

    svg += `</svg>`;
    host.innerHTML = svg;

    host.querySelectorAll(".neck-note-dot").forEach(dot => {
      dot.addEventListener("click", () => {
        const midi = parseInt(dot.dataset.midi, 10);
        playBassPreviewNote(midi, 0.9, 0.98, dot);
      });
    });
  }

  // ============================================================
  // 3. PREVIEW Y PLAYHEAD EN VIVO
  // ============================================================
  function highlightBassPlayhead(secIdx, eighthStep) {
    const grid = document.getElementById("bassRollGrid");
    if (!grid) return;
    grid.querySelectorAll(".roll-cell.playhead").forEach(c => c.classList.remove("playhead"));
    if (secIdx !== state.selectedSectionIdx || eighthStep < 0) return;
    const step16 = eighthStep * 2;
    grid.querySelectorAll(`.roll-cell[data-step16="${step16}"]`).forEach(c => c.classList.add("playhead"));

    const sec = state.sections[secIdx];
    if (sec) {
      const notes = (Array.isArray(sec.customBass) && sec.customBass.length) ? sec.customBass : computeAutoBassNotes(sec);
      const hit = notes.find(n => n.step16 === step16 || n.step16 === step16 + 1);
      if (hit) flashBassNeckMidi(hit.midi);
    }
  }

  function updateBassPreviewBtnUI() {
    const btn = document.getElementById("btnPreviewBassLine");
    if (!btn) return;
    btn.textContent = bassPreviewActive ? "■ Detener" : "▶ Escuchar bajo";
    btn.classList.toggle("danger", bassPreviewActive);
  }

  function stopBassPreview() {
    clearTimeout(bassPreviewTimer);
    bassPreviewTimer = null;
    bassPreviewActive = false;
    updateBassPreviewBtnUI();
    const grid = document.getElementById("bassRollGrid");
    if (grid) grid.querySelectorAll(".roll-cell.playhead").forEach(c => c.classList.remove("playhead"));
  }

  function toggleBassPreview() {
    if (bassPreviewActive) {
      stopBassPreview();
      return;
    }
    if (state.isPlaying && typeof stopPlayback === "function") {
      stopPlayback();
    }
    ensureSelectionValid();
    const sec = state.sections[state.selectedSectionIdx];
    if (!sec || !sec.chords.length) return;
    const notes = (Array.isArray(sec.customBass) && sec.customBass.length) ? sec.customBass : computeAutoBassNotes(sec);
    const total16ths = Math.max(8, sec.chords.reduce((a, c) => a + (c.duration || 4), 0) * 4);
    const stepSec = (60 / state.bpm) / 4;
    const stepMs = Math.max(45, stepSec * 1000);

    bassPreviewActive = true;
    updateBassPreviewBtnUI();
    let step = 0;

    const tick = () => {
      if (!bassPreviewActive) return;
      if (step >= total16ths) {
        stopBassPreview();
        return;
      }
      const grid = document.getElementById("bassRollGrid");
      if (grid) {
        grid.querySelectorAll(".roll-cell.playhead").forEach(c => c.classList.remove("playhead"));
        grid.querySelectorAll(`.roll-cell[data-step16="${step}"]`).forEach(c => c.classList.add("playhead"));
      }
      const ev = notes.find(n => n.step16 === step);
      if (ev) {
        const durSec = Math.max(stepSec, (ev.len16 || 2) * stepSec * 0.92);
        playBassPreviewNote(ev.midi, durSec, ev.vel || 0.96);
      }
      step++;
      bassPreviewTimer = setTimeout(tick, stepMs);
    };
    tick();
  }

  function renderBassStudio() {
    ensureSelectionValid();
    const sec = state.sections[state.selectedSectionIdx];
    const styleSel = document.getElementById("sectionBassStyleSelect");
    const timbreSel = document.getElementById("bassTimbreSelect");
    if (styleSel && sec) styleSel.value = sec.bassStyle || "style";
    if (timbreSel) timbreSel.value = state.bassTimbre || "bass";

    renderBassRoll();
    renderBassFretboard();
  }

  function initBassStudio() {
    document.getElementById("bassTimbreSelect")?.addEventListener("change", (e) => {
      state.bassTimbre = e.target.value || "bass";
      if (window.StudioAudio && StudioAudio.loadBank && typeof getAudioCtx === "function") {
        StudioAudio.loadBank(state.bassTimbre, getAudioCtx());
      }
      const label = e.target.options[e.target.selectedIndex]?.textContent || state.bassTimbre;
      showToast(`🎸 Timbre de bajo: ${label}`);
    });

    document.getElementById("sectionBassStyleSelect")?.addEventListener("change", (e) => {
      ensureSelectionValid();
      const sec = state.sections[state.selectedSectionIdx];
      if (!sec) return;
      if (window.StudioUI) window.StudioUI.pushUndoSnapshot();
      sec.bassStyle = e.target.value;
      renderBassStudio();
      if (window.StudioCompose) window.StudioCompose.renderSheetMusic();
      if (typeof syncLivePlaybackPlan === "function") syncLivePlaybackPlan();
      showToast(`🎸 Estilo de bajo: ${e.target.options[e.target.selectedIndex]?.textContent || sec.bassStyle}`);
    });

    document.getElementById("btnGenerateBassFromStyle")?.addEventListener("click", () => {
      ensureSelectionValid();
      const sec = state.sections[state.selectedSectionIdx];
      if (!sec) return;
      if (window.StudioUI) window.StudioUI.pushUndoSnapshot();
      sec.customBass = computeAutoBassNotes(sec);
      renderBassStudio();
      if (window.StudioCompose) window.StudioCompose.renderSheetMusic();
      if (typeof syncLivePlaybackPlan === "function") syncLivePlaybackPlan();
      showToast("✨ Línea de bajo volcada al editor para editar nota a nota");
    });

    document.getElementById("btnClearBassLine")?.addEventListener("click", () => {
      ensureSelectionValid();
      const sec = state.sections[state.selectedSectionIdx];
      if (!sec) return;
      if (window.StudioUI) window.StudioUI.pushUndoSnapshot();
      sec.customBass = null;
      renderBassStudio();
      if (window.StudioCompose) window.StudioCompose.renderSheetMusic();
      if (typeof syncLivePlaybackPlan === "function") syncLivePlaybackPlan();
      showToast("↺ Bajo vuelto a modo automático según estilo");
    });

    document.getElementById("btnPreviewBassLine")?.addEventListener("click", toggleBassPreview);
    document.getElementById("btnDeleteBassSel")?.addEventListener("click", deleteSelectedBassNotes);
    document.addEventListener("keydown", (ev) => {
      const pane = document.getElementById("paneBass");
      if (!pane || !pane.classList.contains("active") || !selectedBassNotes.size) return;
      const tag = (document.activeElement && document.activeElement.tagName || "").toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select") return;
      if (ev.key === "Delete" || ev.key === "Backspace") {
        ev.preventDefault();
        deleteSelectedBassNotes();
      } else if (ev.key === "Escape") {
        selectedBassNotes.clear();
        syncBassSelectionBtn();
        renderBassRoll();
      } else if (ev.key === "ArrowUp") { ev.preventDefault(); nudgeSelectedBassNotes(0, 1); }
      else if (ev.key === "ArrowDown") { ev.preventDefault(); nudgeSelectedBassNotes(0, -1); }
      else if (ev.key === "ArrowLeft") { ev.preventDefault(); nudgeSelectedBassNotes(-1, 0); }
      else if (ev.key === "ArrowRight") { ev.preventDefault(); nudgeSelectedBassNotes(1, 0); }
    });
  }

  window.StudioBass = {
    initBassStudio,
    renderBassStudio,
    renderBassFretboard,
    highlightBassPlayhead,
    stopBassPreview
  };
})();
