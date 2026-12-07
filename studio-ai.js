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
      "Eres un compositor de conservatorio, arreglista y productor musical de élite integrado en 'Compositor'.",
      "RESPONDE ÚNICAMENTE con un objeto JSON válido (sin markdown, sin texto fuera del JSON).",
      "",
      "=== CAPACIDADES EXACTAS DEL MOTOR DE COMPOSITOR ===",
      "- `tonic`: nota tónica exacta en inglés (`C`, `Db`, `D`, `Eb`, `E`, `F`, `F#`, `Gb`, `G`, `Ab`, `A`, `Bb`, `B`). Obligatorio: la app calcula automáticamente `keyIndex` e `isMinorCenter` a partir de `tonic` + `mode`.",
      `- \`mode\`: uno de [${VALID_MODES.join(", ")}].`,
      `- \`bpm\`: entero entre 40 y 220.`,
      `- \`timeSignature\`: uno de [${VALID_TIME_SIGS.join(", ")}].`,
      `- \`style\`: uno EXACTO de [${stylesStr}].`,
      `- \`sound\` (timbre de acordes): uno de [${VALID_SOUNDS.join(", ")}].`,
      `- \`melodyTimbre\`: uno de [${VALID_MELODY_TIMBRES.join(", ")}].`,
      `- \`masterCharacter\`: uno de [${VALID_AESTHETICS.join(", ")}].`,
      `- \`openVoicing\`: boolean (true para Drop-2 abierto y cálido, false para voicing cerrado).`,
      "- Acordes (`chords`): `{ \"root\": 0..11 (C=0, Db=1, D=2, Eb=3, E=4, F=5, F#=6, G=7, Ab=8, A=9, Bb=10, B=11), \"quality\": calidad, \"duration\": 1..16 (tiempos de negra), \"inversion\": 0..3, \"bass\": null o 0..11 }`.",
      `- \`quality\` válidas: [${VALID_QUALITIES.join(", ")}].`,
      "- Secciones (`sections`): títulos claros (`Intro`, `Verso`, `Pre-coro`, `Coro`, `Puente`, `Solo`, `Cierre`).",
      "  Campos por sección: `title`, `repeat` (1..4), `variation` (1..10: 1 Bloque, 2 Bloque suave, 3 Bloque amplio, 4 Arpegio, 5 Balada, 6 Alberti, 7 Stride, 8 Vals, 9 Rítmico, 10 Octavas), `dynamics` (`pp|p|mf|f|ff`), `bassStyle` (`style|walking|arpeggio|slap|reggae`), `pedalTone` (`null` o `0..11`), `drumFill` (`true|false`), `harmonyInterval` (SOLO `0` apagado, `2` = 3ª arriba, `-2` = 3ª abajo, `-5` = 6ª abajo — NUNCA uses 3 ni 6), `mute` (`{chords,bass,drums,melody}`), `chords`, `melodyAbc`, `lyrics`.",
      "- Melodía en notación ABC concert-pitch (`melodyAbc`, unidad `L:1/8` = 1 corchea; `2`=negra, `4`=blanca, `z2`/`z4`=silencio, `|`=barra de compás):",
      "  * REGLA DE ALTURA CRÍTICA: escribe SIEMPRE en concert pitch con alteraciones EXPLÍCITAS (sin armadura oculta): letras `C D E F G A B` (octava 4) y `c d e f g a b` (octava 5) son SIEMPRE NATURALES; escribe SIEMPRE `^` para sostenido (`^F`, `^C`) y `_` para bemol (`_B`, `_E`) en CADA nota alterada.",
      "- Letra (`lyrics`): formato ChordPro con acordes entre corchetes alineados a los acordes de la sección.",
      "",
      "=== REGLAS DE TEORÍA MUSICAL Y ARQUITECTURA TOP ===",
      "1. ARMONÍA FUNCIONAL REAL: construye arcos Tónica (I/i, vi) → Predominante (ii/iiø7, IV/iv) → Dominante (V/V7) → Resolución (I/i auténtica o vi rota). Si usas un dominante secundario (ej. V7/ii, V7/V, V7/vi), RESUÉLVELO siempre a su acorde objetivo por 5ª descendente. Usa intercambio modal (`iv`, `bVI`, `bVII` en mayor; `IV` dórico o `V7` armónica en menor) con intención emocional y bajos conducidos por grado conjunto (`inversion` o `bass`, ej. I → V/7 → vi o i → i/b7 → bVI → V7).",
      "2. CONTRASTE ESTRUCTURAL Y FORMA: NO repitas la misma progresión en todas las secciones. `Intro` (2-4 compases, `p`, sin batería o suave), `Verso` (4-8 compases, `mf`, base estable, `harmonyInterval: 0`), `Pre-coro` (2-4 compases, `f`, inicia en IV/ii/vi y termina en tensión sobre V o V7), `Coro` (4-8 compases, `f`/`ff`, progresión más memorable y abierta, opcional `harmonyInterval: 2` o `-2`), `Puente` (4 compases, giro armónico fresco cerrando en V7), `Cierre` (2-4 compases, `p`, reposa en tónica I/i).",
      "3. MÉTRICA EXACTA DE COMPASES: la suma de `duration` de cada sección DEBE ser múltiplo exacto del compás: `4/4` = 4 tiempos/compás (8 corcheas), `3/4` = 3 (6 corcheas), `6/8` = 3 tiempos de negra = 6 corcheas/compás (1 compás de 6/8 = `duration: 3`), `5/4` = 5 (10 corcheas), `2/4` = 2 (4 corcheas).",
      "4. MELODÍA CANTABLE Y ALINEADA: en `melodyAbc` separa CADA compás con `|` sumando EXACTAMENTE las corcheas del compás; aterriza en notas guía del acorde (3ª, 5ª, 7ª, raíz) en tiempos fuertes, evita sostener la 4ª justa sobre acordes mayores/dominantes, y deja silencios (`z2`, `z3`) para respirar.",
      action === "melody" ? "5. MODO SOLO MELODÍA: conserva EXACTAMENTE los acordes, tonalidad y estructura actuales; enfócate en crear melodías memorables en `melodyAbc` + `harmonyInterval` (`0`, `2`, `-2` o `-5`)." :
      action === "lyrics" ? "5. MODO SOLO LETRA: conserva EXACTAMENTE los acordes y secciones actuales; escribe letras expresivas ChordPro con buena métrica y rima." :
      action === "refine" ? "5. MODO MEJORAR/RE-ARMONIZAR: eleva la canción actual aplicando conducción de voces, sustituciones elegantes, mejores cadencias y contraste seccional." :
      "5. MODO CANCIÓN COMPLETA: entrega 4 a 6 secciones bien diferenciadas (Intro, Verso, Pre-coro, Coro, Puente/Cierre) con armonía funcional impecable, melodías cantables en `melodyAbc` y letra ChordPro.",
      "",
      "=== ESQUEMA JSON DE SALIDA OBLIGATORIO ===",
      '{"title":"Nombre de la canción","notes":"Breve nota musical de 1 línea","tonic":"D","mode":"minor","bpm":92,"timeSignature":"4/4","style":"Pop 1","sound":"grand","melodyTimbre":"piano","masterCharacter":"studio","openVoicing":true,"sections":[{"title":"Intro","repeat":1,"variation":1,"dynamics":"p","bassStyle":"style","pedalTone":null,"drumFill":true,"harmonyInterval":0,"mute":{"chords":false,"bass":false,"drums":true,"melody":false},"chords":[{"root":2,"quality":"m9","duration":4,"inversion":0,"bass":null},{"root":10,"quality":"maj7","duration":4,"inversion":0,"bass":null}],"melodyAbc":"z2 F2 A2 G2 | F4 D2 z2","lyrics":""}]}'
    ].join("\n");
  }

  function buildMelodistSystemPrompt() {
    return [
      "Eres un melodista y compositor vocal/instrumental ganador de Grammy y formado en conservatorio.",
      "Recibirás la partitura armónica EXACTA compás por compás de cada sección: escala en ABC (`scaleAbc`), corcheas por compás (`eighthsPerBar`), y para cada acorde sus notas reales (`tones`) y notas a evitar (`avoid`).",
      "Tu ÚNICA misión es componer líneas melódicas inolvidables, armónicamente impecables y emocionalmente expresivas en notación ABC concert-pitch (`L:1/8`, 1 unidad = 1 corchea).",
      "RESPONDE ÚNICAMENTE con JSON válido sin markdown ni texto adicional.",
      "",
      "=== REGLAS DE ORO DE COMPOSICIÓN MELÓDICA ===",
      "1. ABC CONCERT-PITCH ESTRICTO (SIN ARMADURA OCULTA): `C D E F G A B` (octava 4: C4..B4), `c d e f g a b` (octava 5: C5..B5), `A, B,` (A3, B3). Las letras sin prefijo son SIEMPRE NATURALES. Usa SIEMPRE `^` (sostenido) y `_` (bemol) tal como aparecen en `scaleAbc` y en `tones` de cada compás. `z` = silencio (`z2`=negra, `z3`=negra con puntillo, `z4`=blanca), `-` = ligadura, `|` = barra de compás. NO escribas acordes `[CEG]`, ni notas de adorno `{G}`, ni cabeceras `K:`/`M:`.",
      "2. SINCRONÍA EXACTA POR COMPÁS: separa CADA compás con `|`. Cada compás DEBE sumar EXACTAMENTE `eighthsPerBar` corcheas (ej. 8 en 4/4, 6 en 6/8 o 3/4, 10 en 5/4) para que cada frase caiga clavada sobre su acorde.",
      "3. ARMONÍA IMPECABLE: en los tiempos fuertes y notas largas (`2`, `3`, `4`), aterriza SIEMPRE en las notas listadas en `tones` del acorde activo (prioriza 3ª y 7ª como notas guía). NUNCA sostengas una nota listada en `avoid` en tiempo fuerte (úsala solo brevemente de paso resolviendo por semitono hacia abajo). Si un acorde tiene una nota alterada fuera de escala (dominante secundario o préstamo, ej. `^C` en A7 o `_A` en Fm), ABRAZA esa nota guía en tu melodía para que brille el giro armónico.",
      "4. MOTIVO, DESARROLLO Y FORMA (A - A' - B - A''): crea un motivo rítmico-melódico memorable de 1-2 compases, repítelo con variación secuencial adaptando las alturas a los siguientes acordes (pregunta-respuesta), construye un único clímax agudo claro, y resuelve con calma al final de cada frase.",
      "5. CONDUCCIÓN Y RESPIRACIÓN: ~70% movimiento por grado conjunto (2ªs) y saltos suaves de 3ª; tras un salto expresivo (4ª/5ª/6ª), recupera por grado conjunto en dirección opuesta. Deja 20-35% de silencios (`z2`, `z3`, `z4`) para que la melodía respire como un cantante real.",
      "6. ARCO DE REGISTRO Y 2ª VOZ POR SECCIÓN: Intro = motivo instrumental conciso (`harmonyInterval: 0`); Verso = íntimo y cálido (`C4..A4`, `harmonyInterval: 0`); Pre-coro = ascendente y expectante (`E4..c5`, `harmonyInterval: 0`); Coro = clímax abierto y gancho más agudo (`G4..g5`), opcional `harmonyInterval`: SOLO `2` (3ª arriba), `-2` (3ª abajo) o `-5` (6ª abajo) — NUNCA `3` ni `6`; Puente = contorno nuevo contrastante; Cierre = resolución serena a la tónica.",
      "",
      '=== ESQUEMA JSON OBLIGATORIO ===',
      '{"sections":[{"index":0,"melodyAbc":"z2 F2 A2 c2 | _B3 A G2 F2 | E2 G2 _B2 A2 | G4 z4","harmonyInterval":0}]}'
    ].join("\n");
  }

  function buildMelodistUserPrompt(song, userPromptText) {
    const keyItem = (typeof CIRCLE_DATA !== "undefined" && CIRCLE_DATA[song.keyIndex]) || { majAng: "C", minAng: "Am", root: 0, minRoot: 9 };
    const keyLabel = song.isMinorCenter ? keyItem.minAng : keyItem.majAng;
    const tonicPc = song.isMinorCenter ? keyItem.minRoot : keyItem.root;
    const ts = song.timeSignature || "4/4";
    let scaleAbc = "";

    const secSummary = song.sections.map((sec, idx) => {
      if (window.StudioTheory && StudioTheory.describeSectionHarmonyForMelodist) {
        const plan = StudioTheory.describeSectionHarmonyForMelodist(sec.chords, tonicPc, song.mode, ts);
        if (!scaleAbc) scaleAbc = plan.scaleAbc;
        return {
          index: idx,
          title: sec.title,
          dynamics: sec.dynamics,
          eighthsPerBar: plan.eighthsPerBar,
          totalEighths: plan.totalEighths,
          bars: plan.bars,
          lyricsHint: (sec.lyrics || "").slice(0, 140)
        };
      }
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
        lyricsHint: (sec.lyrics || "").slice(0, 140)
      };
    });
    return JSON.stringify({
      request: String(userPromptText || "").trim(),
      title: song.title,
      key: keyLabel,
      mode: song.mode,
      scaleAbc,
      bpm: song.bpm,
      timeSignature: ts,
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
    const sourceCount = preserveChords ? Math.max(state.sections.length, 1) : rawSections.length;

    // Fase 1: Normalizar y pulir los acordes de todas las secciones ANTES de reconciliar tonalidad y parsear melodías
    const draftSections = [];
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
          const rawChord = {
            root: r,
            quality: normalizeQuality(c.quality),
            duration: Math.max(1, Math.min(16, Math.round(Number(c.duration) || 4))),
            inversion: Math.max(0, Math.min(3, Math.round(Number(c.inversion) || 0))),
            bass: b
          };
          chords.push(window.StudioTheory && StudioTheory.polishChordHarmony
            ? StudioTheory.polishChordHarmony(rawChord)
            : rawChord);
        });
      }
      if (!chords.length) continue;
      draftSections.push({ i, aiSec, curSec, chords });
    }

    if (!draftSections.length) {
      throw new Error("La IA no devolvió ninguna sección con acordes válidos.");
    }

    // Fase 2: Reconciliar tonalidad y modo reales con los acordes (corrige keyIndex erróneos del Círculo de Quintas)
    let keyIndex, isMinorCenter, mode, targetTonicPc;
    if (preserveChords) {
      keyIndex = baseCtx.keyIndex;
      isMinorCenter = baseCtx.isMinorCenter;
      mode = baseCtx.mode;
      const cItem = (typeof CIRCLE_DATA !== "undefined" && CIRCLE_DATA[keyIndex]) || { root: 0, minRoot: 9 };
      targetTonicPc = isMinorCenter ? cItem.minRoot : cItem.root;
    } else if (window.StudioTheory && StudioTheory.reconcileKeyAndMode) {
      const rec = StudioTheory.reconcileKeyAndMode(rawData, draftSections);
      keyIndex = rec.keyIndex;
      isMinorCenter = rec.isMinorCenter;
      mode = rec.mode;
      targetTonicPc = rec.tonicPc;
    } else {
      keyIndex = typeof rawData.keyIndex === "number" ? mod12(Math.round(rawData.keyIndex)) : state.selectedIndex;
      isMinorCenter = typeof rawData.isMinorCenter === "boolean" ? rawData.isMinorCenter : !!state.isMinorCenter;
      mode = VALID_MODES.includes(rawData.mode) ? rawData.mode : (isMinorCenter ? "minor" : "major");
      const cItem = (typeof CIRCLE_DATA !== "undefined" && CIRCLE_DATA[keyIndex]) || { root: 0, minRoot: 9 };
      targetTonicPc = isMinorCenter ? cItem.minRoot : cItem.root;
    }

    const effectiveTimeSig = preserveChords ? baseCtx.timeSignature : timeSignature;
    const targetScalePcs = (window.StudioTheory && StudioTheory.getScalePitchClassesForKey)
      ? StudioTheory.getScalePitchClassesForKey(targetTonicPc, mode)
      : [0, 2, 4, 5, 7, 9, 11];

    const normHarmIv = (rawV, fallbackV) => {
      if (rawV === undefined || rawV === null || rawV === "") return fallbackV || 0;
      if (window.StudioTheory && StudioTheory.normalizeHarmonyInterval) {
        return StudioTheory.normalizeHarmonyInterval(rawV);
      }
      const n = Number(rawV);
      if ([0, 2, -2, -5].includes(n)) return n;
      if (n === 3) return 2;
      if (n === -3) return -2;
      if (n === 6 || n === -6) return -5;
      return fallbackV || 0;
    };

    // Fase 3: Parsear melodía ABC con armadura/concert-pitch auto-detectada + Crítico Melódico de conservatorio
    const normalizedSections = [];
    for (const { i, aiSec, curSec, chords } of draftSections) {
      const secTitle = String(aiSec.title || (curSec && curSec.title) || fallbackNames[i % fallbackNames.length]).slice(0, 40);
      const totalEighths = Math.max(4, chords.reduce((a, c) => a + c.duration, 0) * 2);
      const mObj = (aiSec.mute && typeof aiSec.mute === "object") ? aiSec.mute : (curSec && curSec.mute) || {};
      const muteState = { chords: !!mObj.chords, bass: !!mObj.bass, drums: !!mObj.drums, melody: !!mObj.melody };

      let melody = [];
      if (action === "lyrics" && curSec) {
        melody = (curSec.melody || []).map(n => ({ ...n }));
      } else if (typeof aiSec.melodyAbc === "string" && aiSec.melodyAbc.trim() && window.StudioTheory && StudioTheory.parseAbcToMelody) {
        melody = StudioTheory.parseAbcToMelody(aiSec.melodyAbc, totalEighths, targetTonicPc, isMinorCenter, {
          mode,
          timeSignature: effectiveTimeSig,
          chords,
          scalePcs: targetScalePcs
        });
      } else {
        const melodySrc = Array.isArray(aiSec.melody) ? aiSec.melody : [];
        melodySrc.forEach(n => {
          if (!n || typeof n !== "object") return;
          const step = Math.round(Number(n.step));
          let midi = Math.round(Number(n.midi));
          if (!Number.isFinite(step) || !Number.isFinite(midi) || step < 0 || step >= totalEighths) return;
          const len = Math.max(1, Math.min(8, Math.round(Number(n.len) || 2)));
          const vel = Math.max(0.4, Math.min(1.0, Number(n.vel) || 0.86));
          melody.push({ step, midi, len: Math.min(len, totalEighths - step), vel });
        });
      }

      // Crítico musical local: evitar avoid notes sin resolver, choques al cambiar de acorde, saltos bruscos y solapes
      if (action !== "lyrics" && melody.length && window.StudioTheory && StudioTheory.refineMelodyMusically) {
        melody = StudioTheory.refineMelodyMusically(melody, chords, targetScalePcs, {
          timeSignature: effectiveTimeSig,
          mode,
          tonicPc: targetTonicPc,
          sectionTitle: secTitle
        });
      }

      // Red de seguridad: si la sección no tiene melodía silenciada pero el ABC vino vacío/corrupto, generar motivo armónico limpio
      if (action !== "lyrics" && !muteState.melody && melody.length < 2 && window.StudioTheory && StudioTheory.composeMusicalFallbackMelody) {
        melody = StudioTheory.composeMusicalFallbackMelody(chords, targetScalePcs, {
          timeSignature: effectiveTimeSig,
          mode,
          sectionTitle: secTitle
        });
      }

      const pedalRaw = aiSec.pedalTone !== undefined ? aiSec.pedalTone : (curSec ? curSec.pedalTone : null);
      const pedalTone = pedalRaw !== null && pedalRaw !== undefined ? parsePitchClass(pedalRaw) : null;
      const harmonyInterval = normHarmIv(aiSec.harmonyInterval, curSec && curSec.harmonyInterval);

      normalizedSections.push({
        id: `sec-${typeof nextSectionUid !== "undefined" ? nextSectionUid++ : (Date.now() + i)}`,
        title: secTitle,
        repeat: Math.max(1, Math.min(4, Math.round(Number(aiSec.repeat) || (curSec ? curSec.repeat : 1)))),
        variation: Math.max(1, Math.min(10, Math.round(Number(aiSec.variation) || (curSec ? curSec.variation : 1)))),
        dynamics: VALID_DYNAMICS.includes(aiSec.dynamics) ? aiSec.dynamics : ((curSec && curSec.dynamics) || "mf"),
        mute: muteState,
        pedalTone,
        modulatePivot: curSec ? curSec.modulatePivot !== false : true,
        drumFill: aiSec.drumFill !== false,
        bassStyle: VALID_BASS_STYLES.includes(aiSec.bassStyle) ? aiSec.bassStyle : ((curSec && curSec.bassStyle) || "style"),
        customDrums: curSec && preserveChords ? curSec.customDrums : null,
        harmonyInterval,
        lyrics: action === "melody" && curSec ? (curSec.lyrics || "") : String(aiSec.lyrics || (curSec && preserveChords ? curSec.lyrics : "") || ""),
        melody,
        chords
      });
    }

    return {
      title: String(rawData.title || "").slice(0, 60),
      notes: String(rawData.notes || "").slice(0, 180),
      keyIndex,
      isMinorCenter,
      mode,
      bpm: preserveChords ? baseCtx.bpm : bpm,
      timeSignature: effectiveTimeSig,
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
      const parts = data?.candidates?.[0]?.content?.parts || [];
      const nonThought = parts.filter(pt => !pt.thought && typeof pt.text === "string").map(pt => pt.text).join("");
      return nonThought || parts[0]?.text || "";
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
    const ts = song.timeSignature || "4/4";

    let applied = 0;
    melData.sections.forEach((ms, i) => {
      const idx = typeof ms.index === "number" ? ms.index : i;
      const sec = song.sections[idx];
      if (!sec) return;
      const totalEighths = Math.max(4, sec.chords.reduce((a, c) => a + c.duration, 0) * 2);
      if (typeof ms.melodyAbc === "string" && ms.melodyAbc.trim() && StudioTheory.parseAbcToMelody) {
        const parsedNotes = StudioTheory.parseAbcToMelody(ms.melodyAbc, totalEighths, targetTonicPc, song.isMinorCenter, {
          mode: song.mode,
          timeSignature: ts,
          chords: sec.chords,
          scalePcs
        });
        if (parsedNotes.length >= 2) {
          sec.melody = StudioTheory.refineMelodyMusically
            ? StudioTheory.refineMelodyMusically(parsedNotes, sec.chords, scalePcs, {
                timeSignature: ts,
                mode: song.mode,
                tonicPc: targetTonicPc,
                sectionTitle: sec.title
              })
            : parsedNotes;
          applied++;
        }
      }
      if (ms.harmonyInterval !== undefined && ms.harmonyInterval !== null) {
        sec.harmonyInterval = StudioTheory.normalizeHarmonyInterval
          ? StudioTheory.normalizeHarmonyInterval(ms.harmonyInterval)
          : ([0, 2, -2, -5].includes(Number(ms.harmonyInterval)) ? Number(ms.harmonyInterval) : 0);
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
        const melRaw = await callAiProvider(buildMelodistSystemPrompt(), buildMelodistUserPrompt(curSong, userPromptTxt), 0.66);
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
        const rawText = await callAiProvider(sysP, usrP, 0.68);
        const parsed = extractJsonFromText(rawText);
        validated = validateAndNormalizeAiSong(parsed, action);

        // Paso 2/2: Melodista ABC dedicado + Crítico Teórico local (con fallback seguro al Paso 1)
        if (twoStepEligible) {
          try {
            setAiStatus(`Paso 2/2 · Componiendo melodías ABC + afinando teoría musical...`);
            const melRaw = await callAiProvider(buildMelodistSystemPrompt(), buildMelodistUserPrompt(validated, userPromptTxt), 0.64);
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

    // Plantillas de prompt rápido (combo box de inspiración)
    const quickPromptSelect = document.getElementById("aiQuickPromptSelect");
    if (quickPromptSelect && promptTa) {
      quickPromptSelect.addEventListener("change", () => {
        const preset = quickPromptSelect.value;
        if (!preset) return;
        promptTa.value = preset;
        autoResizePrompt();
        promptTa.focus();
        quickPromptSelect.value = ""; // permite volver a elegir el mismo preset
      });
    }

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
    buildMelodistSystemPrompt,
    buildMelodistUserPrompt,
    extractJsonFromText,
    validateAndNormalizeAiSong,
    applyMelodistPassToSong,
    applyValidatedAiSong,
    renderAiAudioTrack,
    PROVIDER_DEFAULTS
  };
})();

