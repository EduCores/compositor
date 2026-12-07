// ============================================================
// STUDIO-PRO.JS — Auto-guardado, Importador de Acordes por Texto,
// Importador binario .MID, Diapasón Escala 12 Trastes, Afinador
// Cromático, Vúmetro Estéreo, Cursor Partitura, Loop A-B,
// Atajos DAW, Modal Ayuda y Tema Claro/Oscuro
// ============================================================
(function () {
  const THEME_KEY = "compositor_theme_v1";
  let autoSaveTimer = null;
  let autoSaveToastEl = null;
  let autoSaveToastTimer = null;
  let booted = false;

  // ============================================================
  // 1. AUTO-GUARDADO SILENCIOSO (debounce 1.2s)
  //    El aviso aparece como toast flotante, sube y se desvanece
  // ============================================================
  function showAutoSaveToast(ok) {
    let el = autoSaveToastEl;
    if (!el || !el.isConnected) {
      el = document.createElement("div");
      el.id = "autoSaveToast";
      el.className = "autosave-toast";
      el.setAttribute("role", "status");
      el.setAttribute("aria-live", "polite");
      document.body.appendChild(el);
      autoSaveToastEl = el;
    }
    el.classList.remove("is-visible", "is-error");
    void el.offsetWidth; // reinicia la animación en cada guardado
    el.innerHTML = `<span class="material-symbols-rounded ms-icon" aria-hidden="true">${ok ? "check_circle" : "error"}</span> ${ok ? "Guardado" : "No guardado"}`;
    if (!ok) el.classList.add("is-error");
    el.classList.add("is-visible");
    clearTimeout(autoSaveToastTimer);
    autoSaveToastTimer = setTimeout(() => el.classList.remove("is-visible"), 2400);
  }

  function scheduleAutoSave() {
    if (!booted) return;
    clearTimeout(autoSaveTimer);
    autoSaveTimer = setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(serializeSong()));
        showAutoSaveToast(true);
      } catch (_) {
        showAutoSaveToast(false);
      }
    }, 1200);
  }

  // ============================================================
  // 2. IMPORTADOR INTELIGENTE DE ACORDES Y SECCIONES POR TEXTO
  //    Soporta: [Intro]/[Verso]/Estribillo:, compases | C | G |,
  //    ChordPro [Do]letra, CifraClub/Ultimate Guitar (filtra letra)
  // ============================================================
  const NOTE_TOKEN_MAP = [
    ["do#", 1], ["do♯", 1], ["reb", 1], ["re♭", 1],
    ["re#", 3], ["re♯", 3], ["mib", 3], ["mi♭", 3],
    ["fa#", 6], ["fa♯", 6], ["solb", 6], ["sol♭", 6],
    ["sol#", 8], ["sol♯", 8], ["lab", 8], ["la♭", 8],
    ["la#", 10], ["la♯", 10], ["sib", 10], ["si♭", 10],
    ["do", 0], ["re", 2], ["mi", 4], ["fa", 5], ["sol", 7], ["la", 9], ["si", 11],
    ["c#", 1], ["c♯", 1], ["db", 1], ["d♭", 1],
    ["d#", 3], ["d♯", 3], ["eb", 3], ["e♭", 3],
    ["f#", 6], ["f♯", 6], ["gb", 6], ["g♭", 6],
    ["g#", 8], ["g♯", 8], ["ab", 8], ["a♭", 8],
    ["a#", 10], ["a♯", 10], ["bb", 10], ["b♭", 10],
    ["c", 0], ["d", 2], ["e", 4], ["f", 5], ["g", 7], ["a", 9], ["b", 11]
  ];

  const VALID_QUALITIES = new Set([
    "", "maj", "mayor", "m", "min", "menor", "-",
    "maj9", "Δ9", "maj7", "Δ7", "Δ", "m9", "min9",
    "m7b5", "m7♭5", "ø", "ø7", "m7", "min7", "-7",
    "m6", "min6", "7b9", "7♭9", "13", "11", "9", "7", "dom7",
    "dim", "°", "dim7", "aug", "+", "sus2", "sus4", "sus", "add9", "6"
  ]);

  function parseNotePrefix(str) {
    const low = str.toLowerCase();
    for (const [prefix, pc] of NOTE_TOKEN_MAP) {
      if (low.startsWith(prefix)) {
        return { pc, rest: str.slice(prefix.length) };
      }
    }
    return null;
  }

  function parseQualityString(qRaw) {
    const q = (qRaw || "").trim().toLowerCase().replace(/\s+/g, "");
    if (!VALID_QUALITIES.has(q)) return null;
    if (!q || q === "maj" || q === "mayor") return "maj";
    if (q === "m" || q === "min" || q === "menor" || q === "-") return "min";
    if (q === "maj9" || q === "Δ9") return "maj9";
    if (q === "maj7" || q === "Δ7" || q === "Δ") return "maj7";
    if (q === "m9" || q === "min9") return "m9";
    if (q === "m7b5" || q === "m7♭5" || q === "ø" || q === "ø7") return "m7b5";
    if (q === "m7" || q === "min7" || q === "-7") return "m7";
    if (q === "m6" || q === "min6") return "m6";
    if (q === "7b9" || q === "7♭9") return "7b9";
    if (q === "13") return "13";
    if (q === "11") return "11";
    if (q === "9") return "9";
    if (q === "7" || q === "dom7") return "7";
    if (q === "dim" || q === "°" || q === "dim7") return "dim";
    if (q === "aug" || q === "+") return "aug";
    if (q === "sus2") return "sus2";
    if (q === "sus4" || q === "sus") return "sus4";
    if (q === "add9") return "add9";
    if (q === "6") return "6";
    return null;
  }

  function parseSingleChordToken(token, duration = 4) {
    const clean = token.trim().replace(/^[\[(]+|[\]),.;]+$/g, "");
    if (!clean) return null;
    const parts = clean.split("/");
    if (parts.length > 2) return null;
    const [mainPart, bassPart] = parts;
    const rootParsed = parseNotePrefix(mainPart);
    if (!rootParsed) return null;

    const quality = parseQualityString(rootParsed.rest);
    if (!quality) return null;

    let bass = null;
    if (bassPart !== undefined) {
      const bParsed = parseNotePrefix(bassPart.trim());
      if (!bParsed || bParsed.rest.trim() !== "") return null;
      bass = bParsed.pc;
    }
    return {
      root: rootParsed.pc,
      quality,
      duration,
      inversion: 0,
      bass
    };
  }

  const SECTION_HEADER_KW = /^(?:intro(?:ducci[oó]n)?|verso|verse|estrofa|pre[-\s]?estribillo|pre[-\s]?coro|pre[-\s]?chorus|prechorus|post[-\s]?coro|post[-\s]?estribillo|post[-\s]?chorus|estribillo|coro|chorus|puente|bridge|solo|interludio|interlude|instrumental|outro|cierre|final|ending|secci[oó]n|section|parte|part|refr[aá]n|coda|tag|hook|break(?:down)?|drop|riff)(?:\s*[0-9A-Za-z+#-]{0,12})?$/i;

  function normalizeSectionTitle(raw) {
    const t = String(raw || "").trim();
    if (!t) return "";
    const low = t.toLowerCase();
    const map = [
      [/^introducci[oó]n(.*)$/i, "Introducción$1"],
      [/^intro(.*)$/i, "Intro$1"],
      [/^pre[-\s]?estribillo(.*)$/i, "Pre-estribillo$1"],
      [/^pre[-\s]?coro(.*)$/i, "Pre-coro$1"],
      [/^pre[-\s]?chorus(.*)$/i, "Pre-coro$1"],
      [/^prechorus(.*)$/i, "Pre-coro$1"],
      [/^post[-\s]?coro(.*)$/i, "Post-coro$1"],
      [/^post[-\s]?estribillo(.*)$/i, "Post-estribillo$1"],
      [/^post[-\s]?chorus(.*)$/i, "Post-coro$1"],
      [/^estribillo(.*)$/i, "Estribillo$1"],
      [/^coro(.*)$/i, "Coro$1"],
      [/^chorus(.*)$/i, "Coro$1"],
      [/^verso(.*)$/i, "Verso$1"],
      [/^verse(.*)$/i, "Verso$1"],
      [/^estrofa(.*)$/i, "Verso$1"],
      [/^puente(.*)$/i, "Puente$1"],
      [/^bridge(.*)$/i, "Puente$1"],
      [/^interludio(.*)$/i, "Interludio$1"],
      [/^interlude(.*)$/i, "Interludio$1"],
      [/^instrumental(.*)$/i, "Instrumental$1"],
      [/^solo(.*)$/i, "Solo$1"],
      [/^cierre(.*)$/i, "Cierre$1"],
      [/^final(.*)$/i, "Cierre$1"],
      [/^outro(.*)$/i, "Outro$1"],
      [/^ending(.*)$/i, "Cierre$1"],
      [/^coda(.*)$/i, "Coda$1"]
    ];
    for (const [re, rep] of map) {
      if (re.test(low)) return t.replace(re, rep).replace(/\s+/g, " ").trim();
    }
    return t.charAt(0).toUpperCase() + t.slice(1);
  }

  function ensureSongStructure(sections, hasExplicitHeaders, autoStruct = true) {
    if (!sections.length) return sections;
    sections.forEach(s => { if (s.title) s.title = normalizeSectionTitle(s.title); });
    if (hasExplicitHeaders || !autoStruct) {
      // Garantizar que toda sección tenga un título estructural claro
      const fallbackNames = ["Intro", "Verso", "Pre-coro", "Coro", "Puente", "Solo", "Cierre"];
      sections.forEach((s, i) => {
        if (!s.title || /^Secci[oó]n\s+\d+$/i.test(s.title)) {
          s.title = fallbackNames[i % fallbackNames.length];
        }
      });
      return sections;
    }

    // Sin encabezados explícitos: auto-estructurar de forma musical
    if (sections.length === 1) {
      const only = sections[0];
      const ch = only.chords;
      if (ch.length >= 12) {
        const sIntro = makeEmptyImportedSection("Intro", 1);
        sIntro.chords = ch.slice(0, 4);
        const sVerso = makeEmptyImportedSection("Verso", 1);
        sVerso.chords = ch.slice(4, 8);
        sVerso.lyrics = only.lyrics || "";
        const sCoro = makeEmptyImportedSection("Coro", 1);
        sCoro.chords = ch.slice(8);
        return [sIntro, sVerso, sCoro];
      }
      if (ch.length >= 8) {
        const sVerso = makeEmptyImportedSection("Verso", 1);
        sVerso.chords = ch.slice(0, 4);
        sVerso.lyrics = only.lyrics || "";
        const sCoro = makeEmptyImportedSection("Coro", 1);
        sCoro.chords = ch.slice(4);
        return [sVerso, sCoro];
      }
      only.title = ch.length <= 3 ? "Intro" : "Verso";
      return [only];
    }

    const presetsByCount = {
      2: ["Verso", "Coro"],
      3: ["Intro", "Verso", "Coro"],
      4: ["Intro", "Verso", "Pre-coro", "Coro"],
      5: ["Intro", "Verso", "Coro", "Puente", "Cierre"]
    };
    const defaultChain = ["Intro", "Verso", "Pre-coro", "Coro", "Puente", "Solo", "Coro", "Cierre"];
    const labels = presetsByCount[sections.length] || defaultChain;
    sections.forEach((s, i) => {
      s.title = labels[i] || (i === sections.length - 1 ? "Cierre" : `Verso ${i + 1}`);
    });
    return sections;
  }

  function stripRepeatSuffix(str) {
    let repeat = 1;
    let text = str.trim();
    const m = text.match(/(?:\s*\(\s*[x×]\s*(\d)\s*\)|\s+[x×]\s*(\d))\s*$/i);
    if (m) {
      repeat = Math.max(1, Math.min(4, parseInt(m[1] || m[2], 10) || 1));
      text = text.slice(0, m.index).trim();
    }
    return { text, repeat };
  }

  function parseSectionHeaderLine(line) {
    const t = line.trim();
    if (!t) return null;

    // Caso 1: [Intro], [Verso 1], [Estribillo x2], [Coro (x2)] (pero NO un acorde entre corchetes como [C] o [Am7])
    const bracketMatch = t.match(/^\[([^\]]+)\]\s*(?:\(\s*[x×]\s*(\d)\s*\)|[x×]\s*(\d))?\s*:?$/i);
    if (bracketMatch) {
      const inner = stripRepeatSuffix(bracketMatch[1]);
      const outerRep = parseInt(bracketMatch[2] || bracketMatch[3], 10) || 1;
      const repeat = Math.max(1, Math.min(4, outerRep > 1 ? outerRep : inner.repeat));
      if (!parseSingleChordToken(inner.text)) {
        return { title: inner.text.slice(0, 40), repeat };
      }
    }

    // Caso 2: "Verso 1:" / "Estribillo (x2): F G C" / "Intro: C G Am F"
    const colonIdx = t.indexOf(":");
    if (colonIdx > 0 && colonIdx <= 36) {
      const leftRaw = t.slice(0, colonIdx).trim().replace(/^\[|\]$/g, "");
      const leftClean = stripRepeatSuffix(leftRaw);
      const right = t.slice(colonIdx + 1).trim();
      if (SECTION_HEADER_KW.test(leftClean.text) || (!parseSingleChordToken(leftClean.text) && /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9\s-]{2,28}$/.test(leftClean.text))) {
        return { title: leftClean.text.slice(0, 40), repeat: leftClean.repeat, inlineRest: right };
      }
    }

    // Caso 3: Línea sola con nombre de sección sin corchetes ni dos puntos (ej. "Estribillo x2" o "Verso 2")
    const stripped = stripRepeatSuffix(t.replace(/^[-=#*\s]+|[-=#*\s]+$/g, ""));
    if (SECTION_HEADER_KW.test(stripped.text)) {
      return { title: stripped.text.slice(0, 40), repeat: stripped.repeat };
    }

    return null;
  }

  function makeEmptyImportedSection(title = "", repeat = 1) {
    return {
      id: `sec-${nextSectionUid++}`,
      title,
      repeat,
      variation: 1,
      dynamics: "mf",
      mute: { chords: false, bass: false, drums: false, melody: false },
      pedalTone: null,
      modulatePivot: true,
      drumFill: true,
      customDrums: null,
      harmonyInterval: 0,
      lyrics: "",
      melody: [],
      chords: []
    };
  }

  function normalizeChordSpacing(str) {
    return str.replace(/\b(Do|Re|Mi|Fa|Sol|La|Si|C|D|E|F|G|A|B)([#♯b♭]?)\s+(m(?:aj7|aj9|7b5|7|9|6)?|menor|mayor|dim|aug|sus[24]|add9)\b/gi, "$1$2$3");
  }

  function extractChordsFromLine(rawLine) {
    const trimmed = rawLine.trim();
    if (!trimmed) return { isChordLine: false, chords: [], isChordPro: false };

    // 1. Formato ChordPro con acordes entre corchetes dentro de letra: [Do]Cuando sale [Sol]el sol
    const bracketTokens = [...trimmed.matchAll(/\[([^\]]+)\]/g)].map(m => m[1].trim());
    if (bracketTokens.length) {
      const parsedBrackets = bracketTokens.map(tok => parseSingleChordToken(normalizeChordSpacing(tok), 4)).filter(Boolean);
      if (parsedBrackets.length) {
        return { isChordLine: true, chords: parsedBrackets, isChordPro: true };
      }
    }

    // 2. Línea con barras de compás "| C | G | Am F |" -> respeta duración por compás
    if (trimmed.includes("|")) {
      const bars = trimmed.split("|").map(b => b.trim()).filter(Boolean);
      const barChords = [];
      let totalTokens = 0, validTokens = 0;
      bars.forEach(bar => {
        const norm = normalizeChordSpacing(bar);
        const toks = norm.split(/[\s,;—–-]+/).filter(t => t && t !== "%" && t !== "/");
        totalTokens += toks.length;
        const parsed = toks.map(t => parseSingleChordToken(t, 4)).filter(Boolean);
        validTokens += parsed.length;
        if (parsed.length) {
          const rawBeats = StudioAudio ? StudioAudio.getBeatsPerBar(state.timeSignature || "4/4") : 4;
          const barBeats = Math.max(1, Math.round(rawBeats));
          const dur = parsed.length === 1 ? barBeats : (parsed.length === 2 ? Math.max(1, Math.floor(barBeats / 2)) : 1);
          parsed.forEach(c => { c.duration = dur; barChords.push(c); });
        }
      });
      if (validTokens > 0 && validTokens / Math.max(1, totalTokens) >= 0.6) {
        return { isChordLine: true, chords: barChords, isChordPro: false };
      }
    }

    // 3. Línea simple de acordes: "C - G - Am - F" o "Do Sol La m Fa"
    const norm = normalizeChordSpacing(trimmed);
    const toks = norm.split(/[\s,;—–-]+/).filter(Boolean);
    if (!toks.length) return { isChordLine: false, chords: [], isChordPro: false };
    const parsed = toks.map(t => parseSingleChordToken(t, 4));
    const valid = parsed.filter(Boolean);

    // Exigir >= 65% de tokens válidos (evita confundir frases en español como "La vida es mi camino" con acordes)
    const ratio = valid.length / toks.length;
    if (valid.length > 0 && ratio >= 0.65) {
      return { isChordLine: true, chords: valid, isChordPro: false };
    }
    return { isChordLine: false, chords: [], isChordPro: false };
  }

  function parseChordProgressionText(rawText) {
    const lines = String(rawText || "").split(/\r?\n/);
    const hasExplicitHeaders = lines.some(l => !!parseSectionHeaderLine(l));

    const sectionsOut = [];
    let currentSec = null;
    const ensureSec = (title = "", repeat = 1) => {
      if (!currentSec) {
        currentSec = makeEmptyImportedSection(title, repeat);
        sectionsOut.push(currentSec);
      }
      return currentSec;
    };

    let blankPending = false;

    for (const rawLine of lines) {
      const trimmed = rawLine.trim();
      if (!trimmed) {
        blankPending = true;
        continue;
      }

      const header = parseSectionHeaderLine(trimmed);
      if (header) {
        currentSec = makeEmptyImportedSection(header.title, header.repeat);
        sectionsOut.push(currentSec);
        blankPending = false;
        if (header.inlineRest) {
          const res = extractChordsFromLine(header.inlineRest);
          if (res.isChordLine) currentSec.chords.push(...res.chords);
        }
        continue;
      }

      const res = extractChordsFromLine(trimmed);

      // Si NO hay encabezados explícitos y hubo línea en blanco tras una sección que ya tiene acordes -> nueva sección
      if (!hasExplicitHeaders && blankPending && currentSec && currentSec.chords.length > 0 && res.isChordLine) {
        currentSec = makeEmptyImportedSection(`Sección ${sectionsOut.length + 1}`, 1);
        sectionsOut.push(currentSec);
      }
      blankPending = false;

      if (res.isChordLine) {
        const sec = ensureSec(sectionsOut.length ? `Sección ${sectionsOut.length + 1}` : "", 1);
        sec.chords.push(...res.chords);
        if (res.isChordPro) {
          sec.lyrics = sec.lyrics ? `${sec.lyrics}\n${trimmed}` : trimmed;
        }
      } else if (currentSec) {
        // Línea de letra: conservarla en el editor ChordPro de la sección actual
        currentSec.lyrics = currentSec.lyrics ? `${currentSec.lyrics}\n${trimmed}` : trimmed;
      }
    }

    const filtered = sectionsOut.filter(s => s.chords.length > 0);
    const autoChk = typeof document !== "undefined" && document.getElementById ? document.getElementById("chkAutoStructureImport") : null;
    const autoStruct = autoChk ? !!autoChk.checked : true;
    return ensureSongStructure(filtered, hasExplicitHeaders, autoStruct);
  }

  function importChordText(rawText) {
    const secs = parseChordProgressionText(rawText);
    if (!secs.length) {
      showToast("No se reconocieron acordes válidos (ej: C G Am F o Do Sol Lam Fa)");
      return false;
    }
    if (window.StudioUI) window.StudioUI.pushUndoSnapshot();
    stopPlayback();
    state.sections = secs;
    state.selectedSectionIdx = 0;
    state.selectedChordIdx = 0;
    renderSequencer();
    if (window.StudioUI) window.StudioUI.renderAllStudio();
    const totalCh = secs.reduce((a, s) => a + s.chords.length, 0);
    showToast(`Importados ${totalCh} acordes en ${secs.length} sección(es)`);
    return true;
  }

  // ============================================================
  // 3. IMPORTADOR BINARIO DE ARCHIVO MIDI (.mid — SMF 0 y 1)
  // ============================================================
  function parseMidiArrayBuffer(arrayBuffer) {
    const bytes = new Uint8Array(arrayBuffer);
    if (bytes.length < 14 || String.fromCharCode(...bytes.slice(0, 4)) !== "MThd") {
      throw new Error("Archivo MIDI no válido");
    }
    const readU16 = (p) => (bytes[p] << 8) | bytes[p + 1];
    const readU32 = (p) => ((bytes[p] << 24) | (bytes[p + 1] << 16) | (bytes[p + 2] << 8) | bytes[p + 3]) >>> 0;

    const numTracks = readU16(10);
    const ticksPerQuarter = readU16(12) & 0x7FFF || 480;
    let pos = 8 + readU32(4);

    let bpm = 100;
    let timeSig = "4/4";
    const notes = [];

    for (let t = 0; t < numTracks && pos + 8 <= bytes.length; t++) {
      if (String.fromCharCode(...bytes.slice(pos, pos + 4)) !== "MTrk") break;
      const trkLen = readU32(pos + 4);
      const trkEnd = Math.min(bytes.length, pos + 8 + trkLen);
      let p = pos + 8;
      let tick = 0;
      let runningStatus = 0;
      const openNotes = new Map();

      const readVLQ = () => {
        let val = 0;
        while (p < trkEnd) {
          const b = bytes[p++];
          val = (val << 7) | (b & 0x7F);
          if (!(b & 0x80)) break;
        }
        return val;
      };

      while (p < trkEnd) {
        tick += readVLQ();
        if (p >= trkEnd) break;
        let status = bytes[p];
        if (status & 0x80) {
          p++;
          if (status < 0xF0) runningStatus = status;
        } else {
          status = runningStatus;
        }

        if (status === 0xFF) {
          const metaType = bytes[p++];
          const len = readVLQ();
          if (metaType === 0x51 && len === 3 && p + 3 <= trkEnd) {
            const us = (bytes[p] << 16) | (bytes[p + 1] << 8) | bytes[p + 2];
            if (us > 0) bpm = Math.max(40, Math.min(220, Math.round(60000000 / us)));
          } else if (metaType === 0x58 && len >= 2 && p + 2 <= trkEnd) {
            const num = bytes[p];
            const den = Math.pow(2, bytes[p + 1]);
            const candidate = `${num}/${den}`;
            timeSig = (window.StudioAudio && StudioAudio.TIME_SIG_META && StudioAudio.TIME_SIG_META[candidate]) ? candidate : "4/4";
          }
          p += len;
        } else if (status === 0xF0 || status === 0xF7) {
          const len = readVLQ();
          p += len;
        } else {
          const cmd = status & 0xF0;
          const ch = status & 0x0F;
          if (cmd === 0xC0 || cmd === 0xD0) {
            p += 1;
          } else if (p + 2 <= trkEnd) {
            const d1 = bytes[p++];
            const d2 = bytes[p++];
            if (ch !== 9) { // Ignorar canal 10 de percusión para armonía/melodía
              if (cmd === 0x90 && d2 > 0) {
                openNotes.set(`${ch}:${d1}`, { track: t, midi: d1, startTick: tick, vel: d2 / 127 });
              } else if (cmd === 0x80 || (cmd === 0x90 && d2 === 0)) {
                const key = `${ch}:${d1}`;
                const st = openNotes.get(key);
                if (st) {
                  notes.push({ ...st, endTick: Math.max(tick, st.startTick + ticksPerQuarter / 4) });
                  openNotes.delete(key);
                }
              }
            }
          }
        }
      }
      pos = trkEnd;
    }

    return { bpm, timeSig, ticksPerQuarter, notes };
  }

  function importMidiFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = parseMidiArrayBuffer(reader.result);
        if (!parsed.notes.length) {
          showToast("El archivo MIDI no contiene notas musicales");
          return;
        }
        const tsMeta = window.StudioAudio ? StudioAudio.getTimeSigMeta(parsed.timeSig) : { beatsPerBar: 4, eighthsPerBar: 8 };
        const beatsPerBar = tsMeta.beatsPerBar;
        const barChordDur = Math.max(1, Math.round(beatsPerBar));
        const maxTick = Math.max(...parsed.notes.map(n => n.endTick));
        const totalBars = Math.min(16, Math.max(1, Math.ceil(maxTick / (parsed.ticksPerQuarter * beatsPerBar))));

        const chords = [];
        const melody = [];

        for (let b = 0; b < totalBars; b++) {
          const tStart = b * beatsPerBar * parsed.ticksPerQuarter;
          const tEnd = (b + 1) * beatsPerBar * parsed.ticksPerQuarter;
          const barNotes = parsed.notes.filter(n => n.startTick < tEnd && n.endTick > tStart);
          const midis = barNotes.map(n => n.midi);
          let detected = (window.StudioTheory && midis.length >= 3)
            ? StudioTheory.detectChordFromMidiNotes(midis)
            : null;
          if (!detected) {
            const low = midis.length ? Math.min(...midis) : 60;
            detected = { root: mod12(low), quality: "maj", bass: null };
          }
          chords.push({
            root: detected.root,
            quality: detected.quality,
            duration: barChordDur,
            inversion: 0,
            bass: typeof detected.bass === "number" ? detected.bass : null
          });
        }

        // Extraer línea melódica superior (notas agudas >= C4 o pista secundaria)
        const trackCounts = new Map();
        parsed.notes.forEach(n => trackCounts.set(n.track, (trackCounts.get(n.track) || 0) + 1));
        const melSource = trackCounts.size > 1
          ? parsed.notes.filter(n => n.track >= 1)
          : parsed.notes.filter(n => n.midi >= 64);

        const maxEighths = totalBars * tsMeta.eighthsPerBar;
        melSource.forEach(n => {
          const step = Math.round((n.startTick / parsed.ticksPerQuarter) * 2);
          if (step < 0 || step >= maxEighths) return;
          const len = Math.max(1, Math.min(4, Math.round(((n.endTick - n.startTick) / parsed.ticksPerQuarter) * 2)));
          let m = n.midi;
          while (m > 79) m -= 12;
          while (m < 60) m += 12;
          if (!melody.some(x => x.step === step && x.midi === m)) {
            melody.push({ step, midi: m, len, vel: Math.max(0.65, n.vel || 0.85) });
          }
        });

        if (window.StudioUI) window.StudioUI.pushUndoSnapshot();
        stopPlayback();
        state.bpm = parsed.bpm;
        state.timeSignature = parsed.timeSig;
        const tsEl = document.getElementById("timeSigSelect");
        if (tsEl) tsEl.value = state.timeSignature;
        state.sections = [{
          id: `sec-${nextSectionUid++}`,
          title: file.name.replace(/\.mid$/i, "").slice(0, 32),
          repeat: 1,
          variation: 1,
          dynamics: "mf",
          mute: { chords: false, bass: false, drums: false, melody: false },
          pedalTone: null,
          modulatePivot: true,
          drumFill: true,
          customDrums: null,
          harmonyInterval: 0,
          lyrics: "",
          melody,
          chords
        }];
        state.selectedSectionIdx = 0;
        state.selectedChordIdx = 0;
        renderSequencer();
        if (window.StudioUI) window.StudioUI.renderAllStudio();
        showToast(`MIDI importado: ${chords.length} compases, ${melody.length} notas de melodía (${parsed.bpm} BPM)`);
      } catch (err) {
        console.error(err);
        showToast("Error al leer el archivo MIDI");
      }
    };
    reader.readAsArrayBuffer(file);
  }

  // ============================================================
  // 4. DIAPASÓN COMPLETO DE GUITARRA (12 TRASTES — ESCALA ACTIVA)
  // ============================================================
  function renderScaleFretboard(activeChord = null) {
    const host = document.getElementById("scaleNeckHost");
    if (!host) return;

    const tuning = [64, 59, 55, 50, 45, 40]; // e B G D A E (arriba a abajo)
    const strNames = ["e", "B", "G", "D", "A", "E"];
    const scalePcs = new Set(StudioTheory.getActiveScalePitchClasses());
    const tonicPc = StudioTheory.getActiveTonicRoot();
    const sec = state.sections[state.selectedSectionIdx];
    const ch = activeChord || (sec && sec.chords[state.selectedChordIdx]) || { root: tonicPc, quality: "maj" };
    const chordPcs = new Set(getQualityObj(ch.quality).intervals.map(iv => mod12(ch.root + iv)));

    const numFrets = 12;
    const w = 780, h = 172;
    const padL = 40, padR = 16, padT = 20, padB = 24;
    const gridW = w - padL - padR;
    const gridH = h - padT - padB;
    const fretW = gridW / numFrets;
    const strGap = gridH / 5;

    let svg = `<svg class="scale-neck-svg" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg">`;
    svg += `<rect x="${padL}" y="${padT}" width="${gridW}" height="${gridH}" rx="4" fill="#0f172a" stroke="#334155"/>`;

    // Marcadores de traste (3, 5, 7, 9, 12)
    [3, 5, 7, 9, 12].forEach(f => {
      const cx = padL + (f - 0.5) * fretW;
      if (f === 12) {
        svg += `<circle cx="${cx}" cy="${padT + gridH * 0.3}" r="4" fill="#334155"/>`;
        svg += `<circle cx="${cx}" cy="${padT + gridH * 0.7}" r="4" fill="#334155"/>`;
      } else {
        svg += `<circle cx="${cx}" cy="${padT + gridH * 0.5}" r="4.5" fill="#334155"/>`;
      }
    });

    // Cejuela + Trastes verticales + números
    svg += `<line x1="${padL}" y1="${padT}" x2="${padL}" y2="${padT + gridH}" stroke="#f8fafc" stroke-width="4"/>`;
    for (let f = 1; f <= numFrets; f++) {
      const x = padL + f * fretW;
      svg += `<line x1="${x.toFixed(1)}" y1="${padT}" x2="${x.toFixed(1)}" y2="${padT + gridH}" stroke="#475569" stroke-width="1.2"/>`;
      svg += `<text x="${(x - fretW / 2).toFixed(1)}" y="${h - 6}" text-anchor="middle" fill="#94a3b8" font-size="9.5" font-weight="700">${f}</text>`;
    }

    // Cuerdas horizontales
    for (let s = 0; s < 6; s++) {
      const y = padT + s * strGap;
      svg += `<line x1="${padL}" y1="${y}" x2="${padL + gridW}" y2="${y}" stroke="#64748b" stroke-width="${(1 + s * 0.22).toFixed(2)}"/>`;
      svg += `<text x="11" y="${y + 3.5}" text-anchor="middle" fill="#94a3b8" font-size="10.5" font-weight="800">${strNames[s]}</text>`;
    }

    // Todas las notas cromáticas (escala + acorde + sostenidos/bemoles) clicables con etiqueta completa
    for (let s = 0; s < 6; s++) {
      const y = padT + s * strGap;
      for (let f = 0; f <= numFrets; f++) {
        const midi = tuning[s] + f;
        const pc = mod12(midi);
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
        const radius = isChromatic ? "8.8" : "10.2";
        const fontSize = label.length <= 2 ? "8.0" : (label.length === 3 ? "6.7" : "5.8");
        const dotCls = isChromatic ? "neck-note-dot is-chromatic" : "neck-note-dot";

        svg += `<g class="${dotCls}" data-midi="${midi}" style="cursor:pointer;">
          <title>${label} (traste ${f}, cuerda ${strNames[s]})</title>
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
        dot.classList.remove("is-hit");
        void dot.getBoundingClientRect();
        dot.classList.add("is-hit");
        clearTimeout(dot._hitTimer);
        dot._hitTimer = setTimeout(() => dot.classList.remove("is-hit"), 450);

        const ctx = getAudioCtx();
        const mixer = StudioAudio.getMixer(ctx, state.fx);
        StudioAudio.playChordHybrid(ctx, mixer.chordsIn, [midi], ctx.currentTime, 0.9, 0.9, "guitar", 0, false);
        if (window.StudioCompose) window.StudioCompose.captureLiveNote(midi);
      });
    });
  }

  // ============================================================
  // 5. AFINADOR CROMÁTICO EN VIVO (TUNER CON AGUJA ±CENTS)
  // ============================================================
  let tunerActive = false;
  let tunerStream = null;
  let tunerRaf = null;

  function detectTunerHz(buf, sampleRate) {
    let rms = 0;
    for (let i = 0; i < buf.length; i++) rms += buf[i] * buf[i];
    if (Math.sqrt(rms / buf.length) < 0.015) return -1;
    const minLag = Math.floor(sampleRate / 1100);
    const maxLag = Math.floor(sampleRate / 70);
    let bestLag = -1, bestCorr = 0;
    for (let lag = minLag; lag < Math.min(maxLag, buf.length / 2); lag++) {
      let sum = 0, n1 = 0, n2 = 0;
      for (let i = 0; i < buf.length / 2; i++) {
        sum += buf[i] * buf[i + lag];
        n1 += buf[i] * buf[i];
        n2 += buf[i + lag] * buf[i + lag];
      }
      const c = (n1 * n2 > 0) ? sum / Math.sqrt(n1 * n2) : 0;
      if (c > bestCorr) { bestCorr = c; bestLag = lag; }
    }
    return bestCorr > 0.78 && bestLag > 0 ? sampleRate / bestLag : -1;
  }

  function stopTuner() {
    tunerActive = false;
    cancelAnimationFrame(tunerRaf);
    if (tunerStream) { tunerStream.getTracks().forEach(t => t.stop()); tunerStream = null; }
    const btn = document.getElementById("btnToggleTuner");
    if (btn) { btn.classList.remove("danger"); btn.textContent = "🎯 Activar Afinador"; }
  }

  async function toggleTuner() {
    if (tunerActive) { stopTuner(); return; }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showToast("Micrófono no disponible en este contexto");
      return;
    }
    try {
      const ctx = getAudioCtx();
      tunerStream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      const src = ctx.createMediaStreamSource(tunerStream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 4096;
      src.connect(analyser);
      const buf = new Float32Array(analyser.fftSize);
      tunerActive = true;
      const btn = document.getElementById("btnToggleTuner");
      if (btn) { btn.classList.add("danger"); btn.textContent = "⏹ Detener Afinador"; }

      const loop = () => {
        if (!tunerActive) return;
        analyser.getFloatTimeDomainData(buf);
        const hz = detectTunerHz(buf, ctx.sampleRate);
        const noteEl = document.getElementById("tunerNoteDisplay");
        const hzEl = document.getElementById("tunerHzDisplay");
        const needle = document.getElementById("tunerNeedle");
        if (hz > 0) {
          const exactMidi = 69 + 12 * Math.log2(hz / 440);
          const nearest = Math.round(exactMidi);
          const cents = Math.round((exactMidi - nearest) * 100);
          const oct = Math.floor(nearest / 12) - 1;
          const inTune = Math.abs(cents) <= 5;
          if (noteEl) {
            noteEl.textContent = `${getNoteLabel(nearest)}${oct}`;
            noteEl.style.color = inTune ? "#10b981" : (Math.abs(cents) <= 15 ? "#f59e0b" : "#38bdf8");
          }
          if (hzEl) hzEl.textContent = `${hz.toFixed(1)} Hz (${cents > 0 ? "+" : ""}${cents} cents)`;
          if (needle) {
            const pct = Math.max(4, Math.min(96, 50 + cents));
            needle.style.left = `${pct}%`;
            needle.style.background = inTune ? "#10b981" : "#f59e0b";
          }
        }
        tunerRaf = requestAnimationFrame(loop);
      };
      tunerRaf = requestAnimationFrame(loop);
    } catch (_) {
      showToast("Permiso de micrófono denegado para afinador");
      stopTuner();
    }
  }

  // ============================================================
  // 6. CURSOR EN VIVO SOBRE LA PARTITURA MULTI-INSTRUMENTO
  // ============================================================
  function highlightLiveSheetBar(activeItem, eighthStepInSec) {
    const host = document.getElementById("sheetMusicHost");
    if (!host) return;
    host.querySelectorAll(".sheet-bar-hit.playing").forEach(el => el.classList.remove("playing"));
    if (!activeItem || eighthStepInSec < 0) return;
    const eighthsPerBar = StudioAudio.getTimeSigMeta(state.timeSignature || "4/4").eighthsPerBar;
    const barInSec = Math.floor(eighthStepInSec / eighthsPerBar);
    const hit = host.querySelector(`.sheet-bar-hit[data-sec="${activeItem.secIdx}"][data-bar="${barInSec}"]`);
    if (hit) hit.classList.add("playing");
  }

  // ============================================================
  // 7. VÚMETRO ESTÉREO L/R EN TIEMPO REAL (bajo consumo en reposo)
  // ============================================================
  let vuBufL = null, vuBufR = null, vuTimer = null;
  function startVuMeterLoop() {
    const canvas = document.getElementById("vuMeterCanvas");
    if (!canvas) return;
    const g = canvas.getContext("2d");
    let wasIdle = false;

    const scheduleNext = (idle) => {
      if (document.hidden) return;
      if (idle) {
        vuTimer = setTimeout(() => { vuTimer = null; draw(); }, 260);
      } else {
        requestAnimationFrame(draw);
      }
    };

    const draw = () => {
      let lvL = 0, lvR = 0;
      const isPlayingNow = typeof state !== "undefined" && !!state.isPlaying;
      if (typeof audioCtx !== "undefined" && audioCtx && window.StudioAudio && StudioAudio.getExistingMixer) {
        const mixer = StudioAudio.getExistingMixer(audioCtx);
        if (mixer && mixer.analyserL && mixer.analyserR) {
          if (!vuBufL) {
            vuBufL = new Float32Array(mixer.analyserL.fftSize);
            vuBufR = new Float32Array(mixer.analyserR.fftSize);
          }
          mixer.analyserL.getFloatTimeDomainData(vuBufL);
          mixer.analyserR.getFloatTimeDomainData(vuBufR);
          let sL = 0, sR = 0;
          // Muestreo cada 4 samples reduce 75% de costo RMS con precisión visual idéntica
          for (let i = 0; i < vuBufL.length; i += 4) {
            sL += vuBufL[i] * vuBufL[i];
            sR += vuBufR[i] * vuBufR[i];
          }
          const n = vuBufL.length / 4;
          lvL = Math.min(1, Math.sqrt(sL / n) * 3.2);
          lvR = Math.min(1, Math.sqrt(sR / n) * 3.2);
        }
      }

      const isIdle = !isPlayingNow && lvL < 0.002 && lvR < 0.002;
      if (isIdle && wasIdle) {
        scheduleNext(true);
        return;
      }
      wasIdle = isIdle;

      const w = canvas.width, h = canvas.height;
      g.clearRect(0, 0, w, h);
      g.fillStyle = "rgba(15, 23, 42, 0.9)";
      g.fillRect(0, 0, w, h);

      // Vúmetro vertical: dos columnas (L/R), segmentos que suben desde abajo
      const drawBar = (lv, x, bw) => {
        const segs = 10;
        const segH = (h - 4) / segs;
        const lit = Math.round(lv * segs);
        for (let i = 0; i < segs; i++) {
          if (i < lit) {
            g.fillStyle = i >= 8 ? "#ef4444" : (i >= 6 ? "#f59e0b" : "#10b981");
          } else {
            g.fillStyle = "rgba(51, 65, 85, 0.5)";
          }
          g.fillRect(x, h - 2 - (i + 1) * segH + 1, bw, segH - 1.2);
        }
      };
      drawBar(lvL, 2, 6.5);
      drawBar(lvR, 9.5, 6.5);
      scheduleNext(isIdle);
    };

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        if (vuTimer) { clearTimeout(vuTimer); vuTimer = null; }
      } else {
        draw();
      }
    });

    draw();
  }

  // ============================================================
  // 8. LOOP A–B (RANGO DE COMPASES)
  // ============================================================
  function getLoopRangeSteps(plan) {
    if (!state.loopAB || !state.loopAB.enabled || !plan || !plan.items.length) return null;
    const total = plan.items.length;
    const aIdx = Math.max(0, Math.min(total - 1, (state.loopAB.startBar || 1) - 1));
    const bIdx = Math.max(aIdx, Math.min(total - 1, (state.loopAB.endBar || total) - 1));
    const startStep = Math.round(plan.items[aIdx].startBeat * 4);
    const endStep = Math.round(plan.items[bIdx].endBeat * 4);
    return endStep > startStep ? { startStep, endStep } : null;
  }

  // ============================================================
  // 9. TEMA CLARO / OSCURO + ATAJOS DAW + MODAL AYUDA (?)
  // ============================================================
  function applyTheme(theme) {
    const isLight = theme === "light";
    document.body.classList.toggle("theme-light", isLight);
    const btn = document.getElementById("btnThemeToggle");
    if (btn) btn.textContent = isLight ? "🌙 Oscuro" : "☀ Claro";
    try { localStorage.setItem(THEME_KEY, isLight ? "light" : "dark"); } catch (_) {}
  }

  function openModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.add("open");
  }
  function closeModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.remove("open");
    if (id === "tunerModal") stopTuner();
  }

  function onStudioUpdated() {
    const instPane = document.getElementById("paneInstruments");
    if (!instPane || instPane.classList.contains("active")) {
      renderScaleFretboard();
    }
    scheduleAutoSave();
  }

  function initPro() {
    // Asegurar tema oscuro por defecto (sin botón de cambio a claro)
    document.body.classList.remove("theme-light");
    try { localStorage.removeItem(THEME_KEY); } catch (_) {}

    // Modal Ayuda / Atajos y Modal Afinador
    document.getElementById("btnHelpModal")?.addEventListener("click", () => openModal("helpModal"));
    document.getElementById("btnOpenTunerModal")?.addEventListener("click", () => openModal("tunerModal"));
    document.querySelectorAll("[data-close-modal]").forEach(btn => {
      btn.addEventListener("click", () => closeModal(btn.dataset.closeModal));
    });
    document.querySelectorAll(".pro-modal-backdrop").forEach(bd => {
      bd.addEventListener("click", (e) => { if (e.target === bd) closeModal(bd.id); });
    });

    // Modal Importar Acordes por Texto + chips de estructura rápida
    document.getElementById("btnOpenTextImport")?.addEventListener("click", () => openModal("textImportModal"));
    document.querySelectorAll("#structTagBar [data-insert-tag]").forEach(btn => {
      btn.addEventListener("click", () => {
        const ta = document.getElementById("textImportArea");
        if (!ta) return;
        const tag = btn.dataset.insertTag;
        const start = ta.selectionStart ?? ta.value.length;
        const end = ta.selectionEnd ?? ta.value.length;
        const prefix = start > 0 && ta.value[start - 1] !== "\n" ? "\n\n" : "";
        const insert = `${prefix}${tag}\n`;
        ta.value = ta.value.slice(0, start) + insert + ta.value.slice(end);
        const pos = start + insert.length;
        ta.focus();
        ta.setSelectionRange(pos, pos);
      });
    });
    document.getElementById("btnApplyTextImport")?.addEventListener("click", () => {
      const ta = document.getElementById("textImportArea");
      if (ta && importChordText(ta.value)) closeModal("textImportModal");
    });

    // Importar archivo .mid
    const midiFileInp = document.getElementById("importMidiInput");
    document.getElementById("btnImportMidi")?.addEventListener("click", () => midiFileInp && midiFileInp.click());
    midiFileInp?.addEventListener("change", (e) => {
      if (e.target.files && e.target.files[0]) importMidiFile(e.target.files[0]);
      e.target.value = "";
    });

    // Piano Roll Polifónico toggle
    document.getElementById("btnRollPoly")?.addEventListener("click", (e) => {
      state.polyphonicRoll = !state.polyphonicRoll;
      e.currentTarget.classList.toggle("active", state.polyphonicRoll);
      e.currentTarget.textContent = state.polyphonicRoll ? "Polifónico: ON" : "Polifónico: OFF";
      showToast(state.polyphonicRoll ? "Piano Roll Polifónico (múltiples notas por paso)" : "Piano Roll Monofónico");
    });

    // Loop A–B controles
    const syncLoopAB = () => {
      state.loopAB.enabled = !!document.getElementById("chkLoopAB")?.checked;
      state.loopAB.startBar = Math.max(1, parseInt(document.getElementById("loopBarA")?.value, 10) || 1);
      state.loopAB.endBar = Math.max(state.loopAB.startBar, parseInt(document.getElementById("loopBarB")?.value, 10) || 4);
    };
    document.getElementById("chkLoopAB")?.addEventListener("change", () => {
      syncLoopAB();
      showToast(state.loopAB.enabled ? `Loop A–B activo (compás ${state.loopAB.startBar} a ${state.loopAB.endBar})` : "Loop A–B desactivado");
    });
    document.getElementById("loopBarA")?.addEventListener("change", syncLoopAB);
    document.getElementById("loopBarB")?.addEventListener("change", syncLoopAB);

    // Afinador cromático + cuerdas de referencia
    document.getElementById("btnToggleTuner")?.addEventListener("click", toggleTuner);
    document.querySelectorAll("[data-ref-midi]").forEach(btn => {
      btn.addEventListener("click", () => {
        const m = parseInt(btn.dataset.refMidi, 10);
        const ctx = getAudioCtx();
        const mixer = StudioAudio.getMixer(ctx, state.fx);
        StudioAudio.playChordHybrid(ctx, mixer.chordsIn, [m], ctx.currentTime, 1.4, 0.9, "guitar", 0, false);
      });
    });

    // Atajos de teclado DAW
    document.addEventListener("keydown", (e) => {
      if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
      if (e.key === "Escape") {
        document.querySelectorAll(".pro-modal-backdrop.open").forEach(m => m.classList.remove("open"));
        return;
      }
      if (e.key === "?") {
        const hm = document.getElementById("helpModal");
        if (hm) hm.classList.toggle("open");
        return;
      }
      if (e.key === "ArrowLeft") {
        const sec = state.sections[state.selectedSectionIdx];
        if (sec && state.selectedChordIdx > 0) {
          e.preventDefault();
          state.selectedChordIdx--;
          const ch = sec.chords[state.selectedChordIdx];
          if (ch) playChordSound(ch.root, ch.quality, 0.7, ch.bass, ch.inversion);
          renderSequencer();
        }
      } else if (e.key === "ArrowRight") {
        const sec = state.sections[state.selectedSectionIdx];
        if (sec && state.selectedChordIdx < sec.chords.length - 1) {
          e.preventDefault();
          state.selectedChordIdx++;
          const ch = sec.chords[state.selectedChordIdx];
          if (ch) playChordSound(ch.root, ch.quality, 0.7, ch.bass, ch.inversion);
          renderSequencer();
        }
      } else if (e.key === "Delete" || e.key === "Backspace") {
        const sec = state.sections[state.selectedSectionIdx];
        if (sec && state.selectedChordIdx >= 0 && sec.chords.length > 0) {
          e.preventDefault();
          if (window.StudioUI) window.StudioUI.pushUndoSnapshot();
          sec.chords.splice(state.selectedChordIdx, 1);
          ensureSelectionValid();
          renderSequencer();
          syncLivePlaybackPlan();
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "d") {
        e.preventDefault();
        document.getElementById("btnDupChord")?.click();
      } else if (!e.ctrlKey && !e.metaKey && e.key.toLowerCase() === "m") {
        const chk = document.getElementById("chkMetronome");
        if (chk) { chk.checked = !chk.checked; state.metronome = chk.checked; showToast(state.metronome ? "Metrónomo ON" : "Metrónomo OFF"); }
      } else if (!e.ctrlKey && !e.metaKey && e.key.toLowerCase() === "l") {
        const chk = document.getElementById("chkLoop");
        if (chk) { chk.checked = !chk.checked; state.loop = chk.checked; showToast(state.loop ? "Bucle ON" : "Bucle OFF"); }
      }
    });

    renderScaleFretboard();
    startVuMeterLoop();
    setTimeout(() => { booted = true; }, 400);
  }

  window.StudioPro = {
    parseChordProgressionText,
    importChordText,
    parseMidiArrayBuffer,
    importMidiFile,
    renderScaleFretboard,
    highlightLiveSheetBar,
    getLoopRangeSteps,
    openModal,
    closeModal,
    onStudioUpdated,
    initPro
  };
})();

