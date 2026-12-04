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
    if (!state.mode || (state.mode === "major" && !state.isMinorCenter) || (state.mode === "minor" && state.isMinorCenter)) {
      const majScale = getActiveScale(state.selectedIndex);
      if (state.isMinorCenter) {
        return [...majScale.slice(5), ...majScale.slice(0, 5)];
      }
      return majScale;
    }
    return getActiveScalePitchClasses().map(pc => getNoteLabel(pc));
  }

  function getModeDiatonicChords(customTonic = null, customMode = null) {
    if (customTonic === null && (!state.mode || (state.mode === "major" && !state.isMinorCenter) || (state.mode === "minor" && state.isMinorCenter))) {
      return getDiatonicChords();
    }
    const tonic = customTonic !== null ? mod12(customTonic) : getActiveTonicRoot();
    const def = (customMode && MODES[customMode]) ? MODES[customMode] : getActiveModeDef();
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
    // Registro natural de bajo eléctrico (E1..D#2 / C2..B2 sin saltos bruscos de 11 semitonos)
    const bassMidi = 36 + bassPc; // C2 (36) .. B2 (47)
    const useOpen = openVoicing !== null ? !!openVoicing : !!(typeof state !== "undefined" && state.openVoicing);

    // En acordes extendidos (>=5 notas: maj9, m9, 9, 11, 13, 7b9), omitir la 5ª justa (7)
    // en la mano superior evita barro armónico y conserva raíz + 3ª + 7ª + tensiones (voicing de estudio)
    let voiceIntervals = q.intervals;
    if (voiceIntervals.length >= 5 && voiceIntervals.includes(7)) {
      voiceIntervals = voiceIntervals.filter(iv => iv !== 7);
    }

    let baseNotes = voiceIntervals.map(iv => 60 + rootPc + iv);
    const inv = (chord.inversion || 0) % baseNotes.length;
    for (let k = 0; k < inv; k++) {
      baseNotes[k] += 12;
    }
    baseNotes.sort((a, b) => a - b);

    // Centrar en registro cálido G3–E5 (sin chocar con el bajo ni chillar en agudo)
    while (baseNotes.reduce((a, b) => a + b, 0) / baseNotes.length > 70) {
      baseNotes = baseNotes.map(n => n - 12);
    }
    while (baseNotes.reduce((a, b) => a + b, 0) / baseNotes.length < 59) {
      baseNotes = baseNotes.map(n => n + 12);
    }
    while (baseNotes[0] < 52) {
      baseNotes = baseNotes.map(n => n + 12);
    }

    if (useVoiceLeading && Array.isArray(prevUpperNotes) && prevUpperNotes.length) {
      const prevAvg = prevUpperNotes.reduce((a, b) => a + b, 0) / prevUpperNotes.length;
      const candidates = [];
      for (let rot = 0; rot < voiceIntervals.length; rot++) {
        for (let octShift = -12; octShift <= 12; octShift += 12) {
          let cand = voiceIntervals.map((iv, i) => 60 + rootPc + iv + (i < rot ? 12 : 0) + octShift);
          cand.sort((a, b) => a - b);
          if (cand[0] < 54 || cand[cand.length - 1] > 80) continue;
          const avg = cand.reduce((a, b) => a + b, 0) / cand.length;
          let dist = Math.abs(avg - prevAvg) * 1.5;
          cand.forEach((n, idx) => {
            const p = prevUpperNotes[Math.min(idx, prevUpperNotes.length - 1)];
            dist += Math.abs(n - p);
          });
          // Preferir notas comunes inmóviles (conducción de voces real)
          const prevSet = new Set(prevUpperNotes);
          const commonCount = cand.filter(n => prevSet.has(n)).length;
          dist -= commonCount * 2.2;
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
      if (opened[0] < 53) opened[0] += 12;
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

  // Normaliza valores de 2ª voz (pasos diatónicos reales: 2=3ª arriba, -2=3ª abajo, -5=6ª abajo)
  function normalizeHarmonyInterval(rawVal) {
    const n = Number(rawVal);
    if (!Number.isFinite(n) || n === 0) return 0;
    if (n === 2 || n === -2 || n === -5) return n;
    // Compatibilidad con valores antiguos/erróneos de prompts previos (3->3ª arriba, -3->3ª abajo, 6/-6->6ª abajo)
    if (n === 3) return 2;
    if (n === -3) return -2;
    if (n === 6 || n === -6 || n === 5) return -5;
    return 0;
  }

  // Construye escala local de 7 notas adaptada al acorde activo (respeta dominantes secundarios e intercambio modal)
  function buildChordAdaptedScale(scalePcs, activeChord) {
    const base = (scalePcs && scalePcs.length ? scalePcs : [0, 2, 4, 5, 7, 9, 11]).map(mod12);
    if (!activeChord || typeof activeChord.root !== "number") return base;
    const q = typeof getQualityObj === "function" ? getQualityObj(activeChord.quality) : { intervals: [0, 4, 7] };
    const chordEntries = q.intervals.slice(0, 4).map(iv => ({ pc: mod12(activeChord.root + iv), iv: mod12(iv) }));
    const chordSet = new Set(chordEntries.map(e => e.pc));
    const result = [...base];
    const tonicPc = base[0] || 0;

    // Solo para notas del acorde ajenas a la escala base (ej. G# en E7, Ab en Fm, Bb en Bb):
    // elegir dirección de alteración según función armónica (bemoles reemplazan nota superior; sostenidos la inferior)
    chordEntries.forEach(({ pc, iv }) => {
      if (result.includes(pc)) return;
      const relTonic = mod12(pc - tonicPc);
      const preferFlat = iv === 3 || iv === 6 || iv === 10 || iv === 1 || (iv === 0 && (relTonic === 1 || relTonic === 3 || relTonic === 8 || relTonic === 10));
      const downIdx = result.findIndex(p => p === mod12(pc - 1) && !chordSet.has(p));
      const upIdx = result.findIndex(p => p === mod12(pc + 1) && !chordSet.has(p));
      if (preferFlat) {
        if (upIdx >= 0) result[upIdx] = pc;
        else if (downIdx >= 0) result[downIdx] = pc;
        else result.push(pc);
      } else {
        if (downIdx >= 0) result[downIdx] = pc;
        else if (upIdx >= 0) result[upIdx] = pc;
        else result.push(pc);
      }
    });
    return [...new Set(result)].sort((a, b) => a - b);
  }

  // 2ª voz armónica inteligente (diatónica + adaptada al acorde activo para evitar choques en préstamos/dominantes)
  function getHarmonyMidiNote(midiNote, intervalSteps, activeChord = null) {
    const steps = normalizeHarmonyInterval(intervalSteps);
    if (!steps) return null;
    const baseScale = getActiveScalePitchClasses();
    const localScale = buildChordAdaptedScale(baseScale, activeChord);
    if (!localScale.length) return midiNote + (steps > 0 ? 4 : -3);

    // Si la nota principal es nota del acorde activo, buscar primero la 3ª/6ª armónica más limpia
    const dir = steps > 0 ? 1 : -1;
    let remaining = Math.abs(steps);
    let m = midiNote;
    let guard = 0;
    while (remaining > 0 && guard < 36) {
      m += dir;
      guard++;
      if (localScale.includes(mod12(m))) remaining--;
    }

    // Evitar disonancia de 2ª menor/mayor, tritono o avoid note del acorde activo en 2ª voz
    const isConsonantWithLead = (cand) => {
      const d = Math.abs(cand - midiNote) % 12;
      return d >= 3 && d <= 9 && d !== 6;
    };
    const activeModeId = (typeof state !== "undefined" && state.mode) ? state.mode : "major";
    const harmMap = activeChord ? analyzeChordHarmonicMap(activeChord, new Set(localScale), activeModeId) : null;
    const isAvoidHarmony = (cand) => !!(harmMap && !harmMap.chordPcs.has(mod12(cand)) && harmMap.avoidPcs.has(mod12(cand)));

    if (!isConsonantWithLead(m) || isAvoidHarmony(m)) {
      let best = null;
      let bestScore = 1e9;
      for (let delta = -4; delta <= 4; delta++) {
        const cand = m + delta;
        if (cand < 48 || cand > 84 || cand === midiNote) continue;
        const pc = mod12(cand);
        if (!localScale.includes(pc) && !(harmMap && harmMap.chordPcs.has(pc))) continue;
        if (!isConsonantWithLead(cand)) continue;
        if (isAvoidHarmony(cand)) continue;
        const inChordBonus = (harmMap && harmMap.chordPcs.has(pc)) ? -1.8 : 0;
        const score = Math.abs(delta) + inChordBonus;
        if (score < bestScore) {
          bestScore = score;
          best = cand;
        }
      }
      if (best !== null) m = best;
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

  let fbSvgUid = 1;

  function renderFretboardSVG(chord, instrument = "guitar", voicingIdx = 0) {
    const spec = INSTRUMENT_TUNINGS[instrument] || INSTRUMENT_TUNINGS.guitar;
    const voicings = computeFretboardVoicings(chord, instrument);
    const chosen = voicings[voicingIdx % Math.max(1, voicings.length)] || { frets: spec.strings.map(() => 0), minFret: 0, maxFret: 0 };
    const frets = chosen.frets;
    const nStrings = spec.strings.length;
    const rootPc = mod12(chord.root);

    const startFret = chosen.maxFret > 4 ? chosen.minFret : 1;
    const numFrets = 5;
    const padL = 38, padR = 20, padT = 36, padB = 28;
    const w = 236, h = 218;
    const gridW = w - padL - padR;
    const gridH = h - padT - padB;
    const strGap = gridW / (nStrings - 1);
    const fretGap = gridH / numFrets;
    const uid = fbSvgUid++;
    const isLight = typeof document !== "undefined" && document.body && document.body.classList.contains("theme-light");

    let svg = `<svg class="fretboard-svg" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg">`;
    svg += `<defs>
      <linearGradient id="fbWood_${uid}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${isLight ? "rgba(226,232,240,0.85)" : "rgba(148,163,184,0.16)"}"/>
        <stop offset="100%" stop-color="${isLight ? "rgba(203,213,225,0.72)" : "rgba(30,41,59,0.22)"}"/>
      </linearGradient>
      <linearGradient id="fbDotAcc_${uid}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#38e8ff"/>
        <stop offset="55%" stop-color="#0284c7"/>
        <stop offset="100%" stop-color="#4f46e5"/>
      </linearGradient>
      <linearGradient id="fbDotRoot_${uid}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#fde68a"/>
        <stop offset="55%" stop-color="#f59e0b"/>
        <stop offset="100%" stop-color="#b45309"/>
      </linearGradient>
      <linearGradient id="fbBarre_${uid}" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="rgba(56,232,255,0.78)"/>
        <stop offset="50%" stop-color="rgba(59,130,246,0.84)"/>
        <stop offset="100%" stop-color="rgba(167,139,250,0.78)"/>
      </linearGradient>
    </defs>`;

    // Diapasón translúcido Liquid Glass (sin fondo negro sólido)
    svg += `<rect x="${padL}" y="${padT}" width="${gridW}" height="${gridH}" rx="8" fill="url(#fbWood_${uid})" stroke="${isLight ? "rgba(15,23,42,0.16)" : "rgba(255,255,255,0.18)"}" stroke-width="1.2"/>`;

    // Marcadores de traste sutiles (inlays)
    [3, 5, 7, 9, 12].forEach(mFret => {
      const rel = mFret - startFret + 1;
      if (rel >= 1 && rel <= numFrets) {
        const iy = padT + (rel - 0.5) * fretGap;
        const ix = padL + gridW * 0.5;
        if (mFret === 12) {
          svg += `<circle cx="${ix - strGap * 0.6}" cy="${iy}" r="3.4" fill="${isLight ? "rgba(15,23,42,0.10)" : "rgba(255,255,255,0.12)"}"/>`;
          svg += `<circle cx="${ix + strGap * 0.6}" cy="${iy}" r="3.4" fill="${isLight ? "rgba(15,23,42,0.10)" : "rgba(255,255,255,0.12)"}"/>`;
        } else {
          svg += `<circle cx="${ix}" cy="${iy}" r="3.6" fill="${isLight ? "rgba(15,23,42,0.10)" : "rgba(255,255,255,0.12)"}"/>`;
        }
      }
    });

    // Cejuela metálica o indicador de traste inicial
    if (startFret === 1) {
      svg += `<rect x="${padL - 2}" y="${padT - 2.5}" width="${gridW + 4}" height="5.5" rx="2.5" fill="${isLight ? "#334155" : "#e2e8f0"}"/>`;
    } else {
      svg += `<rect x="${padL - 33}" y="${padT + fretGap * 0.5 - 9}" width="27" height="18" rx="9" fill="rgba(245,158,11,0.18)" stroke="rgba(251,191,36,0.45)" stroke-width="1"/>`;
      svg += `<text x="${padL - 19.5}" y="${padT + fretGap * 0.5 + 3.6}" text-anchor="middle" fill="${isLight ? "#b45309" : "#fbbf24"}" font-size="10.2" font-weight="800">${startFret}fr</text>`;
    }

    // Trastes horizontales satinados
    for (let f = 1; f <= numFrets; f++) {
      const y = padT + f * fretGap;
      svg += `<line x1="${padL + 1}" y1="${y}" x2="${padL + gridW - 1}" y2="${y}" stroke="${isLight ? "rgba(51,65,85,0.32)" : "rgba(203,213,225,0.28)"}" stroke-width="1.35"/>`;
    }

    // Cuerdas verticales + etiquetas abajo
    for (let s = 0; s < nStrings; s++) {
      const x = padL + s * strGap;
      svg += `<line x1="${x}" y1="${padT}" x2="${x}" y2="${padT + gridH}" stroke="${isLight ? "rgba(30,41,59,0.56)" : "rgba(226,232,240,0.58)"}" stroke-width="${instrument === "guitar" ? (2.1 - s * 0.22).toFixed(2) : 1.55}"/>`;
      svg += `<text x="${x}" y="${padT + gridH + 18}" text-anchor="middle" fill="${isLight ? "#475569" : "#94a3b8"}" font-size="11" font-weight="700">${spec.labels[s]}</text>`;
    }

    // Cejilla visual si >= 3 cuerdas comparten startFret > 1
    if (startFret > 1) {
      const barreStrings = frets.map((f, s) => f === startFret ? s : -1).filter(s => s >= 0);
      if (barreStrings.length >= 3) {
        const x1 = padL + Math.min(...barreStrings) * strGap - 7;
        const x2 = padL + Math.max(...barreStrings) * strGap + 7;
        const y = padT + fretGap * 0.5;
        svg += `<rect x="${x1}" y="${y - 8}" width="${x2 - x1}" height="16" rx="8" fill="url(#fbBarre_${uid})" stroke="rgba(255,255,255,0.45)" stroke-width="1"/>`;
      }
    }

    // Puntos de dedos estilo gema Liquid Glass, X y O
    for (let s = 0; s < nStrings; s++) {
      const x = padL + s * strGap;
      const f = frets[s];
      if (f < 0) {
        svg += `<text x="${x}" y="${padT - 11}" text-anchor="middle" fill="#fb7185" font-size="13" font-weight="800">×</text>`;
      } else if (f === 0) {
        const isRoot = mod12(spec.strings[s]) === rootPc;
        svg += `<circle cx="${x}" cy="${padT - 15}" r="5.5" fill="none" stroke="${isRoot ? "#fbbf24" : "#38e8ff"}" stroke-width="2.1"/>`;
      } else {
        const rel = f - startFret + 1;
        if (rel >= 1 && rel <= numFrets) {
          const y = padT + (rel - 0.5) * fretGap;
          const pc = mod12(spec.strings[s] + f);
          const isRoot = pc === rootPc;
          svg += `<circle cx="${x}" cy="${y}" r="9.2" fill="url(#${isRoot ? "fbDotRoot" : "fbDotAcc"}_${uid})" stroke="${isRoot ? "rgba(255,255,255,0.72)" : "rgba(255,255,255,0.58)"}" stroke-width="1.35"/>`;
          svg += `<text x="${x}" y="${y + 3.2}" text-anchor="middle" fill="${isRoot ? "#0f172a" : "#ffffff"}" font-size="8.2" font-weight="800">${getNoteLabel(pc).slice(0, 2)}</text>`;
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
  // PARSER NOTACIÓN ABC → PIANO ROLL + VALIDADOR ARMÓNICO + CRÍTICO MELÓDICO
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

  const MODE_PARENT_MAJOR_SHIFT = {
    major: 0,
    minor: 3,
    dorian: -2,
    phrygian: -4,
    lydian: -5,
    mixolydian: -7,
    harmonicMinor: 3,
    pentatonicMaj: 0,
    pentatonicMin: 3
  };

  const MINOR_CENTER_MODES = new Set(["minor", "dorian", "phrygian", "harmonicMinor", "pentatonicMin"]);
  const ABC_LETTER_BASE_MIDI = { C: 60, D: 62, E: 64, F: 65, G: 67, A: 69, B: 71 };
  const PC_TO_ABC_SHARP = ["C", "^C", "D", "^D", "E", "F", "^F", "G", "^G", "A", "^A", "B"];
  const PC_TO_ABC_FLAT  = ["C", "_D", "D", "_E", "E", "F", "_G", "G", "_A", "A", "_B", "B"];
  const FLAT_MAJOR_PCS  = new Set([5, 10, 3, 8, 1]); // F, Bb, Eb, Ab, Db

  const METER_EIGHTHS_MAP = {
    "4/4": { eighthsPerBar: 8, strongInBar: [0, 4] },
    "2/4": { eighthsPerBar: 4, strongInBar: [0] },
    "2/2": { eighthsPerBar: 8, strongInBar: [0, 4] },
    "3/4": { eighthsPerBar: 6, strongInBar: [0] },
    "3/8": { eighthsPerBar: 3, strongInBar: [0] },
    "5/4": { eighthsPerBar: 10, strongInBar: [0, 6] },
    "6/8": { eighthsPerBar: 6, strongInBar: [0, 3] },
    "7/8": { eighthsPerBar: 7, strongInBar: [0, 2, 4] }
  };

  function getMeterEighthsInfo(timeSig) {
    return METER_EIGHTHS_MAP[timeSig] || METER_EIGHTHS_MAP["4/4"];
  }

  function getScalePitchClassesForKey(tonicPc, modeId) {
    const def = MODES[modeId] || MODES.major;
    const t = mod12(tonicPc || 0);
    return def.intervals.map(iv => mod12(t + iv));
  }

  function getModeKeySignature(tonicPc, modeId, isMinorFallback = false) {
    const effMode = modeId || (isMinorFallback ? "minor" : "major");
    const shift = (effMode in MODE_PARENT_MAJOR_SHIFT) ? MODE_PARENT_MAJOR_SHIFT[effMode] : (isMinorFallback ? 3 : 0);
    const parentMajPc = mod12((tonicPc || 0) + shift);
    return ABC_KEY_ACCIDENTALS[parentMajPc] || {};
  }

  function prefersFlatsForKey(tonicPc, modeId) {
    const effMode = modeId || "major";
    const shift = (effMode in MODE_PARENT_MAJOR_SHIFT) ? MODE_PARENT_MAJOR_SHIFT[effMode] : 0;
    const parentMajPc = mod12((tonicPc || 0) + shift);
    return FLAT_MAJOR_PCS.has(parentMajPc);
  }

  function pcToAbcName(pc, useFlats = false) {
    const p = mod12(pc);
    return useFlats ? PC_TO_ABC_FLAT[p] : PC_TO_ABC_SHARP[p];
  }

  function parseAbcKeyHeader(kVal) {
    const s = String(kVal || "").trim();
    if (!s || /^none$/i.test(s) || /^c(\s*(maj|major|ion))?$/i.test(s)) return {};
    const m = s.match(/^([A-Ga-g])([#b♯♭])?\s*(.*)$/);
    if (!m) return null;
    const baseMap = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
    let pc = baseMap[m[1].toUpperCase()];
    if (m[2] === "#" || m[2] === "♯") pc = mod12(pc + 1);
    else if (m[2] === "b" || m[2] === "♭") pc = mod12(pc - 1);
    const tail = (m[3] || "").trim().toLowerCase();
    let modeId = "major";
    if (/^dor/.test(tail)) modeId = "dorian";
    else if (/^phr/.test(tail)) modeId = "phrygian";
    else if (/^lyd/.test(tail)) modeId = "lydian";
    else if (/^mix/.test(tail)) modeId = "mixolydian";
    else if (/^(m$|min|aeo)/.test(tail)) modeId = "minor";
    return getModeKeySignature(pc, modeId);
  }

  // Analiza notas del acorde, notas guía (3ª/7ª), tensiones seguras y notas a evitar (avoid notes)
  function analyzeChordHarmonicMap(chord, scaleSet, modeId = "major") {
    const root = mod12((chord && chord.root) || 0);
    const qual = (chord && chord.quality) || "maj";
    const qObj = typeof getQualityObj === "function" ? getQualityObj(qual) : { intervals: [0, 4, 7] };
    const chordArr = qObj.intervals.map(iv => mod12(root + iv));
    const chordPcs = new Set(chordArr);

    // Notas guía: 3ª (o sus2/sus4) + 7ª (si existe), más raíz y 5ª
    const guidePcs = new Set();
    if (chordArr.length >= 2) guidePcs.add(chordArr[1]); // 3ª / sus
    if (chordArr.length >= 4) guidePcs.add(chordArr[3]); // 7ª / 6ª / add9
    guidePcs.add(chordArr[0]);
    if (chordArr.length >= 3) guidePcs.add(chordArr[2]);

    const isDom = /^(7|9|11|13|7b9)$/.test(qual);
    const isMin = /^(min|m7|m6|m9|m11|mMaj7|dim|dim7|m7b5)$/.test(qual);
    const avoidPcs = new Set();

    // Toda nota a 1 semitono POR ENCIMA de una nota estructural del acorde (b9 clash) es avoid note
    // Y si una nota estructural es alteración ajena a la escala (dominante secundario / préstamo, ej. G# en E7, F# en D7),
    // también marcar la nota natural 1 semitono por DEBAJO (falsa relación G vs G#, F vs F#, C vs C#)
    chordArr.slice(0, 4).forEach((cp, idx) => {
      const above = mod12(cp + 1);
      if (!chordPcs.has(above)) {
        const allowPhryg = idx === 0 && modeId === "phrygian";
        const allowAltB13 = idx === 2 && qual === "7b9";
        if (!allowPhryg && !allowAltB13) avoidPcs.add(above);
      }
      if (scaleSet && !scaleSet.has(cp)) {
        const below = mod12(cp - 1);
        if (!chordPcs.has(below)) avoidPcs.add(below);
      }
    });

    // Evitar falsa relación 3ª mayor vs 3ª menor contra el acorde activo
    const maj3 = mod12(root + 4);
    const min3 = mod12(root + 3);
    if (chordPcs.has(maj3) && !chordPcs.has(min3) && qual !== "7b9") {
      avoidPcs.add(min3);
    } else if (chordPcs.has(min3) && !chordPcs.has(maj3)) {
      avoidPcs.add(maj3);
    }

    // En acordes mayores/dominantes con 3ª mayor, la 4ª justa (root+5) es el avoid note clásico
    if (!isMin && qual !== "sus4" && qual !== "11" && chordPcs.has(maj3)) {
      avoidPcs.add(mod12(root + 5));
    }

    const safeTensionPcs = new Set();
    if (scaleSet) {
      scaleSet.forEach(pc => {
        if (!chordPcs.has(pc) && !avoidPcs.has(pc)) safeTensionPcs.add(pc);
      });
    }
    return { root, quality: qual, chordPcs, guidePcs, avoidPcs, safeTensionPcs };
  }

  // Centra una frase completa en registro vocal/instrumental SIN quebrar saltos por octavación individual
  function centerPhraseOctave(notes, minMidi = 57, maxMidi = 81, idealCenter = 69) {
    if (!notes || !notes.length) return notes;
    const rawMidis = notes.map(n => n.midi);
    let bestShift = 0;
    let bestScore = -1e9;
    for (const shift of [-24, -12, 0, 12, 24]) {
      let inRange = 0;
      let sum = 0;
      for (const m of rawMidis) {
        const ms = m + shift;
        if (ms >= minMidi && ms <= maxMidi) inRange++;
        sum += ms;
      }
      const avg = sum / rawMidis.length;
      const score = inRange * 20 - Math.abs(avg - idealCenter);
      if (score > bestScore) {
        bestScore = score;
        bestShift = shift;
      }
    }
    if (bestShift !== 0) {
      notes.forEach(n => { n.midi += bestShift; });
    }
    // Solo plegar outliers extremos que sigan fuera de rango
    notes.forEach(n => {
      while (n.midi < minMidi) n.midi += 12;
      while (n.midi > maxMidi) n.midi -= 12;
    });
    return notes;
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

  function parseAbcSinglePass(bodyClean, maxSteps, keySig, unitScale, options = {}) {
    const timeSig = options.timeSignature || "4/4";
    const meter = getMeterEighthsInfo(timeSig);
    const eighthsPerBar = meter.eighthsPerBar;
    const chords = Array.isArray(options.chords) ? options.chords : null;

    // Alinear por barras `|` cuando el número de compases coincide con la sección
    // (evita que 1 corchea de más o menos en el compás 1 desfase el resto de la sección)
    const rawSegments = bodyClean
      .replace(/:\|\|:|:\||\|:|\|\||\|\]|\[\||\[\d+/g, "|")
      .split("|")
      .map(s => s.trim())
      .filter(Boolean);

    let segmentBounds = null;
    const expectedBars = Math.round(maxSteps / eighthsPerBar);
    if (rawSegments.length > 1 && rawSegments.length === expectedBars && Math.abs(expectedBars * eighthsPerBar - maxSteps) < 0.01) {
      segmentBounds = rawSegments.map((_, b) => ({ start: b * eighthsPerBar, end: (b + 1) * eighthsPerBar }));
    } else if (chords && chords.length > 1 && rawSegments.length === chords.length) {
      let acc = 0;
      segmentBounds = chords.map(c => {
        const len = Math.max(2, (c.duration || 4) * 2);
        const bound = { start: acc, end: Math.min(maxSteps, acc + len) };
        acc += len;
        return bound;
      });
    }

    const segmentsToParse = segmentBounds ? rawSegments : [bodyClean];
    const tokenRe = /(\(\d+|[<>]|\[[^\]]+\]\d*(?:\/\d*)?|z\d*(?:\/\d*)?|x\d*(?:\/\d*)?|(?:\^{1,2}|_{1,2}|=)?[A-Ga-g][,']*\d*(?:\/\d*)?-?)/g;
    const notes = [];
    let curStepFloat = 0;
    let tieToNext = false;

    for (let segIdx = 0; segIdx < segmentsToParse.length; segIdx++) {
      const segText = segmentsToParse[segIdx];
      const segEnd = segmentBounds ? segmentBounds[segIdx].end : maxSteps;
      if (segmentBounds) {
        curStepFloat = segmentBounds[segIdx].start;
      }
      let barAccidentals = {};
      let tupletRem = 0;
      let tupletMult = 1;
      let nextBrokenScale = 1;

      tokenRe.lastIndex = 0;
      let m;
      while ((m = tokenRe.exec(segText)) !== null) {
        const tok = m[1];
        if (!tok) continue;

        // Tresillos / Grupetos rítmicos (3, (2, (4...
        if (tok[0] === "(") {
          const nTup = parseInt(tok.slice(1), 10);
          if (nTup === 3) { tupletRem = 3; tupletMult = 2 / 3; }
          else if (nTup === 2) { tupletRem = 2; tupletMult = 1.5; }
          else if (nTup === 4) { tupletRem = 4; tupletMult = 0.75; }
          else if (nTup === 6) { tupletRem = 6; tupletMult = 2 / 3; }
          continue;
        }

        // Ritmo punteado A>B / A<B
        if (tok === ">" || tok === "<") {
          if (notes.length) {
            const prev = notes[notes.length - 1];
            const prevDelta = tok === ">" ? Math.max(0.5, prev._rawDur * 0.5) : -Math.max(0.25, prev._rawDur * 0.5);
            prev._rawDur = Math.max(0.5, prev._rawDur + prevDelta);
            prev.len = Math.max(1, Math.min(8, Math.round(prev._rawDur)));
            curStepFloat += prevDelta;
          }
          nextBrokenScale = tok === ">" ? 0.5 : 1.5;
          continue;
        }

        // Silencio z / x
        if (tok[0] === "z" || tok[0] === "x") {
          let dur = parseAbcDuration(tok.slice(1)) * unitScale * nextBrokenScale;
          nextBrokenScale = 1;
          if (tupletRem > 0) { dur *= tupletMult; tupletRem--; }
          curStepFloat += dur;
          tieToNext = false;
          if (curStepFloat >= segEnd - 0.01) break;
          continue;
        }

        // Acorde ABC [CEG]2 -> tomar la voz melódica superior con su duración real
        let noteTok = tok;
        let outerDurStr = "";
        if (tok[0] === "[") {
          const closeIdx = tok.indexOf("]");
          if (closeIdx < 0) continue;
          const inside = tok.slice(1, closeIdx);
          outerDurStr = tok.slice(closeIdx + 1);
          const innerNotes = inside.match(/(?:\^{1,2}|_{1,2}|=)?[A-Ga-g][,']*\d*(?:\/\d*)?/g);
          if (!innerNotes || !innerNotes.length) continue;
          noteTok = innerNotes[innerNotes.length - 1];
        }

        const nm = noteTok.match(/^(\^{1,2}|_{1,2}|=)?([A-Ga-g])([,']*)(\d*(?:\/\d*)?)(-)?$/);
        if (!nm) continue;

        const accStr = nm[1] || "";
        const letter = nm[2];
        const octStr = nm[3] || "";
        const durStr = outerDurStr || nm[4] || "";
        const hasTie = !!nm[5];

        const upper = letter.toUpperCase();
        let midi = ABC_LETTER_BASE_MIDI[upper];
        if (letter === letter.toLowerCase()) midi += 12; // c..b = octava 5 (72..83)
        for (let i = 0; i < octStr.length; i++) {
          if (octStr[i] === ",") midi -= 12;
          else if (octStr[i] === "'") midi += 12;
        }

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

        let durSteps = Math.max(0.5, parseAbcDuration(durStr) * unitScale * nextBrokenScale);
        nextBrokenScale = 1;
        if (tupletRem > 0) { durSteps *= tupletMult; tupletRem--; }

        const step = Math.round(curStepFloat);
        const lenSteps = Math.max(1, Math.min(8, Math.round(durSteps)));

        if (step < segEnd && step < maxSteps) {
          if (tieToNext && notes.length && notes[notes.length - 1].midi === midi) {
            const prev = notes[notes.length - 1];
            prev.len = Math.min(8, Math.min(maxSteps - prev.step, prev.len + lenSteps));
            prev._rawDur = (prev._rawDur || prev.len) + durSteps;
          } else {
            const inBar = step % eighthsPerBar;
            const vel = inBar === 0 ? 0.90 : (meter.strongInBar.includes(inBar) ? 0.85 : (inBar % 2 === 0 ? 0.78 : 0.72));
            notes.push({
              step,
              midi,
              len: Math.min(lenSteps, maxSteps - step),
              vel,
              _rawDur: durSteps
            });
          }
        }

        tieToNext = hasTie;
        curStepFloat += durSteps;
        if (curStepFloat >= segEnd - 0.01) break;
      }
      if (curStepFloat >= maxSteps - 0.01 && !segmentBounds) break;
    }

    notes.forEach(n => { delete n._rawDur; });
    return notes;
  }

  function scoreParsedNotesAgainstHarmony(notes, scalePcs, chords, timeSig = "4/4") {
    if (!notes.length) return -999;
    const scaleSet = new Set((scalePcs && scalePcs.length ? scalePcs : [0, 2, 4, 5, 7, 9, 11]).map(mod12));
    const meter = getMeterEighthsInfo(timeSig);
    const chordMap = [];
    if (Array.isArray(chords) && chords.length) {
      let acc = 0;
      chords.forEach(c => {
        const steps = Math.max(1, (c.duration || 4) * 2);
        const q = typeof getQualityObj === "function" ? getQualityObj(c.quality) : { intervals: [0, 4, 7] };
        const set = new Set(q.intervals.map(iv => mod12((c.root || 0) + iv)));
        for (let s = 0; s < steps; s++) chordMap[acc + s] = set;
        acc += steps;
      });
    }
    let score = 0;
    for (const n of notes) {
      const pc = mod12(n.midi);
      const inBar = n.step % meter.eighthsPerBar;
      const isStrong = meter.strongInBar.includes(inBar);
      const cSet = chordMap[n.step];
      const inChord = cSet ? cSet.has(pc) : false;
      const inScale = scaleSet.has(pc);
      if (inChord) score += isStrong ? 3.5 : 2.2;
      else if (inScale) score += isStrong ? 1.0 : 1.5;
      else score -= isStrong ? 4.0 : 2.2;
    }
    return score;
  }

  // Convierte una línea melódica en notación ABC (L:1/8 por defecto) al formato Piano Roll [{step, midi, len, vel}]
  // Soporta concert-pitch explícito (^/_), armadura modal automática y cabecera K:, con auto-detección exacta
  function parseAbcToMelody(abcText, totalEighths, keyRootPc = 0, isMinor = false, options = {}) {
    if (!abcText || typeof abcText !== "string") return [];
    const maxSteps = Math.max(4, Math.round(totalEighths || 32));
    const modeId = options.mode || (isMinor ? "minor" : "major");
    const timeSig = options.timeSignature || (typeof state !== "undefined" && state.timeSignature) || "4/4";
    const scalePcs = options.scalePcs || getScalePitchClassesForKey(keyRootPc, modeId);

    // Extraer cabeceras ABC (L:, K:) si el modelo las incluyó
    let unitScale = 1; // L:1/8 => 1 unidad = 1 corchea (1 step)
    let explicitHeaderKeySig = null;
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
      const kMatch = trimmed.match(/^K:\s*(.+)$/i);
      if (kMatch) {
        const parsedK = parseAbcKeyHeader(kMatch[1]);
        if (parsedK) explicitHeaderKeySig = parsedK;
        continue;
      }
      if (/^[A-Za-z]:/.test(trimmed)) continue;
      musicLines.push(trimmed);
    }

    // Limpiar símbolos de acordes ("Cmaj7"), decoraciones (!f!, +trill+), notas de adorno {G} y ligaduras () sin borrar tresillos (3
    const bodyClean = musicLines.join(" ")
      .replace(/"[^"]*"/g, " ")
      .replace(/![^!]*!/g, " ")
      .replace(/\+[^+]+\+/g, " ")
      .replace(/\{[^}]*\}/g, "")
      .replace(/\((?!\d)/g, " ")
      .replace(/\)/g, " ");

    const parseOpts = { timeSignature: timeSig, chords: options.chords || null };
    let chosenNotes;

    if (explicitHeaderKeySig !== null) {
      chosenNotes = parseAbcSinglePass(bodyClean, maxSteps, explicitHeaderKeySig, unitScale, parseOpts);
    } else {
      const modeKeySig = getModeKeySignature(keyRootPc, modeId, isMinor);
      const explicitNotes = parseAbcSinglePass(bodyClean, maxSteps, {}, unitScale, parseOpts);
      if (!Object.keys(modeKeySig).length) {
        chosenNotes = explicitNotes;
      } else {
        const implicitNotes = parseAbcSinglePass(bodyClean, maxSteps, modeKeySig, unitScale, parseOpts);
        const scExplicit = scoreParsedNotesAgainstHarmony(explicitNotes, scalePcs, options.chords, timeSig);
        const scImplicit = scoreParsedNotesAgainstHarmony(implicitNotes, scalePcs, options.chords, timeSig);
        const hasWrittenAcc = /[\^_]/.test(bodyClean);
        // Preferir la interpretación con mayor afinidad armónica+escala (empate -> explícito si ya hay ^/_)
        chosenNotes = (scImplicit > scExplicit + (hasWrittenAcc ? 1.5 : 0.2)) ? implicitNotes : explicitNotes;
      }
    }

    const minMidi = typeof options.minMidi === "number" ? options.minMidi : 57;
    const maxMidi = typeof options.maxMidi === "number" ? options.maxMidi : 81;
    const idealCenter = typeof options.idealCenter === "number" ? options.idealCenter : 69;
    return centerPhraseOctave(chosenNotes, minMidi, maxMidi, idealCenter);
  }

  // Crítico y post-procesador musical de conservatorio:
  // - Respeta compás real (4/4, 3/4, 6/8, 5/4, 7/8...) y ataques de cambio de acorde
  // - Elimina avoid notes sin resolver (ej. 4ª sobre mayor/dom) conservando suspensiones 4→3 reales
  // - Permite cromatismos de paso/bordadura breves, limpia disonancias accidentales y choques al cruzar acorde
  // - Mantiene contorno cantable sin saltos artificiales por plegado de octava
  function refineMelodyMusically(melody, chords, scalePcs, options = {}) {
    if (!Array.isArray(melody) || !melody.length) return [];
    const totalEighths = Math.max(4, (chords || []).reduce((a, c) => a + (c.duration || 4), 0) * 2);
    const scaleSet = new Set((scalePcs && scalePcs.length ? scalePcs : [0, 2, 4, 5, 7, 9, 11]).map(mod12));
    const timeSig = options.timeSignature || (typeof state !== "undefined" && state.timeSignature) || "4/4";
    const modeId = options.mode || (typeof state !== "undefined" && state.mode) || "major";
    const meter = getMeterEighthsInfo(timeSig);
    const minMidi = typeof options.minMidi === "number" ? options.minMidi : 57;
    const maxMidi = typeof options.maxMidi === "number" ? options.maxMidi : 81;
    const titleLow = String(options.sectionTitle || "").toLowerCase();
    const idealCenter = typeof options.idealCenter === "number"
      ? options.idealCenter
      : (/coro|estrib|chorus|cl[ií]max|solo/.test(titleLow) ? 72 : (/verso|verse|intro|cierre|outro/.test(titleLow) ? 67 : 69));

    // Mapear cada corchea (step) al análisis armónico del acorde activo + fronteras de acorde
    const stepHarm = [];
    const chordStarts = new Set();
    const chordEndAtStep = [];
    let acc = 0;
    (chords || []).forEach(c => {
      const steps = Math.max(1, (c.duration || 4) * 2);
      chordStarts.add(acc);
      const hMap = analyzeChordHarmonicMap(c, scaleSet, modeId);
      for (let s = 0; s < steps; s++) {
        stepHarm[acc + s] = hMap;
        chordEndAtStep[acc + s] = acc + steps;
      }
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
    if (!dedup.length) return [];

    // 2. Centrar la frase entera primero (sin romper contornos)
    centerPhraseOctave(dedup, minMidi, maxMidi, idealCenter);

    const findNearestPitchInSet = (targetMidi, pcSet, prevMidi, maxSearch = 5) => {
      let best = null;
      let bestCost = 1e9;
      for (let d = -maxSearch; d <= maxSearch; d++) {
        const cand = targetMidi + d;
        if (cand < minMidi || cand > maxMidi) continue;
        if (!pcSet.has(mod12(cand))) continue;
        let cost = Math.abs(d) * 2.4;
        if (prevMidi !== null) {
          const leap = Math.abs(cand - prevMidi);
          cost += leap * 0.45;
          if (cand === prevMidi) cost += 0.8; // ligera preferencia a movimiento frente a repetir si hay otra igual de cerca
        }
        if (cost < bestCost) {
          bestCost = cost;
          best = cand;
        }
      }
      return best;
    };

    // 3. Pulir afinidad armónica, avoid notes, conducción melódica y duraciones
    let prevMidi = null;
    let prevEndStep = -99;

    for (let i = 0; i < dedup.length; i++) {
      const n = dedup[i];
      const nextN = dedup[i + 1] || null;
      const isLastNote = i === dedup.length - 1;
      const h = stepHarm[n.step] || { chordPcs: scaleSet, guidePcs: scaleSet, avoidPcs: new Set(), safeTensionPcs: new Set() };

      // Suavizar saltos extremos (>10 semitonos) dentro de una frase ligada sin silencio
      const gapFromPrev = n.step - prevEndStep;
      if (prevMidi !== null && gapFromPrev <= 1 && Math.abs(n.midi - prevMidi) > 10) {
        if (n.midi > prevMidi && n.midi - 12 >= minMidi && Math.abs((n.midi - 12) - prevMidi) < Math.abs(n.midi - prevMidi)) {
          n.midi -= 12;
        } else if (n.midi < prevMidi && n.midi + 12 <= maxMidi && Math.abs((n.midi + 12) - prevMidi) < Math.abs(n.midi - prevMidi)) {
          n.midi += 12;
        }
      }

      const pc = mod12(n.midi);
      const inBar = n.step % meter.eighthsPerBar;
      const isStrongBeat = meter.strongInBar.includes(inBar) || chordStarts.has(n.step);
      const isLongNote = n.len >= 3;
      const inChord = h.chordPcs.has(pc);
      const inScale = scaleSet.has(pc);
      const isAvoid = h.avoidPcs.has(pc);
      const isSafeTension = h.safeTensionPcs.has(pc);

      // Detectar suspensión / apoyatura real (nota breve que resuelve por semitono/tono hacia abajo a nota del acorde)
      const resolvesToChordDown = nextN &&
        (nextN.step - n.step) <= 2 &&
        (n.midi - nextN.midi === 1 || n.midi - nextN.midi === 2) &&
        (stepHarm[nextN.step] || h).chordPcs.has(mod12(nextN.midi));

      // Detectar nota cromática de paso o bordadura breve (<=2 corcheas, a ±1 semitono de la siguiente nota estable)
      const isChromaticApproach = nextN &&
        n.len <= 2 &&
        (nextN.step - n.step) <= 2 &&
        Math.abs(nextN.midi - n.midi) === 1 &&
        ((stepHarm[nextN.step] || h).chordPcs.has(mod12(nextN.midi)) || scaleSet.has(mod12(nextN.midi)));

      if (isLastNote) {
        // La nota final de la sección debe reposar en una nota real del acorde (nunca quedar colgada en avoid note)
        if (!inChord) {
          const snapped = findNearestPitchInSet(n.midi, h.chordPcs, prevMidi, 5);
          if (snapped !== null) n.midi = snapped;
        }
      } else if (isStrongBeat || isLongNote) {
        if (!inChord && !isSafeTension) {
          // Avoid note o nota ajena en tiempo fuerte / nota larga
          if (!(isAvoid && n.len <= 2 && resolvesToChordDown)) {
            const preferred = findNearestPitchInSet(n.midi, h.chordPcs, prevMidi, 4)
              ?? findNearestPitchInSet(n.midi, h.safeTensionPcs, prevMidi, 3)
              ?? findNearestPitchInSet(n.midi, scaleSet, prevMidi, 3);
            if (preferred !== null) n.midi = preferred;
          }
        }
      } else {
        // Tiempo débil: permitir notas del acorde, tensiones seguras y pasos/bordaduras breves que resuelvan
        const clashesAlteredChordTone = isAvoid && (
          (!scaleSet.has(mod12(pc + 1)) && h.chordPcs.has(mod12(pc + 1))) ||
          (!scaleSet.has(mod12(pc - 1)) && h.chordPcs.has(mod12(pc - 1)))
        );
        const badWeakAvoid = isAvoid && (clashesAlteredChordTone || (n.len >= 2 && !resolvesToChordDown));
        if ((!inChord && !inScale && !isChromaticApproach) || badWeakAvoid) {
          const safePool = new Set([...h.chordPcs, ...h.safeTensionPcs]);
          const snapped = findNearestPitchInSet(n.midi, safePool.size ? safePool : h.chordPcs, prevMidi, 3);
          if (snapped !== null) n.midi = snapped;
        }
      }

      // 4. Evitar solape con la siguiente nota y recortar colas disonantes al cruzar cambio de acorde
      let maxLen = totalEighths - n.step;
      if (nextN) maxLen = Math.min(maxLen, Math.max(1, nextN.step - n.step));
      n.len = Math.max(1, Math.min(n.len, maxLen));

      const curChordEnd = chordEndAtStep[n.step] || totalEighths;
      if (n.step + n.len > curChordEnd && curChordEnd < totalEighths) {
        const nextHarm = stepHarm[curChordEnd];
        const curPc = mod12(n.midi);
        const clashesIncoming = nextHarm && (nextHarm.avoidPcs.has(curPc) || (!nextHarm.chordPcs.has(curPc) && !nextHarm.safeTensionPcs.has(curPc)));
        if (clashesIncoming) {
          n.len = Math.max(1, curChordEnd - n.step);
        }
      }

      prevMidi = n.midi;
      prevEndStep = n.step + n.len;
    }

    return dedup;
  }

  // Reconcilia tonalidad/modo reales con los acordes de la canción (evita errores de keyIndex en Círculo de Quintas)
  function reconcileKeyAndMode(rawData, normalizedSections) {
    const mode = (rawData && MODES[rawData.mode]) ? rawData.mode : (rawData && rawData.isMinorCenter ? "minor" : "major");
    const isMinorByMode = MINOR_CENTER_MODES.has(mode);

    const findCircleIdx = (tonicPc, isMin) => {
      if (typeof CIRCLE_DATA === "undefined") return 0;
      const idx = CIRCLE_DATA.findIndex(d => (isMin ? d.minRoot : d.root) === mod12(tonicPc));
      return idx >= 0 ? idx : 0;
    };

    // 1. Si la IA entregó `tonic` o `key` explícito, calcular (keyIndex, isMinorCenter) determinísticamente
    const parseTonicStr = (str) => {
      if (typeof str !== "string" || !str.trim()) return null;
      const cleaned = str.trim().replace(/\s*(minor|menor|major|mayor|dorian|d[oó]rico|phrygian|frigio|lydian|lidio|mixolydian|mixolidio|harmonic\s*minor|m)$/i, "").trim();
      const map = {
        c: 0, do: 0, "c#": 1, "do#": 1, db: 1, reb: 1, "c♯": 1, "d♭": 1,
        d: 2, re: 2, "d#": 3, "re#": 3, eb: 3, mib: 3, "d♯": 3, "e♭": 3,
        e: 4, mi: 4, f: 5, fa: 5, "f#": 6, "fa#": 6, gb: 6, solb: 6, "f♯": 6, "g♭": 6,
        g: 7, sol: 7, "g#": 8, "sol#": 8, ab: 8, lab: 8, "g♯": 8, "a♭": 8,
        a: 9, la: 9, "a#": 10, "la#": 10, bb: 10, sib: 10, "a♯": 10, "b♭": 10,
        b: 11, si: 11
      };
      const k = cleaned.toLowerCase();
      return (k in map) ? map[k] : null;
    };

    let explicitTonicPc = null;
    if (typeof rawData?.tonic === "number" && Number.isFinite(rawData.tonic)) {
      explicitTonicPc = mod12(Math.round(rawData.tonic));
    } else if (typeof rawData?.tonic === "string") {
      explicitTonicPc = parseTonicStr(rawData.tonic);
    } else if (typeof rawData?.key === "string") {
      explicitTonicPc = parseTonicStr(rawData.key);
    }

    let keyIndex = typeof rawData?.keyIndex === "number" && Number.isFinite(rawData.keyIndex)
      ? mod12(Math.round(rawData.keyIndex))
      : (typeof state !== "undefined" ? state.selectedIndex : 0);
    let isMinorCenter = typeof rawData?.isMinorCenter === "boolean" ? rawData.isMinorCenter : isMinorByMode;

    // Alinear isMinorCenter con el modo elegido (ej. dorian/minor/harmonicMinor -> centro menor)
    if (rawData && MODES[rawData.mode]) {
      isMinorCenter = isMinorByMode;
    }

    if (explicitTonicPc !== null) {
      keyIndex = findCircleIdx(explicitTonicPc, isMinorCenter);
    }

    // 2. Verificar coherencia contra los acordes reales de la canción (corrige keyIndex equivocados tipo Cm=0 o Dm=2)
    const allChords = [];
    (normalizedSections || []).forEach(sec => {
      (sec.chords || []).forEach((c, idx) => allChords.push({ ...c, isFirst: idx === 0, isLast: idx === sec.chords.length - 1 }));
    });

    if (allChords.length >= 2 && typeof CIRCLE_DATA !== "undefined") {
      const scoreTonic = (tPc) => {
        const scSet = new Set(getScalePitchClassesForKey(tPc, mode));
        let sc = 0;
        allChords.forEach(c => {
          const qObj = typeof getQualityObj === "function" ? getQualityObj(c.quality) : { intervals: [0, 4, 7] };
          const pcs = qObj.intervals.slice(0, 3).map(iv => mod12(c.root + iv));
          const hits = pcs.filter(p => scSet.has(p)).length;
          sc += hits * 1.4 - (pcs.length - hits) * 1.8;
          if (mod12(c.root) === tPc) {
            const matchesModeQual = isMinorCenter
              ? /^(min|m7|m6|m9|sus)/.test(c.quality)
              : /^(maj|maj7|maj9|6|add9|sus|7|9|13)/.test(c.quality);
            sc += matchesModeQual ? (c.isFirst || c.isLast ? 4.5 : 2.2) : 0.4;
          }
          // Dominante V o V7 apuntando a esta tónica
          if (mod12(c.root) === mod12(tPc + 7) && /^(maj|7|9|13|7b9|sus4)$/.test(c.quality)) {
            sc += 1.6;
          }
        });
        return sc;
      };

      const curItem = CIRCLE_DATA[keyIndex] || CIRCLE_DATA[0];
      const curTonicPc = isMinorCenter ? curItem.minRoot : curItem.root;
      const curScore = scoreTonic(curTonicPc);

      let bestTonic = curTonicPc;
      let bestScore = curScore;
      for (let t = 0; t < 12; t++) {
        const s = scoreTonic(t);
        if (s > bestScore) {
          bestScore = s;
          bestTonic = t;
        }
      }

      // Solo reasignar si la armonía evidencia con claridad una tónica distinta (margen fuerte >= 5.5 pts)
      if (bestTonic !== curTonicPc && bestScore >= curScore + 5.5) {
        keyIndex = findCircleIdx(bestTonic, isMinorCenter);
      }
    }

    const finalItem = (typeof CIRCLE_DATA !== "undefined" && CIRCLE_DATA[keyIndex]) || { root: 0, minRoot: 9 };
    const tonicPc = isMinorCenter ? finalItem.minRoot : finalItem.root;
    return { keyIndex, isMinorCenter, mode, tonicPc };
  }

  // Sanitiza bajos slash e inversiones para evitar choques disonantes involuntarios
  function polishChordHarmony(chord) {
    const qObj = typeof getQualityObj === "function" ? getQualityObj(chord.quality) : { intervals: [0, 4, 7] };
    const chordPcs = new Set(qObj.intervals.map(iv => mod12(chord.root + iv)));
    const safeInv = Math.max(0, Math.min(Math.max(0, qObj.intervals.length - 1), Math.round(Number(chord.inversion) || 0)));
    let safeBass = (typeof chord.bass === "number" && Number.isFinite(chord.bass)) ? mod12(Math.round(chord.bass)) : null;

    if (safeBass !== null) {
      // Permitir: nota del acorde, b7/maj7 (ej. Am/G o C/B), 9ª/6ª en bajo, o cuarta en pedal;
      // rechazar semitono duro justo por encima de la raíz (b9 en el bajo) o semitono contra la 3ª si no pertenece al acorde
      const rel = mod12(safeBass - chord.root);
      const thirdIv = qObj.intervals[1];
      const clashesRoot = !chordPcs.has(safeBass) && rel === 1;
      const clashesThird = !chordPcs.has(safeBass) && typeof thirdIv === "number" && (mod12(safeBass - (chord.root + thirdIv)) === 1);
      if (clashesRoot || clashesThird) {
        safeBass = null;
      }
    }

    return {
      ...chord,
      inversion: safeInv,
      bass: safeBass
    };
  }

  // Genera plano armónico bar-por-bar en notación ABC explícita para guiar al Melodista IA
  function describeSectionHarmonyForMelodist(chords, tonicPc, modeId, timeSig = "4/4") {
    const useFlats = prefersFlatsForKey(tonicPc, modeId);
    const scalePcs = getScalePitchClassesForKey(tonicPc, modeId);
    const scaleSet = new Set(scalePcs);
    const scaleAbc = scalePcs.map(pc => pcToAbcName(pc, useFlats));
    const meter = getMeterEighthsInfo(timeSig);
    const epb = meter.eighthsPerBar;

    const totalEighths = Math.max(4, (chords || []).reduce((a, c) => a + (c.duration || 4), 0) * 2);
    const chordTimeline = [];
    let cursor = 0;
    (chords || []).forEach(c => {
      const len8 = Math.max(2, (c.duration || 4) * 2);
      const h = analyzeChordHarmonicMap(c, scaleSet, modeId);
      const rootName = pcToAbcName(c.root, useFlats).replace("^", "#").replace("_", "b");
      const sym = `${rootName}${c.quality === "maj" ? "" : c.quality}`;
      chordTimeline.push({
        start: cursor,
        end: cursor + len8,
        symbol: sym,
        tones: [...h.chordPcs].map(p => pcToAbcName(p, useFlats)),
        guides: [...h.guidePcs].slice(0, 3).map(p => pcToAbcName(p, useFlats)),
        avoid: [...h.avoidPcs].filter(p => scaleSet.has(p)).map(p => pcToAbcName(p, useFlats))
      });
      cursor += len8;
    });

    const bars = [];
    const numBars = Math.ceil(totalEighths / epb);
    for (let b = 0; b < numBars; b++) {
      const bStart = b * epb;
      const bEnd = Math.min(totalEighths, bStart + epb);
      const sliceChords = [];
      chordTimeline.forEach(ct => {
        const s = Math.max(bStart, ct.start);
        const e = Math.min(bEnd, ct.end);
        if (e > s) {
          sliceChords.push({
            chord: ct.symbol,
            eighths: e - s,
            tones: ct.tones.join(" "),
            avoid: ct.avoid.join(" ") || "-"
          });
        }
      });
      bars.push({ bar: b + 1, eighths: bEnd - bStart, chords: sliceChords });
    }

    return {
      scaleAbc: scaleAbc.join(" "),
      eighthsPerBar: epb,
      totalEighths,
      bars
    };
  }

  // Red de seguridad musical: compone una melodía con motivo, pregunta-respuesta y resolución si falla la salida ABC
  function composeMusicalFallbackMelody(chords, scalePcs, options = {}) {
    if (!Array.isArray(chords) || !chords.length) return [];
    const timeSig = options.timeSignature || "4/4";
    const modeId = options.mode || "major";
    const meter = getMeterEighthsInfo(timeSig);
    const epb = meter.eighthsPerBar;
    const totalEighths = Math.max(epb, chords.reduce((a, c) => a + (c.duration || 4), 0) * 2);
    const scaleSet = new Set((scalePcs && scalePcs.length ? scalePcs : [0, 2, 4, 5, 7, 9, 11]).map(mod12));
    const titleLow = String(options.sectionTitle || "").toLowerCase();
    const isChorus = /coro|estrib|chorus|cl[ií]max|solo/.test(titleLow);
    const lo = isChorus ? 65 : 60;
    const hi = isChorus ? 79 : 74;

    const scaleMidis = [];
    for (let m = lo; m <= hi; m++) {
      if (scaleSet.has(mod12(m))) scaleMidis.push(m);
    }
    if (!scaleMidis.length) return [];

    const nearest = (target, list) => list.reduce((a, b) => Math.abs(b - target) < Math.abs(a - target) ? b : a, list[0]);
    const stepBy = (cur, delta) => {
      const idx = Math.max(0, Math.min(scaleMidis.length - 1, scaleMidis.indexOf(nearest(cur, scaleMidis)) + delta));
      return scaleMidis[idx];
    };

    const chordAt = (step) => {
      let cAcc = 0;
      for (const c of chords) {
        const l = Math.max(2, (c.duration || 4) * 2);
        if (step >= cAcc && step < cAcc + l) return c;
        cAcc += l;
      }
      return chords[0];
    };

    // Plantilla rítmica adaptada al compás real
    const motifOffsets = epb === 6
      ? [[0, 2], [2, 1], [3, 2]]           // 6/8 o 3/4 con respiro
      : epb === 10
        ? [[0, 2], [2, 2], [4, 2], [6, 3]] // 5/4
        : epb === 7
          ? [[0, 2], [2, 2], [4, 2]]       // 7/8
          : [[0, 2], [2, 1], [3, 2], [5, 2]]; // 4/4 cantable

    const contourA = [0, 1, 2, -1];
    const contourB = [1, 0, -1, -2];
    const firstHarm = analyzeChordHarmonicMap(chords[0], scaleSet, modeId);
    const startPool = scaleMidis.filter(m => firstHarm.guidePcs.has(mod12(m)));
    let curMidi = nearest(isChorus ? 72 : 67, startPool.length ? startPool : scaleMidis);

    const out = [];
    const numBars = Math.ceil(totalEighths / epb);
    for (let b = 0; b < numBars; b++) {
      const bStart = b * epb;
      const contour = (b % 2 === 0) ? contourA : contourB;
      motifOffsets.forEach(([off, dur], idx) => {
        const s = bStart + off;
        if (s >= totalEighths) return;
        const ch = chordAt(s);
        const h = analyzeChordHarmonicMap(ch, scaleSet, modeId);
        const chordMidis = scaleMidis.filter(m => h.chordPcs.has(mod12(m)));
        const isStrong = meter.strongInBar.includes(off);
        const moved = stepBy(curMidi, contour[idx % contour.length]);
        const chosen = isStrong && chordMidis.length ? nearest(moved, chordMidis) : moved;
        out.push({ step: s, midi: chosen, len: Math.min(dur, totalEighths - s), vel: isStrong ? 0.88 : 0.78 });
        curMidi = chosen;
      });
    }

    return refineMelodyMusically(out, chords, scalePcs, { timeSignature: timeSig, mode: modeId, sectionTitle: options.sectionTitle });
  }

  // Colores y sustituciones armónicas estilo Scaler 3 ("Colors Page") para un acorde dado
  function getChordColorVariants(chord) {
    if (!chord || typeof chord.root !== "number") return [];
    const root = mod12(chord.root);
    const q = String(chord.quality || "maj");
    const isDim = /^(dim|dim7|m7b5)$/.test(q);
    const isMin = /^(min|m7|m6|m9|m11|mMaj7)$/.test(q);
    const isDom = /^(7|9|11|13|7b9)$/.test(q);

    const qualities = isDim
      ? ["dim", "m7b5", "dim7", "min", "m7"]
      : isMin
        ? ["min", "m7", "m6", "m9", "sus2", "sus4", "7"]
        : isDom
          ? ["7", "9", "13", "7b9", "sus4", "maj7", "maj"]
          : ["maj", "maj7", "add9", "6", "maj9", "sus2", "sus4", "7"];

    const colors = qualities.map(qual => ({
      kind: "color",
      root,
      quality: qual,
      label: formatFullChordParts({ root, quality: qual }).fullText,
      tag: qual === "maj" || qual === "min" ? "Base" : qual
    }));

    // Sustituciones armónicas inteligentes (Relativa, Tritonal, Mediante)
    const subs = [];
    if (!isDim) {
      if (isMin) {
        const relMaj = mod12(root + 3);
        subs.push({ kind: "sub", root: relMaj, quality: "maj7", label: formatFullChordParts({ root: relMaj, quality: "maj7" }).fullText, tag: "Relativa" });
      } else {
        const relMin = mod12(root + 9);
        subs.push({ kind: "sub", root: relMin, quality: "m7", label: formatFullChordParts({ root: relMin, quality: "m7" }).fullText, tag: "Relativa" });
      }
      if (isDom) {
        const triRoot = mod12(root + 6);
        subs.push({ kind: "sub", root: triRoot, quality: "7", label: formatFullChordParts({ root: triRoot, quality: "7" }).fullText, tag: "Tritonal" });
      } else {
        const medRoot = mod12(root + (isMin ? 8 : 4));
        const medQual = isMin ? "maj7" : "m7";
        subs.push({ kind: "sub", root: medRoot, quality: medQual, label: formatFullChordParts({ root: medRoot, quality: medQual }).fullText, tag: "Mediante" });
      }
    }
    return [...colors, ...subs];
  }

  // Rutas de modulación (Scaler 3 Modulation Pathways: ii-V7, Mediante cromática, Intercambio modal, Neo-Riemanniano)
  function getModulationPathways(fromRoot, fromMinor, toRoot, toMinor) {
    const src = mod12(fromRoot);
    const dst = mod12(toRoot);
    const dstQual = toMinor ? "min" : "maj";
    const dstLabel = formatFullChordParts({ root: dst, quality: dstQual }).fullText;

    const makeChord = (r, q, dur = 4) => ({ root: mod12(r), quality: q, duration: dur, inversion: 0, bass: null });
    const fmt = (ch) => formatFullChordParts(ch).fullText;

    const iiRoot = mod12(dst + 2);
    const vRoot = mod12(dst + 7);
    const iiVChords = [
      makeChord(iiRoot, toMinor ? "m7b5" : "m7", 2),
      makeChord(vRoot, toMinor ? "7b9" : "7", 2),
      makeChord(dst, dstQual, 4)
    ];

    const tritoneChords = [
      makeChord(mod12(dst + 2), "m7", 2),
      makeChord(mod12(dst + 1), "7", 2),
      makeChord(dst, dstQual, 4)
    ];

    // Mediante cromática (bIII o bVI hacia destino)
    const medBridgeRoot = mod12(dst + 8);
    const mediantChords = [
      makeChord(src, fromMinor ? "min" : "maj", 2),
      makeChord(medBridgeRoot, "maj7", 2),
      makeChord(dst, dstQual, 4)
    ];

    // Intercambio modal (bVI - bVII -> destino)
    const modalChords = [
      makeChord(mod12(dst + 8), "maj", 2),
      makeChord(mod12(dst + 10), "maj", 2),
      makeChord(dst, dstQual, 4)
    ];

    // Neo-Riemanniano (P/L/R): Paralelo o Leittonwechsel hacia la nueva tónica
    const nrPivotRoot = fromMinor ? mod12(src + 8) : mod12(src + 4);
    const nrChords = [
      makeChord(nrPivotRoot, fromMinor ? "maj" : "min", 2),
      makeChord(vRoot, "7", 2),
      makeChord(dst, dstQual, 4)
    ];

    return [
      { id: "iiV", name: "Cadencia ii–V7", desc: `Clásica hacia ${dstLabel}`, chords: iiVChords, preview: iiVChords.map(fmt).join(" → ") },
      { id: "tritone", name: "Tritonal ♭II7", desc: `Jazz cromático hacia ${dstLabel}`, chords: tritoneChords, preview: tritoneChords.map(fmt).join(" → ") },
      { id: "mediant", name: "Mediante Cromática", desc: "Giro cinematográfico", chords: mediantChords, preview: mediantChords.map(fmt).join(" → ") },
      { id: "modal", name: "Intercambio ♭VI–♭VII", desc: "Épico / Rock modal", chords: modalChords, preview: modalChords.map(fmt).join(" → ") },
      { id: "neoriemann", name: "Neo-Riemanniano", desc: "Transformación L/R suave", chords: nrChords, preview: nrChords.map(fmt).join(" → ") }
    ];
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
    normalizeHarmonyInterval,
    getHarmonyMidiNote,
    reharmonizeMelody,
    getChordSuggestions,
    renderFretboardSVG,
    detectChordFromMidiNotes,
    analyzeChordHarmonicMap,
    parseAbcToMelody,
    refineMelodyMusically,
    reconcileKeyAndMode,
    polishChordHarmony,
    describeSectionHarmonyForMelodist,
    composeMusicalFallbackMelody,
    getChordColorVariants,
    getModulationPathways
  };
})();

