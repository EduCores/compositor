/* ============================================================
   STUDIO-AI.JS — MOTOR DE COMPOSICIÓN ASISTIDA POR IA
   Empapado 100% en Compositor v1:
   - Círculo de Quintas, 9 modos, 8 compases, 25 estilos, 19 calidades
   - Secciones estructuradas, dinámicas, mutes, walking bass, 2ª voz
   - Piano Roll MIDI, Letra ChordPro, Estética Master FX
   - Multi-proveedor: Gemini · OpenAI · OpenRouter · Ollama · Proxy
   - Modo sin API Key: Copiar Prompt Maestro + Pegar JSON
   ============================================================ */
(function () {
  "use strict";

  const AI_CFG_KEY = "compositor_ai_cfg_v1";

  const PROVIDER_DEFAULTS = {
    gemini:     { label: "Google Gemini",           model: "gemini-3.8-flash", endpoint: "https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent", needsKey: true },
    openai:     { label: "OpenAI",                  model: "gpt-4o-mini",      endpoint: "https://api.openai.com/v1/chat/completions", needsKey: true },
    openrouter: { label: "OpenRouter",              model: "google/gemini-3.8-flash", endpoint: "https://openrouter.ai/api/v1/chat/completions", needsKey: true },
    ollama:     { label: "Ollama Local (PC)",       model: "qwen2.5:7b",       endpoint: "http://localhost:11434/api/chat", needsKey: false },
    proxy:      { label: "Proxy Propio (Worker)",   model: "gemini-3.8-flash", endpoint: "https://tu-worker.workers.dev/api/compose", needsKey: false }
  };

  const PC_TO_CHORD_NAME = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"];

  const VALID_MODES = ["major", "minor", "dorian", "phrygian", "lydian", "mixolydian", "harmonicMinor", "pentatonicMaj", "pentatonicMin"];
  const VALID_TIME_SIGS = ["4/4", "2/4", "2/2", "3/4", "3/8", "5/4", "6/8", "7/8"];
  const VALID_DYNAMICS = ["pp", "p", "mf", "f", "ff"];
  const VALID_BASS_STYLES = ["style", "walking", "arpeggio", "slap", "reggae"];
  const VALID_SOUNDS = ["grand", "epiano", "guitar", "steel", "pad", "pluck"];
  const VALID_MELODY_TIMBRES = ["piano", "epiano", "guitar", "flute", "violin", "sax", "bell", "lead"];
  const VALID_AESTHETICS = ["studio", "lofi", "ambient", "synthwave", "chiptune"];
  const VALID_QUALITIES = ["maj", "min", "7", "maj7", "m7", "dim", "aug", "sus2", "sus4", "add9", "6", "m6", "maj9", "m9", "9", "11", "13", "m7b5", "7b9"];

  const NOTE_NAME_TO_PC = {
    c: 0, do: 0, "c#": 1, "do#": 1, db: 1, reb: 1,
    d: 2, re: 2, "d#": 3, "re#": 3, eb: 3, mib: 3,
    e: 4, mi: 4, fb: 4, fab: 4, "e#": 5, "mi#": 5,
    f: 5, fa: 5, "f#": 6, "fa#": 6, gb: 6, solb: 6,
    g: 7, sol: 7, "g#": 8, "sol#": 8, ab: 8, lab: 8,
    a: 9, la: 9, "a#": 10, "la#": 10, bb: 10, sib: 10,
    b: 11, si: 11, cb: 11, dob: 11, "b#": 0, "si#": 0
  };

  const QUALITY_ALIASES = {
    "": "maj", major: "maj", mayor: "maj", M: "maj",
    m: "min", minor: "min", menor: "min", "-": "min",
    dom7: "7", min7: "m7", "-7": "m7",
    M7: "maj7", major7: "maj7", delta7: "maj7",
    o: "dim", "°": "dim", dim7: "dim", diminished: "dim",
    "+": "aug", augmented: "aug",
    sus: "sus4", "2": "sus2", "4": "sus4",
    min6: "m6", min9: "m9", M9: "maj9",
    "ø": "m7b5", "ø7": "m7b5", "m7-5": "m7b5", halfdim: "m7b5",
    "7-9": "7b9", "7♭9": "7b9"
  };

  let aiConfig = {
    provider: "gemini",
    model: PROVIDER_DEFAULTS.gemini.model,
    endpoint: PROVIDER_DEFAULTS.gemini.endpoint,
    apiKey: ""
  };

  let lastGeneratedJsonText = "";
  let isBusy = false;

  // ============================================================
  // 1. CONFIGURACIÓN PERSISTENTE (SOLO LOCAL EN NAVEGADOR)
  // ============================================================
  const DEPRECATED_GEMINI_MODELS = new Set(["gemini-2.5-flash", "gemini-2.0-flash", "gemini-1.5-flash", "gemini-1.5-pro"]);

  function loadAiConfig() {
    try {
      const raw = localStorage.getItem(AI_CFG_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && PROVIDER_DEFAULTS[parsed.provider]) {
          let loadedModel = parsed.model || PROVIDER_DEFAULTS[parsed.provider].model;
          if ((parsed.provider === "gemini" || parsed.provider === "proxy") && DEPRECATED_GEMINI_MODELS.has(loadedModel)) {
            loadedModel = PROVIDER_DEFAULTS[parsed.provider].model;
          }
          aiConfig = {
            provider: parsed.provider,
            model: loadedModel,
            endpoint: parsed.endpoint || PROVIDER_DEFAULTS[parsed.provider].endpoint,
            apiKey: parsed.apiKey || ""
          };
          if (loadedModel !== parsed.model) {
            try { localStorage.setItem(AI_CFG_KEY, JSON.stringify(aiConfig)); } catch (_) {}
          }
        }
      }
    } catch (_) {}
    return aiConfig;
  }

  function saveAiConfig(next) {
    aiConfig = { ...aiConfig, ...next };
    try { localStorage.setItem(AI_CFG_KEY, JSON.stringify(aiConfig)); } catch (_) {}
  }

  // ============================================================
  // 2. CONOCIMIENTO COMPLETO DEL PROYECTO (SYSTEM PROMPT + CONTEXTO)
  // ============================================================
  function getAvailableStylesList() {
    if (typeof STYLE_PATTERNS !== "undefined") return Object.keys(STYLE_PATTERNS);
    return ["Pop 1", "Pop 2", "Pop 3", "Rock 1", "Melódico 1", "Hip hop 1", "Disco 1", "Reggae 1", "Jazz 1", "Blues 1", "Clásico 1"];
  }

  function buildCurrentSongContext() {
    try {
      const item = (typeof CIRCLE_DATA !== "undefined" && CIRCLE_DATA[state.selectedIndex]) || { majAng: "C", minAng: "Am", root: 0 };
      return {
        keyIndex: state.selectedIndex,
        keyName: state.isMinorCenter ? item.minAng : item.majAng,
        isMinorCenter: !!state.isMinorCenter,
        mode: state.mode || "major",
        bpm: state.bpm || 100,
        timeSignature: state.timeSignature || "4/4",
        style: state.style || "Pop 1",
        masterCharacter: state.masterCharacter || "studio",
        sections: (state.sections || []).map(sec => ({
          title: sec.title || "Verso",
          repeat: sec.repeat || 1,
          variation: sec.variation || 1,
          dynamics: sec.dynamics || "mf",
          bassStyle: sec.bassStyle || "style",
          harmonyInterval: sec.harmonyInterval || 0,
          mute: sec.mute || { chords: false, bass: false, drums: false, melody: false },
          chords: (sec.chords || []).map(c => ({
            root: c.root,
            quality: c.quality,
            duration: c.duration,
            inversion: c.inversion || 0,
            bass: typeof c.bass === "number" ? c.bass : null
          })),
          melody: (sec.melody || []).slice(0, 64),
          lyrics: sec.lyrics || ""
        }))
      };
    } catch (_) {
      return {};
    }
  }

  function buildSystemPrompt(action = "compose") {
    const stylesStr = getAvailableStylesList().join(", ");
    return [
      "Eres el compositor musical y arreglista experto integrado dentro de la aplicación 'Compositor'.",
      "RESPONDE ÚNICAMENTE con un objeto JSON válido (sin markdown, sin explicaciones fuera del JSON).",
      "",
      "=== CAPACIDADES EXACTAS DEL MOTOR DE COMPOSITOR ===",
      "- Tonalidad del Círculo de Quintas (`keyIndex` 0..11): 0=C/Am, 1=G/Em, 2=D/Bm, 3=A/F#m, 4=E/C#m, 5=B/G#m, 6=F#/D#m (o Gb/Ebm), 7=Db/Bbm, 8=Ab/Fm, 9=Eb/Cm, 10=Bb/Gm, 11=F/Dm.",
      "- `isMinorCenter`: true para tonalidad menor, false para mayor.",
      `- \`mode\`: uno de [${VALID_MODES.join(", ")}].`,
      `- \`bpm\`: entero entre 40 y 220.`,
      `- \`timeSignature\`: uno de [${VALID_TIME_SIGS.join(", ")}].`,
      `- \`style\`: uno EXACTO de [${stylesStr}].`,
      `- \`sound\` (timbre de acordes): uno de [${VALID_SOUNDS.join(", ")}].`,
      `- \`melodyTimbre\`: uno de [${VALID_MELODY_TIMBRES.join(", ")}].`,
      `- \`masterCharacter\`: uno de [${VALID_AESTHETICS.join(", ")}].`,
      `- \`openVoicing\`: boolean (true para Drop-2 amplio, false para voicing cerrado).`,
      "- Acordes (`chords`): cada acorde tiene `{ \"root\": 0..11 (C=0,C#=1,D=2,Eb=3,E=4,F=5,F#=6,G=7,Ab=8,A=9,Bb=10,B=11), \"quality\": calidad, \"duration\": 1..16 (tiempos de negra), \"inversion\": 0..3, \"bass\": null o 0..11 }`.",
      `- \`quality\` válidas: [${VALID_QUALITIES.join(", ")}].`,
      "- Secciones (`sections`): usa títulos estructurales claros (`Intro`, `Verso`, `Pre-coro`, `Coro`, `Puente`, `Solo`, `Cierre`).",
      "  Cada sección admite: `title`, `repeat` (1..4), `variation` (1..4), `dynamics` (`pp|p|mf|f|ff`), `bassStyle` (`style|walking|arpeggio|slap|reggae`), `pedalTone` (`null` o `0..11`), `drumFill` (`true|false`), `harmonyInterval` (`0|3|6|-3`), `mute` (`{chords,bass,drums,melody}`), `chords`, `melodyAbc`, `lyrics`.",
      "- Melodía en notación musical ABC (`melodyAbc`): escribe SIEMPRE la melodía en notación ABC estándar con unidad L:1/8 (1 unidad = 1 corchea, 2 = negra, 4 = blanca, z2/z4 = silencio, | = barra de compás). Octava 4: C D E F G A B; octava 5: c d e f g a b; sostenido `^`, bemol `_`, becuadro `=`. Usa frases cantables con motivos, pregunta-respuesta y silencios para respirar.",
      "- Letra (`lyrics`): formato ChordPro con acordes entre corchetes alineados a los acordes de la sección, ej. `[Do]Cuando cae la [Sol]tarde sobre el [La m]mar`.",
      "",
      "=== REGLAS DE CALIDAD MUSICAL ===",
      "1. Evita progresiones planas o repetitivas: usa conducción de voces (inversiones o bajos en barra `bass`), cadencias reales, intercambios modales o dominantes secundarios cuando el estilo lo pida, y arco dinámico claro (Intro `p`, Verso `mf`, Pre-coro `f`, Coro `ff`, Cierre `p`).",
      "2. En cada compás de 4/4 suma 4 tiempos de duración (en 3/4 suma 3, en 6/8 suma 3, en 5/4 suma 5, en 2/4 suma 2).",
      "3. La duración total de `melodyAbc` en corcheas debe coincidir con `(suma de duraciones de acordes de la sección) * 2`.",
      action === "melody" ? "4. MODO SOLO MELODÍA: conserva EXACTAMENTE los acordes, tonalidad y estructura de la canción actual; enfócate en crear líneas melódicas memorables en `melodyAbc` + `harmonyInterval` opcional." :
      action === "lyrics" ? "4. MODO SOLO LETRA: conserva EXACTAMENTE los acordes y secciones actuales; escribe letras expresivas en formato ChordPro con buena métrica y rima." :
      action === "refine" ? "4. MODO MEJORAR/RE-ARMONIZAR: toma la canción actual como base y aplícale exactamente las mejoras solicitadas manteniendo coherencia musical." :
      "4. MODO CANCIÓN COMPLETA: entrega una canción estructurada de 4 a 6 secciones (ej. Intro, Verso, Pre-coro, Coro, Puente, Cierre) con progresiones ricas, melodías cantables en `melodyAbc` y letra ChordPro.",
      "",
      "=== ESQUEMA JSON DE SALIDA OBLIGATORIO ===",
      '{"title":"Nombre de la canción","notes":"Breve nota musical de 1 línea","keyIndex":0,"isMinorCenter":false,"mode":"major","bpm":100,"timeSignature":"4/4","style":"Pop 1","sound":"grand","melodyTimbre":"piano","masterCharacter":"studio","openVoicing":false,"sections":[{"title":"Intro","repeat":1,"variation":1,"dynamics":"p","bassStyle":"style","pedalTone":null,"drumFill":true,"harmonyInterval":0,"mute":{"chords":false,"bass":false,"drums":true,"melody":false},"chords":[{"root":0,"quality":"maj7","duration":4,"inversion":0,"bass":null}],"melodyAbc":"z2 E2 G2 A2 | G4 E2 D2","lyrics":""}]}'
    ].join("\n");
  }

  function buildMelodistSystemPrompt() {
    return [
      "Eres un melodista y arreglista vocal/instrumental de estudio de primer nivel.",
      "Recibirás la estructura y progresión exacta de una canción (tonalidad, modo, compás, BPM y acordes por sección).",
      "Tu ÚNICA misión es componer líneas melódicas excepcionales, cantables y memorables en notación musical ABC (`L:1/8`, 1 unidad = 1 corchea).",
      "RESPONDE ÚNICAMENTE con JSON válido sin markdown ni texto adicional.",
      "",
      "=== REGLAS DE ORO PARA MELODÍAS DE CALIDAD ===",
      "1. Notación ABC estricta (L:1/8): `C D E F G A B` (octava 4: C4..B4), `c d e f g a b` (octava 5: C5..B5), `^` sostenido, `_` bemol, `=` becuadro, `z` silencio (`z2`=negra, `z4`=blanca), `-` ligadura, `|` barra de compás.",
      "2. Respeta la extensión exacta de cada sección (`totalEighths` corcheas).",
      "3. Usa notas guía del acorde activo (3ª, 5ª, 7ª o fundamental) en tiempos fuertes y notas de paso/bordaduras en tiempos débiles.",
      "4. Crea motivos reales: construye una frase de 2 compases y respóndela en los siguientes 2 (pregunta-respuesta), dejando silencios (`z2`, `z3`, `z4`) para respirar.",
      "5. Contraste por sección: Verso más íntimo/bajo (C4..A4), Pre-coro ascendente, Coro en el clímax más agudo y memorable (G4..E5) con `harmonyInterval` (3 o 6) si aporta fuerza; Intro/Cierre con motivo instrumental breve.",
      "",
      '=== ESQUEMA JSON OBLIGATORIO ===',
      '{"sections":[{"index":0,"melodyAbc":"z2 E2 G2 A2 | G4 z2 E2","harmonyInterval":0}]}'
    ].join("\n");
  }

  function buildMelodistUserPrompt(song, userPromptText) {
    const keyItem = (typeof CIRCLE_DATA !== "undefined" && CIRCLE_DATA[song.keyIndex]) || { majAng: "C", minAng: "Am" };
    const keyLabel = song.isMinorCenter ? keyItem.minAng : keyItem.majAng;
    const secSummary = song.sections.map((sec, idx) => {
      const totalEighths = sec.chords.reduce((a, c) => a + c.duration, 0) * 2;
      const prog = sec.chords.map(c => {
        const nm = PC_TO_CHORD_NAME[mod12(c.root)] || "C";
        const q = c.quality === "maj" ? "" : c.quality;
        return `${nm}${q}(${c.duration}t)`;
      }).join(" | ");
      return {
        index: idx,
        title: sec.title,
        dynamics: sec.dynamics,
        totalEighths,
        progression: prog,
        lyricsHint: (sec.lyrics || "").slice(0, 120)
      };
    });
    return JSON.stringify({
      request: String(userPromptText || "").trim(),
      title: song.title,
      key: keyLabel,
      mode: song.mode,
      bpm: song.bpm,
      timeSignature: song.timeSignature,
      style: song.style,
      sections: secSummary
    });
  }

  function buildUserPrompt(userPromptText, action = "compose") {
    const cleanPrompt = String(userPromptText || "").trim();
    if (action === "compose") {
      return `Solicitud del músico:\n${cleanPrompt}\n\nDevuelve SOLO el JSON válido siguiendo el esquema de Compositor v1.`;
    }
    const ctxJson = JSON.stringify(buildCurrentSongContext());
    return `Canción actual en Compositor v1:\n${ctxJson}\n\nInstrucción del músico (${action}):\n${cleanPrompt}\n\nDevuelve SOLO el JSON actualizado siguiendo el esquema de Compositor v1.`;
  }

  // ============================================================
  // 3. EXTRACTOR JSON + VALIDADOR Y SANITIZADOR MUSICAL ESTRICTO
  // ============================================================
  function parsePitchClass(val) {
    if (typeof val === "number" && Number.isFinite(val)) return mod12(Math.round(val));
    if (typeof val === "string") {
      const cleaned = val.trim().toLowerCase().replace(/♯/g, "#").replace(/♭/g, "b");
      if (cleaned in NOTE_NAME_TO_PC) return NOTE_NAME_TO_PC[cleaned];
      const num = parseInt(cleaned, 10);
      if (!Number.isNaN(num)) return mod12(num);
    }
    return null;
  }

  function normalizeQuality(q) {
    const raw = String(q || "maj").trim();
    if (VALID_QUALITIES.includes(raw)) return raw;
    const low = raw.toLowerCase();
    if (VALID_QUALITIES.includes(low)) return low;
    if (raw in QUALITY_ALIASES) return QUALITY_ALIASES[raw];
    if (low in QUALITY_ALIASES) return QUALITY_ALIASES[low];
    return "maj";
  }

  function normalizeStyle(st) {
    const list = getAvailableStylesList();
    if (typeof st === "string" && list.includes(st)) return st;
    const low = String(st || "").toLowerCase();
    const exactCI = list.find(x => x.toLowerCase() === low);
    if (exactCI) return exactCI;
    if (/jazz|swing|bossa/.test(low)) return "Jazz 1";
    if (/rock|metal|punk/.test(low)) return "Rock 1";
    if (/hip|trap|lofi|lo-fi|boom/.test(low)) return "Hip hop 1";
    if (/reggae|dub|ska/.test(low)) return "Reggae 1";
    if (/disco|funk|house|dance/.test(low)) return "Disco 1";
    if (/blues/.test(low)) return "Blues 1";
    if (/cl[aá]sic|vals|waltz|orquest|cinem/.test(low)) return "Clásico 1";
    if (/balad|mel[oó]d|ac[uú]stic|ambient/.test(low)) return "Melódico 1";
    return "Pop 1";
  }

  function extractJsonFromText(rawText) {
    let text = String(rawText || "").trim();
    // Eliminar bloques <think>...</think> de modelos de razonamiento
    text = text.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
    // Extraer bloque ```json ... ``` si existe
    const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fence) text = fence[1].trim();
    const firstBrace = text.indexOf("{");
    const lastBrace = text.lastIndexOf("}");
    if (firstBrace >= 0 && lastBrace > firstBrace) {
      text = text.slice(firstBrace, lastBrace + 1);
    }
    return JSON.parse(text);
  }

  function validateAndNormalizeAiSong(rawData, action = "compose") {
    if (!rawData || typeof rawData !== "object") {
      throw new Error("El JSON devuelto por la IA está vacío o es inválido.");
    }

    const baseCtx = buildCurrentSongContext();
    const preserveChords = action === "melody" || action === "lyrics";

    let keyIndex = typeof rawData.keyIndex === "number" ? mod12(Math.round(rawData.keyIndex)) : state.selectedIndex;
    const isMinorCenter = typeof rawData.isMinorCenter === "boolean" ? rawData.isMinorCenter : !!state.isMinorCenter;
    // Si la IA envió `key` como nombre de nota (ej. "D" o "Re"), mapearlo a CIRCLE_DATA
    if (typeof rawData.keyIndex !== "number" && typeof rawData.key === "string" && typeof CIRCLE_DATA !== "undefined") {
      const pc = parsePitchClass(rawData.key.replace(/\s*(minor|menor|major|mayor|m)$/i, ""));
      if (pc !== null) {
        const found = CIRCLE_DATA.findIndex(d => (isMinorCenter ? d.minRoot : d.root) === pc);
        if (found >= 0) keyIndex = found;
      }
    }

    const mode = VALID_MODES.includes(rawData.mode) ? rawData.mode : (isMinorCenter ? "minor" : "major");
    const bpm = typeof rawData.bpm === "number" && Number.isFinite(rawData.bpm)
      ? Math.max(40, Math.min(220, Math.round(rawData.bpm)))
      : (state.bpm || 100);
    const timeSignature = VALID_TIME_SIGS.includes(rawData.timeSignature) ? rawData.timeSignature : (state.timeSignature || "4/4");
    const style = normalizeStyle(rawData.style || state.style);
    const sound = VALID_SOUNDS.includes(rawData.sound) ? rawData.sound : null;
    const melodyTimbre = VALID_MELODY_TIMBRES.includes(rawData.melodyTimbre) ? rawData.melodyTimbre : null;
    const masterCharacter = VALID_AESTHETICS.includes(rawData.masterCharacter) ? rawData.masterCharacter : null;
    const openVoicing = typeof rawData.openVoicing === "boolean" ? rawData.openVoicing : !!state.openVoicing;

    const rawSections = Array.isArray(rawData.sections) && rawData.sections.length ? rawData.sections : [];
    const fallbackNames = ["Intro", "Verso", "Pre-coro", "Coro", "Puente", "Solo", "Cierre"];

    const normalizedSections = [];
    const sourceCount = preserveChords ? Math.max(state.sections.length, 1) : rawSections.length;

    for (let i = 0; i < sourceCount; i++) {
      const aiSec = rawSections[i] || {};
      const curSec = state.sections[i] || null;

      let chords = [];
      if (preserveChords && curSec) {
        chords = curSec.chords.map(c => ({ ...c }));
      } else if (Array.isArray(aiSec.chords)) {
        aiSec.chords.forEach(c => {
          if (!c || typeof c !== "object") return;
          const r = parsePitchClass(c.root);
          if (r === null) return;
          const b = c.bass !== null && c.bass !== undefined ? parsePitchClass(c.bass) : null;
          chords.push({
            root: r,
            quality: normalizeQuality(c.quality),
            duration: Math.max(1, Math.min(16, Math.round(Number(c.duration) || 4))),
            inversion: Math.max(0, Math.min(3, Math.round(Number(c.inversion) || 0))),
            bass: b
          });
        });
      }
      if (!chords.length) continue;

      const totalEighths = Math.max(4, chords.reduce((a, c) => a + c.duration, 0) * 2);
      const targetCircle = (typeof CIRCLE_DATA !== "undefined" && CIRCLE_DATA[preserveChords ? baseCtx.keyIndex : keyIndex]) || { root: 0, minRoot: 9 };
      const targetIsMin = preserveChords ? baseCtx.isMinorCenter : isMinorCenter;
      const targetTonicPc = targetIsMin ? targetCircle.minRoot : targetCircle.root;
      const targetMode = preserveChords ? baseCtx.mode : mode;
      const targetScalePcs = (window.StudioTheory && StudioTheory.getScalePitchClassesForKey)
        ? StudioTheory.getScalePitchClassesForKey(targetTonicPc, targetMode)
        : [0, 2, 4, 5, 7, 9, 11];

      let melody = [];
      if (action === "lyrics" && curSec) {
        melody = (curSec.melody || []).map(n => ({ ...n }));
      } else if (typeof aiSec.melodyAbc === "string" && aiSec.melodyAbc.trim() && window.StudioTheory && StudioTheory.parseAbcToMelody) {
        melody = StudioTheory.parseAbcToMelody(aiSec.melodyAbc, totalEighths, targetTonicPc, targetIsMin);
      } else {
        const melodySrc = Array.isArray(aiSec.melody) ? aiSec.melody : [];
        melodySrc.forEach(n => {
          if (!n || typeof n !== "object") return;
          const step = Math.round(Number(n.step));
          let midi = Math.round(Number(n.midi));
          if (!Number.isFinite(step) || !Number.isFinite(midi) || step < 0 || step >= totalEighths) return;
          while (midi < 60) midi += 12;
          while (midi > 79) midi -= 12;
          const len = Math.max(1, Math.min(8, Math.round(Number(n.len) || 2)));
          const vel = Math.max(0.4, Math.min(1.0, Number(n.vel) || 0.86));
          melody.push({ step, midi, len: Math.min(len, totalEighths - step), vel });
        });
      }

      // Crítico musical local: pulir contornos, evitar solapes y choques accidentales en tiempos fuertes
      if (action !== "lyrics" && melody.length && window.StudioTheory && StudioTheory.refineMelodyMusically) {
        melody = StudioTheory.refineMelodyMusically(melody, chords, targetScalePcs);
      }

      const mObj = (aiSec.mute && typeof aiSec.mute === "object") ? aiSec.mute : (curSec && curSec.mute) || {};
      const pedalRaw = aiSec.pedalTone !== undefined ? aiSec.pedalTone : (curSec ? curSec.pedalTone : null);
      const pedalTone = pedalRaw !== null && pedalRaw !== undefined ? parsePitchClass(pedalRaw) : null;
      const harmRaw = Number(aiSec.harmonyInterval);
      const harmonyInterval = [0, 3, 6, -3].includes(harmRaw) ? harmRaw : ((curSec && curSec.harmonyInterval) || 0);

      normalizedSections.push({
        id: `sec-${typeof nextSectionUid !== "undefined" ? nextSectionUid++ : (Date.now() + i)}`,
        title: String(aiSec.title || (curSec && curSec.title) || fallbackNames[i % fallbackNames.length]).slice(0, 40),
        repeat: Math.max(1, Math.min(4, Math.round(Number(aiSec.repeat) || (curSec ? curSec.repeat : 1)))),
        variation: Math.max(1, Math.min(4, Math.round(Number(aiSec.variation) || (curSec ? curSec.variation : 1)))),
        dynamics: VALID_DYNAMICS.includes(aiSec.dynamics) ? aiSec.dynamics : ((curSec && curSec.dynamics) || "mf"),
        mute: { chords: !!mObj.chords, bass: !!mObj.bass, drums: !!mObj.drums, melody: !!mObj.melody },
        pedalTone,
        drumFill: aiSec.drumFill !== false,
        bassStyle: VALID_BASS_STYLES.includes(aiSec.bassStyle) ? aiSec.bassStyle : ((curSec && curSec.bassStyle) || "style"),
        customDrums: curSec && preserveChords ? curSec.customDrums : null,
        harmonyInterval,
        lyrics: action === "melody" && curSec ? (curSec.lyrics || "") : String(aiSec.lyrics || (curSec && preserveChords ? curSec.lyrics : "") || ""),
        melody,
        chords
      });
    }

    if (!normalizedSections.length) {
      throw new Error("La IA no devolvió ninguna sección con acordes válidos.");
    }

    return {
      title: String(rawData.title || "").slice(0, 60),
      notes: String(rawData.notes || "").slice(0, 180),
      keyIndex: preserveChords ? baseCtx.keyIndex : keyIndex,
      isMinorCenter: preserveChords ? baseCtx.isMinorCenter : isMinorCenter,
      mode: preserveChords ? baseCtx.mode : mode,
      bpm: preserveChords ? baseCtx.bpm : bpm,
      timeSignature: preserveChords ? baseCtx.timeSignature : timeSignature,
      style: preserveChords ? baseCtx.style : style,
      sound,
      melodyTimbre,
      masterCharacter,
      openVoicing,
      sections: normalizedSections
    };
  }

  function applyValidatedAiSong(song) {
    if (window.StudioUI) window.StudioUI.pushUndoSnapshot();
    if (typeof stopPlayback === "function") stopPlayback();

    state.selectedIndex = song.keyIndex;
    state.isMinorCenter = song.isMinorCenter;
    state.mode = song.mode;
    state.bpm = song.bpm;
    state.timeSignature = song.timeSignature;
    state.style = song.style;
    state.openVoicing = song.openVoicing;
    state.sections = song.sections;
    state.selectedSectionIdx = 0;
    state.selectedChordIdx = 0;

    const tsEl = document.getElementById("timeSigSelect");
    if (tsEl) tsEl.value = state.timeSignature;
    const ovEl = document.getElementById("chkOpenVoicing");
    if (ovEl) ovEl.checked = state.openVoicing;

    if (song.sound) {
      const sEl = document.getElementById("soundSelect");
      if (sEl) sEl.value = song.sound;
    }
    if (song.melodyTimbre) {
      state.melodyTimbre = song.melodyTimbre;
      const mEl = document.getElementById("melodyTimbreSelect");
      if (mEl) mEl.value = song.melodyTimbre;
    }
    if (song.masterCharacter) {
      state.masterCharacter = song.masterCharacter;
      if (window.StudioAudio && StudioAudio.applyMasterCharacter) {
        StudioAudio.applyMasterCharacter(typeof audioCtx !== "undefined" ? audioCtx : null, song.masterCharacter);
      }
      document.querySelectorAll("#aestheticPresetList .aesthetic-btn").forEach(b => {
        b.classList.toggle("active", b.dataset.aes === song.masterCharacter);
      });
    }
    if (song.title) {
      const pInp = document.getElementById("projectNameInput");
      if (pInp) pInp.value = song.title;
    }

    if (typeof updateUI === "function") updateUI();
    if (window.StudioUI) window.StudioUI.renderAllStudio();
    if (window.StudioCompose) window.StudioCompose.renderAllCompose();
    if (window.StudioLab) window.StudioLab.renderLabAll();
    if (window.StudioPro && StudioPro.onStudioUpdated) StudioPro.onStudioUpdated();
    if (window.StudioDawBridge) StudioDawBridge.notifyHostStateChanged();

    const msg = song.title ? `🤖 "${song.title}" cargada (${song.sections.length} secciones)` : `🤖 Composición IA aplicada (${song.sections.length} secciones)`;
    if (typeof showToast === "function") showToast(msg);
  }

  // ============================================================
  // 4. ADAPTADORES HTTP MULTI-PROVEEDOR (GEMINI / OPENAI / OPENROUTER / OLLAMA / PROXY)
  // ============================================================
  async function callAiProvider(systemPrompt, userPrompt, temperature = 0.82) {
    const cfg = aiConfig;
    const p = cfg.provider;
    const model = (cfg.model || PROVIDER_DEFAULTS[p].model).trim();
    const key = (cfg.apiKey || "").trim();

    if (PROVIDER_DEFAULTS[p].needsKey && !key) {
      throw new Error(`Configura tu API Key de ${PROVIDER_DEFAULTS[p].label} en "⚙ Configurar modelo" (o usa "📋 Copiar Prompt" sin API Key).`);
    }

    if (p === "gemini") {
      const callGeminiOnce = async (targetModel) => {
        const url = (cfg.endpoint || PROVIDER_DEFAULTS.gemini.endpoint)
          .replace("{model}", encodeURIComponent(targetModel)) + `?key=${encodeURIComponent(key)}`;
        return fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents: [{ role: "user", parts: [{ text: userPrompt }] }],
            generationConfig: { responseMimeType: "application/json", temperature }
          })
        });
      };

      const discoverWorkingGeminiModels = async (excludeSet, preferLite = false) => {
        const listUrl = `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(key)}`;
        const lRes = await fetch(listUrl);
        if (!lRes.ok) return [];
        const lData = await lRes.json();
        const cands = (lData.models || [])
          .filter(m => Array.isArray(m.supportedGenerationMethods) && m.supportedGenerationMethods.includes("generateContent"))
          .map(m => String(m.name || "").replace(/^models\//, ""))
          .filter(name => /^gemini-/i.test(name) && !/embedding|imagen|veo|tts|audio-only|robotics|computer-use/i.test(name) && !excludeSet.has(name));
        const flashLite = cands.filter(n => /flash-lite/i.test(n)).sort().reverse();
        const flash = cands.filter(n => /flash/i.test(n) && !/flash-lite/i.test(n)).sort().reverse();
        const pro = cands.filter(n => /pro/i.test(n)).sort().reverse();
        const other = cands.filter(n => !/flash|pro/i.test(n));
        return preferLite
          ? [...flashLite, ...flash, ...pro, ...other]
          : [...flash, ...flashLite, ...pro, ...other];
      };

      const sleep = (ms) => new Promise(r => setTimeout(r, ms));
      const tried = new Set([model]);
      let activeModel = model;
      let res = await callGeminiOnce(activeModel);

      // Reintento automático ante 503 (alta demanda temporal en Google)
      if (res.status === 503) {
        setAiStatus(`⏳ ${activeModel} con alta demanda en Google (503). Reintentando...`);
        await sleep(1400);
        res = await callGeminiOnce(activeModel);
      }

      // Si dio 404, 429 (cuota en ese modelo) o sigue 503, probar modelos alternativos habilitados en tu clave
      if (res.status === 404 || res.status === 429 || res.status === 503) {
        const errStatus = res.status;
        const errBody = await res.text();
        let nextModels = [];

        if (errStatus === 404) {
          const useMatch = errBody.match(/use\s+models\/(gemini-[\w.-]+)/i);
          const allMatches = [...errBody.matchAll(/models\/(gemini-[\w.-]+)/gi)].map(m => m[1]);
          const sug = (useMatch && useMatch[1] && !tried.has(useMatch[1]))
            ? useMatch[1]
            : allMatches.find(m => m && !tried.has(m)) || null;
          if (sug) nextModels.push(sug);
        }

        const discovered = await discoverWorkingGeminiModels(tried, errStatus === 429);
        for (const d of discovered) {
          if (!nextModels.includes(d)) nextModels.push(d);
        }

        let succeeded = false;
        for (const cand of nextModels.slice(0, 4)) {
          tried.add(cand);
          setAiStatus(`⏳ ${activeModel} (${errStatus}). Probando ${cand}...`);
          const altRes = await callGeminiOnce(cand);
          if (altRes.ok) {
            activeModel = cand;
            res = altRes;
            if (errStatus === 404 || errStatus === 429) {
              saveAiConfig({ model: cand });
              syncProviderFormUI();
            }
            succeeded = true;
            break;
          }
          if (altRes.status !== 404 && altRes.status !== 429 && altRes.status !== 503) {
            activeModel = cand;
            res = altRes;
            break;
          }
        }
        if (!succeeded && !res.ok) {
          const finalTxt = res.bodyUsed ? errBody : (await res.text());
          if (res.status === 429) {
            throw new Error(`Cuota Gemini agotada (429) en los modelos probados. Revisa límites/facturación en aistudio.google.com, o usa Ollama local / OpenRouter (:free) / "Improvisar Melodía (Sin API)". Detalle: ${finalTxt.slice(0, 140)}`);
          }
          throw new Error(`Gemini HTTP ${res.status} (${activeModel}): ${finalTxt.slice(0, 220)}`);
        }
      } else if (!res.ok) {
        throw new Error(`Gemini HTTP ${res.status} (${activeModel}): ${(await res.text()).slice(0, 220)}`);
      }
      const data = await res.json();
      return data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
    }

    if (p === "openai" || p === "openrouter") {
      const url = cfg.endpoint || PROVIDER_DEFAULTS[p].endpoint;
      const headers = {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${key}`
      };
      if (p === "openrouter") {
        headers["HTTP-Referer"] = location.href;
        headers["X-Title"] = "Compositor";
      }
      const res = await fetch(url, {
        method: "POST",
        headers,
        body: JSON.stringify({
          model,
          temperature,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt }
          ]
        })
      });
      if (!res.ok) throw new Error(`${PROVIDER_DEFAULTS[p].label} HTTP ${res.status}: ${(await res.text()).slice(0, 180)}`);
      const data = await res.json();
      return data?.choices?.[0]?.message?.content || "";
    }

    if (p === "ollama") {
      const url = cfg.endpoint || PROVIDER_DEFAULTS.ollama.endpoint;
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model,
          stream: false,
          format: "json",
          options: { temperature },
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt }
          ]
        })
      });
      if (!res.ok) throw new Error(`Ollama HTTP ${res.status} (asegúrate de ejecutar Ollama con OLLAMA_ORIGINS=*)`);
      const data = await res.json();
      return data?.message?.content || "";
    }

    // Proxy propio (Cloudflare Worker / Vercel Edge)
    const url = (cfg.endpoint || "").trim();
    if (!url || url.includes("tu-worker.workers.dev")) {
      throw new Error("Configura la URL real de tu Proxy Worker en \"⚙ Configurar modelo\".");
    }
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model, systemPrompt, userPrompt, temperature })
    });
    if (!res.ok) throw new Error(`Proxy HTTP ${res.status}: ${(await res.text()).slice(0, 180)}`);
    const data = await res.json();
    return typeof data === "string" ? data : (data.text || JSON.stringify(data));
  }

  function applyMelodistPassToSong(song, melData) {
    if (!melData || !Array.isArray(melData.sections) || !window.StudioTheory) return false;
    const targetCircle = (typeof CIRCLE_DATA !== "undefined" && CIRCLE_DATA[song.keyIndex]) || { root: 0, minRoot: 9 };
    const targetTonicPc = song.isMinorCenter ? targetCircle.minRoot : targetCircle.root;
    const scalePcs = StudioTheory.getScalePitchClassesForKey
      ? StudioTheory.getScalePitchClassesForKey(targetTonicPc, song.mode)
      : [0, 2, 4, 5, 7, 9, 11];

    let applied = 0;
    melData.sections.forEach((ms, i) => {
      const idx = typeof ms.index === "number" ? ms.index : i;
      const sec = song.sections[idx];
      if (!sec) return;
      const totalEighths = Math.max(4, sec.chords.reduce((a, c) => a + c.duration, 0) * 2);
      if (typeof ms.melodyAbc === "string" && ms.melodyAbc.trim() && StudioTheory.parseAbcToMelody) {
        const parsedNotes = StudioTheory.parseAbcToMelody(ms.melodyAbc, totalEighths, targetTonicPc, song.isMinorCenter);
        if (parsedNotes.length) {
          sec.melody = StudioTheory.refineMelodyMusically
            ? StudioTheory.refineMelodyMusically(parsedNotes, sec.chords, scalePcs)
            : parsedNotes;
          applied++;
        }
      }
      if ([0, 3, 6, -3].includes(Number(ms.harmonyInterval))) {
        sec.harmonyInterval = Number(ms.harmonyInterval);
      }
    });
    return applied > 0;
  }

  // ============================================================
  // 5. INTERFAZ DEL ESTUDIO IA (#aiStudioPanel)
  // ============================================================
  function setAiStatus(msg, kind = "") {
    const el = document.getElementById("aiStatusBanner");
    if (!el) return;
    el.textContent = msg;
    el.className = "ai-status-banner" + (kind ? ` ${kind}` : "");
  }

  function syncProviderFormUI() {
    const provSel = document.getElementById("aiProviderSelect");
    const modelInp = document.getElementById("aiModelInput");
    const epInp = document.getElementById("aiEndpointInput");
    const keyInp = document.getElementById("aiApiKeyInput");
    if (provSel) provSel.value = aiConfig.provider;
    if (modelInp) modelInp.value = aiConfig.model;
    if (epInp) epInp.value = aiConfig.endpoint;
    if (keyInp) keyInp.value = aiConfig.apiKey;
  }

  async function runAiGeneration() {
    if (isBusy) return;
    const promptEl = document.getElementById("aiPromptTextarea");
    const actionEl = document.getElementById("aiActionSelect");
    const btnGen = document.getElementById("btnAiGenerate");
    const jsonOut = document.getElementById("aiJsonPreview");
    const userPromptTxt = (promptEl && promptEl.value.trim()) || "";
    const action = (actionEl && actionEl.value) || "compose";

    if (!userPromptTxt) {
      setAiStatus("Escribe qué quieres componer o elige una plantilla rápida.", "warn");
      return;
    }

    isBusy = true;
    const provLabel = PROVIDER_DEFAULTS[aiConfig.provider].label;
    if (btnGen) { btnGen.disabled = true; btnGen.textContent = "Componiendo..."; }

    try {
      let validated;
      let usedTwoStep = false;

      if (action === "melody") {
        // Modo Solo Melodía: ir directo al Melodista ABC sobre los acordes actuales
        setAiStatus(`Componiendo melodía ABC con ${provLabel} (${aiConfig.model})...`);
        const baseCtx = buildCurrentSongContext();
        const curSong = validateAndNormalizeAiSong({ ...baseCtx, sections: state.sections }, "melody");
        const melRaw = await callAiProvider(buildMelodistSystemPrompt(), buildMelodistUserPrompt(curSong, userPromptTxt), 0.76);
        const melParsed = extractJsonFromText(melRaw);
        applyMelodistPassToSong(curSong, melParsed);
        validated = curSong;
        usedTwoStep = true;
      } else {
        // Paso 1/2: Arquitecto Armónico & Forma
        const twoStepEligible = (action === "compose" || action === "refine");
        setAiStatus(twoStepEligible
          ? `Paso 1/2 · Diseñando estructura, armonía y letra con ${provLabel} (${aiConfig.model})...`
          : `Consultando a ${provLabel} (${aiConfig.model})...`);
        const sysP = buildSystemPrompt(action);
        const usrP = buildUserPrompt(userPromptTxt, action);
        const rawText = await callAiProvider(sysP, usrP, 0.82);
        const parsed = extractJsonFromText(rawText);
        validated = validateAndNormalizeAiSong(parsed, action);

        // Paso 2/2: Melodista ABC dedicado + Crítico Teórico local (con fallback seguro al Paso 1)
        if (twoStepEligible) {
          try {
            setAiStatus(`Paso 2/2 · Componiendo melodías ABC + afinando teoría musical...`);
            const melRaw = await callAiProvider(buildMelodistSystemPrompt(), buildMelodistUserPrompt(validated, userPromptTxt), 0.74);
            const melParsed = extractJsonFromText(melRaw);
            usedTwoStep = applyMelodistPassToSong(validated, melParsed);
          } catch (melErr) {
            console.warn("StudioAI Melodist fallback (se conserva Paso 1):", melErr);
          }
        }
      }

      lastGeneratedJsonText = JSON.stringify(validated, null, 2);
      if (jsonOut) jsonOut.value = lastGeneratedJsonText;
      applyValidatedAiSong(validated);
      const badge = usedTwoStep ? " · ABC 2 pasos + Crítico" : "";
      setAiStatus(`✓ Listo: ${validated.title || "Composición IA"} · ${validated.sections.length} secciones · ${validated.bpm} BPM (${validated.timeSignature})${badge}. ${validated.notes}`, "ok");
    } catch (err) {
      console.error("StudioAI:", err);
      setAiStatus(`✕ ${err.message || "Error al conectar con el modelo IA"}`, "err");
    } finally {
      isBusy = false;
      if (btnGen) { btnGen.disabled = false; btnGen.textContent = "✨ Generar con IA"; }
      if (window.StudioIcons) window.StudioIcons.iconizeSubtree(btnGen);
    }
  }

  // ============================================================
  // 5B. CONECTOR DE AUDIO IA (LYRIA / PROXY /api/audio)
  // ============================================================
  function buildAudioProductionPrompt() {
    const ctx = buildCurrentSongContext();
    const userNote = (document.getElementById("aiPromptTextarea")?.value || "").trim();
    const progLines = (ctx.sections || []).map(sec => {
      const chs = (sec.chords || []).map(c => `${PC_TO_CHORD_NAME[mod12(c.root)] || "C"}${c.quality === "maj" ? "" : c.quality}`).join(" - ");
      return `${sec.title} (${sec.dynamics}): ${chs}`;
    }).join(" | ");
    const lyricsAll = (ctx.sections || []).map(s => (s.lyrics || "").trim()).filter(Boolean).join("\n");
    const basePrompt = [
      userNote || `Instrumental ${ctx.style || "Pop"} studio production`,
      `Key: ${ctx.keyName || "C"} (${ctx.mode || "major"})`,
      `Tempo: ${ctx.bpm || 100} BPM (${ctx.timeSignature || "4/4"})`,
      `Aesthetic: ${ctx.masterCharacter || "studio"}`,
      progLines ? `Chords: ${progLines}` : ""
    ].filter(Boolean).join(". ");
    return {
      prompt: basePrompt,
      bpm: ctx.bpm || 100,
      key: `${ctx.keyName || "C"} ${ctx.mode || "major"}`,
      lyrics: lyricsAll
    };
  }

  async function renderAiAudioTrack() {
    if (isBusy) return;
    const btn = document.getElementById("btnAiRenderAudio");
    const wrap = document.getElementById("aiAudioResultWrap");
    const player = document.getElementById("aiAudioPlayer");
    const dlLink = document.getElementById("aiAudioDownload");
    const spec = buildAudioProductionPrompt();

    // Determinar si hay un Worker Proxy con ruta /api/audio configurada
    const ep = (aiConfig.endpoint || "").trim();
    const hasCustomProxy = aiConfig.provider === "proxy" && ep && !ep.includes("tu-worker.workers.dev");

    if (!hasCustomProxy) {
      const copyText = spec.lyrics
        ? `${spec.prompt}\n\nLyrics:\n${spec.lyrics}`
        : spec.prompt;
      try { await navigator.clipboard.writeText(copyText); } catch (_) {}
      setAiStatus(
        "🎧 Prompt de producción copiado (acordes + BPM + tonalidad + letra) listo para Lyria / Suno / Udio. Para generar audio directo aquí, despliega workers/ai-proxy-worker.js con AUDIO_API_URL.",
        "ok"
      );
      if (typeof showToast === "function") showToast("Prompt de Audio IA copiado al portapapeles");
      return;
    }

    const audioUrl = ep.replace(/\/api\/compose\/?$/i, "/api/audio");
    isBusy = true;
    if (btn) btn.disabled = true;
    setAiStatus("🎧 Generando pista de Audio IA vía Proxy Worker...");

    try {
      const res = await fetch(audioUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...spec, durationSec: 24 })
      });
      if (!res.ok) {
        const err = await res.text();
        throw new Error(`Audio Proxy HTTP ${res.status}: ${err.slice(0, 180)}`);
      }
      const data = await res.json();
      let srcUrl = "";
      if (data.audioBase64) {
        srcUrl = `data:${data.mimeType || "audio/mpeg"};base64,${data.audioBase64}`;
      } else if (data.audioUrl) {
        srcUrl = data.audioUrl;
      } else {
        throw new Error("El Proxy no devolvió audioBase64 ni audioUrl.");
      }
      if (player) { player.src = srcUrl; player.load(); }
      if (dlLink) { dlLink.href = srcUrl; dlLink.download = `compositor-audio-ia.mp3`; }
      if (wrap) wrap.style.display = "flex";
      setAiStatus("✓ Pista de Audio IA lista para escuchar o descargar.", "ok");
    } catch (err) {
      console.error("StudioAI Audio:", err);
      setAiStatus(`✕ ${err.message}`, "err");
    } finally {
      isBusy = false;
      if (btn) btn.disabled = false;
    }
  }

  function initAi() {
    loadAiConfig();
    syncProviderFormUI();

    const aiPanel = document.getElementById("aiStudioPanel");
    const aiModeSwitch = document.getElementById("btnAiModeSwitch");
    const setAiPanelMode = (aiActive) => {
      if (aiPanel) aiPanel.classList.toggle("mode-human", !aiActive);
      if (aiModeSwitch) {
        aiModeSwitch.classList.toggle("is-ai", aiActive);
        aiModeSwitch.setAttribute("aria-pressed", aiActive ? "true" : "false");
      }
    };
    if (aiModeSwitch) {
      aiModeSwitch.addEventListener("click", () => {
        const nextAi = !aiModeSwitch.classList.contains("is-ai");
        setAiPanelMode(nextAi);
        if (nextAi) {
          const ta = document.getElementById("aiPromptTextarea");
          if (ta) setTimeout(() => ta.focus({ preventScroll: true }), 180);
        }
      });
    }

    // Auto-altura del textarea: 120px por defecto y crece automático al pasar el límite
    const promptTa = document.getElementById("aiPromptTextarea");
    const autoResizePrompt = () => {
      if (!promptTa) return;
      promptTa.style.height = "120px";
      if (promptTa.scrollHeight > 120) {
        promptTa.style.height = promptTa.scrollHeight + "px";
      }
    };
    if (promptTa) {
      promptTa.addEventListener("input", autoResizePrompt);
      autoResizePrompt();
    }

    // Plantillas de prompt rápido
    document.querySelectorAll("[data-ai-prompt]").forEach(chip => {
      chip.addEventListener("click", () => {
        if (promptTa) {
          promptTa.value = chip.dataset.aiPrompt;
          autoResizePrompt();
          promptTa.focus();
        }
      });
    });

    // Cambio de proveedor
    document.getElementById("aiProviderSelect")?.addEventListener("change", (e) => {
      const p = e.target.value;
      const def = PROVIDER_DEFAULTS[p] || PROVIDER_DEFAULTS.gemini;
      saveAiConfig({ provider: p, model: def.model, endpoint: def.endpoint });
      syncProviderFormUI();
    });

    ["aiModelInput", "aiEndpointInput", "aiApiKeyInput"].forEach(id => {
      document.getElementById(id)?.addEventListener("change", () => {
        saveAiConfig({
          model: document.getElementById("aiModelInput")?.value.trim() || aiConfig.model,
          endpoint: document.getElementById("aiEndpointInput")?.value.trim() || aiConfig.endpoint,
          apiKey: document.getElementById("aiApiKeyInput")?.value.trim() || ""
        });
        setAiStatus("Configuración guardada localmente en tu navegador.", "ok");
      });
    });

    document.getElementById("btnAiGenerate")?.addEventListener("click", runAiGeneration);
    if (!window.StudioLyria) {
      document.getElementById("btnAiRenderAudio")?.addEventListener("click", renderAiAudioTrack);
    }

    // Modo sin API Key: Copiar Prompt Maestro (para pegar en ChatGPT/Gemini/Claude web)
    document.getElementById("btnAiCopyPrompt")?.addEventListener("click", async () => {
      const promptTxt = document.getElementById("aiPromptTextarea")?.value.trim() || "Compón una canción moderna y emotiva con Intro, Verso, Pre-coro, Coro, Puente y Cierre.";
      const action = document.getElementById("aiActionSelect")?.value || "compose";
      const fullBundle = `${buildSystemPrompt(action)}\n\n---\n${buildUserPrompt(promptTxt, action)}`;
      try {
        await navigator.clipboard.writeText(fullBundle);
        setAiStatus("📋 Prompt Maestro copiado. Pégalo en Gemini/ChatGPT/Claude y luego pega el JSON devuelto abajo.", "ok");
        showToast("Prompt Maestro IA copiado al portapapeles");
      } catch (_) {
        const jsonOut = document.getElementById("aiJsonPreview");
        if (jsonOut) { jsonOut.value = fullBundle; jsonOut.select(); }
        setAiStatus("Prompt cargado en el cuadro inferior — cópialo manualmente (Ctrl+C).");
      }
    });

    // Aplicar JSON pegado manualmente (funciona 100% sin API Key)
    document.getElementById("btnAiApplyJson")?.addEventListener("click", () => {
      const jsonOut = document.getElementById("aiJsonPreview");
      const action = document.getElementById("aiActionSelect")?.value || "compose";
      if (!jsonOut || !jsonOut.value.trim()) {
        setAiStatus("Pega primero el JSON devuelto por tu modelo de IA en el cuadro.", "warn");
        return;
      }
      try {
        const parsed = extractJsonFromText(jsonOut.value);
        const validated = validateAndNormalizeAiSong(parsed, action);
        applyValidatedAiSong(validated);
        setAiStatus(`✓ JSON aplicado: ${validated.title || "Composición"} (${validated.sections.length} secciones).`, "ok");
      } catch (err) {
        setAiStatus(`✕ JSON inválido: ${err.message}`, "err");
      }
    });
  }

  window.StudioAI = {
    initAi,
    buildSystemPrompt,
    buildUserPrompt,
    extractJsonFromText,
    validateAndNormalizeAiSong,
    applyValidatedAiSong,
    renderAiAudioTrack,
    PROVIDER_DEFAULTS
  };
})();

