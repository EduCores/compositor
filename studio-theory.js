// ============================================================
// STUDIO-THEORY.JS — Modos, Inversiones/Slash, Voice Leading,
// Sugeridor Armónico, Diagramas Guitarra/Ukelele y Detector MIDI
// ============================================================
(function () {
  const MODES = {
    major:         { id: "major",         name: "Mayor (Jónico)",       intervals: [0, 2, 4, 5, 7, 9, 11], degs: ["I", "ii", "iii", "IV", "V", "vi", "vii°"], quals: ["maj", "min", "min", "maj", "maj", "min", "dim"] },
    minor:         { id: "minor",         name: "Menor natural (Eólico)", intervals: [0, 2, 3, 5, 7, 8, 10], degs: ["i", "ii°", "III", "iv", "v", "VI", "VII"], quals: ["min", "dim", "maj", "min", "min", "maj", "maj"] },
    dorian:        { id: "dorian",        name: "Dórico",               intervals: [0, 2, 3, 5, 7, 9, 10], degs: ["i", "ii", "♭III", "IV", "v", "vi°", "♭VII"], quals: ["min", "min", "maj", "maj", "min", "dim", "maj"] },
    phrygian:      { id: "phrygian",      name: "Frigio",               intervals: [0, 1, 3, 5, 7, 8, 10], degs: ["i", "♭II", "♭III", "iv", "v°", "♭VI", "♭vii"], quals: ["min", "maj", "maj", "min", "dim", "maj", "min"] },
    lydian:        { id: "lydian",        name: "Lidio",                intervals: [0, 2, 4, 6, 7, 9, 11], degs: ["I", "II", "iii", "#iv°", "V", "vi", "vii"], quals: ["maj", "maj", "min", "dim", "maj", "min", "min"] },
    mixolydian:    { id: "mixolydian",    name: "Mixolidio",            intervals: [0, 2, 4, 5, 7, 9, 10], degs: ["I", "ii", "iii°", "IV", "v", "vi", "♭VII"], quals: ["maj", "min", "dim", "maj", "min", "min", "maj"] },
    harmonicMinor: { id: "harmonicMinor", name: "Menor armónica",       intervals: [0, 2, 3, 5, 7, 8, 11], degs: ["i", "ii°", "III+", "iv", "V", "VI", "vii°"], quals: ["min", "dim", "aug", "min", "maj", "maj", "dim"] },
    pentatonicMaj: { id: "pentatonicMaj", name: "Pentatónica mayor",    intervals: [0, 2, 4, 7, 9],        degs: ["I", "ii", "iii", "V", "vi"], quals: ["maj", "min", "min", "maj", "min"] },
    pentatonicMin: { id: "pentatonicMin", name: "Pentatónica menor",    intervals: [0, 3, 5, 7, 10],       degs: ["i", "♭III", "iv", "v", "♭VII"], quals: ["min", "maj", "min", "min", "maj"] }
  };

  function getActiveTonicRoot() {
    const item = CIRCLE_DATA[state.selectedIndex];
    return state.isMinorCenter ? item.minRoot : item.root;
  }

  function getActiveModeDef() {
    const key = state.mode || (state.isMinorCenter ? "minor" : "major");
    return MODES[key] || MODES.major;
  }

  function getActiveScalePitchClasses() {
    const tonic = getActiveTonicRoot();
    const def = getActiveModeDef();
    return def.intervals.map(iv => mod12(tonic + iv));
  }

  function getModeScaleNames() {
    if (!state.mode || state.mode === "major" || state.mode === "minor") {
      const majScale = getActiveScale(state.selectedIndex);
      if (state.mode === "minor" || (!state.mode && state.isMinorCenter)) {
        return [...majScale.slice(5), ...majScale.slice(0, 5)];
      }
      return majScale;
    }
    return getActiveScalePitchClasses().map(pc => getNoteLabel(pc));
  }

  function getModeDiatonicChords() {
    if (!state.mode || (state.mode === "major" && !state.isMinorCenter) || (state.mode === "minor" && state.isMinorCenter)) {
      return getDiatonicChords();
    }
    const tonic = getActiveTonicRoot();
    const def = getActiveModeDef();
    const funcNames = ["Tónica", "Grado II", "Grado III", "Grado IV", "Dominante", "Grado VI", "Grado VII"];
    return def.intervals.map((iv, idx) => {
      const root = mod12(tonic + iv);
      const quality = def.quals[idx] || "maj";
      return {
        deg: def.degs[idx],
        degName: funcNames[idx] || `Grado ${idx + 1}`,
        root,
        quality,
        label: formatChordParts(root, quality).fullText
      };
    });
  }

  // Formato completo incluyendo bajo en barra (Slash Chord ej. Do/Mi o C/E)
  function formatFullChordParts(chord) {
    const base = formatChordParts(chord.root, chord.quality);
    let bassSuffix = "";
    const bassPc = getEffectiveBassPitchClass(chord);
    if (bassPc !== mod12(chord.root)) {
      bassSuffix = `/${getNoteLabel(bassPc)}`;
    }
    return {
      rootText: base.rootText,
      suffixText: `${base.suffixText}${bassSuffix}`,
      fullText: `${base.fullText}${bassSuffix}`
    };
  }

  function getEffectiveBassPitchClass(chord) {
    if (chord && typeof chord.bass === "number" && chord.bass >= 0 && chord.bass < 12) {
      return mod12(chord.bass);
    }
    const inv = (chord && chord.inversion) || 0;
    if (inv > 0) {
      const q = getQualityObj(chord.quality);
      const idx = inv % q.intervals.length;
      return mod12(chord.root + q.intervals[idx]);
    }
    return mod12(chord.root);
  }

  // Voicing con inversiones, bajo en barra, Open Voicing (Drop-2) y Voice Leading automático
  function getVoicedChord(chord, prevUpperNotes = null, useVoiceLeading = false, openVoicing = null) {
    const q = getQualityObj(chord.quality);
    const rootPc = mod12(chord.root);
    const bassPc = getEffectiveBassPitchClass(chord);
    const bassMidi = 48 + bassPc - (bassPc >= 7 ? 12 : 0);
    const useOpen = openVoicing !== null ? !!openVoicing : !!(typeof state !== "undefined" && state.openVoicing);

    let baseNotes = q.intervals.map(iv => 60 + rootPc + iv);
    const inv = (chord.inversion || 0) % baseNotes.length;
    for (let k = 0; k < inv; k++) {
      baseNotes[k] += 12;
    }
    baseNotes.sort((a, b) => a - b);

    // Centrar en registro cálido C4–E5
    while (baseNotes.reduce((a, b) => a + b, 0) / baseNotes.length > 71) {
      baseNotes = baseNotes.map(n => n - 12);
    }
    while (baseNotes.reduce((a, b) => a + b, 0) / baseNotes.length < 58) {
      baseNotes = baseNotes.map(n => n + 12);
    }

    if (useVoiceLeading && Array.isArray(prevUpperNotes) && prevUpperNotes.length) {
      const prevAvg = prevUpperNotes.reduce((a, b) => a + b, 0) / prevUpperNotes.length;
      const candidates = [];
      for (let rot = 0; rot < q.intervals.length; rot++) {
        for (let octShift = -12; octShift <= 12; octShift += 12) {
          let cand = q.intervals.map((iv, i) => 60 + rootPc + iv + (i < rot ? 12 : 0) + octShift);
          cand.sort((a, b) => a - b);
          if (cand[0] < 53 || cand[cand.length - 1] > 81) continue;
          const avg = cand.reduce((a, b) => a + b, 0) / cand.length;
          let dist = Math.abs(avg - prevAvg) * 1.6;
          cand.forEach((n, idx) => {
            const p = prevUpperNotes[Math.min(idx, prevUpperNotes.length - 1)];
            dist += Math.abs(n - p);
          });
          candidates.push({ cand, dist });
        }
      }
      if (candidates.length) {
        candidates.sort((a, b) => a.dist - b.dist);
        baseNotes = candidates[0].cand;
      }
    }

    // Open Voicing (Drop-2): abrir la 2ª voz desde arriba una octava abajo para sonido de pianista real
    if (useOpen && baseNotes.length >= 3) {
      const opened = [...baseNotes];
      const dropIdx = opened.length - 2;
      opened[dropIdx] -= 12;
      opened.sort((a, b) => a - b);
      // Evitar choque con el bajo demasiado grave
      if (opened[0] < 52) opened[0] += 12;
      opened.sort((a, b) => a - b);
      baseNotes = opened;
    }

    return {
      bassMidi,
      upperNotes: baseNotes,
      allNotes: [bassMidi, ...baseNotes]
    };
  }

  // Cálculo de tensión armónica (0..100) para curva visual de la canción
  function getChordTension(chord) {
    const tonic = getActiveTonicRoot();
    const rel = mod12(chord.root - tonic);
    const q = chord.quality || "maj";
    let base = 45;
    if (rel === 0) base = (q === "maj" || q === "min") ? 16 : 30;
    else if (rel === 9 || rel === 4) base = 36;
    else if (rel === 5 || rel === 2) base = 54;
    else if (rel === 7) base = 76;
    else if (rel === 11 || rel === 1) base = 88;
    else base = 66; // préstamo modal / cromático

    if (q === "7" || q === "9" || q === "13") base += 10;
    if (q === "7b9" || q === "dim" || q === "m7b5" || q === "aug") base += 16;
    if (q === "sus4" || q === "sus2") base += 7;
    if (q === "maj7" || q === "maj9" || q === "m9" || q === "add9") base += 4;
    return Math.max(10, Math.min(98, base));
  }

  // 2ª voz armónica diatónica (intervalSteps: +2 = 3ª arriba, -2 = 3ª abajo, -5 = 6ª abajo)
  function getHarmonyMidiNote(midiNote, intervalSteps) {
    if (!intervalSteps) return null;
    const scalePcs = getActiveScalePitchClasses();
    if (!scalePcs.length) return midiNote + (intervalSteps > 0 ? 4 : -3);
    const dir = intervalSteps > 0 ? 1 : -1;
    let remaining = Math.abs(intervalSteps);
    let m = midiNote;
    let guard = 0;
    while (remaining > 0 && guard < 36) {
      m += dir;
      guard++;
      if (scalePcs.includes(mod12(m))) remaining--;
    }
    return Math.max(48, Math.min(84, m));
  }

  // Armonizador inverso de melodía (Reharmonizer): devuelve 3 propuestas (Pop, Jazz, Cinematográfica)
  function reharmonizeMelody(melody, totalBeats) {
    const bars = Math.max(1, Math.ceil(totalBeats / 4));
    const diatonic = getModeDiatonicChords();
    const tonic = getActiveTonicRoot();

    const scoreChordForPcs = (root, quality, barPcs) => {
      const q = getQualityObj(quality);
      const chordPcs = q.intervals.map(iv => mod12(root + iv));
      let sc = 0;
      barPcs.forEach(({ pc, weight }) => {
        if (chordPcs[0] === pc) sc += 3.2 * weight;
        else if (chordPcs[1] === pc) sc += 3.6 * weight; // 3ª define el color
        else if (chordPcs[2] === pc) sc += 2.8 * weight;
        else if (chordPcs.includes(pc)) sc += 2.2 * weight;
        else sc -= 1.2 * weight;
      });
      return sc;
    };

    const buildVariant = (styleMode) => {
      const chords = [];
      for (let b = 0; b < bars; b++) {
        const startS = b * 8;
        const endS = startS + 8;
        const barNotes = (melody || []).filter(n => n.step >= startS && n.step < endS);
        const barPcs = barNotes.map(n => ({ pc: mod12(n.midi), weight: (n.step === startS ? 2.0 : 1.0) * (n.len || 1) }));

        let pool = [];
        if (styleMode === "pop") {
          pool = diatonic.slice(0, 6).map(d => ({ root: d.root, quality: d.quality, bass: null }));
        } else if (styleMode === "jazz") {
          pool = diatonic.map((d, idx) => ({
            root: d.root,
            quality: d.quality === "maj" ? (idx === 4 ? "9" : "maj9") : (d.quality === "min" ? "m9" : "m7b5"),
            bass: null
          }));
          pool.push({ root: mod12(tonic + 2), quality: "9", bass: null });
          pool.push({ root: mod12(tonic + 4), quality: "7b9", bass: null });
        } else {
          // Cinematográfica / Emotiva (diatónicos + préstamos modales + add9)
          pool = diatonic.slice(0, 6).map(d => ({
            root: d.root,
            quality: d.quality === "maj" ? "add9" : (d.quality === "min" ? "m7" : d.quality),
            bass: null
          }));
          pool.push({ root: mod12(tonic + 5), quality: "min", bass: null });   // iv modal
          pool.push({ root: mod12(tonic + 8), quality: "maj7", bass: null });  // bVI
          pool.push({ root: mod12(tonic + 10), quality: "add9", bass: null }); // bVII
        }

        let best = pool[0];
        let bestSc = -999;
        pool.forEach(cand => {
          let sc = barPcs.length ? scoreChordForPcs(cand.root, cand.quality, barPcs) : 0;
          if (b === 0 && cand.root === tonic) sc += 2.5;
          if (b === bars - 1 && cand.root === mod12(tonic + 7)) sc += 1.4;
          if (chords.length && chords[chords.length - 1].root === cand.root && chords[chords.length - 1].quality === cand.quality) sc -= 2.2;
          if (sc > bestSc) { bestSc = sc; best = cand; }
        });
        chords.push({ root: best.root, quality: best.quality, duration: 4, inversion: 0, bass: best.bass });
      }
      return chords;
    };

    return [
      { id: "pop", name: "Pop Natural", chords: buildVariant("pop") },
      { id: "jazz", name: "Jazz (7as y 9as)", chords: buildVariant("jazz") },
      { id: "cinematic", name: "Cinematográfica (Modal)", chords: buildVariant("cinematic") }
    ];
  }

  // Sugeridor armónico inteligente (cadencias, dominantes secundarios, intercambio modal, tritono)
  function getChordSuggestions(currentChord) {
    const tonic = getActiveTonicRoot();
    const diatonic = getModeDiatonicChords();
    const curRoot = currentChord ? mod12(currentChord.root) : tonic;
    const relInterval = mod12(curRoot - tonic);
    const list = [];

    const pushUniq = (root, quality, badge, tag, bass = null) => {
      const r = mod12(root);
      if (list.some(x => x.root === r && x.quality === quality && x.bass === bass)) return;
      const obj = { root: r, quality, bass, badge, tag };
      obj.label = formatFullChordParts(obj).fullText;
      list.push(obj);
    };

    const byDeg = (idx) => diatonic[idx] || diatonic[0];

    // 1. Cadencias funcionales según grado actual
    if (relInterval === 0) {
      // Desde Tónica -> IV, V, vi, ii
      [3, 4, 5, 1].forEach(idx => {
        const d = byDeg(idx);
        if (d) pushUniq(d.root, d.quality, d.deg, "cadence");
      });
    } else if (relInterval === 5 || relInterval === 2) {
      // Desde IV o ii -> V, V7, I/3 (bajo en 3a), iv préstamo
      const v = byDeg(4);
      const i = byDeg(0);
      if (v) {
        pushUniq(v.root, v.quality, v.deg, "cadence");
        pushUniq(v.root, "7", `${v.deg}7`, "dom");
      }
      if (i) pushUniq(i.root, i.quality, `${i.deg}/3`, "cadence", mod12(i.root + (i.quality === "min" ? 3 : 4)));
    } else if (relInterval === 7) {
      // Desde V -> I (auténtica), vi (rota), IV
      const i = byDeg(0);
      const vi = byDeg(5);
      const iv = byDeg(3);
      if (i) pushUniq(i.root, i.quality, `${i.deg} (res.)`, "cadence");
      if (vi) pushUniq(vi.root, vi.quality, `${vi.deg} (rota)`, "cadence");
      if (iv) pushUniq(iv.root, iv.quality, iv.deg, "cadence");
    } else {
      // Desde otros grados -> V, IV, ii, I
      [4, 3, 1, 0].forEach(idx => {
        const d = byDeg(idx);
        if (d && d.root !== curRoot) pushUniq(d.root, d.quality, d.deg, "cadence");
      });
    }

    // 2. Dominantes secundarios útiles
    pushUniq(tonic + 4, "7", "V7/vi", "dom");
    pushUniq(tonic + 9, "7", "V7/ii", "dom");
    pushUniq(tonic + 2, "7", "V7/V", "dom");

    // 3. Préstamos modales (intercambio modal)
    if (!state.isMinorCenter) {
      pushUniq(tonic + 5, "min", "iv (modal)", "modal");
      pushUniq(tonic + 8, "maj", "♭VI (modal)", "modal");
      pushUniq(tonic + 10, "maj", "♭VII (modal)", "modal");
    } else {
      pushUniq(tonic + 5, "maj", "IV (dórico)", "modal");
      pushUniq(tonic + 7, "7", "V7 (arm.)", "dom");
    }

    // 4. Sustitución tritonal hacia la tónica (♭II7)
    pushUniq(tonic + 1, "7", "♭II7 (trit.)", "tritone");

    return list.slice(0, 9);
  }

  // ============================================================
  // DIAGRAMAS ALGORÍTMICOS DE GUITARRA (6c) Y UKELELE (4c)
  // ============================================================
  const INSTRUMENT_TUNINGS = {
    guitar:  { name: "Guitarra", strings: [40, 45, 50, 55, 59, 64], labels: ["E", "A", "D", "G", "B", "e"] },
    ukulele: { name: "Ukelele",  strings: [67, 60, 64, 69],         labels: ["G", "C", "E", "A"] }
  };

  const voicingCache = new Map();

  function computeFretboardVoicings(chord, instrument = "guitar") {
    const rootPc = mod12(chord.root);
    const bassPc = getEffectiveBassPitchClass(chord);
    const cacheKey = `${instrument}:${rootPc}:${chord.quality}:${bassPc}`;
    if (voicingCache.has(cacheKey)) return voicingCache.get(cacheKey);

    const spec = INSTRUMENT_TUNINGS[instrument] || INSTRUMENT_TUNINGS.guitar;
    const q = getQualityObj(chord.quality);
    const chordPcs = new Set(q.intervals.map(iv => mod12(rootPc + iv)));
    chordPcs.add(bassPc);
    const requiredPcs = q.intervals.slice(0, 3).map(iv => mod12(rootPc + iv));

    const results = [];
    const nStrings = spec.strings.length;

    // Evaluar ventanas de trastes 0..9 (ancho 4 trastes)
    for (let baseFret = 0; baseFret <= 8; baseFret++) {
      const frets = new Array(nStrings).fill(-1);
      const usedPcs = new Set();

      for (let s = 0; s < nStrings; s++) {
        const openMidi = spec.strings[s];
        let bestFret = -1;
        let bestScore = -999;

        // Probar cuerda al aire si ventana empieza en 0
        const candidates = [];
        if (baseFret === 0) candidates.push(0);
        const minF = baseFret === 0 ? 1 : baseFret;
        const maxF = baseFret === 0 ? 4 : baseFret + 3;
        for (let f = minF; f <= maxF; f++) candidates.push(f);

        for (const f of candidates) {
          const pc = mod12(openMidi + f);
          if (!chordPcs.has(pc)) continue;
          let sc = 10;
          if (f === 0) sc += 4;
          if (s <= 1 && pc === bassPc) sc += 14;
          if (pc === rootPc) sc += 4;
          if (!usedPcs.has(pc)) sc += 8;
          sc -= (f - baseFret) * 0.6;
          if (sc > bestScore) {
            bestScore = sc;
            bestFret = f;
          }
        }
        frets[s] = bestFret;
        if (bestFret >= 0) usedPcs.add(mod12(openMidi + bestFret));
      }

      // En guitarra, silenciar cuerdas graves debajo del bajo real si no coinciden
      if (instrument === "guitar") {
        let foundBass = false;
        for (let s = 0; s < nStrings - 3; s++) {
          if (frets[s] < 0) continue;
          const pc = mod12(spec.strings[s] + frets[s]);
          if (!foundBass && pc === bassPc) {
            foundBass = true;
          } else if (!foundBass) {
            frets[s] = -1;
          }
        }
      }

      const activeFrets = frets.filter(f => f >= 0);
      if (activeFrets.length < (instrument === "guitar" ? 4 : 3)) continue;

      const soundingPcs = new Set(frets.map((f, s) => f >= 0 ? mod12(spec.strings[s] + f) : -1).filter(x => x >= 0));
      const coverage = requiredPcs.filter(pc => soundingPcs.has(pc)).length;
      if (coverage < Math.min(3, requiredPcs.length)) continue;

      const pressed = frets.filter(f => f > 0);
      const minPressed = pressed.length ? Math.min(...pressed) : 0;
      const maxPressed = pressed.length ? Math.max(...pressed) : 0;
      if (maxPressed - minPressed > 3) continue;

      const lowestStr = frets.findIndex(f => f >= 0);
      const lowestPc = mod12(spec.strings[lowestStr] + frets[lowestStr]);
      let rank = coverage * 20 + activeFrets.length * 4;
      if (lowestPc === bassPc) rank += 25;
      if (baseFret === 0) rank += 12;
      rank -= minPressed * 1.4;

      const sig = frets.join(",");
      if (!results.some(r => r.sig === sig)) {
        results.push({ frets, minFret: minPressed, maxFret: maxPressed, rank, sig });
      }
    }

    results.sort((a, b) => b.rank - a.rank);
    const finalList = results.slice(0, 4);
    voicingCache.set(cacheKey, finalList);
    return finalList;
  }

  function renderFretboardSVG(chord, instrument = "guitar", voicingIdx = 0) {
    const spec = INSTRUMENT_TUNINGS[instrument] || INSTRUMENT_TUNINGS.guitar;
    const voicings = computeFretboardVoicings(chord, instrument);
    const chosen = voicings[voicingIdx % Math.max(1, voicings.length)] || { frets: spec.strings.map(() => 0), minFret: 0, maxFret: 0 };
    const frets = chosen.frets;
    const nStrings = spec.strings.length;
    const rootPc = mod12(chord.root);

    const startFret = chosen.maxFret > 4 ? chosen.minFret : 1;
    const numFrets = 5;
    const padL = 36, padR = 20, padT = 34, padB = 26;
    const w = 220, h = 210;
    const gridW = w - padL - padR;
    const gridH = h - padT - padB;
    const strGap = gridW / (nStrings - 1);
    const fretGap = gridH / numFrets;

    let svg = `<svg class="fretboard-svg" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg">`;
    // Fondo
    svg += `<rect x="${padL}" y="${padT}" width="${gridW}" height="${gridH}" rx="4" fill="#0f172a" stroke="#334155"/>`;

    // Cejuela o número de traste
    if (startFret === 1) {
      svg += `<line x1="${padL - 1}" y1="${padT}" x2="${padL + gridW + 1}" y2="${padT}" stroke="#f8fafc" stroke-width="4.5" stroke-linecap="round"/>`;
    } else {
      svg += `<text x="${padL - 10}" y="${padT + fretGap * 0.62}" text-anchor="end" fill="#f59e0b" font-size="12" font-weight="800">${startFret}fr</text>`;
    }

    // Trastes horizontales
    for (let f = 1; f <= numFrets; f++) {
      const y = padT + f * fretGap;
      svg += `<line x1="${padL}" y1="${y}" x2="${padL + gridW}" y2="${y}" stroke="#475569" stroke-width="1.3"/>`;
    }

    // Cuerdas verticales + etiquetas abajo
    for (let s = 0; s < nStrings; s++) {
      const x = padL + s * strGap;
      svg += `<line x1="${x}" y1="${padT}" x2="${x}" y2="${padT + gridH}" stroke="#94a3b8" stroke-width="${instrument === "guitar" ? (2.1 - s * 0.22).toFixed(2) : 1.5}"/>`;
      svg += `<text x="${x}" y="${padT + gridH + 17}" text-anchor="middle" fill="#94a3b8" font-size="11" font-weight="700">${spec.labels[s]}</text>`;
    }

    // Detectar cejilla visual si >= 3 cuerdas comparten startFret > 1
    if (startFret > 1) {
      const barreStrings = frets.map((f, s) => f === startFret ? s : -1).filter(s => s >= 0);
      if (barreStrings.length >= 3) {
        const x1 = padL + Math.min(...barreStrings) * strGap;
        const x2 = padL + Math.max(...barreStrings) * strGap;
        const y = padT + fretGap * 0.5;
        svg += `<line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" stroke="#0284c7" stroke-width="14" stroke-linecap="round" opacity="0.55"/>`;
      }
    }

    // Puntos de dedos, X y O
    for (let s = 0; s < nStrings; s++) {
      const x = padL + s * strGap;
      const f = frets[s];
      if (f < 0) {
        svg += `<text x="${x}" y="${padT - 11}" text-anchor="middle" fill="#ef4444" font-size="13" font-weight="800">×</text>`;
      } else if (f === 0) {
        const isRoot = mod12(spec.strings[s]) === rootPc;
        svg += `<circle cx="${x}" cy="${padT - 14}" r="5.5" fill="none" stroke="${isRoot ? "#f59e0b" : "#38bdf8"}" stroke-width="2.2"/>`;
      } else {
        const rel = f - startFret + 1;
        if (rel >= 1 && rel <= numFrets) {
          const y = padT + (rel - 0.5) * fretGap;
          const pc = mod12(spec.strings[s] + f);
          const isRoot = pc === rootPc;
          svg += `<circle cx="${x}" cy="${y}" r="8.5" fill="${isRoot ? "#f59e0b" : "#38bdf8"}" stroke="#0f172a" stroke-width="1.5"/>`;
          svg += `<text x="${x}" y="${y + 3.2}" text-anchor="middle" fill="#0f172a" font-size="8.2" font-weight="800">${getNoteLabel(pc).slice(0, 2)}</text>`;
        }
      }
    }

    svg += `</svg>`;
    return { svg, count: voicings.length, frets };
  }

  // Detector de acordes en tiempo real (para Web MIDI y Piano)
  function detectChordFromMidiNotes(midiNotesArray) {
    if (!midiNotesArray || midiNotesArray.length < 3) return null;
    const sorted = [...midiNotesArray].sort((a, b) => a - b);
    const bassPc = mod12(sorted[0]);
    const pcs = [...new Set(sorted.map(n => mod12(n)))];
    if (pcs.length < 3) return null;

    let best = null;
    for (const root of pcs) {
      const ivSet = new Set(pcs.map(p => mod12(p - root)));
      for (const q of CHORD_QUALITIES) {
        const qSet = new Set(q.intervals.map(x => mod12(x)));
        let matches = 0;
        qSet.forEach(v => { if (ivSet.has(v)) matches++; });
        const extras = pcs.length - matches;
        const missing = qSet.size - matches;
        if (missing === 0 && extras === 0) {
          const score = 100 + (root === bassPc ? 15 : 0) - q.intervals.length;
          if (!best || score > best.score) {
            best = { root, quality: q.id, bass: root === bassPc ? null : bassPc, score };
          }
        }
      }
    }
    if (!best) return null;
    best.label = formatFullChordParts(best).fullText;
    return best;
  }

  // ============================================================
  // PARSER NOTACIÓN ABC → PIANO ROLL + CRÍTICO MUSICAL LOCAL
  // ============================================================
  const ABC_KEY_ACCIDENTALS = {
    // Mayor por pitch class (0..11) -> alteraciones por letra A..G
    0:  {},                                                      // C
    7:  { F: 1 },                                                // G
    2:  { F: 1, C: 1 },                                          // D
    9:  { F: 1, C: 1, G: 1 },                                    // A
    4:  { F: 1, C: 1, G: 1, D: 1 },                              // E
    11: { F: 1, C: 1, G: 1, D: 1, A: 1 },                        // B
    6:  { F: 1, C: 1, G: 1, D: 1, A: 1, E: 1 },                  // F#
    5:  { B: -1 },                                               // F
    10: { B: -1, E: -1 },                                        // Bb
    3:  { B: -1, E: -1, A: -1 },                                 // Eb
    8:  { B: -1, E: -1, A: -1, D: -1 },                          // Ab
    1:  { B: -1, E: -1, A: -1, D: -1, G: -1 }                    // Db
  };

  const ABC_LETTER_BASE_MIDI = { C: 60, D: 62, E: 64, F: 65, G: 67, A: 69, B: 71 };

  function getScalePitchClassesForKey(tonicPc, modeId) {
    const def = MODES[modeId] || MODES.major;
    const t = mod12(tonicPc || 0);
    return def.intervals.map(iv => mod12(t + iv));
  }

  function parseAbcDuration(durStr) {
    if (!durStr) return 1;
    const s = String(durStr).trim();
    if (!s) return 1;
    if (s === "/") return 0.5;
    if (s === "//") return 0.25;
    if (s.includes("/")) {
      const [numS, denS] = s.split("/");
      const num = numS ? parseFloat(numS) : 1;
      const den = denS ? parseFloat(denS) : 2;
      if (Number.isFinite(num) && Number.isFinite(den) && den > 0) return num / den;
      return 1;
    }
    const v = parseFloat(s);
    return Number.isFinite(v) && v > 0 ? v : 1;
  }

  // Convierte una línea melódica en notación ABC (L:1/8 por defecto) al formato Piano Roll [{step, midi, len, vel}]
  function parseAbcToMelody(abcText, totalEighths, keyRootPc = 0, isMinor = false) {
    if (!abcText || typeof abcText !== "string") return [];
    const maxSteps = Math.max(4, Math.round(totalEighths || 32));
    // Relativa mayor para armadura cuando es menor natural
    const majKeyPc = isMinor ? mod12((keyRootPc || 0) + 3) : mod12(keyRootPc || 0);
    const keySig = ABC_KEY_ACCIDENTALS[majKeyPc] || {};

    // Limpiar cabeceras ABC (X:, T:, M:, K:, L:) si el modelo las incluyó
    let unitScale = 1; // L:1/8 => 1 unidad = 1 corchea (1 step)
    const rawLines = abcText.split(/\r?\n/);
    const musicLines = [];
    for (const line of rawLines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("%")) continue;
      const lMatch = trimmed.match(/^L:\s*(\d+)\s*\/\s*(\d+)/i);
      if (lMatch) {
        const num = parseFloat(lMatch[1]);
        const den = parseFloat(lMatch[2]);
        if (num > 0 && den > 0) unitScale = (num / den) / (1 / 8);
        continue;
      }
      if (/^[A-Za-z]:/.test(trimmed)) continue;
      musicLines.push(trimmed);
    }

    // Quitar símbolos de acordes entre comillas ("Cmaj7"), decoraciones (!f!, +trill+) y ligaduras de expresión ()
    let body = musicLines.join(" ")
      .replace(/"[^"]*"/g, " ")
      .replace(/![^!]*!/g, " ")
      .replace(/\+[^+]+\+/g, " ")
      .replace(/[()]/g, " ");

    const tokenRe = /(\|[:\]]?|[:\[]\||\[\d|z\d*(?:\/\d*)?|x\d*(?:\/\d*)?|(?:\^{1,2}|_{1,2}|=)?[A-Ga-g][,']*\d*(?:\/\d*)?-?)/g;
    const notes = [];
    let curStepFloat = 0;
    let barAccidentals = {};
    let tieToNext = false;

    let m;
    while ((m = tokenRe.exec(body)) !== null) {
      const tok = m[1];
      if (!tok) continue;
      if (tok.includes("|") || tok.startsWith("[")) {
        barAccidentals = {};
        continue;
      }

      // Silencio z / x
      if (tok[0] === "z" || tok[0] === "x") {
        const dur = parseAbcDuration(tok.slice(1)) * unitScale;
        curStepFloat += dur;
        tieToNext = false;
        if (curStepFloat >= maxSteps) break;
        continue;
      }

      const nm = tok.match(/^(\^{1,2}|_{1,2}|=)?([A-Ga-g])([,']*)(\d*(?:\/\d*)?)(-)?$/);
      if (!nm) continue;

      const accStr = nm[1] || "";
      const letter = nm[2];
      const octStr = nm[3] || "";
      const durStr = nm[4] || "";
      const hasTie = !!nm[5];

      const upper = letter.toUpperCase();
      let midi = ABC_LETTER_BASE_MIDI[upper];
      if (letter === letter.toLowerCase()) midi += 12; // c..b = octava 5 (72..83)
      for (let i = 0; i < octStr.length; i++) {
        if (octStr[i] === ",") midi -= 12;
        else if (octStr[i] === "'") midi += 12;
      }

      // Alteración explícita vs compás vs armadura
      const pitchKey = upper + octStr + (letter === letter.toLowerCase() ? "u" : "l");
      if (accStr) {
        let shift = 0;
        if (accStr === "^") shift = 1;
        else if (accStr === "^^") shift = 2;
        else if (accStr === "_") shift = -1;
        else if (accStr === "__") shift = -2;
        else if (accStr === "=") shift = 0;
        barAccidentals[pitchKey] = shift;
        midi += shift;
      } else if (pitchKey in barAccidentals) {
        midi += barAccidentals[pitchKey];
      } else if (upper in keySig) {
        midi += keySig[upper];
      }

      const durSteps = Math.max(0.5, parseAbcDuration(durStr) * unitScale);
      const step = Math.round(curStepFloat);
      const lenSteps = Math.max(1, Math.min(8, Math.round(durSteps)));

      if (step < maxSteps) {
        while (midi < 60) midi += 12;
        while (midi > 79) midi -= 12;

        if (tieToNext && notes.length && notes[notes.length - 1].midi === midi) {
          const prev = notes[notes.length - 1];
          prev.len = Math.min(8, Math.min(maxSteps - prev.step, prev.len + lenSteps));
        } else {
          // Acentuación métrica orgánica (tiempos fuertes más presentes, síncopas más suaves)
          const vel = (step % 8 === 0) ? 0.90 : (step % 4 === 0) ? 0.84 : (step % 2 === 0) ? 0.78 : 0.72;
          notes.push({
            step,
            midi,
            len: Math.min(lenSteps, maxSteps - step),
            vel
          });
        }
      }

      tieToNext = hasTie;
      curStepFloat += durSteps;
      if (curStepFloat >= maxSteps) break;
    }

    return notes;
  }

  // Crítico y post-procesador musical local: evita choques armónicos, saltos bruscos y solapes
  function refineMelodyMusically(melody, chords, scalePcs) {
    if (!Array.isArray(melody) || !melody.length) return [];
    const totalEighths = Math.max(4, (chords || []).reduce((a, c) => a + (c.duration || 4), 0) * 2);
    const scaleSet = new Set((scalePcs && scalePcs.length ? scalePcs : [0, 2, 4, 5, 7, 9, 11]).map(mod12));

    // Mapear cada corchea (step) al acorde activo en ese instante
    const chordAtStep = [];
    let acc = 0;
    (chords || []).forEach(c => {
      const steps = Math.max(1, (c.duration || 4) * 2);
      const qObj = typeof getQualityObj === "function" ? getQualityObj(c.quality) : { intervals: [0, 4, 7] };
      const chordPcs = new Set(qObj.intervals.map(iv => mod12((c.root || 0) + iv)));
      for (let s = 0; s < steps; s++) chordAtStep[acc + s] = chordPcs;
      acc += steps;
    });

    // 1. Ordenar y deduplicar por step
    const sorted = melody
      .filter(n => n && Number.isFinite(n.step) && Number.isFinite(n.midi) && n.step >= 0 && n.step < totalEighths)
      .map(n => ({
        step: Math.round(n.step),
        midi: Math.round(n.midi),
        len: Math.max(1, Math.min(8, Math.round(n.len || 2))),
        vel: Math.max(0.45, Math.min(0.98, Number(n.vel) || 0.82))
      }))
      .sort((a, b) => a.step - b.step);

    const dedup = [];
    for (const n of sorted) {
      if (dedup.length && dedup[dedup.length - 1].step === n.step) continue;
      dedup.push(n);
    }

    // 2. Pulir contornos melódicos y evitar disonancias accidentales en tiempos fuertes
    let prevMidi = null;
    for (let i = 0; i < dedup.length; i++) {
      const n = dedup[i];
      while (n.midi < 60) n.midi += 12;
      while (n.midi > 79) n.midi -= 12;

      // Suavizar saltos > octava dentro de la misma frase
      if (prevMidi !== null && Math.abs(n.midi - prevMidi) > 12) {
        if (n.midi > prevMidi && n.midi - 12 >= 60) n.midi -= 12;
        else if (n.midi < prevMidi && n.midi + 12 <= 79) n.midi += 12;
      }

      const pc = mod12(n.midi);
      const activeChordSet = chordAtStep[n.step] || scaleSet;
      const isStrongBeat = (n.step % 4 === 0);

      // Si cae en tiempo fuerte fuera de la escala y del acorde, ajustar ±1 semitono a nota guía/escala
      if (isStrongBeat && !activeChordSet.has(pc) && !scaleSet.has(pc)) {
        const upPc = mod12(n.midi + 1);
        const dnPc = mod12(n.midi - 1);
        if (activeChordSet.has(upPc) && n.midi + 1 <= 79) n.midi += 1;
        else if (activeChordSet.has(dnPc) && n.midi - 1 >= 60) n.midi -= 1;
        else if (scaleSet.has(upPc) && n.midi + 1 <= 79) n.midi += 1;
        else if (scaleSet.has(dnPc) && n.midi - 1 >= 60) n.midi -= 1;
      } else if (!isStrongBeat && !activeChordSet.has(pc) && !scaleSet.has(pc)) {
        // En tiempo débil solo corregir si además no es nota de paso hacia la siguiente
        const nextN = dedup[i + 1];
        const isPassing = nextN && Math.abs(nextN.midi - n.midi) <= 2 && prevMidi !== null && Math.abs(n.midi - prevMidi) <= 2;
        if (!isPassing) {
          const upPc = mod12(n.midi + 1);
          const dnPc = mod12(n.midi - 1);
          if (scaleSet.has(upPc) && n.midi + 1 <= 79) n.midi += 1;
          else if (scaleSet.has(dnPc) && n.midi - 1 >= 60) n.midi -= 1;
        }
      }

      // 3. Evitar solape con la siguiente nota
      if (i < dedup.length - 1) {
        const maxLen = Math.max(1, dedup[i + 1].step - n.step);
        n.len = Math.min(n.len, maxLen);
      }
      n.len = Math.min(n.len, totalEighths - n.step);
      prevMidi = n.midi;
    }

    return dedup;
  }

  window.StudioTheory = {
    MODES,
    getActiveTonicRoot,
    getActiveModeDef,
    getActiveScalePitchClasses,
    getScalePitchClassesForKey,
    getModeScaleNames,
    getModeDiatonicChords,
    formatFullChordParts,
    getEffectiveBassPitchClass,
    getVoicedChord,
    getChordTension,
    getHarmonyMidiNote,
    reharmonizeMelody,
    getChordSuggestions,
    renderFretboardSVG,
    detectChordFromMidiNotes,
    parseAbcToMelody,
    refineMelodyMusically
  };
})();

