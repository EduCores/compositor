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
    gemini:     { label: "Google Gemini",           model: "gemini-2.5-flash", endpoint: "https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent", needsKey: true },
    openai:     { label: "OpenAI",                  model: "gpt-4o-mini",      endpoint: "https://api.openai.com/v1/chat/completions", needsKey: true },
    openrouter: { label: "OpenRouter",              model: "google/gemini-2.5-flash", endpoint: "https://openrouter.ai/api/v1/chat/completions", needsKey: true },
    ollama:     { label: "Ollama Local (PC)",       model: "qwen2.5:7b",       endpoint: "http://localhost:11434/api/chat", needsKey: false },
    proxy:      { label: "Proxy Propio (Worker)",   model: "gemini-2.5-flash", endpoint: "https://tu-worker.workers.dev/api/compose", needsKey: false }
  };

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
  function loadAiConfig() {
    try {
      const raw = localStorage.getItem(AI_CFG_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && PROVIDER_DEFAULTS[parsed.provider]) {
          aiConfig = {
            provider: parsed.provider,
            model: parsed.model || PROVIDER_DEFAULTS[parsed.provider].model,
            endpoint: parsed.endpoint || PROVIDER_DEFAULTS[parsed.provider].endpoint,
            apiKey: parsed.apiKey || ""
          };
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
      "Eres el compositor musical y arreglista experto integrado dentro de la aplicación 'Compositor v1'.",
      "RESPONDE ÚNICAMENTE con un objeto JSON válido (sin markdown, sin explicaciones fuera del JSON).",
      "",
      "=== CAPACIDADES EXACTAS DEL MOTOR DE COMPOSITOR V1 ===",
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
      "  Cada sección admite: `title`, `repeat` (1..4), `variation` (1..4), `dynamics` (`pp|p|mf|f|ff`), `bassStyle` (`style|walking|arpeggio|slap|reggae`), `pedalTone` (`null` o `0..11`), `drumFill` (`true|false`), `harmonyInterval` (`0|3|6|-3`), `mute` (`{chords,bass,drums,melody}`), `chords`, `melody`, `lyrics`.",
      "- Melodía (`melody`): array de notas `{ \"step\": índice en corcheas >= 0 dentro de la sección, \"midi\": 60..79 (C4..G5), \"len\": 1..8 (en corcheas), \"vel\": 0.55..0.98 }`. Usa notas musicales de la escala/acorde con fraseo natural y silencios (no satures cada corchea).",
      "- Letra (`lyrics`): formato ChordPro con acordes entre corchetes alineados a los acordes de la sección, ej. `[Do]Cuando cae la [Sol]tarde sobre el [La m]mar`.",
      "",
      "=== REGLAS DE CALIDAD MUSICAL ===",
      "1. Progresiones armónicamente coherentes con voice leading natural, cadencias claras y contraste dinámico entre Intro (ej. p/mf, drums mute opcional), Verso (mf), Pre-coro (f) y Coro (f/ff).",
      "2. En cada compás de 4/4 suma 4 tiempos de duración (en 3/4 suma 3, en 6/8 suma 3, en 5/4 suma 5, en 2/4 suma 2).",
      "3. Asegúrate que `melody[].step` sea siempre menor que `(suma de duraciones de acordes de la sección) * 2`.",
      action === "melody" ? "4. MODO SOLO MELODÍA: conserva EXACTAMENTE los acordes, tonalidad y estructura de la canción actual; enfócate en crear líneas melódicas memorables + `harmonyInterval` opcional." :
      action === "lyrics" ? "4. MODO SOLO LETRA: conserva EXACTAMENTE los acordes y secciones actuales; escribe letras expresivas en formato ChordPro con buena métrica y rima." :
      action === "refine" ? "4. MODO MEJORAR/RE-ARMONIZAR: toma la canción actual como base y aplícale exactamente las mejoras solicitadas por el usuario manteniendo coherencia musical." :
      "4. MODO CANCIÓN COMPLETA: entrega una canción estructurada de 3 a 6 secciones (ej. Intro, Verso, Pre-coro, Coro, Puente, Cierre) con acordes, melodía cantable y letra ChordPro si el usuario la pide o encaja con el estilo.",
      "",
      "=== ESQUEMA JSON DE SALIDA OBLIGATORIO ===",
      '{"title":"Nombre de la canción","notes":"Breve nota musical de 1 línea","keyIndex":0,"isMinorCenter":false,"mode":"major","bpm":100,"timeSignature":"4/4","style":"Pop 1","sound":"grand","melodyTimbre":"piano","masterCharacter":"studio","openVoicing":false,"sections":[{"title":"Intro","repeat":1,"variation":1,"dynamics":"p","bassStyle":"style","pedalTone":null,"drumFill":true,"harmonyInterval":0,"mute":{"chords":false,"bass":false,"drums":true,"melody":false},"chords":[{"root":0,"quality":"maj7","duration":4,"inversion":0,"bass":null}],"melody":[{"step":0,"midi":64,"len":2,"vel":0.85}],"lyrics":""}]}'
    ].join("\n");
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
      const melodySrc = (action === "lyrics" && curSec) ? (curSec.melody || []) : (Array.isArray(aiSec.melody) ? aiSec.melody : []);
      const melody = [];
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
  async function callAiProvider(systemPrompt, userPrompt) {
    const cfg = aiConfig;
    const p = cfg.provider;
    const model = (cfg.model || PROVIDER_DEFAULTS[p].model).trim();
    const key = (cfg.apiKey || "").trim();

    if (PROVIDER_DEFAULTS[p].needsKey && !key) {
      throw new Error(`Configura tu API Key de ${PROVIDER_DEFAULTS[p].label} en "⚙ Configurar modelo" (o usa "📋 Copiar Prompt" sin API Key).`);
    }

    if (p === "gemini") {
      const url = (cfg.endpoint || PROVIDER_DEFAULTS.gemini.endpoint)
        .replace("{model}", encodeURIComponent(model)) + `?key=${encodeURIComponent(key)}`;
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: "user", parts: [{ text: userPrompt }] }],
          generationConfig: { responseMimeType: "application/json", temperature: 0.85 }
        })
      });
      if (!res.ok) throw new Error(`Gemini HTTP ${res.status}: ${(await res.text()).slice(0, 180)}`);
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
        headers["X-Title"] = "Compositor v1";
      }
      const res = await fetch(url, {
        method: "POST",
        headers,
        body: JSON.stringify({
          model,
          temperature: 0.85,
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
      body: JSON.stringify({ model, systemPrompt, userPrompt })
    });
    if (!res.ok) throw new Error(`Proxy HTTP ${res.status}: ${(await res.text()).slice(0, 180)}`);
    const data = await res.json();
    return typeof data === "string" ? data : (data.text || JSON.stringify(data));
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
    if (btnGen) { btnGen.disabled = true; btnGen.textContent = "⏳ Componiendo..."; }
    setAiStatus(`Consultando a ${PROVIDER_DEFAULTS[aiConfig.provider].label} (${aiConfig.model})...`);

    try {
      const sysP = buildSystemPrompt(action);
      const usrP = buildUserPrompt(userPromptTxt, action);
      const rawText = await callAiProvider(sysP, usrP);
      const parsed = extractJsonFromText(rawText);
      const validated = validateAndNormalizeAiSong(parsed, action);
      lastGeneratedJsonText = JSON.stringify(validated, null, 2);
      if (jsonOut) jsonOut.value = lastGeneratedJsonText;
      applyValidatedAiSong(validated);
      setAiStatus(`✓ Listo: ${validated.title || "Composición IA"} · ${validated.sections.length} secciones · ${validated.bpm} BPM (${validated.timeSignature}). ${validated.notes}`, "ok");
    } catch (err) {
      console.error("StudioAI:", err);
      setAiStatus(`✕ ${err.message || "Error al conectar con el modelo IA"}`, "err");
    } finally {
      isBusy = false;
      if (btnGen) { btnGen.disabled = false; btnGen.textContent = "✨ Generar con IA"; }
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
    PROVIDER_DEFAULTS
  };
})();

