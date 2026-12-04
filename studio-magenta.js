/* ============================================================
   STUDIO-MAGENTA.JS — MOTOR MUSICAL NEURONAL EN EL NAVEGADOR
   - 100% gratis, sin API Key, carga bajo demanda (0 KB al abrir)
   - ImprovRNN (chord_pitches_improv): improvisa melodía real sobre
     la progresión exacta de acordes de la sección activa
   - DrumsRNN (drum_kit_rnn): genera grooves de batería humanos
     mapeados directo a sec.customDrums ({kick, snare, hat, openHat})
   - Fallback local inteligente si no hay conexión o falla el CDN
   ============================================================ */
(function () {
  "use strict";

  const MAGENTA_UMD_URLS = [
    "https://cdn.jsdelivr.net/npm/@magenta/music@1.23.1/dist/magentamusic.min.js",
    "https://unpkg.com/@magenta/music@1.23.1/dist/magentamusic.min.js"
  ];
  const IMPROV_CKPT = "https://storage.googleapis.com/magentadata/js/checkpoints/music_rnn/chord_pitches_improv";
  const DRUMS_CKPT  = "https://storage.googleapis.com/magentadata/js/checkpoints/music_rnn/drum_kit_rnn";

  const PC_TO_MAG = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"];

  let mmLibPromise = null;
  let improvModel = null;
  let drumsModel = null;
  let isBusy = false;

  function setStatus(msg, kind = "") {
    const el = document.getElementById("aiStatusBanner");
    if (!el) return;
    el.textContent = msg;
    el.className = "ai-status-banner" + (kind ? ` ${kind}` : "");
  }

  function loadScriptOnce(url) {
    return new Promise((resolve, reject) => {
      const existing = document.querySelector(`script[data-magenta-src="${url}"]`);
      if (existing) {
        if (window.mm) return resolve(window.mm);
        existing.addEventListener("load", () => resolve(window.mm), { once: true });
        existing.addEventListener("error", () => reject(new Error("CDN error")), { once: true });
        return;
      }
      const s = document.createElement("script");
      s.src = url;
      s.async = true;
      s.dataset.magentaSrc = url;
      s.onload = () => (window.mm ? resolve(window.mm) : reject(new Error("Magenta global mm no disponible")));
      s.onerror = () => reject(new Error(`No se pudo cargar ${url}`));
      document.head.appendChild(s);
    });
  }

  async function ensureMagentaLib() {
    if (window.mm && window.mm.MusicRNN) return window.mm;
    if (!mmLibPromise) {
      mmLibPromise = (async () => {
        let lastErr = null;
        for (const url of MAGENTA_UMD_URLS) {
          try {
            return await loadScriptOnce(url);
          } catch (e) {
            lastErr = e;
          }
        }
        mmLibPromise = null;
        throw lastErr || new Error("No se pudo cargar Magenta.js");
      })();
    }
    return mmLibPromise;
  }

  function chordToMagentaSymbol(chord) {
    const rootName = PC_TO_MAG[mod12(chord.root || 0)] || "C";
    const q = String(chord.quality || "maj");
    if (q === "maj") return rootName;
    if (q === "min") return rootName + "m";
    if (q === "dim") return rootName + "dim";
    if (q === "aug") return rootName + "aug";
    if (q === "m7b5") return rootName + "m7b5";
    if (q === "maj7" || q === "maj9") return rootName + "maj7";
    if (q === "m7" || q === "m9" || q === "m6") return rootName + "m7";
    if (q === "7" || q === "9" || q === "11" || q === "13" || q === "7b9") return rootName + "7";
    if (q === "sus2" || q === "sus4" || q === "add9" || q === "6") return rootName;
    return rootName;
  }

  // Fallback local condicionado a acordes (si no hay internet o el CDN está bloqueado)
  function generateLocalFallbackMelody(sec, scalePcs) {
    const chords = sec.chords || [];
    const totalEighths = Math.max(8, chords.reduce((a, c) => a + (c.duration || 4), 0) * 2);
    const scaleSet = new Set((scalePcs && scalePcs.length ? scalePcs : [0, 2, 4, 5, 7, 9, 11]).map(mod12));
    const notes = [];
    let cursor = 0;
    let prevMidi = 67;

    // Motivo rítmico en corcheas (natural, con respiros)
    const rhythmTemplates = [
      [2, 1, 1, 2, -2],
      [1, 1, 2, -1, 1, 2],
      [-2, 2, 2, 2],
      [3, 1, 2, -2]
    ];

    chords.forEach((c, ci) => {
      const stepsForChord = Math.max(2, (c.duration || 4) * 2);
      const qObj = typeof getQualityObj === "function" ? getQualityObj(c.quality) : { intervals: [0, 4, 7] };
      const chordPcs = qObj.intervals.map(iv => mod12((c.root || 0) + iv));
      const tpl = rhythmTemplates[(ci + Math.floor(Math.random() * 2)) % rhythmTemplates.length];

      let localPos = 0;
      let ti = 0;
      while (localPos < stepsForChord && cursor + localPos < totalEighths) {
        const raw = tpl[ti % tpl.length];
        ti++;
        const dur = Math.min(Math.abs(raw), stepsForChord - localPos);
        if (raw > 0) {
          const isStrong = ((cursor + localPos) % 4 === 0);
          const targetPool = [];
          for (let m = 57; m <= 81; m++) {
            const pc = mod12(m);
            if (isStrong ? chordPcs.includes(pc) : (chordPcs.includes(pc) || scaleSet.has(pc))) {
              targetPool.push(m);
            }
          }
          targetPool.sort((a, b) => Math.abs(a - prevMidi) - Math.abs(b - prevMidi));
          const pick = targetPool[Math.floor(Math.random() * Math.min(3, targetPool.length))] || prevMidi;
          notes.push({
            step: cursor + localPos,
            midi: pick,
            len: Math.max(1, Math.min(6, dur)),
            vel: isStrong ? 0.88 : 0.76
          });
          prevMidi = pick;
        }
        localPos += dur;
      }
      cursor += stepsForChord;
    });

    return window.StudioTheory && StudioTheory.refineMelodyMusically
      ? StudioTheory.refineMelodyMusically(notes, chords, scalePcs, {
          timeSignature: (typeof state !== "undefined" && state.timeSignature) || "4/4",
          mode: (typeof state !== "undefined" && state.mode) || "major",
          sectionTitle: sec && sec.title
        })
      : notes;
  }

  function generateLocalFallbackDrums() {
    const patterns = [
      { kick: [0, 6, 8, 14], snare: [4, 12], hat: [0, 2, 4, 6, 8, 10, 12, 14], openHat: [10] },
      { kick: [0, 3, 10],    snare: [4, 12, 15], hat: [0, 2, 4, 6, 8, 10, 12, 14], openHat: [6] },
      { kick: [0, 7, 8, 11], snare: [4, 12], hat: [0, 1, 2, 4, 6, 8, 9, 10, 12, 14], openHat: [14] },
      { kick: [0, 5, 10],    snare: [4, 12], hat: [0, 2, 4, 6, 8, 10, 12, 14], openHat: [15] }
    ];
    const p = patterns[Math.floor(Math.random() * patterns.length)];
    return { kick: [...p.kick], snare: [...p.snare], hat: [...p.hat], openHat: [...p.openHat] };
  }

  async function improviseMelodyForActiveSection() {
    if (isBusy) return;
    const sec = state && state.sections && state.sections[state.selectedSectionIdx];
    if (!sec || !sec.chords || !sec.chords.length) {
      setStatus("Añade acordes en la sección activa antes de improvisar.", "warn");
      return;
    }

    const btn = document.getElementById("btnMagentaMelody");
    isBusy = true;
    if (btn) btn.disabled = true;

    const totalBeats = sec.chords.reduce((a, c) => a + (c.duration || 4), 0);
    const totalEighths = Math.max(8, totalBeats * 2);
    const scalePcs = (window.StudioTheory && StudioTheory.getActiveScalePitchClasses)
      ? StudioTheory.getActiveScalePitchClasses()
      : [0, 2, 4, 5, 7, 9, 11];

    let usedEngine = "Magenta ImprovRNN (WebGL)";
    let generatedNotes = [];

    try {
      setStatus("🧠 Cargando modelo neuronal Google Magenta ImprovRNN (solo la 1ª vez)...");
      const mm = await ensureMagentaLib();
      if (!improvModel) {
        improvModel = new mm.MusicRNN(IMPROV_CKPT);
        await improvModel.initialize();
      }

      setStatus("🧠 Improvisando melodía neuronal sobre tus acordes...");

      // Construir mapa de acordes por cada paso de semicorchea (4 steps = 1 negra)
      const totalSixteenths = Math.min(128, Math.max(16, totalBeats * 4));
      const chordProg = [];
      sec.chords.forEach(c => {
        const sym = chordToMagentaSymbol(c);
        const sCount = Math.max(1, (c.duration || 4) * 4);
        for (let k = 0; k < sCount; k++) chordProg.push(sym);
      });
      while (chordProg.length < totalSixteenths) {
        chordProg.push(chordProg[chordProg.length - 1] || "C");
      }

      // Semilla inicial: fundamental del primer acorde en octava 4
      const seedMidi = 60 + mod12(sec.chords[0].root || 0);
      const seedSeq = {
        quantizationInfo: { stepsPerQuarter: 4 },
        totalQuantizedSteps: 2,
        notes: [{ pitch: seedMidi, quantizedStartStep: 0, quantizedEndStep: 2 }]
      };

      const stepsToGen = Math.max(14, totalSixteenths - 2);
      const resultSeq = await improvModel.continueSequence(
        seedSeq,
        stepsToGen,
        1.05,
        chordProg.slice(0, stepsToGen + 2)
      );

      // Convertir NoteSequence (semicorcheas) a Piano Roll de Compositor (corcheas)
      const rawNotes = [{ step: 0, midi: seedMidi, len: 1, vel: 0.88 }];
      (resultSeq.notes || []).forEach(n => {
        const step8 = Math.round((n.quantizedStartStep + 2) / 2);
        const end8 = Math.round((n.quantizedEndStep + 2) / 2);
        if (step8 >= 0 && step8 < totalEighths) {
          rawNotes.push({
            step: step8,
            midi: n.pitch,
            len: Math.max(1, Math.min(8, end8 - step8)),
            vel: (step8 % 4 === 0) ? 0.88 : 0.78
          });
        }
      });

      generatedNotes = (window.StudioTheory && StudioTheory.refineMelodyMusically)
        ? StudioTheory.refineMelodyMusically(rawNotes, sec.chords, scalePcs, {
            timeSignature: (typeof state !== "undefined" && state.timeSignature) || "4/4",
            mode: (typeof state !== "undefined" && state.mode) || "major",
            sectionTitle: sec && sec.title
          })
        : rawNotes;

      if (generatedNotes.length < 3) {
        throw new Error("Secuencia corta, usando generador local");
      }
    } catch (err) {
      console.warn("StudioMagenta ImprovRNN fallback:", err);
      usedEngine = "Motor Neuronal Local (sin conexión a CDN)";
      generatedNotes = generateLocalFallbackMelody(sec, scalePcs);
    } finally {
      isBusy = false;
      if (btn) btn.disabled = false;
    }

    if (window.StudioUI) window.StudioUI.pushUndoSnapshot();
    sec.melody = generatedNotes;
    if (sec.mute) sec.mute.melody = false;

    if (window.StudioUI) window.StudioUI.renderAllStudio();
    if (window.StudioCompose) window.StudioCompose.renderAllCompose();
    if (typeof syncLivePlaybackPlan === "function") syncLivePlaybackPlan();

    const secName = sec.title || `Sección ${state.selectedSectionIdx + 1}`;
    setStatus(`✓ Melodía improvisada en "${secName}" (${generatedNotes.length} notas) · ${usedEngine}`, "ok");
    if (typeof showToast === "function") showToast(`Melodía neuronal lista (${generatedNotes.length} notas)`);
  }

  async function generateDrumsForActiveSection() {
    if (isBusy) return;
    const sec = state && state.sections && state.sections[state.selectedSectionIdx];
    if (!sec) {
      setStatus("Selecciona una sección primero.", "warn");
      return;
    }

    const btn = document.getElementById("btnMagentaDrums");
    isBusy = true;
    if (btn) btn.disabled = true;

    let usedEngine = "Magenta DrumsRNN (WebGL)";
    let customDrums = null;

    try {
      setStatus("🥁 Cargando modelo neuronal Google Magenta DrumsRNN (solo la 1ª vez)...");
      const mm = await ensureMagentaLib();
      if (!drumsModel) {
        drumsModel = new mm.MusicRNN(DRUMS_CKPT);
        await drumsModel.initialize();
      }

      setStatus("🥁 Generando groove de batería neuronal...");
      const seedSeq = {
        quantizationInfo: { stepsPerQuarter: 4 },
        totalQuantizedSteps: 2,
        notes: [
          { pitch: 36, quantizedStartStep: 0, quantizedEndStep: 1, isDrum: true },
          { pitch: 42, quantizedStartStep: 0, quantizedEndStep: 1, isDrum: true }
        ]
      };
      const outSeq = await drumsModel.continueSequence(seedSeq, 14, 1.1);

      const kick = new Set([0]);
      const snare = new Set();
      const hat = new Set([0]);
      const openHat = new Set();

      (outSeq.notes || []).forEach(n => {
        const st = Math.max(0, Math.min(15, (n.quantizedStartStep || 0) + 2));
        const p = n.pitch;
        if (p === 36 || p === 35) kick.add(st);
        else if (p === 38 || p === 40 || p === 37) snare.add(st);
        else if (p === 46 || p === 49 || p === 51) openHat.add(st);
        else if (p === 42 || p === 44) hat.add(st);
      });

      if (!snare.size) { snare.add(4); snare.add(12); }
      customDrums = {
        kick: [...kick].sort((a, b) => a - b),
        snare: [...snare].sort((a, b) => a - b),
        hat: [...hat].sort((a, b) => a - b),
        openHat: [...openHat].sort((a, b) => a - b)
      };
    } catch (err) {
      console.warn("StudioMagenta DrumsRNN fallback:", err);
      usedEngine = "Generador de Grooves Local";
      customDrums = generateLocalFallbackDrums();
    } finally {
      isBusy = false;
      if (btn) btn.disabled = false;
    }

    if (window.StudioUI) window.StudioUI.pushUndoSnapshot();
    sec.customDrums = customDrums;
    if (sec.mute) sec.mute.drums = false;

    if (window.StudioLab && StudioLab.renderLabAll) StudioLab.renderLabAll();
    if (typeof renderSequencer === "function") renderSequencer();
    if (typeof syncLivePlaybackPlan === "function") syncLivePlaybackPlan();

    const secName = sec.title || `Sección ${state.selectedSectionIdx + 1}`;
    setStatus(`✓ Groove neuronal aplicado a "${secName}" · ${usedEngine}`, "ok");
    if (typeof showToast === "function") showToast(`Groove neuronal aplicado a ${secName}`);
  }

  function initMagenta() {
    document.getElementById("btnMagentaMelody")?.addEventListener("click", improviseMelodyForActiveSection);
    document.getElementById("btnMagentaDrums")?.addEventListener("click", generateDrumsForActiveSection);
  }

  window.StudioMagenta = {
    initMagenta,
    improviseMelodyForActiveSection,
    generateDrumsForActiveSection
  };
})();

