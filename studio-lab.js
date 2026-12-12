/* ============================================================
   STUDIO-LAB.JS — LABORATORIO CREATIVO, EXPERIMENTAL Y PERFORMANCE
   Trayectoria Viva · Armonía Negativa · Mood Morph · Modulación ·
   Curva de Tensión · Ritmos Euclidianos · Walking Bass · Kaoss XY ·
   Estética Master · Overdub · Jam Vivo · Modo Escenario · Oído
   ============================================================ */
(function () {
  "use strict";

  // ============================================================
  // 1. TRAYECTORIA VIVA SOBRE EL CÍRCULO DE QUINTAS
  // ============================================================
  let livePlayingChordKey = null;

  function getCirclePointForChord(chord) {
    if (!chord || typeof CIRCLE_DATA === "undefined") return null;
    const pc = mod12(chord.root);
    const isMinor = /^(min|m7|m6|m9)/.test(chord.quality || "");
    let idx = -1;
    if (isMinor) {
      idx = CIRCLE_DATA.findIndex(d => d.minRoot === pc);
    } else {
      idx = CIRCLE_DATA.findIndex(d => d.root === pc);
    }
    if (idx < 0) idx = 0;
    const midDeg = idx * 30 - 90;
    const radius = isMinor ? 125 : 200;
    const rad = (midDeg * Math.PI) / 180;
    return {
      x: 360 + radius * Math.cos(rad),
      y: 360 + radius * Math.sin(rad),
      idx,
      isMinor
    };
  }

  function renderCircleTrajectory(activePlayItem = null) {
    const svg = document.getElementById("circleSvg");
    if (!svg) return;
    const old = svg.querySelector("#circleTrajectoryLayer");
    if (old) old.remove();

    const chk = document.getElementById("chkCircleTrajectory");
    if (chk && !chk.checked) return;

    const secIdx = activePlayItem ? activePlayItem.secIdx : state.selectedSectionIdx;
    const sec = state.sections[secIdx] || state.sections[0];
    if (!sec || !sec.chords || !sec.chords.length) return;

    const ns = "http://www.w3.org/2000/svg";
    const g = document.createElementNS(ns, "g");
    g.setAttribute("id", "circleTrajectoryLayer");
    g.style.pointerEvents = "none";

    const defs = document.createElementNS(ns, "defs");
    const marker = document.createElementNS(ns, "marker");
    marker.setAttribute("id", "trajArrow");
    marker.setAttribute("viewBox", "0 0 10 10");
    marker.setAttribute("refX", "7");
    marker.setAttribute("refY", "5");
    marker.setAttribute("markerWidth", "6");
    marker.setAttribute("markerHeight", "6");
    marker.setAttribute("orient", "auto-start-reverse");
    const mp = document.createElementNS(ns, "path");
    mp.setAttribute("d", "M 1 1 L 9 5 L 1 9 z");
    mp.setAttribute("fill", "#fbbf24");
    marker.appendChild(mp);
    defs.appendChild(marker);
    g.appendChild(defs);

    const pts = sec.chords.map(ch => getCirclePointForChord(ch)).filter(Boolean);
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      if (Math.hypot(b.x - a.x, b.y - a.y) < 4) continue;
      // Curva suave hacia el centro del círculo
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      const cx = mx + (360 - mx) * 0.24;
      const cy = my + (360 - my) * 0.24;

      const isCurrentEdge = activePlayItem && activePlayItem.chordIdx === i;
      const path = document.createElementNS(ns, "path");
      path.setAttribute("d", `M ${a.x.toFixed(1)} ${a.y.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`);
      path.setAttribute("fill", "none");
      path.setAttribute("stroke", isCurrentEdge ? "#38bdf8" : "rgba(251, 191, 36, 0.72)");
      path.setAttribute("stroke-width", isCurrentEdge ? "3.2" : "2");
      path.setAttribute("stroke-dasharray", isCurrentEdge ? "none" : "5 4");
      path.setAttribute("marker-end", "url(#trajArrow)");
      g.appendChild(path);
    }

    // Marcadores numerados + halo brillante en acorde en reproducción
    pts.forEach((p, idx) => {
      const isLive = activePlayItem && activePlayItem.chordIdx === idx;
      if (isLive) {
        const halo = document.createElementNS(ns, "circle");
        halo.setAttribute("cx", p.x.toFixed(1));
        halo.setAttribute("cy", p.y.toFixed(1));
        halo.setAttribute("r", "24");
        halo.setAttribute("fill", "rgba(56, 189, 248, 0.28)");
        halo.setAttribute("stroke", "#38bdf8");
        halo.setAttribute("stroke-width", "2.5");
        g.appendChild(halo);
      }
      const badge = document.createElementNS(ns, "circle");
      badge.setAttribute("cx", (p.x + 16).toFixed(1));
      badge.setAttribute("cy", (p.y - 16).toFixed(1));
      badge.setAttribute("r", "9");
      badge.setAttribute("fill", isLive ? "#38bdf8" : "#f59e0b");
      badge.setAttribute("stroke", "#0f172a");
      badge.setAttribute("stroke-width", "1.5");
      g.appendChild(badge);

      const num = document.createElementNS(ns, "text");
      num.setAttribute("x", (p.x + 16).toFixed(1));
      num.setAttribute("y", (p.y - 15.5).toFixed(1));
      num.setAttribute("text-anchor", "middle");
      num.setAttribute("dominant-baseline", "central");
      num.setAttribute("font-size", "9.5");
      num.setAttribute("font-weight", "800");
      num.setAttribute("fill", "#0f172a");
      num.textContent = String(idx + 1);
      g.appendChild(num);
    });

    svg.appendChild(g);
  }

  // ============================================================
  // 2. ARMONÍA NEGATIVA (EJE TÓNICA–QUINTA DE ERNST LEVY)
  // ============================================================
  const CANONICAL_MATCH_ORDER = [
    { id: "maj",  pcs: [0, 4, 7] },
    { id: "min",  pcs: [0, 3, 7] },
    { id: "dim",  pcs: [0, 3, 6] },
    { id: "aug",  pcs: [0, 4, 8] },
    { id: "sus4", pcs: [0, 5, 7] },
    { id: "sus2", pcs: [0, 2, 7] },
    { id: "maj7", pcs: [0, 4, 7, 11] },
    { id: "m7",   pcs: [0, 3, 7, 10] },
    { id: "7",    pcs: [0, 4, 7, 10] },
    { id: "m7b5", pcs: [0, 3, 6, 10] },
    { id: "6",    pcs: [0, 4, 7, 9] },
    { id: "m6",   pcs: [0, 3, 7, 9] },
    { id: "add9", pcs: [0, 2, 4, 7] },
    { id: "maj9", pcs: [0, 2, 4, 7, 11] },
    { id: "m9",   pcs: [0, 2, 3, 7, 10] },
    { id: "9",    pcs: [0, 2, 4, 7, 10] }
  ];

  function identifyChordFromPitchClasses(pcSet) {
    const uniq = [...new Set(pcSet.map(mod12))];
    for (let r = 0; r < 12; r++) {
      for (const tpl of CANONICAL_MATCH_ORDER) {
        if (tpl.pcs.length !== uniq.length) continue;
        const ok = tpl.pcs.every(iv => uniq.includes(mod12(r + iv)));
        if (ok) return { root: r, quality: tpl.id };
      }
    }
    // Fallback a detector general de StudioTheory
    if (window.StudioTheory && StudioTheory.detectChordFromMidiNotes) {
      const det = StudioTheory.detectChordFromMidiNotes(uniq.map(p => 60 + p));
      if (det) return { root: det.root, quality: det.quality };
    }
    return { root: uniq[0] || 0, quality: "min" };
  }

  function reflectChordNegative(chord, tonicPc) {
    const axis = mod12(2 * tonicPc + 7); // Eje entre 1ª y 5ª (en Do: Do↔Sol, Mi↔Mi♭, Re↔Fa)
    const q = getQualityObj(chord.quality);
    const reflectedPcs = q.intervals.map(iv => mod12(axis - (chord.root + iv)));
    const matched = identifyChordFromPitchClasses(reflectedPcs);
    return {
      ...chord,
      root: matched.root,
      quality: matched.quality,
      bass: typeof chord.bass === "number" ? mod12(axis - chord.bass) : null,
      inversion: 0
    };
  }

  function applyNegativeHarmony() {
    ensureSelectionValid();
    const sec = state.sections[state.selectedSectionIdx];
    if (!sec || !sec.chords.length) return;
    if (window.StudioUI) window.StudioUI.pushUndoSnapshot();

    const tonic = window.StudioTheory ? StudioTheory.getActiveTonicRoot() : CIRCLE_DATA[state.selectedIndex].root;
    sec.chords = sec.chords.map(ch => reflectChordNegative(ch, tonic));
    renderSequencer();
    syncLivePlaybackPlan();
    if (sec.chords[0]) playChordSound(sec.chords[0].root, sec.chords[0].quality, 0.9);
    showToast(`🪞 Armonía Negativa aplicada sobre eje ${getNoteLabel(tonic)}–${getNoteLabel(mod12(tonic + 7))}`);
  }

  // ============================================================
  // 3. MOOD MORPH (RE-ARMONIZADOR POR EMOCIÓN / ESTILO)
  // ============================================================
  function applyMoodMorph(mood) {
    ensureSelectionValid();
    const sec = state.sections[state.selectedSectionIdx];
    if (!sec || !sec.chords.length) return;
    if (window.StudioUI) window.StudioUI.pushUndoSnapshot();

    const tonic = window.StudioTheory ? StudioTheory.getActiveTonicRoot() : CIRCLE_DATA[state.selectedIndex].root;
    const src = sec.chords;

    if (mood === "neosoul") {
      sec.chords = src.map(ch => {
        const rel = mod12(ch.root - tonic);
        let q = ch.quality;
        if (q === "maj") q = rel === 7 ? "13" : "maj9";
        else if (q === "min") q = "m9";
        else if (q === "7") q = "9";
        else if (q === "dim") q = "m7b5";
        return { ...ch, quality: q };
      });
      showToast("✨ Mood Morph: Neo-Soul / Lo-Fi (maj9, m9, 13)");
    } else if (mood === "cinematic") {
      sec.chords = src.map(ch => {
        const rel = mod12(ch.root - tonic);
        if (rel === 5 && ch.quality === "maj") {
          // IV → ♭VI (intercambio modal épico)
          return { ...ch, root: mod12(tonic + 8), quality: "maj7" };
        }
        if (rel === 7 && (ch.quality === "maj" || ch.quality === "7")) {
          // V → ♭VII (cadencia épica cinematográfica)
          return { ...ch, root: mod12(tonic + 10), quality: "add9" };
        }
        if (rel === 0) return { ...ch, quality: ch.quality === "min" ? "m9" : "add9" };
        return { ...ch, quality: ch.quality === "maj" ? "sus2" : ch.quality };
      });
      showToast("🎬 Mood Morph: Cinemático (intercambio modal ♭VI–♭VII–add9)");
    } else if (mood === "jazz") {
      sec.chords = src.map((ch, idx) => {
        const next = src[(idx + 1) % src.length];
        const relToNext = next ? mod12(ch.root - next.root) : -1;
        // Sustitución tritonal si resuelve por 5ª descendente (V → I)
        if (relToNext === 7 && (ch.quality === "maj" || ch.quality === "7" || ch.quality === "9")) {
          return { ...ch, root: mod12(next.root + 1), quality: "7", bass: null };
        }
        let q = ch.quality;
        if (q === "maj") q = "maj7";
        else if (q === "min") q = "m7";
        else if (q === "dim") q = "m7b5";
        return { ...ch, quality: q };
      });
      showToast("🎷 Mood Morph: Jazz Tritonal (maj7, m7, ♭II7)");
    } else if (mood === "gospel") {
      const out = [];
      src.forEach((ch, idx) => {
        const next = src[idx + 1];
        let q = ch.quality;
        if (q === "maj") q = "maj9";
        else if (q === "min") q = "m9";
        else if (q === "7") q = "13";

        const stepDiff = next ? mod12(next.root - ch.root) : 0;
        // Acorde de paso disminuido cromático cuando hay 2 semitonos ascendentes
        if (next && stepDiff === 2 && ch.duration >= 3) {
          out.push({ ...ch, quality: q, duration: ch.duration - 1 });
          out.push({ root: mod12(ch.root + 1), quality: "dim", duration: 1, inversion: 0, bass: null });
        } else {
          out.push({ ...ch, quality: q });
        }
      });
      sec.chords = out;
      showToast("⛪ Mood Morph: Gospel (9/13 + pasos cromáticos disminuidos)");
    }

    renderSequencer();
    syncLivePlaybackPlan();
    if (sec.chords[0]) playChordSound(sec.chords[0].root, sec.chords[0].quality, 0.9);
  }

  // ============================================================
  // 4. PUENTE DE MODULACIÓN INTELIGENTE
  // ============================================================
  function applyModulationBridge() {
    ensureSelectionValid();
    const sec = state.sections[state.selectedSectionIdx];
    const targetSel = document.getElementById("modTargetKey");
    const stratSel = document.getElementById("modStrategy");
    const createChk = document.getElementById("chkModCreateChorus");
    if (!sec || !targetSel) return;

    const targetRoot = parseInt(targetSel.value, 10);
    const strat = stratSel ? stratSel.value : "iiV";
    const srcTonic = window.StudioTheory ? StudioTheory.getActiveTonicRoot() : CIRCLE_DATA[state.selectedIndex].root;
    const delta = mod12(targetRoot - srcTonic);
    if (delta === 0) {
      showToast("Elige una tonalidad destino distinta a la actual");
      return;
    }

    if (window.StudioUI) window.StudioUI.pushUndoSnapshot();

    const iiTarget = mod12(targetRoot + 2);
    const vTarget = mod12(targetRoot + 7);
    const ivTarget = mod12(targetRoot + 5);
    const tritoneTarget = mod12(targetRoot + 1);
    let bridgeChords = [];

    if (strat === "iiV") {
      bridgeChords = [
        { root: iiTarget, quality: "m7", duration: 2, inversion: 0, bass: null },
        { root: vTarget, quality: "7", duration: 2, inversion: 0, bass: null }
      ];
    } else if (strat === "tritone") {
      bridgeChords = [
        { root: iiTarget, quality: "m7", duration: 2, inversion: 0, bass: null },
        { root: tritoneTarget, quality: "7", duration: 2, inversion: 0, bass: null }
      ];
    } else if (strat === "pivot") {
      // Buscar acorde diatónico común entre tonalidad origen y tonalidad destino
      const majOffsets = [[0, "maj"], [2, "min"], [4, "min"], [5, "maj"], [7, "maj"], [9, "min"]];
      const srcSet = majOffsets.map(([o, q]) => ({ root: mod12(srcTonic + o), quality: q }));
      const dstSet = majOffsets.map(([o, q]) => ({ root: mod12(targetRoot + o), quality: q }));
      const pivot = srcSet.find(a => dstSet.some(b => b.root === a.root && b.quality === a.quality) && a.root !== srcTonic);
      bridgeChords = [
        pivot
          ? { root: pivot.root, quality: pivot.quality, duration: 2, inversion: 0, bass: null }
          : { root: ivTarget, quality: "min", duration: 2, inversion: 0, bass: null },
        { root: vTarget, quality: "7", duration: 2, inversion: 0, bass: null }
      ];
    } else if (strat === "mediant" || strat === "modal" || strat === "neoriemann") {
      const paths = (window.StudioTheory && StudioTheory.getModulationPathways)
        ? StudioTheory.getModulationPathways(srcTonic, !!state.isMinorCenter, targetRoot, !!state.isMinorCenter)
        : [];
      const found = paths.find(p => p.id === strat);
      bridgeChords = found
        ? found.chords.slice(0, 2).map(c => ({ ...c }))
        : [
            { root: mod12(targetRoot + 8), quality: "maj7", duration: 2, inversion: 0, bass: null },
            { root: vTarget, quality: "7", duration: 2, inversion: 0, bass: null }
          ];
    } else {
      bridgeChords = [
        { root: vTarget, quality: "sus4", duration: 2, inversion: 0, bass: null },
        { root: vTarget, quality: "7", duration: 2, inversion: 0, bass: null }
      ];
    }

    const bridgeSec = {
      id: `sec-${nextSectionUid++}`,
      title: `Puente → ${getNoteLabel(targetRoot)}`,
      tonicRoot: targetRoot,
      repeat: 1,
      variation: sec.variation || 1,
      dynamics: "f",
      mute: { chords: false, bass: false, drums: false, melody: false },
      pedalTone: null,
      modulatePivot: true,
      drumFill: true,
      bassStyle: sec.bassStyle || "style",
      customDrums: null,
      harmonyInterval: 0,
      lyrics: "",
      melody: [],
      chords: bridgeChords
    };

    const insertAt = state.selectedSectionIdx + 1;
    state.sections.splice(insertAt, 0, bridgeSec);

    if (createChk && createChk.checked) {
      const modChorus = {
        id: `sec-${nextSectionUid++}`,
        title: `${sec.title || "Estribillo"} (${getNoteLabel(targetRoot)})`,
        tonicRoot: targetRoot,
        repeat: sec.repeat || 1,
        variation: Math.min(10, (sec.variation || 1) + 1),
        dynamics: "ff",
        mute: { chords: false, bass: false, drums: false, melody: false },
        pedalTone: null,
        modulatePivot: true,
        drumFill: true,
        bassStyle: sec.bassStyle || "style",
        customDrums: sec.customDrums ? JSON.parse(JSON.stringify(sec.customDrums)) : null,
        harmonyInterval: sec.harmonyInterval || 0,
        lyrics: "",
        melody: Array.isArray(sec.melody) ? sec.melody.map(n => ({ ...n, midi: Math.min(84, n.midi + delta) })) : [],
        chords: sec.chords.map(c => ({
          ...c,
          root: mod12(c.root + delta),
          bass: typeof c.bass === "number" ? mod12(c.bass + delta) : null
        }))
      };
      state.sections.splice(insertAt + 1, 0, modChorus);
    }

    state.selectedSectionIdx = insertAt;
    state.selectedChordIdx = 0;
    renderSequencer();
    syncLivePlaybackPlan();
    showToast(`🌉 Modulación hacia ${getNoteLabel(targetRoot)} insertada`);
  }

  // ============================================================
  // 5. CURVA DE TENSIÓN ARMÓNICA (SVG)
  // ============================================================
  function computeChordTension(chord, tonicPc) {
    // Distancia en el Círculo de Quintas (0..6)
    const diff = mod12(chord.root - tonicPc);
    const fifthDistTable = [0, 5, 2, 3, 4, 1, 6, 1, 4, 3, 2, 5];
    const dist = fifthDistTable[diff] || 0;
    let score = 12 + dist * 6.5;

    const q = chord.quality || "maj";
    const qMap = {
      maj: 0, add9: 6, "6": 7, maj7: 9, maj9: 11,
      min: 10, m6: 12, m7: 13, m9: 15,
      sus2: 16, sus4: 20,
      "7": 30, "9": 32, "11": 34, "13": 33,
      m7b5: 38, aug: 42, dim: 46, "7b9": 50
    };
    score += (qMap[q] !== undefined ? qMap[q] : 15);
    // Dominante V en tonalidad añade empuje hacia la tónica
    if (diff === 7) score += 14;
    if (diff === 11) score += 18;
    if (chord.inversion > 0) score += 6;
    if (typeof chord.bass === "number" && chord.bass !== chord.root) score += 9;
    return Math.max(8, Math.min(98, Math.round(score)));
  }

  function renderTensionCurve() {
    const host = document.getElementById("labTensionCurveHost");
    const sumEl = document.getElementById("tensionSummary");
    if (!host) return;
    const sec = state.sections[state.selectedSectionIdx];
    if (!sec || !sec.chords.length) {
      host.innerHTML = `<div style="font-size:0.8rem; color:var(--muted);">Añade acordes para analizar la tensión armónica.</div>`;
      return;
    }

    const tonic = window.StudioTheory ? StudioTheory.getActiveTonicRoot() : CIRCLE_DATA[state.selectedIndex].root;
    const pts = sec.chords.map((ch, idx) => ({
      idx,
      label: window.StudioTheory ? StudioTheory.formatFullChordParts(ch).fullText : formatChordParts(ch.root, ch.quality).fullText,
      tension: computeChordTension(ch, tonic)
    }));

    const maxT = Math.max(...pts.map(p => p.tension));
    const minT = Math.min(...pts.map(p => p.tension));
    const peakChord = pts.find(p => p.tension === maxT);
    if (sumEl) {
      sumEl.textContent = `Reposo mín: ${minT}% · Clímax: ${peakChord ? peakChord.label : "—"} (${maxT}%)`;
    }

    const w = Math.max(460, pts.length * 76 + 50);
    const h = 116;
    const padL = 36, padR = 24, padT = 18, padB = 28;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;

    const coords = pts.map((p, i) => ({
      ...p,
      x: pts.length === 1 ? padL + plotW / 2 : padL + (i / (pts.length - 1)) * plotW,
      y: padT + (1 - p.tension / 100) * plotH
    }));

    let lineD = `M ${coords[0].x.toFixed(1)} ${coords[0].y.toFixed(1)}`;
    for (let i = 1; i < coords.length; i++) {
      const prev = coords[i - 1], cur = coords[i];
      const cx = ((prev.x + cur.x) / 2).toFixed(1);
      lineD += ` C ${cx} ${prev.y.toFixed(1)}, ${cx} ${cur.y.toFixed(1)}, ${cur.x.toFixed(1)} ${cur.y.toFixed(1)}`;
    }
    const areaD = `${lineD} L ${coords[coords.length - 1].x.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`;

    const colorFor = (v) => v >= 70 ? "#f43f5e" : (v >= 45 ? "#f59e0b" : (v >= 28 ? "#38bdf8" : "#10b981"));

    let svg = `<svg class="tension-svg" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg">`;
    svg += `<defs><linearGradient id="tensGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#f43f5e" stop-opacity="0.38"/><stop offset="55%" stop-color="#38bdf8" stop-opacity="0.16"/><stop offset="100%" stop-color="#10b981" stop-opacity="0.04"/></linearGradient></defs>`;
    // Guías horizontales
    [25, 50, 75].forEach(pct => {
      const gy = padT + (1 - pct / 100) * plotH;
      svg += `<line x1="${padL}" y1="${gy.toFixed(1)}" x2="${w - padR}" y2="${gy.toFixed(1)}" stroke="rgba(148,163,184,0.18)" stroke-dasharray="3 4"/>`;
      svg += `<text x="${padL - 6}" y="${(gy + 3).toFixed(1)}" text-anchor="end" font-size="8.5" fill="#64748b">${pct}%</text>`;
    });
    svg += `<path d="${areaD}" fill="url(#tensGrad)"/>`;
    svg += `<path d="${lineD}" fill="none" stroke="#38bdf8" stroke-width="2.4"/>`;

    coords.forEach(c => {
      const col = colorFor(c.tension);
      svg += `<circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="5" fill="${col}" stroke="#0f172a" stroke-width="1.6"/>`;
      svg += `<text x="${c.x.toFixed(1)}" y="${(c.y - 8).toFixed(1)}" text-anchor="middle" font-size="9" font-weight="700" fill="${col}">${c.tension}%</text>`;
      svg += `<text x="${c.x.toFixed(1)}" y="${(h - 8).toFixed(1)}" text-anchor="middle" font-size="10.5" font-weight="700" fill="#94a3b8">${c.label}</text>`;
    });
    svg += `</svg>`;
    host.innerHTML = svg;
  }

  // ============================================================
  // 6. SECUENCIADOR DE RITMOS EUCLIDIANOS E(k, n) — BJORKLUND
  // ============================================================
  function euclideanRhythm(k, n, rot = 0) {
    if (n <= 0 || k <= 0) return [];
    const pulses = Math.min(k, n);
    let pattern = [];
    for (let i = 0; i < n; i++) {
      pattern.push(Math.floor((i * pulses) / n) !== Math.floor(((i - 1) * pulses) / n) ? 1 : 0);
    }
    const r = ((rot % n) + n) % n;
    const rotated = pattern.map((_, idx) => pattern[(idx - r + n) % n]);
    const steps = [];
    rotated.forEach((v, i) => { if (v) steps.push(i); });
    return steps;
  }

  const EUC_VOICES = [
    { key: "crash",   label: "Crash",    hex: "#f472b6", rgb: [244, 114, 182], r: 0.98, y:  0.58, apexY:  0.40, vel: 0.72 },
    { key: "ride",    label: "Ride",     hex: "#34d399", rgb: [52, 211, 153],  r: 0.90, y:  0.43, apexY:  0.26, vel: 0.58 },
    { key: "openHat", label: "Open Hat", hex: "#2dd4bf", rgb: [45, 212, 191],  r: 0.83, y:  0.29, apexY:  0.12, vel: 0.62 },
    { key: "hat",     label: "Hi-Hat",   hex: "#a78bfa", rgb: [167, 139, 250], r: 0.76, y:  0.14, apexY: -0.02, vel: 0.56 },
    { key: "clap",    label: "Clap",     hex: "#fb7185", rgb: [251, 113, 133], r: 0.69, y:  0.00, apexY: -0.15, vel: 0.76 },
    { key: "rim",     label: "Rimshot",  hex: "#fb923c", rgb: [251, 146, 60],  r: 0.62, y: -0.14, apexY: -0.29, vel: 0.74 },
    { key: "tom",     label: "Tom",      hex: "#60a5fa", rgb: [96, 165, 250],  r: 0.55, y: -0.29, apexY: -0.44, vel: 0.78 },
    { key: "snare",   label: "Caja",     hex: "#fbbf24", rgb: [251, 191, 36],  r: 0.48, y: -0.44, apexY: -0.58, vel: 0.84 },
    { key: "kick",    label: "Bombo",    hex: "#38e8ff", rgb: [56, 232, 255],  r: 0.40, y: -0.59, apexY: -0.75, vel: 0.92 }
  ];

  const eucConfig = {
    crash:   { k: 0, r: 0 },
    ride:    { k: 0, r: 0 },
    openHat: { k: 0, r: 0 },
    hat:     { k: 7, r: 0 },
    clap:    { k: 0, r: 0 },
    rim:     { k: 0, r: 0 },
    tom:     { k: 0, r: 0 },
    snare:   { k: 2, r: 4 },
    kick:    { k: 5, r: 0 }
  };

  function getEuclideanPatterns() {
    const n = window.StudioAudio ? StudioAudio.getBarSteps(state.timeSignature || "4/4") : 16;
    const pat = { n };
    EUC_VOICES.forEach(v => {
      const cfg = eucConfig[v.key] || { k: 0, r: 0 };
      pat[v.key] = euclideanRhythm(cfg.k, n, cfg.r);
    });
    return pat;
  }

  function syncEucRangeFaderPct(el) {
    if (!el) return;
    const min = parseFloat(el.min || "0");
    const max = parseFloat(el.max || "16");
    const val = parseFloat(el.value || "0");
    const pct = max > min ? ((val - min) / (max - min)) * 100 : 0;
    el.style.setProperty("--fader-pct", `${Math.max(0, Math.min(100, pct)).toFixed(1)}%`);
  }

  let eucPreviewTimer = null;
  let eucPreviewStep = 0;
  let eucPreviewActive = false;
  let eucMode = "3d"; // "3d" (Cristal 3D estilo Octaedro) | "2d"
  let eucActiveStep = -1;
  let eucPatCache = null;
  let eucCanvas = null;
  let eucCtx = null;
  let eucRafId = null;
  let eucInViewport = true;
  let eucLastIdleTs = 0;
  let eucRotX = 0.56;
  let eucRotY = -0.34;
  let eucVelX = 0;
  let eucVelY = 0;
  let eucDragging = false;
  let eucLastX = 0;
  let eucLastY = 0;
  let eucAutoSpin = true;

  const EUC_RINGS_STYLE = EUC_VOICES.map(v => ({
    ...v,
    stroke: v.hex,
    glow: `rgba(${v.rgb[0]}, ${v.rgb[1]}, ${v.rgb[2]}, 0.72)`
  }));

  function isEuc3dVisible() {
    if (eucMode !== "3d" || !eucCanvas || !eucInViewport || document.hidden) return false;
    if (eucCanvas.offsetParent === null) return false;
    return true;
  }

  function stopEuc3dLoop() {
    if (eucRafId) {
      cancelAnimationFrame(eucRafId);
      eucRafId = null;
    }
  }

  function startEuc3dLoop() {
    if (!eucRafId && isEuc3dVisible()) {
      eucRafId = requestAnimationFrame(renderEuc3dFrame);
    }
  }

  function projectEucPt(pt, rx, ry, cx, cy, scale) {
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
      wx: x1,
      wy: y2,
      wz: z2
    };
  }

  function renderEuc3dFrame(ts) {
    eucRafId = null;
    if (!isEuc3dVisible()) return;
    const pat = eucPatCache || getEuclideanPatterns();
    const n = Math.max(1, pat.n);

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cssW = Math.max(280, eucCanvas.clientWidth || 450);
    const cssH = Math.max(280, eucCanvas.clientHeight || 450);
    const targetW = Math.round(cssW * dpr);
    const targetH = Math.round(cssH * dpr);
    if (eucCanvas.width !== targetW || eucCanvas.height !== targetH) {
      eucCanvas.width = targetW;
      eucCanvas.height = targetH;
    }
    const ctx = eucCtx;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssW, cssH);

    if (!eucDragging) {
      const idleSpin = eucAutoSpin ? (eucPreviewActive ? 0.0032 : 0.0018) : 0;
      eucRotY += eucVelY + idleSpin;
      eucRotX = Math.max(-1.18, Math.min(1.18, eucRotX + eucVelX));
      eucVelX *= 0.91;
      eucVelY *= 0.91;
    }

    const cx = cssW * 0.5;
    const cy = cssH * 0.51;
    const scale = Math.min(cssW, cssH) * 0.48;
    const lx = -0.35, ly = -0.65, lz = 0.67;

    // 1) Anillos orbitales base (guías sutiles de las 9 piezas)
    EUC_RINGS_STYLE.forEach(ring => {
      const hasHits = (pat[ring.key] || []).length > 0;
      ctx.save();
      ctx.beginPath();
      const segs = Math.max(24, n * 2);
      for (let i = 0; i <= segs; i++) {
        const a = (i / segs) * Math.PI * 2 - Math.PI / 2;
        const p = projectEucPt([ring.r * Math.cos(a), ring.y, ring.r * Math.sin(a)], eucRotX, eucRotY, cx, cy, scale);
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.strokeStyle = hasHits ? `rgba(${ring.rgb[0]}, ${ring.rgb[1]}, ${ring.rgb[2]}, 0.34)` : "rgba(148, 163, 184, 0.14)";
      ctx.lineWidth = hasHits ? 1.05 : 0.75;
      ctx.stroke();
      ctx.restore();
    });

    // 2) Rayo de cursor vivo en 3D pegado a la superficie cónica de los 9 anillos
    if (eucActiveStep >= 0) {
      const pAng = ((eucActiveStep % n) / n) * Math.PI * 2 - Math.PI / 2;
      const cosA = Math.cos(pAng);
      const sinA = Math.sin(pAng);
      const apexPt = projectEucPt([0, -0.75, 0], eucRotX, eucRotY, cx, cy, scale);
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(apexPt.x, apexPt.y);
      for (let vi = EUC_RINGS_STYLE.length - 1; vi >= 0; vi--) {
        const rv = EUC_RINGS_STYLE[vi];
        const pt = projectEucPt([rv.r * cosA, rv.y, rv.r * sinA], eucRotX, eucRotY, cx, cy, scale);
        ctx.lineTo(pt.x, pt.y);
      }
      ctx.strokeStyle = "rgba(56, 232, 255, 0.65)";
      ctx.lineWidth = 2.6;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.stroke();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.05;
      ctx.stroke();
      ctx.restore();
    }

    // 3) Caras cristalinas 3D por cada capa Euclidiana (estilo Octaedro)
    const facets = [];
    const nodes = [];
    EUC_RINGS_STYLE.forEach(ring => {
      const hits = pat[ring.key] || [];
      const hitPts3d = hits.map(idx => {
        const a = (idx / n) * Math.PI * 2 - Math.PI / 2;
        return { idx, p: projectEucPt([ring.r * Math.cos(a), ring.y, ring.r * Math.sin(a)], eucRotX, eucRotY, cx, cy, scale) };
      });
      const apex = projectEucPt([0, ring.apexY, 0], eucRotX, eucRotY, cx, cy, scale);

      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 - Math.PI / 2;
        const p = projectEucPt([ring.r * Math.cos(a), ring.y, ring.r * Math.sin(a)], eucRotX, eucRotY, cx, cy, scale);
        const isHit = hits.includes(i);
        const isNow = eucActiveStep >= 0 && i === (eucActiveStep % n);
        nodes.push({ p, ring, isHit, isNow });
      }

      if (hitPts3d.length >= 3) {
        for (let i = 0; i < hitPts3d.length; i++) {
          const a = apex;
          const b = hitPts3d[i].p;
          const c = hitPts3d[(i + 1) % hitPts3d.length].p;
          const ux = b.wx - a.wx, uy = b.wy - a.wy, uz = b.wz - a.wz;
          const vx = c.wx - a.wx, vy = c.wy - a.wy, vz = c.wz - a.wz;
          const nx = uy * vz - uz * vy;
          const ny = uz * vx - ux * vz;
          const nz = ux * vy - uy * vx;
          const nLen = Math.hypot(nx, ny, nz) || 1;
          const dot = Math.abs((nx * lx + ny * ly + nz * lz) / nLen);
          const isPulse = eucActiveStep >= 0 && (hitPts3d[i].idx === (eucActiveStep % n) || hitPts3d[(i + 1) % hitPts3d.length].idx === (eucActiveStep % n));
          facets.push({
            pts: [a, b, c],
            avgZ: (a.z + b.z + c.z) / 3,
            light: dot,
            ring,
            isPulse
          });
        }
      } else if (hitPts3d.length === 2) {
        facets.push({
          pts: [apex, hitPts3d[0].p, hitPts3d[1].p],
          avgZ: (apex.z + hitPts3d[0].p.z + hitPts3d[1].p.z) / 3,
          light: 0.72,
          ring,
          isPulse: eucActiveStep >= 0 && hitPts3d.some(h => h.idx === (eucActiveStep % n))
        });
      }
    });

    facets.sort((a, b) => a.avgZ - b.avgZ);

    for (const f of facets) {
      const [p0, p1, p2] = f.pts;
      const [cr, cg, cb] = f.ring.rgb;
      const shade = 0.62 + f.light * 0.46;
      const r = Math.min(255, Math.round(cr * shade));
      const g = Math.min(255, Math.round(cg * shade));
      const b = Math.min(255, Math.round(cb * shade));

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.closePath();
      ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${f.isPulse ? 0.48 : 0.30})`;
      ctx.fill();

      ctx.strokeStyle = "rgba(255, 255, 255, 0.11)";
      ctx.lineWidth = 0.85;
      ctx.stroke();

      // Bisel triangular interior luminoso (idéntico al Octaedro 3D)
      const cxTri = (p0.x + p1.x + p2.x) / 3;
      const cyTri = (p0.y + p1.y + p2.y) / 3;
      const shrink = 0.12;
      const ip = f.pts.map(pt => ({
        x: pt.x + (cxTri - pt.x) * shrink,
        y: pt.y + (cyTri - pt.y) * shrink
      }));
      ctx.beginPath();
      ctx.moveTo(ip[0].x, ip[0].y);
      ctx.lineTo(ip[1].x, ip[1].y);
      ctx.lineTo(ip[2].x, ip[2].y);
      ctx.closePath();

      ctx.strokeStyle = f.ring.glow;
      ctx.lineWidth = f.isPulse ? 4.2 : 3.0;
      ctx.globalAlpha = f.isPulse ? 0.36 : 0.18;
      ctx.stroke();

      ctx.strokeStyle = f.ring.stroke;
      ctx.lineWidth = f.isPulse ? 1.65 : 1.05;
      ctx.globalAlpha = f.isPulse ? 0.96 : 0.68;
      ctx.stroke();
      ctx.restore();
    }

    // 4) Nodos de paso ordenados por profundidad
    nodes.sort((a, b) => a.p.z - b.p.z);
    for (const nd of nodes) {
      const rad = nd.isNow ? (nd.isHit ? 5.2 : 3.0) : (nd.isHit ? 3.5 : 1.5);
      ctx.save();
      if (nd.isHit && nd.isNow) {
        ctx.beginPath();
        ctx.arc(nd.p.x, nd.p.y, 8.5, 0, Math.PI * 2);
        ctx.fillStyle = nd.ring.glow;
        ctx.globalAlpha = 0.45;
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(nd.p.x, nd.p.y, rad, 0, Math.PI * 2);
      ctx.globalAlpha = nd.isHit ? 0.95 : (nd.isNow ? 0.85 : 0.35);
      ctx.fillStyle = nd.isHit ? nd.ring.stroke : (nd.isNow ? "#f8fafc" : "#64748b");
      ctx.fill();
      if (nd.isNow) {
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
      ctx.restore();
    }

    if (eucDragging || eucPreviewActive || Math.abs(eucVelX) > 0.0005 || Math.abs(eucVelY) > 0.0005) {
      eucRafId = requestAnimationFrame(renderEuc3dFrame);
    } else if (eucAutoSpin) {
      const now = ts || performance.now();
      if (now - eucLastIdleTs >= 32) eucLastIdleTs = now;
      setTimeout(() => {
        if (isEuc3dVisible() && !eucRafId) eucRafId = requestAnimationFrame(renderEuc3dFrame);
      }, 33);
    }
  }

  function renderEuclideanWheel2D(host, pat, activeStep) {
    const n = pat.n;
    const cx = 180, cy = 180;
    const rings = EUC_VOICES.map((v, idx) => ({
      ...v,
      r: 38 + (EUC_VOICES.length - 1 - idx) * 15,
      glow: `rgba(${v.rgb[0]}, ${v.rgb[1]}, ${v.rgb[2]}, 0.62)`,
      hits: pat[v.key] || []
    }));

    let svg = `<svg viewBox="0 0 360 360" xmlns="http://www.w3.org/2000/svg">`;
    svg += `<circle cx="${cx}" cy="${cy}" r="168" fill="rgba(11, 15, 26, 0.56)" stroke="rgba(255,255,255,0.12)" stroke-width="1.2"/>`;

    if (activeStep >= 0 && n > 0) {
      const pAng = ((activeStep % n) / n) * Math.PI * 2 - Math.PI / 2;
      const lx = cx + 162 * Math.cos(pAng);
      const ly = cy + 162 * Math.sin(pAng);
      svg += `<line x1="${cx}" y1="${cy}" x2="${lx.toFixed(1)}" y2="${ly.toFixed(1)}" stroke="rgba(56, 232, 255, 0.62)" stroke-width="2.4" stroke-linecap="round"/>`;
    }

    rings.forEach(ring => {
      const [rr, gg, bb] = ring.rgb;
      const hasHits = ring.hits.length > 0;
      svg += `<circle cx="${cx}" cy="${cy}" r="${ring.r}" fill="none" stroke="rgba(${rr},${gg},${bb},${hasHits ? 0.36 : 0.14})" stroke-width="${hasHits ? 1.15 : 0.85}"/>`;
      const rawPts = [];
      for (let i = 0; i < n; i++) {
        const ang = (i / n) * Math.PI * 2 - Math.PI / 2;
        const px = cx + ring.r * Math.cos(ang);
        const py = cy + ring.r * Math.sin(ang);
        if (ring.hits.includes(i)) rawPts.push({ x: px, y: py });
      }
      if (rawPts.length >= 2) {
        const ptsStr = rawPts.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
        svg += `<polygon points="${ptsStr}" fill="rgba(${rr},${gg},${bb},0.16)" stroke="${ring.hex}" stroke-opacity="0.82" stroke-width="1.35" stroke-linejoin="round"/>`;
      }
      for (let i = 0; i < n; i++) {
        const ang = (i / n) * Math.PI * 2 - Math.PI / 2;
        const px = cx + ring.r * Math.cos(ang);
        const py = cy + ring.r * Math.sin(ang);
        const isHit = ring.hits.includes(i);
        const isNow = activeStep >= 0 && i === (activeStep % n);
        svg += `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${isNow ? (isHit ? 6.0 : 3.2) : (isHit ? 4.3 : 1.9)}" fill="${isHit ? ring.hex : (isNow ? "#f8fafc" : "#475569")}"${isNow ? ' stroke="#ffffff" stroke-width="1.3"' : ""}/>`;
      }
    });
    svg += `</svg>`;
    const oldSvg = host.querySelector("svg");
    if (oldSvg) oldSvg.outerHTML = svg;
    else host.insertAdjacentHTML("afterbegin", svg);
  }

  function ensureEucHostChrome(host, n) {
    let nPill = host.querySelector(".euc-n-pill");
    if (!nPill) {
      nPill = document.createElement("span");
      nPill.className = "euc-n-pill";
      host.appendChild(nPill);
    }
    nPill.textContent = `n=${n}`;

    let overlay = host.querySelector(".poly3d-overlay-top");
    if (!overlay) {
      overlay = document.createElement("div");
      overlay.className = "poly3d-overlay-top";
      overlay.innerHTML = `
        <button type="button" class="info-icon-btn info-tip-down-left"
          title="Arrastra 3D · Ajusta k o Rotar en los faders"
          aria-label="Arrastra 3D · Ajusta k o Rotar en los faders"><span class="material-symbols-rounded ms-icon" aria-hidden="true">info</span></button>
        <div class="poly3d-mini-btns">
          <button type="button" id="btnEucAutoSpin" class="chip-btn active" title="Rotación automática suave">↻ Giro</button>
          <button type="button" id="btnEucResetView" class="chip-btn" title="Restablecer vista 3D">⟲</button>
          <button type="button" id="btnEucViewMode" class="chip-btn" title="Alternar vista Cristal 3D / 2D">3D</button>
        </div>`;
      host.appendChild(overlay);

      overlay.querySelector("#btnEucAutoSpin")?.addEventListener("click", () => {
        eucAutoSpin = !eucAutoSpin;
        overlay.querySelector("#btnEucAutoSpin")?.classList.toggle("active", eucAutoSpin);
        if (eucAutoSpin) startEuc3dLoop();
      });
      overlay.querySelector("#btnEucResetView")?.addEventListener("click", () => {
        eucRotX = 0.56;
        eucRotY = -0.45;
        eucVelX = 0;
        eucVelY = 0;
        startEuc3dLoop();
      });
      overlay.querySelector("#btnEucViewMode")?.addEventListener("click", () => {
        eucMode = eucMode === "3d" ? "2d" : "3d";
        host.innerHTML = "";
        eucCanvas = null;
        eucCtx = null;
        stopEuc3dLoop();
        renderEuclideanWheel(eucActiveStep);
      });
    }
    const spinBtn = overlay.querySelector("#btnEucAutoSpin");
    const resetBtn = overlay.querySelector("#btnEucResetView");
    const viewBtn = overlay.querySelector("#btnEucViewMode");
    if (spinBtn) {
      spinBtn.style.display = eucMode === "3d" ? "" : "none";
      spinBtn.classList.toggle("active", eucAutoSpin);
    }
    if (resetBtn) resetBtn.style.display = eucMode === "3d" ? "" : "none";
    if (viewBtn) viewBtn.textContent = eucMode === "3d" ? "3D" : "2D";
  }

  function renderEucVoiceControls() {
    const list = document.getElementById("eucVoiceList");
    if (!list) return;
    const n = window.StudioAudio ? StudioAudio.getBarSteps(state.timeSignature || "4/4") : 16;

    if (list.dataset.steps !== String(n) || list.children.length !== EUC_VOICES.length) {
      list.innerHTML = "";
      list.dataset.steps = String(n);
      EUC_VOICES.forEach(v => {
        const row = document.createElement("div");
        row.className = "euc-row";
        row.dataset.voice = v.key;

        const tag = document.createElement("span");
        tag.className = "euc-tag";
        tag.tabIndex = 0;
        tag.setAttribute("role", "button");
        tag.style.setProperty("--drum-color", v.hex);
        tag.style.color = v.hex;
        tag.style.borderColor = `rgba(${v.rgb[0]},${v.rgb[1]},${v.rgb[2]},0.35)`;
        tag.style.background = `rgba(${v.rgb[0]},${v.rgb[1]},${v.rgb[2]},0.13)`;
        tag.textContent = v.label;
        const previewVoice = () => {
          try {
            const ctx = getAudioCtx();
            const mixer = StudioAudio.getMixer(ctx, state.fx);
            StudioAudio.playDrumHybrid(ctx, mixer.drumsIn, v.key, ctx.currentTime + 0.005, v.vel || 0.8);
          } catch {}
        };
        tag.addEventListener("click", previewVoice);
        tag.addEventListener("keydown", (ev) => {
          if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); previewVoice(); }
        });

        const lblK = document.createElement("label");
        lblK.append("k: ");
        const rngK = document.createElement("input");
        rngK.type = "range";
        rngK.className = "euc-fader-k";
        rngK.min = "0";
        rngK.max = String(n);
        rngK.value = String((eucConfig[v.key] && eucConfig[v.key].k) || 0);
        const valK = document.createElement("b");
        valK.className = "euc-val-k";
        valK.textContent = rngK.value;
        lblK.append(rngK, valK);

        const lblR = document.createElement("label");
        lblR.append("Rotar: ");
        const rngR = document.createElement("input");
        rngR.type = "range";
        rngR.className = "euc-fader-r";
        rngR.min = "0";
        rngR.max = String(Math.max(0, n - 1));
        rngR.value = String((eucConfig[v.key] && eucConfig[v.key].r) || 0);
        const valR = document.createElement("b");
        valR.className = "euc-val-r";
        valR.textContent = rngR.value;
        lblR.append(rngR, valR);

        rngK.addEventListener("input", () => {
          eucConfig[v.key].k = parseInt(rngK.value, 10) || 0;
          valK.textContent = String(eucConfig[v.key].k);
          syncEucRangeFaderPct(rngK);
          renderEuclideanWheel(eucPreviewActive ? eucPreviewStep : -1);
        });
        rngR.addEventListener("input", () => {
          eucConfig[v.key].r = parseInt(rngR.value, 10) || 0;
          valR.textContent = String(eucConfig[v.key].r);
          syncEucRangeFaderPct(rngR);
          renderEuclideanWheel(eucPreviewActive ? eucPreviewStep : -1);
        });

        syncEucRangeFaderPct(rngK);
        syncEucRangeFaderPct(rngR);
        row.append(tag, lblK, lblR);
        list.appendChild(row);
      });
    } else {
      Array.from(list.children).forEach(row => {
        const key = row.dataset.voice;
        const cfg = eucConfig[key] || { k: 0, r: 0 };
        const rngK = row.querySelector(".euc-fader-k");
        const valK = row.querySelector(".euc-val-k");
        const rngR = row.querySelector(".euc-fader-r");
        const valR = row.querySelector(".euc-val-r");
        if (rngK) {
          rngK.max = String(n);
          rngK.value = String(Math.min(n, cfg.k));
          syncEucRangeFaderPct(rngK);
        }
        if (valK) valK.textContent = String(Math.min(n, cfg.k));
        if (rngR) {
          rngR.max = String(Math.max(0, n - 1));
          rngR.value = String(Math.min(Math.max(0, n - 1), cfg.r));
          syncEucRangeFaderPct(rngR);
        }
        if (valR) valR.textContent = String(Math.min(Math.max(0, n - 1), cfg.r));
      });
    }
  }

  function renderEuclideanWheel(activeStep = -1) {
    const host = document.getElementById("eucWheelHost");
    if (!host) return;
    const pat = getEuclideanPatterns();
    const n = pat.n;
    eucPatCache = pat;
    eucActiveStep = activeStep;
    renderEucVoiceControls();

    if (eucMode === "3d") {
      const oldSvg = host.querySelector("svg");
      if (oldSvg) oldSvg.remove();
      if (!eucCanvas || !host.contains(eucCanvas)) {
        eucCanvas = document.createElement("canvas");
        eucCanvas.className = "euc-3d-canvas";
        eucCanvas.style.cursor = "grab";
        eucCanvas.setAttribute("aria-label", "Ritmo Euclidiano 3D interactivo (arrastra para rotar)");
        eucCtx = eucCanvas.getContext("2d");

        eucCanvas.addEventListener("pointerdown", (ev) => {
          eucDragging = true;
          eucLastX = ev.clientX;
          eucLastY = ev.clientY;
          eucVelX = 0;
          eucVelY = 0;
          eucCanvas.style.cursor = "grabbing";
          eucCanvas.setPointerCapture?.(ev.pointerId);
          startEuc3dLoop();
        });
        eucCanvas.addEventListener("pointermove", (ev) => {
          if (!eucDragging) return;
          const dx = ev.clientX - eucLastX;
          const dy = ev.clientY - eucLastY;
          eucLastX = ev.clientX;
          eucLastY = ev.clientY;
          eucVelY = dx * 0.011;
          eucVelX = dy * 0.011;
          eucRotY += eucVelY;
          eucRotX = Math.max(-1.18, Math.min(1.18, eucRotX + eucVelX));
          startEuc3dLoop();
        });
        const stopDrag = () => {
          eucDragging = false;
          if (eucCanvas) eucCanvas.style.cursor = "grab";
        };
        eucCanvas.addEventListener("pointerup", stopDrag);
        eucCanvas.addEventListener("pointercancel", stopDrag);

        if (typeof IntersectionObserver !== "undefined") {
          const io = new IntersectionObserver((entries) => {
            eucInViewport = entries.some(en => en.isIntersecting);
            if (eucInViewport) startEuc3dLoop();
            else stopEuc3dLoop();
          }, { threshold: 0.05 });
          io.observe(eucCanvas);
        }
        host.prepend(eucCanvas);
      }
      ensureEucHostChrome(host, n);
      startEuc3dLoop();
    } else {
      stopEuc3dLoop();
      if (eucCanvas) { eucCanvas.remove(); eucCanvas = null; eucCtx = null; }
      renderEuclideanWheel2D(host, pat, activeStep);
      ensureEucHostChrome(host, n);
    }
  }

  function updateEucPreviewBtnUI() {
    const btn = document.getElementById("btnEucPreview");
    if (!btn) return;
    btn.textContent = eucPreviewActive ? "■ Detener" : "▶ Probar";
    btn.classList.toggle("danger", eucPreviewActive);
  }

  function stopEuclideanPreview() {
    clearTimeout(eucPreviewTimer);
    eucPreviewTimer = null;
    const wasActive = eucPreviewActive;
    eucPreviewActive = false;
    eucPreviewStep = 0;
    updateEucPreviewBtnUI();
    if (wasActive) renderEuclideanWheel(-1);
  }

  function startEuclideanPreview() {
    stopEuclideanPreview();
    stopBassPreview();
    if (state.isPlaying && typeof stopPlayback === "function") {
      stopPlayback();
    }
    eucPreviewActive = true;
    eucPreviewStep = 0;
    updateEucPreviewBtnUI();

    const tick = () => {
      if (!eucPreviewActive) return;
      const ctx = getAudioCtx();
      const mixer = StudioAudio.getMixer(ctx, state.fx);
      const pat = getEuclideanPatterns();
      const s = eucPreviewStep % Math.max(1, pat.n);
      const t = ctx.currentTime + 0.015;
      EUC_VOICES.forEach(v => {
        if ((pat[v.key] || []).includes(s)) {
          StudioAudio.playDrumHybrid(ctx, mixer.drumsIn, v.key, t, v.vel || 0.78);
        }
      });
      renderEuclideanWheel(s);
      eucPreviewStep = (s + 1) % Math.max(1, pat.n);
      const stepMs = Math.max(45, ((60 / state.bpm) / 4) * 1000);
      eucPreviewTimer = setTimeout(tick, stepMs);
    };
    tick();
  }

  function toggleEuclideanPreview() {
    if (eucPreviewActive) stopEuclideanPreview();
    else startEuclideanPreview();
  }

  // 7. LÍNEAS DE BAJO (delegado al módulo Pro StudioBass en #paneBass)
  function renderBassStylePanel() {
    if (window.StudioBass && typeof window.StudioBass.renderBassStudio === "function") {
      window.StudioBass.renderBassStudio();
    }
  }

  function stopBassPreview() {
    if (window.StudioBass && typeof window.StudioBass.stopBassPreview === "function") {
      window.StudioBass.stopBassPreview();
    }
  }

  function stopAllLabPreviews() {
    stopEuclideanPreview();
    stopBassPreview();
    if (window.StudioAudio && StudioAudio.stopKaossSynth) StudioAudio.stopKaossSynth();
  }

  // ============================================================
  // 8. KAOSS PAD XY EN VIVO (SINTETIZADOR ESCALA + FILTRO MASTER FX)
  // ============================================================
  function getKaossScaleMidis() {
    const pcs = window.StudioTheory ? StudioTheory.getActiveScalePitchClasses() : [0, 2, 4, 5, 7, 9, 11];
    const tonic = window.StudioTheory ? StudioTheory.getActiveTonicRoot() : 0;
    const base = 60 + tonic; // C4..B4
    const ordered = [];
    for (let oct = 0; oct < 2; oct++) {
      pcs.forEach(pc => {
        const diff = mod12(pc - tonic);
        ordered.push(base + oct * 12 + diff);
      });
    }
    ordered.push(base + 24);
    return ordered.sort((a, b) => a - b);
  }

  function initKaossPad() {
    const pad = document.getElementById("kaossPad");
    const puck = document.getElementById("kaossPuck");
    const readout = document.getElementById("kaossReadout");
    const holdChk = document.getElementById("chkKaossHold");
    const resetBtn = document.getElementById("btnKaossReset");
    const modeSel = document.getElementById("kaossModeSelect");
    const axisX = document.getElementById("kaossAxisX");
    const axisY = document.getElementById("kaossAxisY");
    if (!pad || !puck) return;

    let dragging = false;
    let lastCapturedMidi = null;

    const getMode = () => (modeSel && modeSel.value) || "synth";

    const syncModeLabels = () => {
      const m = getMode();
      if (axisX) axisX.textContent = m === "synth" ? "◀ Nota en Escala ▶" : "LP ◀ Filtro ▶ HP";
      if (axisY) axisY.textContent = m === "synth" ? "Brillo / Filtro ▲" : "Espacio / FX ▲";
      if (readout && !dragging && (!holdChk || !holdChk.checked)) {
        readout.textContent = m === "synth"
          ? "Toca o arrastra sobre el pad para tocar en la escala activa"
          : "Neutro · Arrastra mientras suena la pista (▶ Play)";
      }
    };

    const updateXY = (x, y, active) => {
      const cx = Math.max(0, Math.min(1, x));
      const cy = Math.max(0, Math.min(1, y));
      const mode = getMode();
      puck.style.left = `${(cx * 100).toFixed(1)}%`;
      puck.style.top = `${((1 - cy) * 100).toFixed(1)}%`;
      pad.classList.toggle("active", active);

      const ctx = getAudioCtx();
      if (ctx && ctx.state === "suspended") ctx.resume().catch(() => {});

      if (mode === "synth") {
        if (window.StudioAudio) StudioAudio.setKaossXY(ctx, 0.5, 0, false);
        if (!active) {
          lastCapturedMidi = null;
          if (window.StudioAudio) StudioAudio.stopKaossSynth();
          if (readout) readout.textContent = "Toca o arrastra sobre el pad para tocar en la escala activa";
        } else {
          const notes = getKaossScaleMidis();
          const idx = Math.min(notes.length - 1, Math.floor(cx * notes.length));
          const midi = notes[idx];
          const freq = 440 * Math.pow(2, (midi - 69) / 12);
          if (window.StudioAudio) StudioAudio.updateKaossSynth(ctx, freq, cy);
          const isRec = !!(window.StudioCompose && StudioCompose.isLiveRecording && StudioCompose.isLiveRecording());
          if (isRec && midi !== lastCapturedMidi) {
            lastCapturedMidi = midi;
            StudioCompose.captureLiveNote(midi);
          }
          if (readout) {
            const noteName = `${getNoteLabel(mod12(midi))}${Math.floor(midi / 12) - 1}`;
            readout.textContent = `${isRec ? "⏺ " : "🎹 "}${noteName} · Brillo ${Math.round(cy * 100)}%`;
          }
        }
      } else {
        if (window.StudioAudio) {
          StudioAudio.stopKaossSynth();
          StudioAudio.setKaossXY(ctx, cx, cy, active);
        }
        if (readout) {
          if (!active) {
            readout.textContent = "Neutro · Arrastra mientras suena la pista (▶ Play)";
          } else {
            let filtTxt = "Filtro: Neutro";
            if (cx < 0.46) {
              const hz = Math.round(180 * Math.pow(14000 / 180, cx / 0.46));
              filtTxt = `Low-Pass ${hz} Hz`;
            } else if (cx > 0.54) {
              const hz = Math.round(75 * Math.pow(4400 / 75, (cx - 0.54) / 0.46));
              filtTxt = `High-Pass ${hz} Hz`;
            }
            const playHint = state.isPlaying ? "" : " (pulsa ▶ Play)";
            readout.textContent = `${filtTxt} · Espacio +${Math.round(cy * 100)}%${playHint}`;
          }
        }
      }
    };

    const fromEvent = (ev) => {
      const r = pad.getBoundingClientRect();
      const x = (ev.clientX - r.left) / Math.max(1, r.width);
      const y = 1 - (ev.clientY - r.top) / Math.max(1, r.height);
      updateXY(x, y, true);
    };

    pad.addEventListener("pointerdown", (ev) => {
      ev.preventDefault();
      dragging = true;
      if (pad.setPointerCapture) { try { pad.setPointerCapture(ev.pointerId); } catch (_) {} }
      fromEvent(ev);
    });
    pad.addEventListener("pointermove", (ev) => {
      if (!dragging) return;
      fromEvent(ev);
    });
    const endDrag = () => {
      if (!dragging) return;
      dragging = false;
      if (!holdChk || !holdChk.checked) {
        updateXY(0.5, 0, false);
      }
    };
    pad.addEventListener("pointerup", endDrag);
    pad.addEventListener("pointercancel", endDrag);

    modeSel?.addEventListener("change", () => {
      dragging = false;
      if (holdChk) holdChk.checked = false;
      updateXY(0.5, 0, false);
      syncModeLabels();
      showToast(getMode() === "synth"
        ? "🎹 Kaoss Pad: Sintetizador en escala (toca y arrastra)"
        : "🎛️ Kaoss Pad: Filtro Master FX (arrastra mientras suena la pista)");
    });

    holdChk?.addEventListener("change", () => {
      if (!holdChk.checked && !dragging) updateXY(0.5, 0, false);
    });

    resetBtn?.addEventListener("click", () => {
      dragging = false;
      if (holdChk) holdChk.checked = false;
      updateXY(0.5, 0, false);
    });

    syncModeLabels();
  }

  // ============================================================
  // 9. GRABACIÓN AUDIO OVERDUB (VOZ / GUITARRA + PERSISTENCIA INDEXEDDB)
  // ============================================================
  const OVERDUB_DB_NAME = "compositor_overdub_v1";
  const OVERDUB_STORE = "takes";
  let overdubRecorder = null;
  let overdubStream = null;
  let overdubChunks = [];
  let overdubIsRecording = false;

  function openOverdubDb() {
    return new Promise((resolve, reject) => {
      if (typeof indexedDB === "undefined") return reject(new Error("no-idb"));
      const req = indexedDB.open(OVERDUB_DB_NAME, 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(OVERDUB_STORE)) {
          req.result.createObjectStore(OVERDUB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function saveOverdubToDb(audioBuffer) {
    try {
      const db = await openOverdubDb();
      const channels = [];
      for (let c = 0; c < audioBuffer.numberOfChannels; c++) {
        channels.push(new Float32Array(audioBuffer.getChannelData(c)));
      }
      const payload = {
        sampleRate: audioBuffer.sampleRate,
        length: audioBuffer.length,
        numberOfChannels: audioBuffer.numberOfChannels,
        channels
      };
      await new Promise((res, rej) => {
        const tx = db.transaction(OVERDUB_STORE, "readwrite");
        tx.objectStore(OVERDUB_STORE).put(payload, "current");
        tx.oncomplete = () => res();
        tx.onerror = () => rej(tx.error);
      });
      db.close();
    } catch (_) {}
  }

  async function clearOverdubDb() {
    try {
      const db = await openOverdubDb();
      await new Promise((res, rej) => {
        const tx = db.transaction(OVERDUB_STORE, "readwrite");
        tx.objectStore(OVERDUB_STORE).delete("current");
        tx.oncomplete = () => res();
        tx.onerror = () => rej(tx.error);
      });
      db.close();
    } catch (_) {}
  }

  async function restoreOverdubFromDb() {
    try {
      const db = await openOverdubDb();
      const data = await new Promise((res, rej) => {
        const tx = db.transaction(OVERDUB_STORE, "readonly");
        const r = tx.objectStore(OVERDUB_STORE).get("current");
        r.onsuccess = () => res(r.result || null);
        r.onerror = () => rej(r.error);
      });
      db.close();
      if (!data || !data.channels || !data.channels.length) return;
      const OffCtx = window.OfflineAudioContext || window.webkitOfflineAudioContext;
      if (!OffCtx) return;
      const tmp = new OffCtx(data.numberOfChannels, Math.max(1, data.length), data.sampleRate);
      const buf = tmp.createBuffer(data.numberOfChannels, data.length, data.sampleRate);
      for (let c = 0; c < data.numberOfChannels; c++) {
        buf.copyToChannel(data.channels[c], c);
      }
      StudioAudio.setOverdubBuffer(buf);
      drawOverdubWaveform(buf);
      updateOverdubUI();
    } catch (_) {}
  }

  function drawOverdubWaveform(audioBuffer) {
    const canvas = document.getElementById("overdubWaveCanvas");
    if (!canvas) return;
    const g = canvas.getContext("2d");
    const w = canvas.width, h = canvas.height;
    g.clearRect(0, 0, w, h);
    g.fillStyle = "#0b1120";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "rgba(148,163,184,0.22)";
    g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke();

    if (!audioBuffer) return;
    const data = audioBuffer.getChannelData(0);
    const step = Math.max(1, Math.floor(data.length / w));
    g.fillStyle = "#38bdf8";
    for (let x = 0; x < w; x++) {
      let peak = 0;
      const start = x * step;
      for (let i = 0; i < step && start + i < data.length; i++) {
        const a = Math.abs(data[start + i]);
        if (a > peak) peak = a;
      }
      const barH = Math.max(2, peak * (h - 6));
      g.fillRect(x, (h - barH) / 2, 1, barH);
    }
  }

  function updateOverdubUI() {
    const recBtn = document.getElementById("btnOverdubRec");
    const muteBtn = document.getElementById("btnOverdubMute");
    const clearBtn = document.getElementById("btnOverdubClear");
    const stEl = document.getElementById("overdubStatusText");
    const info = window.StudioAudio ? StudioAudio.getOverdubState() : { hasBuffer: false, duration: 0, muted: false };

    if (recBtn) {
      recBtn.textContent = overdubIsRecording ? "■ Detener grabación" : "⏺ Grabar sobre pista";
      recBtn.classList.toggle("active", overdubIsRecording);
    }
    if (muteBtn) {
      muteBtn.disabled = !info.hasBuffer;
      muteBtn.textContent = info.muted ? "🔇 Silenciada" : "🔊 Activa";
    }
    if (clearBtn) clearBtn.disabled = !info.hasBuffer;
    if (stEl) {
      if (overdubIsRecording) stEl.textContent = "Grabando micrófono...";
      else if (info.hasBuffer) stEl.textContent = `Toma lista (${info.duration.toFixed(1)} s)`;
      else stEl.textContent = "Sin grabación";
    }
  }

  async function toggleOverdubRecording() {
    if (overdubIsRecording) {
      overdubIsRecording = false;
      try { if (overdubRecorder && overdubRecorder.state !== "inactive") overdubRecorder.stop(); } catch (_) {}
      stopPlayback();
      updateOverdubUI();
      return;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === "undefined") {
      showToast("Tu navegador no soporta grabación de audio MediaRecorder");
      return;
    }

    try {
      overdubStream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      overdubChunks = [];
      overdubRecorder = new MediaRecorder(overdubStream);
      overdubRecorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) overdubChunks.push(ev.data);
      };
      overdubRecorder.onstop = async () => {
        try {
          if (overdubStream) overdubStream.getTracks().forEach(t => t.stop());
          overdubStream = null;
          if (!overdubChunks.length) return;
          const blob = new Blob(overdubChunks, { type: overdubRecorder.mimeType || "audio/webm" });
          const ab = await blob.arrayBuffer();
          const ctx = getAudioCtx();
          const decoded = await ctx.decodeAudioData(ab.slice(0));
          StudioAudio.setOverdubBuffer(decoded);
          saveOverdubToDb(decoded);
          drawOverdubWaveform(decoded);
          updateOverdubUI();
          showToast(`🎙️ Toma grabada y guardada (${decoded.duration.toFixed(1)} s)`);
        } catch (err) {
          showToast("No se pudo decodificar la grabación de audio");
        }
      };

      // Arrancar pista desde inicio sincronizada con la grabación
      overdubIsRecording = true;
      StudioAudio.setOverdubBuffer(null);
      overdubRecorder.start();
      startPlayback(null);
      updateOverdubUI();
      showToast("🎙️ Grabando voz/instrumento sobre la pista...");
    } catch (err) {
      overdubIsRecording = false;
      updateOverdubUI();
      showToast("Permiso de micrófono denegado o no disponible");
    }
  }

  // ============================================================
  // 10. MODO IMPROVISACIÓN EN VIVO (PIANO + MÁSTIL DE GUITARRA)
  // ============================================================
  function clearLiveJamHighlights() {
    document.querySelectorAll(".piano-key.jam-root, .piano-key.jam-third, .piano-key.jam-fifth, .piano-key.jam-color").forEach(k => {
      k.classList.remove("jam-root", "jam-third", "jam-fifth", "jam-color");
    });
    document.querySelectorAll("#scaleNeckHost .neck-note-dot circle").forEach(c => {
      c.removeAttribute("stroke");
      c.removeAttribute("stroke-width");
    });
    const banner = document.getElementById("jamLiveBanner");
    if (banner) banner.textContent = "Pulsa ▶ Play para seguir las notas guía compás a compás.";
  }

  function applyLiveJamGuide(activeItem) {
    const chk = document.getElementById("chkLiveJamGuide");
    if (!activeItem || (chk && !chk.checked)) {
      clearLiveJamHighlights();
      return;
    }

    const q = getQualityObj(activeItem.quality);
    const rootPc = mod12(activeItem.root);
    const roleByPc = new Map();
    q.intervals.forEach((iv, idx) => {
      const pc = mod12(activeItem.root + iv);
      if (idx === 0) roleByPc.set(pc, "jam-root");
      else if (iv === 3 || iv === 4 || iv === 2 || iv === 5) roleByPc.set(pc, "jam-third");
      else if (iv === 6 || iv === 7 || iv === 8) roleByPc.set(pc, "jam-fifth");
      else roleByPc.set(pc, "jam-color");
    });

    // Resaltar teclado de piano interactivo
    document.querySelectorAll("#pianoKeysHost .piano-key").forEach(keyEl => {
      keyEl.classList.remove("jam-root", "jam-third", "jam-fifth", "jam-color");
      const m = parseInt(keyEl.dataset.midi, 10);
      if (!Number.isNaN(m)) {
        const cls = roleByPc.get(mod12(m));
        if (cls) keyEl.classList.add(cls);
      }
    });

    // Banner guía de notas en vivo
    const banner = document.getElementById("jamLiveBanner");
    if (banner) {
      const chordName = StudioTheory.formatFullChordParts(activeItem).fullText;
      const labels = q.intervals.map((iv, idx) => {
        const tag = idx === 0 ? "1ª" : (iv === 3 || iv === 4 ? "3ª" : (iv === 7 || iv === 6 || iv === 8 ? "5ª" : (iv === 10 || iv === 11 ? "7ª" : "Color")));
        return `${tag} ${getNoteLabel(mod12(activeItem.root + iv))}`;
      });
      banner.innerHTML = `En vivo: <strong>${chordName}</strong> → ${labels.join(" · ")}`;
    }

    // Resaltar notas guía en el Mástil de Guitarra 12 trastes (#scaleNeckHost)
    const neck = document.getElementById("scaleNeckHost");
    if (neck) {
      neck.querySelectorAll(".neck-note-dot[data-midi]").forEach(gDot => {
        const circle = gDot.querySelector("circle");
        if (!circle) return;
        const pc = mod12(parseInt(gDot.dataset.midi, 10) || 0);
        const role = roleByPc.get(pc);
        if (role === "jam-root") { circle.setAttribute("stroke", "#f59e0b"); circle.setAttribute("stroke-width", "3"); }
        else if (role === "jam-third") { circle.setAttribute("stroke", "#10b981"); circle.setAttribute("stroke-width", "3"); }
        else if (role === "jam-fifth") { circle.setAttribute("stroke", "#38bdf8"); circle.setAttribute("stroke-width", "2.6"); }
        else if (role === "jam-color") { circle.setAttribute("stroke", "#a78bfa"); circle.setAttribute("stroke-width", "2.6"); }
        else { circle.removeAttribute("stroke"); circle.removeAttribute("stroke-width"); }
      });
    }
  }

  // ============================================================
  // 11. MODO ESCENARIO / TELEPROMPTER (PANTALLA COMPLETA)
  // ============================================================
  let stageFontRem = 1.45;

  function renderStageContent(activeItem = null) {
    const body = document.getElementById("stageBody");
    const badge = document.getElementById("stageKeyBadge");
    if (!body) return;
    const keyTitle = document.getElementById("selectedKeyTitle")?.textContent || "Tonalidad";
    if (badge) badge.textContent = `${keyTitle.replace("Tonalidad: ", "")} · ${state.bpm} BPM · ${state.timeSignature || "4/4"}`;

    body.style.fontSize = `${stageFontRem.toFixed(2)}rem`;
    body.innerHTML = "";

    state.sections.forEach((sec, sIdx) => {
      const block = document.createElement("div");
      block.className = "stage-sec-block" + (activeItem && activeItem.secIdx === sIdx ? " live" : "");
      block.dataset.stageSec = String(sIdx);

      const title = document.createElement("div");
      title.className = "stage-sec-title";
      title.textContent = `${sec.title || ("Sección " + (sIdx + 1))}${sec.repeat > 1 ? ` (×${sec.repeat})` : ""}`;
      block.appendChild(title);

      const strip = document.createElement("div");
      strip.className = "stage-chord-strip";
      sec.chords.forEach((ch, cIdx) => {
        const chip = document.createElement("span");
        chip.className = "stage-chord-chip" + (activeItem && activeItem.secIdx === sIdx && activeItem.chordIdx === cIdx ? " live" : "");
        chip.textContent = StudioTheory.formatFullChordParts(ch).fullText;
        strip.appendChild(chip);
      });
      block.appendChild(strip);

      const rawLyrics = (sec.lyrics || "").trim();
      if (rawLyrics) {
        rawLyrics.split(/\r?\n/).forEach(line => {
          const p = document.createElement("div");
          p.className = "stage-lyric-line";
          const safe = line
            .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
            .replace(/\[([^\]]+)\]/g, '<span class="stage-inline-chord">$1</span>');
          p.innerHTML = safe || "&nbsp;";
          block.appendChild(p);
        });
      }
      body.appendChild(block);
    });
  }

  function openStageMode() {
    const modal = document.getElementById("stageModal");
    if (!modal) return;
    renderStageContent();
    modal.classList.add("open");
  }

  function updateStageLive(activeItem) {
    const modal = document.getElementById("stageModal");
    if (!modal || !modal.classList.contains("open")) return;
    renderStageContent(activeItem);
    const autoScroll = document.getElementById("chkStageAutoScroll");
    if (activeItem && autoScroll && autoScroll.checked) {
      const el = modal.querySelector(`.stage-sec-block[data-stage-sec="${activeItem.secIdx}"]`);
      if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }

  // ============================================================
  // 12. ENTRENADOR DE OÍDO (EAR TRAINING)
  // ============================================================
  const earState = { current: null, answered: false, streak: 0, ok: 0, total: 0 };

  const EAR_QUALITIES = [
    { id: "maj",  label: "Mayor" },
    { id: "min",  label: "Menor" },
    { id: "7",    label: "Dominante 7" },
    { id: "maj7", label: "Mayor 7 (maj7)" },
    { id: "dim",  label: "Disminuido (°)" },
    { id: "aug",  label: "Aumentado (+)" }
  ];

  const EAR_INTERVALS = [
    { iv: 1,  label: "2ª menor" },
    { iv: 2,  label: "2ª mayor" },
    { iv: 3,  label: "3ª menor" },
    { iv: 4,  label: "3ª mayor" },
    { iv: 5,  label: "4ª justa" },
    { iv: 6,  label: "Tritono" },
    { iv: 7,  label: "5ª justa" },
    { iv: 8,  label: "6ª menor" },
    { iv: 9,  label: "6ª mayor" },
    { iv: 10, label: "7ª menor" },
    { iv: 11, label: "7ª mayor" },
    { iv: 12, label: "8ª justa" }
  ];

  function playEarChallenge(challenge) {
    if (!challenge) return;
    const ctx = getAudioCtx();
    const mixer = StudioAudio.getMixer(ctx, state.fx);
    const t0 = ctx.currentTime + 0.04;

    if (challenge.mode === "degrees") {
      // Referencia tónica breve + acorde reto
      const vTonic = StudioTheory.getVoicedChord(challenge.tonicChord, null, false);
      const vTarget = StudioTheory.getVoicedChord(challenge.targetChord, null, false);
      StudioAudio.playChordHybrid(ctx, mixer.chordsIn, vTonic.upperNotes, t0, 0.72, 0.72, "grand", 0.01, false);
      StudioAudio.playBassHybrid(ctx, mixer.bassIn, vTonic.bassMidi, t0, 0.72, 0.62);
      StudioAudio.playChordHybrid(ctx, mixer.chordsIn, vTarget.upperNotes, t0 + 0.88, 1.35, 0.9, "grand", 0.012, false);
      StudioAudio.playBassHybrid(ctx, mixer.bassIn, vTarget.bassMidi, t0 + 0.88, 1.35, 0.75);
    } else if (challenge.mode === "qualities") {
      const v = StudioTheory.getVoicedChord({ root: challenge.root, quality: challenge.answerId }, null, false);
      StudioAudio.playChordHybrid(ctx, mixer.chordsIn, v.upperNotes, t0, 1.5, 0.9, "grand", 0.015, false);
      StudioAudio.playBassHybrid(ctx, mixer.bassIn, v.bassMidi, t0, 1.5, 0.72);
    } else if (challenge.mode === "intervals") {
      StudioAudio.triggerMelodyNote(ctx, mixer.melodyIn, challenge.baseMidi, t0, 0.65, 0.9, "piano");
      StudioAudio.triggerMelodyNote(ctx, mixer.melodyIn, challenge.baseMidi + challenge.answerId, t0 + 0.72, 0.95, 0.9, "piano");
    }
  }

  function updateEarScoreUI() {
    const pill = document.getElementById("earScorePill");
    if (pill) pill.textContent = `Racha: ${earState.streak} · ${earState.ok}/${earState.total}`;
  }

  function newEarChallenge() {
    const mode = document.getElementById("earModeSelect")?.value || "degrees";
    const fb = document.getElementById("earFeedback");
    const host = document.getElementById("earOptionsHost");
    const replayBtn = document.getElementById("btnEarReplay");
    if (!host) return;

    earState.answered = false;
    let challenge = null;
    let options = [];

    if (mode === "degrees") {
      const dia = StudioTheory.getModeDiatonicChords();
      const target = dia[Math.floor(Math.random() * dia.length)];
      challenge = {
        mode,
        tonicChord: { root: dia[0].root, quality: dia[0].quality },
        targetChord: { root: target.root, quality: target.quality },
        answerId: target.deg,
        answerLabel: `${target.deg} (${target.label})`
      };
      options = dia.map(d => ({ id: d.deg, label: `${d.deg} ${d.label}` }));
      if (fb) { fb.className = "ear-feedback"; fb.textContent = "Escuchaste la Tónica y luego el grado misterioso. ¿Qué grado es?"; }
    } else if (mode === "qualities") {
      const root = Math.floor(Math.random() * 12);
      const target = EAR_QUALITIES[Math.floor(Math.random() * EAR_QUALITIES.length)];
      challenge = { mode, root, answerId: target.id, answerLabel: `${getNoteLabel(root)} ${target.label}` };
      options = EAR_QUALITIES.map(q => ({ id: q.id, label: q.label }));
      if (fb) { fb.className = "ear-feedback"; fb.textContent = "¿Qué calidad tiene este acorde?"; }
    } else {
      const baseMidi = 60 + Math.floor(Math.random() * 8);
      const target = EAR_INTERVALS[Math.floor(Math.random() * EAR_INTERVALS.length)];
      challenge = { mode, baseMidi, answerId: target.iv, answerLabel: target.label };
      options = EAR_INTERVALS.map(i => ({ id: i.iv, label: i.label }));
      if (fb) { fb.className = "ear-feedback"; fb.textContent = "¿Qué intervalo ascendente acaba de sonar?"; }
    }

    earState.current = challenge;
    if (replayBtn) replayBtn.disabled = false;
    host.innerHTML = "";

    options.forEach(opt => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "ear-opt-btn";
      btn.textContent = opt.label;
      btn.addEventListener("click", () => {
        if (earState.answered) return;
        earState.answered = true;
        earState.total++;
        const isCorrect = String(opt.id) === String(challenge.answerId);
        if (isCorrect) {
          earState.ok++;
          earState.streak++;
          btn.classList.add("correct");
          if (fb) { fb.className = "ear-feedback ok"; fb.textContent = `✓ ¡Correcto! Era ${challenge.answerLabel}.`; }
        } else {
          earState.streak = 0;
          btn.classList.add("wrong");
          host.querySelectorAll(".ear-opt-btn").forEach((b, bi) => {
            if (String(options[bi].id) === String(challenge.answerId)) b.classList.add("correct");
          });
          if (fb) { fb.className = "ear-feedback bad"; fb.textContent = `✕ Era ${challenge.answerLabel}. Pulsa "Repetir" o "Nuevo reto".`; }
        }
        updateEarScoreUI();
      });
      host.appendChild(btn);
    });

    playEarChallenge(challenge);
  }

  // ============================================================
  // 13. SINCRONIZACIÓN GENERAL E INICIALIZACIÓN
  // ============================================================
  function populateModulationKeys() {
    const sel = document.getElementById("modTargetKey");
    if (!sel) return;
    const prev = sel.value;
    const activeTonic = window.StudioTheory ? StudioTheory.getActiveTonicRoot() : CIRCLE_DATA[state.selectedIndex].root;
    sel.innerHTML = "";
    for (let r = 0; r < 12; r++) {
      if (r === activeTonic) continue;
      const diff = mod12(r - activeTonic);
      const opt = document.createElement("option");
      opt.value = String(r);
      opt.textContent = `${getNoteLabel(r)} (+${diff} st)`;
      if (String(r) === prev || (!prev && diff === 2)) opt.selected = true;
      sel.appendChild(opt);
    }
    renderModulationPathways();
  }

  function renderModulationPathways() {
    const host = document.getElementById("modPathwaysList");
    const targetSel = document.getElementById("modTargetKey");
    if (!host || !targetSel || !window.StudioTheory || !StudioTheory.getModulationPathways) return;
    const srcTonic = StudioTheory.getActiveTonicRoot();
    const dstTonic = parseInt(targetSel.value, 10);
    if (!Number.isFinite(dstTonic) || dstTonic === srcTonic) {
      host.innerHTML = "";
      return;
    }
    const pathways = StudioTheory.getModulationPathways(srcTonic, !!state.isMinorCenter, dstTonic, !!state.isMinorCenter);
    host.innerHTML = "";
    pathways.forEach(pw => {
      const row = document.createElement("div");
      row.className = "mod-pathway-row";
      row.innerHTML = `
        <div class="mod-pathway-info">
          <strong>${pw.name}</strong>
          <small>${pw.preview}</small>
        </div>
        <div class="mod-pathway-actions">
          <button type="button" class="chip-btn" title="Escuchar ruta de modulación">▶</button>
          <button type="button" class="chip-btn primary" title="Insertar ruta en la canción">+ Usar</button>
        </div>
      `;
      const [btnPlay, btnUse] = row.querySelectorAll("button");
      btnPlay.addEventListener("click", () => {
        pw.chords.forEach((ch, idx) => {
          setTimeout(() => {
            if (typeof playChordSound === "function") playChordSound(ch.root, ch.quality, 0.75, ch.bass, ch.inversion);
          }, idx * 520);
        });
      });
      btnUse.addEventListener("click", () => {
        const stratSel = document.getElementById("modStrategy");
        if (stratSel) {
          if (![...stratSel.options].some(o => o.value === pw.id)) {
            const opt = document.createElement("option");
            opt.value = pw.id;
            opt.textContent = pw.name;
            stratSel.appendChild(opt);
          }
          stratSel.value = pw.id;
        }
        applyModulationBridge();
      });
      host.appendChild(row);
    });
  }

  function renderLabAll() {
    renderCircleTrajectory();
    const eucHost = document.getElementById("eucWheelHost");
    if (eucHost && eucHost.offsetParent !== null) {
      renderEuclideanWheel(eucPreviewActive ? eucPreviewStep : -1);
    }
    const labDet = document.getElementById("labCollapsible");
    if (labDet && !labDet.open) return;

    const sec = state.sections[state.selectedSectionIdx];
    const secTag = document.getElementById("labSectionTag");
    if (secTag && sec) secTag.textContent = sec.title || `Sección ${state.selectedSectionIdx + 1}`;
    const tonic = window.StudioTheory ? StudioTheory.getActiveTonicRoot() : CIRCLE_DATA[state.selectedIndex].root;
    const axisInfo = document.getElementById("negHarmAxisInfo");
    if (axisInfo) {
      const axisMsg = `Eje espejo activo: ${getNoteLabel(tonic)} ↔ ${getNoteLabel(mod12(tonic + 7))} (invierte cada acorde de la sección manteniendo su peso funcional).`;
      axisInfo.title = axisMsg;
      axisInfo.setAttribute("aria-label", axisMsg);
    }
    populateModulationKeys();
    const harmPane = document.getElementById("paneLabHarmony");
    if (harmPane && harmPane.classList.contains("active")) {
      renderTensionCurve();
      if (window.StudioCompose && typeof window.StudioCompose.renderTensionCurve === "function") {
        window.StudioCompose.renderTensionCurve();
      }
    }
    renderBassStylePanel();
  }

  function onLivePlaybackChord(activeItem, eighthInSec) {
    const key = activeItem ? `${activeItem.secIdx}:${activeItem.chordIdx}` : null;
    if (key === livePlayingChordKey) return;
    livePlayingChordKey = key;
    renderCircleTrajectory(activeItem);
    applyLiveJamGuide(activeItem);
    updateStageLive(activeItem);
  }

  function initLab() {
    // Colapsable del Laboratorio: al cerrar detiene previews del lab; al abrir refresca SVGs
    document.getElementById("labCollapsible")?.addEventListener("toggle", (e) => {
      if (e.currentTarget.open) renderLabAll();
      else stopAllLabPreviews();
    });

    document.querySelector('[data-tab="paneLabHarmony"]')?.addEventListener("click", () => {
      requestAnimationFrame(() => renderTensionCurve());
    });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) stopEuc3dLoop();
      else startEuc3dLoop();
    });

    // Trayectoria viva toggle
    document.getElementById("chkCircleTrajectory")?.addEventListener("change", () => renderCircleTrajectory());

    // Armonía Negativa + Mood Morph + Modulación
    document.getElementById("btnNegativeHarmony")?.addEventListener("click", applyNegativeHarmony);
    document.querySelectorAll("[data-mood]").forEach(btn => {
      btn.addEventListener("click", () => applyMoodMorph(btn.dataset.mood));
    });
    document.getElementById("btnApplyModulation")?.addEventListener("click", applyModulationBridge);
    document.getElementById("modTargetKey")?.addEventListener("change", renderModulationPathways);

    // Secuenciador Euclidiano (9 piezas + selector de sección destino)
    renderEucVoiceControls();

    const EUC_PRESETS = {
      tresillo:  { kick: [3, 0], snare: [2, 4], hat: [8, 0],  rim: [3, 2], clap: [0, 0], openHat: [0, 0], tom: [0, 0], ride: [0, 0], crash: [0, 0] },
      bossa:     { kick: [5, 0], snare: [3, 2], hat: [8, 0],  rim: [5, 0], ride: [4, 0], clap: [0, 0], openHat: [0, 0], tom: [0, 0], crash: [0, 0] },
      afro:      { kick: [5, 0], snare: [4, 2], hat: [11, 0], rim: [5, 2], tom: [3, 1],  clap: [0, 0], openHat: [0, 0], ride: [0, 0], crash: [0, 0] },
      cinquillo: { kick: [5, 0], snare: [2, 4], hat: [5, 1],  clap: [2, 4], openHat: [2, 2], rim: [0, 0], tom: [0, 0], ride: [0, 0], crash: [0, 0] },
      math:      { kick: [5, 0], snare: [3, 3], hat: [9, 1],  tom: [3, 2], crash: [1, 0], rim: [0, 0], clap: [0, 0], openHat: [0, 0], ride: [0, 0] }
    };
    const applyEucPreset = (key) => {
      const p = EUC_PRESETS[key];
      if (!p) return;
      EUC_VOICES.forEach(v => {
        const pair = p[v.key] || [0, 0];
        eucConfig[v.key] = { k: pair[0], r: pair[1] };
      });
      renderEucVoiceControls();
      renderEuclideanWheel(eucPreviewActive ? eucPreviewStep : -1);
      if (!eucPreviewActive) startEuclideanPreview();
    };
    document.querySelectorAll("[data-euc-preset]").forEach(btn => {
      btn.addEventListener("click", () => applyEucPreset(btn.dataset.eucPreset));
    });
    document.getElementById("eucStyleSelect")?.addEventListener("change", (ev) => {
      const val = ev.currentTarget.value;
      if (!val) return;
      applyEucPreset(val);
    });
    document.getElementById("btnEucClearVoice")?.addEventListener("click", () => {
      EUC_VOICES.forEach(v => {
        eucConfig[v.key] = { k: 0, r: 0 };
      });
      const sel = document.getElementById("eucStyleSelect");
      if (sel) sel.value = "";
      renderEucVoiceControls();
      renderEuclideanWheel(eucPreviewActive ? eucPreviewStep : -1);
      if (typeof showToast === "function") showToast("Ritmo euclidiano limpiado");
    });

    document.getElementById("btnEucPreview")?.addEventListener("click", toggleEuclideanPreview);
    document.getElementById("btnEucApply")?.addEventListener("change", (ev) => {
      const sel = ev.currentTarget;
      const idx = parseInt(sel.value, 10);
      if (Number.isNaN(idx) || !state.sections[idx]) { sel.value = ""; return; }
      const sec = state.sections[idx];
      if (window.StudioUI) window.StudioUI.pushUndoSnapshot();
      const pat = getEuclideanPatterns();
      const nextDrums = {};
      EUC_VOICES.forEach(v => { nextDrums[v.key] = [...(pat[v.key] || [])]; });
      sec.customDrums = nextDrums;
      sec.drumStyleKey = "euclidean";
      state.selectedSectionIdx = idx;
      if (typeof renderSequencer === "function") renderSequencer();
      if (window.StudioCompose) {
        window.StudioCompose.renderDrumEditor();
        window.StudioCompose.renderSheetMusic();
      }
      if (typeof syncLivePlaybackPlan === "function") syncLivePlaybackPlan();
      sel.value = "";
      showToast(`⭕ Ritmo Euclidiano aplicado a ${sec.title || ("Sección " + (idx + 1))}`);
    });

    // Líneas de Bajo Inteligentes delegadas a StudioBass (#paneBass)

    // Kaoss Pad XY
    initKaossPad();

    // Estética Sonora (Master FX)
    document.querySelectorAll("#aestheticPresetList .aesthetic-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        const aes = btn.dataset.aes;
        document.querySelectorAll("#aestheticPresetList .aesthetic-btn").forEach(b => b.classList.toggle("active", b === btn));
        if (window.StudioAudio) StudioAudio.applyMasterCharacter(getAudioCtx(), aes);
        showToast(`✨ Estética sonora: ${btn.querySelector("strong").textContent}`);
      });
    });

    // Overdub
    document.getElementById("btnOverdubRec")?.addEventListener("click", toggleOverdubRecording);
    document.getElementById("btnOverdubMute")?.addEventListener("click", () => {
      const info = StudioAudio.getOverdubState();
      StudioAudio.setOverdubMuted(!info.muted);
      updateOverdubUI();
    });
    document.getElementById("btnOverdubClear")?.addEventListener("click", () => {
      StudioAudio.setOverdubBuffer(null);
      clearOverdubDb();
      drawOverdubWaveform(null);
      updateOverdubUI();
      showToast("Toma Overdub eliminada");
    });
    document.getElementById("overdubVolSlider")?.addEventListener("input", (e) => {
      StudioAudio.setOverdubVolume((parseInt(e.target.value, 10) || 0) / 100);
    });
    drawOverdubWaveform(null);
    updateOverdubUI();
    restoreOverdubFromDb();

    // Jam Vivo & Modo Escenario
    document.getElementById("chkLiveJamGuide")?.addEventListener("change", (e) => {
      if (!e.target.checked) clearLiveJamHighlights();
    });
    document.getElementById("btnOpenStageMode")?.addEventListener("click", openStageMode);
    document.getElementById("btnOpenStageFromLyrics")?.addEventListener("click", openStageMode);
    document.getElementById("btnStagePlay")?.addEventListener("click", () => togglePlay());
    document.getElementById("btnStageFontUp")?.addEventListener("click", () => {
      stageFontRem = Math.min(2.6, stageFontRem + 0.18);
      renderStageContent();
    });
    document.getElementById("btnStageFontDown")?.addEventListener("click", () => {
      stageFontRem = Math.max(0.95, stageFontRem - 0.18);
      renderStageContent();
    });

    // Entrenador de Oído
    document.getElementById("btnEarNew")?.addEventListener("click", newEarChallenge);
    document.getElementById("btnEarReplay")?.addEventListener("click", () => playEarChallenge(earState.current));

    renderLabAll();
    requestAnimationFrame(() => renderEuclideanWheel(-1));
  }

  window.StudioLab = {
    initLab,
    renderLabAll,
    renderCircleTrajectory,
    renderEuclideanWheel,
    reflectChordNegative,
    computeChordTension,
    euclideanRhythm,
    stopAllLabPreviews,
    onLivePlaybackChord
  };
})();
