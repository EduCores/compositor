/* ============================================================
   STUDIO-I18N.JS — TRADUCCIÓN BILINGÜE COMPLETA (ESPAÑOL / ENGLISH)
   Español por defecto · Restaura texto original sin pérdida ·
   Traduce contenido estático y dinámico (incluyendo SVG y toasts)
   ============================================================ */
(function () {
  "use strict";

  const LANG_KEY = "compositor_lang_v1";
  let currentLang = "es";
  let observer = null;
  let rafPending = false;
  let applying = false;

  const origTextMap = new WeakMap();
  const origAttrMap = new WeakMap();

  // Diccionario exacto ES -> EN (cubre toda la interfaz, menús, pestañas y modales)
  const ES_TO_EN = {
    // Header
    "Estudio Interactivo": "Interactive Studio",
    "Todo": "All",
    "Partitura - Canción - Midi": "Score - Song - MIDI",
    "Crear": "Create",
    "Componer": "Compose",
    "Arreglo": "Arrange",
    "Compás 2D": "2D Bar Grid",
    "Cristal 3D": "3D Crystal",
    "🥁 Editor de Batería": "🥁 Drum Editor",
    "Ocultar armaduras": "Hide key signatures",
    "Mostrar armaduras": "Show key signatures",
    "Clave de sol": "Treble clef",
    "Clave de fa": "Bass clef",
    "Clave de contralto": "Alto clef",
    "Clave de tenor": "Tenor clef",
    "Notación: Do Re Mi": "Notation: Do Re Mi",
    "Notación: C D E": "Notation: C D E",
    "Sonido: Piano de Cola (HD)": "Sound: Grand Piano (HD)",
    "Sonido: Rhodes Eléctrico (HD)": "Sound: Electric Rhodes (HD)",
    "Sonido: Guitarra Nylon (HD)": "Sound: Nylon Guitar (HD)",
    "Sonido: Guitarra Acero (HD)": "Sound: Steel Guitar (HD)",
    "Sonido: Pad Cálido (HD)": "Sound: Warm Pad (HD)",
    "Sonido: Cuerda / Pluck Pro": "Sound: Plucked Synth Pro",
    "Guardar PDF": "Save PDF",
    "🤖 Compositor IA": "🤖 AI Composer",
    "🤖 Prompt IA": "🤖 AI Prompt",
    "🤖 Estudio de Composición con IA": "🤖 AI Composition Studio",
    "Canción completa": "Full song",
    "Re-armonizar canción": "Re-harmonize song",
    "Crear melodía": "Create melody",
    "Escribir letra": "Write lyrics",
    "✨ Inspiración rápida…": "✨ Quick inspiration…",
    "Neo-Soul 6/8": "Neo-Soul 6/8",
    "Rock Épico": "Epic Rock",
    "Jazz 5/4 Walking": "Jazz 5/4 Walking",
    "Pop Latino": "Latin Pop",
    "Elevar mi canción": "Elevate my song",
    "Improvisar Melodía (Sin API)": "Improvise Melody (No API)",
    "Groove Neuronal (Sin API)": "Neural Groove (No API)",
    "Audio IA (Lyria)": "AI Audio (Lyria)",
    "Actualizar en vivo": "Update live",
    "Descargar WAV": "Download WAV",
    "Avanzado": "Advanced",
    "Más opciones": "More options",
    "Más": "More",
    "Rotar:": "Rotate:",
    "✨ Generar con IA": "✨ Generate with AI",
    "📋 Copiar Prompt (sin API)": "📋 Copy Prompt (no API)",
    "⚙ Configurar Modelo / Proveedor (Gemini · OpenAI · OpenRouter · Ollama · Proxy)": "⚙ Configure Model / Provider (Gemini · OpenAI · OpenRouter · Ollama · Proxy)",
    "🧩 Inspeccionar o Pegar JSON IA manualmente (modo 0 API Key)": "🧩 Inspect or Paste AI JSON manually (0 API Key mode)",
    "📥 Aplicar JSON a la canción": "📥 Apply JSON to song",
    "Proveedor:": "Provider:",
    "Modelo:": "Model:",
    "API Key (guardada solo en tu navegador):": "API Key (stored locally in your browser):",
    "☀ Claro": "☀ Light",
    "🌙 Oscuro": "🌙 Dark",
    "📲 Instalar App": "📲 Install App",

    // Círculo de Quintas y Leyenda
    "Círculo de Quintas": "Circle of Fifths",
    "Movimiento": "Movement",
    "Tónica / Mayor": "Tonic / Major",
    "Grados Mayores (IV, V)": "Major Degrees (IV, V)",
    "Relativa / Menor": "Relative / Minor",
    "Disminuido (vii° / ii°)": "Diminished (vii° / ii°)",
    "Modo Mayor": "Major Mode",
    "Modo Menor": "Minor Mode",

    // Panel de Teoría
    "Tonalidad": "Key",
    "Relativa": "Relative key",
    "Paralela": "Parallel key",
    "Modo / Escala:": "Mode / Scale:",
    "Mayor (Jónico)": "Major (Ionian)",
    "Menor Natural (Eólico)": "Natural Minor (Aeolian)",
    "Dórico (Menor con 6ªM)": "Dorian (Minor w/ maj6)",
    "Frigio (Español / Flamenco)": "Phrygian (Spanish / Flamenco)",
    "Lidio (Mayor con #4)": "Lydian (Major w/ #4)",
    "Mixolidio (Mayor con b7)": "Mixolydian (Major w/ b7)",
    "Menor Armónica (con V7)": "Harmonic Minor (w/ V7)",
    "Pentatónica Mayor": "Major Pentatonic",
    "Pentatónica Menor": "Minor Pentatonic",
    "Escala:": "Scale:",
    "Grado": "Degree",
    "Función": "Function",
    "Acorde": "Chord",
    "Acción": "Action",
    "+ Añadir": "+ Add",
    "Tónica": "Tonic",
    "Supertónica": "Supertonic",
    "Mediante": "Mediant",
    "Subdominante": "Subdominant",
    "Dominante": "Dominant",
    "Superdominante": "Submediant",
    "Sensible": "Leading tone",
    "Dominante menor": "Minor dominant",
    "Mediante (bIII)": "Mediant (bIII)",
    "Subtónica (bVII)": "Subtonic (bVII)",

    // Secuenciador y Transportador Flotante
    "Generador de Acordes y Secuenciador": "Chord Generator & Sequencer",
    "Arrastra para reordenar · Arrastra el borde derecho para cambiar duración": "Drag to reorder · Drag right edge to resize duration",
    "Sketch Pad: guarda hasta 3 variantes (A/B/C) de la sección activa · Clic en A, B o C para alternar entre ellas sin perder la edición": "Sketch Pad: store up to 3 variants (A/B/C) of the active section · Click A, B or C to switch between them without losing your edit",
    "Ajustes": "Settings",
    "Archivo": "File",
    "Nuevo": "New",
    "Guardar": "Save",
    "Compartir": "Share",
    "Pegar acordes (Texto)": "Paste chords (Text)",
    "Importar MIDI (.mid)": "Import MIDI (.mid)",
    "Exportar MIDI": "Export MIDI",
    "Exportar MusicXML": "Export MusicXML",
    "Exportar Stems (WAV)": "Export Stems (WAV)",
    "Descargar WAV (sin pérdida)": "Download WAV (lossless)",
    "Descargar MP3": "Download MP3",
    "Transp.": "Transp.",
    "📋 Pegar acordes": "📋 Paste chords",
    "📋 Importar": "📋 Import",
    "Importar": "Import",
    "Aleatorizar acordes": "Randomize chords",
    "+ Añadir sección": "+ Add section",
    "Duplicar": "Duplicate",
    "Eliminar": "Delete",
    "✓ Guardado": "✓ Saved",
    "No guardado": "Not saved",
    "⏳ Samples HD": "⏳ HD Samples",
    "✓ Samples HD": "✓ HD Samples",

    // Panel de Ajustes
    "Acordes": "Chords",
    "Bajo": "Bass",
    "Batería": "Drums",
    "Melodía": "Melody",
    "Humanizar": "Humanize",
    "Samples HD reales": "Real HD Samples",
    "Transponer al clicar Círculo": "Transpose on Circle click",
    "Metrónomo": "Metronome",
    "Pre-cuenta (1 compás)": "Count-in (1 bar)",
    "Bucle continuo": "Continuous loop",
    "Plantillas rápidas:": "Quick templates:",
    "Pop (I - V - vi - IV)": "Pop (I - V - vi - IV)",
    "Jazz (ii - V - I)": "Jazz (ii - V - I)",
    "Años 50 (I - vi - IV - V)": "50s (I - vi - IV - V)",
    "Épica menor (i - VI - III - VII)": "Epic Minor (i - VI - III - VII)",
    "Andaluza (i - VII - VI - V7)": "Andalusian (i - VII - VI - V7)",

    // Inspector de Acordes
    "Acorde:": "Chord:",
    "Diatónicos:": "Diatonic:",
    "Raíz:": "Root:",
    "Tipo:": "Quality:",
    "Inversión:": "Inversion:",
    "Bajo (Slash):": "Bass (Slash):",
    "Sugerencias": "Suggestions",
    "Puente V7": "V7 bridge",
    "Nota pedal:": "Pedal tone:",
    "Modular:": "Modulate:",
    "Restablecer": "Reset",
    "Colores / Sust.:": "Colors / Subs.:",
    "Bloque": "Block",
    "Bloque suave": "Soft block",
    "Bloque amplio": "Wide block",
    "Arpegio": "Arpeggio",
    "Balada": "Ballad",
    "Alberti": "Alberti",
    "Stride": "Stride",
    "Vals": "Waltz",
    "Rítmico": "Rhythmic",
    "Octavas": "Octaves",
    "— Personalizado —": "— Custom —",
    "Mayor": "Major",
    "Fundamental": "Root position",
    "1ª Inversión": "1st Inversion",
    "2ª Inversión": "2nd Inversion",
    "3ª Inversión": "3rd Inversion",
    "Auto (raíz)": "Auto (root)",
    "Ninguno": "None",

    // Studio Dock 1
    "🎹 Piano y Guitarra / Ukelele": "🎹 Piano & Guitar / Ukulele",
    "🎼 Melodía (Piano Roll)": "🎼 Melody (Piano Roll)",
    "🎚️ Arreglo, Estructura y Batería": "🎚️ Arrangement, Structure & Drums",
    "Teclado Interactivo (2 octavas)": "Interactive Keyboard (2 octaves)",
    "Tocar acorde": "Play chord",
    "Guitarra": "Guitar",
    "Ukelele": "Ukulele",
    "Otra pos.": "Next shape",
    "Mástil de Guitarra (12 trastes) · Escala Activa": "Guitar Fretboard (12 frets) · Active Scale",
    "Afinador Cromático": "Chromatic Tuner",
    "🎯 Afinador Cromático": "🎯 Chromatic Tuner",
    "🎯 Afinador": "🎯 Tuner",
    "🎯 Activar Afinador": "🎯 Start Tuner",
    "⏹ Detener Afinador": "⏹ Stop Tuner",
    "Pulsa activar o toca una cuerda de referencia": "Click start or play a reference string",
    "🎤 Activar": "🎤 Start",
    "■ Detener": "■ Stop",
    "Polifónico: OFF": "Polyphonic: OFF",
    "Polifónico: ON": "Polyphonic: ON",
    "2ª voz: OFF": "2nd voice: OFF",
    "2ª voz: +3ª arriba": "2nd voice: +3rd up",
    "2ª voz: +6ª arriba": "2nd voice: +6th up",
    "2ª voz: -3ª abajo": "2nd voice: -3rd down",
    "⏺ Grabar 1-2-3-4": "⏺ Record 1-2-3-4",
    "🎤 Cantar / Mic": "🎤 Sing / Mic",
    "✨ Generar Melodía": "✨ Generate Melody",
    "🎵 Re-armonizar": "🎵 Re-harmonize",
    "Limpiar": "Clear",
    "Nota": "Note",
    "Estructura de Canción (1 clic)": "Song Structure (1 click)",
    "Modulación / Puente": "Modulation / Bridge",
    "Tensión Armónica": "Harmonic Tension",
    "Editor de Batería (16 pasos)": "Drum Pattern Editor (16 steps)",
    "Fill al cambiar sección": "Drum fill on section change",
    "Restaurar estilo": "Reset to style",
    "Paso": "Step",
    "Caja": "Snare",
    "Bombo": "Kick",

    // Studio Dock 2
    "📄 Partitura y MusicXML": "📄 Sheet Music & MusicXML",
    "📝 Letra y Cifrado (ChordPro)": "📝 Lyrics & Chords (ChordPro)",
    "🎛️ MIDI USB y Proyectos": "🎛️ USB MIDI & Projects",
    "Partitura Multi-Instrumento (Clic en compás para reproducir)": "Multi-Instrument Score (Click measure to play)",
    "Partitura General (Todos los instrumentos)": "Full Score (All instruments)",
    "Solo Melodía + Cifrado": "Melody + Chords only",
    "Solo Acordes / Piano": "Chords / Piano only",
    "Guitarra (Tablatura TAB)": "Guitar (TAB)",
    "Ukelele (Tablatura TAB 4c)": "Ukulele (4-str TAB)",
    "Solo Bajo Eléctrico (Clave de Fa)": "Electric Bass only (Bass Clef)",
    "Solo Batería (Percusión)": "Drums only (Percussion)",
    "⬇ Exportar MusicXML": "⬇ Export MusicXML",
    "Imprimir": "Print",
    "🖨 Imprimir Partitura PDF": "🖨 Print Score PDF",
    "+ Insertar acordes de sección": "+ Insert section chords",
    "Vista Cancionero (todas las secciones)": "Songbook View (all sections)",
    "🎤 Modo Escenario": "🎤 Stage Mode",
    "🖨 Imprimir Cancionero PDF": "🖨 Print Songbook PDF",
    "Teclado MIDI USB (Web MIDI API)": "USB MIDI Keyboard (Web MIDI API)",
    "Conectar MIDI": "Connect MIDI",
    "Acorde detectado": "Detected chord",
    "+ Insertar acorde": "+ Insert chord",
    "Grabar acordes MIDI automáticamente en sección activa": "Auto-record MIDI chords into active section",
    "Biblioteca de Proyectos": "Project Library",
    "🎛️ Conexión DAW & Exportar Pistas MIDI Separadas (VST3 / loopMIDI)": "🎛️ DAW Bridge & Export Separate MIDI Tracks (VST3 / loopMIDI)",
    "🔄 Detectar puertos MIDI Out": "🔄 Scan MIDI Out Ports",
    "Sin salidas MIDI (pulsa Detectar)": "No MIDI outputs (click Scan)",
    "Enviar MIDI Out (4 canales)": "Send MIDI Out (4 channels)",
    "Silenciar audio interno (solo sonar en DAW)": "Mute internal audio (DAW instruments only)",
    "⬇ MIDI Completo (4 pistas)": "⬇ Full MIDI (4 tracks)",
    "🎹 Solo Acordes (.mid)": "🎹 Chords only (.mid)",
    "🎼 Solo Melodía (.mid)": "🎼 Melody only (.mid)",
    "🎸 Solo Bajo (.mid)": "🎸 Bass only (.mid)",
    "🥁 Solo Batería GM (.mid)": "🥁 GM Drums only (.mid)",
    "⬆ Importar .mid": "⬆ Import .mid",
    "⬇ Exportar .json": "⬇ Export .json",
    "⬆ Importar .json": "⬆ Import .json",
    "Guardar proyecto": "Save project",

    // Studio Dock 3 (Laboratorio Experimental)
    "🧪 Laboratorio Experimental y Performance": "🧪 Experimental & Performance Lab",
    "Armonía Experimental · Kaoss XY & Overdub · Jam, Escenario & Oído": "Experimental Harmony · Kaoss XY & Overdub · Jam, Stage & Ear",
    "Mostrar ▾": "Show ▾",
    "Ocultar ▴": "Hide ▴",
    "🧪 Armonía Experimental": "🧪 Experimental Harmony",
    "🎛️ Kaoss XY, FX & Overdub": "🎛️ Kaoss XY, FX & Overdub",
    "🎸 Jam Vivo, Escenario & Oído": "🎸 Live Jam, Stage & Ear",
    "🪞 Armonía Negativa & Mood Morph": "🪞 Negative Harmony & Mood Morph",
    "🪞 Aplicar Armonía Negativa": "🪞 Apply Negative Harmony",
    "Mood Morph (re-armonización instantánea):": "Mood Morph (instant re-harmonization):",
    "✨ Neo-Soul / Lo-Fi": "✨ Neo-Soul / Lo-Fi",
    "🎬 Cinemático": "🎬 Cinematic",
    "🎷 Jazz Tritonal": "🎷 Tritone Jazz",
    "⛪ Gospel (Pasos °)": "⛪ Gospel (Passing °)",
    "🌉 Puente de Modulación Inteligente": "🌉 Smart Modulation Bridge",
    "Genera una transición armónica (acorde pivote o ii–V7 secundario) hacia otra tonalidad.": "Generates a harmonic transition (pivot chord or secondary ii–V7) to another key.",
    "Cadencia ii–V7 hacia destino": "ii–V7 cadence to target key",
    "Sustitución tritonal (♭II7)": "Tritone substitution (♭II7)",
    "Acorde pivote + Dominante": "Pivot chord + Dominant",
    "Subida épica (+1 semitono / +1 tono)": "Epic key lift (+1 semitone / +1 tone)",
    "Crear nueva sección ya modulada": "Create new modulated section",
    "🌉 Insertar Modulación": "🌉 Insert Modulation",
    "📈 Curva de Tensión Armónica": "📈 Harmonic Tension Curve",
    "⭕ Ritmos Euclidianos E(k, n)": "⭕ Euclidean Rhythms E(k, n)",
    "▶ Probar": "▶ Preview",
    "✓ Aplicar a Batería": "✓ Apply to Drums",
    "🎸 Líneas de Bajo Inteligentes": "🎸 Smart Bass Lines",
    "Genera bajos musicales con notas de paso cromáticas hacia el siguiente acorde (suena en vivo y se escribe en la partitura de Clave de Fa).": "Generates musical bass lines with chromatic approach tones to the next chord (plays live & renders in Bass Clef).",
    "Según estilo rítmico": "Follow rhythm style",
    "Walking Bass (Jazz cromático)": "Walking Bass (Chromatic Jazz)",
    "Arpegio en corcheas (1-3-5-8)": "8th-note Arpeggio (1-3-5-8)",
    "Slap / Funk Octavas": "Slap / Funk Octaves",
    "Reggae / Dub Sincopado": "Syncopated Reggae / Dub",
    "▶ Escuchar bajo": "▶ Preview bass",
    "🎚️ Kaoss Pad XY en Vivo": "🎚️ Live Kaoss XY Pad",
    "🎹 Sintetizador (Escala)": "🎹 Scale Synth",
    "🎛️ Filtro Master FX": "🎛️ Master FX Filter",
    "◀ Nota en Escala ▶": "◀ Scale Pitch ▶",
    "Brillo / Filtro ▲": "Brightness / Filter ▲",
    "LP ◀ Filtro ▶ HP": "LP ◀ Filter ▶ HP",
    "Espacio / FX ▲": "Space / FX ▲",
    "Toca o arrastra sobre el pad para tocar en la escala activa": "Touch or drag on the pad to play in the active scale",
    "✨ Estética Sonora (Master FX)": "✨ Sound Aesthetic (Master FX)",
    "Cambia el carácter maestro de toda la mezcla en tiempo real (EQ, saturación, sala y vinilo).": "Shapes the master mix character in real time (EQ, saturation, room & vinyl).",
    "Estudio HD": "HD Studio",
    "Limpio y balanceado": "Clean & balanced",
    "Lo-Fi Vinilo": "Lo-Fi Vinyl",
    "Cinta cálida + crépito": "Warm tape + crackle",
    "Ambient Catedral": "Ambient Cathedral",
    "Reverb amplio + aire": "Lush reverb + air",
    "Synthwave 80s": "80s Synthwave",
    "Chorus ancho + pegada": "Wide chorus + punch",
    "Chiptune 8-bit": "8-bit Chiptune",
    "Crujiente retro": "Crunchy retro",
    "🎙️ Grabación Overdub (Voz / Guitarra)": "🎙️ Audio Overdub (Vocals / Guitar)",
    "Graba tu micrófono sincronizado sobre la progresión. Se reproduce en bucle y se incluye al exportar WAV/MP3.": "Record your mic synced over the progression. Loops live & mixes into WAV/MP3 export.",
    "⏺ Grabar sobre pista": "⏺ Record over track",
    "■ Detener grabación": "■ Stop recording",
    "🔊 Activa": "🔊 Active",
    "🔇 Silenciada": "🔇 Muted",
    "🗑 Borrar": "🗑 Clear",
    "Volumen toma:": "Take volume:",
    "Sin grabación": "No recording",
    "🎸 Modo Improvisación & Escenario": "🎸 Live Jam & Stage Mode",
    "Guía de Notas en Vivo": "Live Guide Tones",
    ": resalta en Piano y Mástil de Guitarra las notas guía del acorde actual al reproducir.": ": highlights the current chord's guide tones on Piano & Guitar Neck during playback.",
    "1ª Tónica": "1st Root",
    "3ª Guía": "3rd Guide",
    "5ª Estable": "5th Stable",
    "7ª / Color": "7th / Color",
    "Pulsa ▶ Play para seguir las notas guía compás a compás.": "Press ▶ Play to follow guide tones bar by bar.",
    "Vista limpia gigante con letra, acordes y auto-scroll al BPM:": "Clean full-screen view with giant lyrics, chords & BPM auto-scroll:",
    "🎤 Abrir Modo Escenario": "🎤 Open Stage Mode",
    "👂 Entrenador de Oído (Ear Training)": "👂 Ear Training",
    "Grados diatónicos (en tonalidad del Círculo)": "Diatonic degrees (in Circle key)",
    "Calidad de acorde (Mayor, m, 7, maj7, dim, aug)": "Chord quality (Major, m, 7, maj7, dim, aug)",
    "Intervalos melódicos (2ªm a 8ªJ)": "Melodic intervals (m2 to P8)",
    "▶ Nuevo reto": "▶ New challenge",
    "↻ Repetir": "↻ Replay",
    "Pulsa \"▶ Nuevo reto\" para empezar a entrenar tu oído.": "Click \"▶ New challenge\" to start training your ear.",

    // Modales
    "Modo Escenario": "Stage Mode",
    "✕ Salir": "✕ Exit",
    "Importar Progresión por Texto": "Import Progression from Text",
    "Auto-estructurar si faltan etiquetas": "Auto-structure if tags are missing",
    "Cancelar": "Cancel",
    "Importar progresión": "Import progression",
    "Atajos de Teclado y Consejos": "Keyboard Shortcuts & Tips",
    "Reproducir / Detener": "Play / Stop",
    "Acorde anterior / siguiente": "Previous / next chord",
    "Eliminar acorde seleccionado": "Delete selected chord",
    "Duplicar acorde": "Duplicate chord",
    "Deshacer / Rehacer": "Undo / Redo",
    "Activar / desactivar metrónomo": "Toggle metronome",
    "Activar / desactivar bucle": "Toggle loop",
    "Abrir / cerrar esta ayuda": "Open / close this help",
    "🤖 Composición con IA": "🤖 AI Composition",
    "Composición con IA": "AI Composition",
    "HUMANO": "HUMAN",
    "IA": "AI",
    "Alternar entre modo Humano (compacto) e IA (expandido)": "Toggle between Human (compact) and AI (expanded) mode",
    "Alternar entre modo Humano (ocultar IA) e IA (mostrar panel IA)": "Toggle between Human (hide AI) and AI (show AI panel) mode",
    "Acordes de la escala": "Scale chords",
    "💎 Octaedro 3D": "💎 3D Octahedron",
    "📋 Tabla": "📋 Table",
    "Arrastra 3D · Clic suena · Doble clic añade": "Drag 3D · Click plays · Double-click adds",
    "↻ Giro": "↻ Spin",
    "▶ Escuchar": "▶ Listen",
    "Escuchar el acorde del diagrama": "Listen to the diagram chord",
    "⚙ Configurar Modelo": "⚙ Model Settings",
    "Público · Prompt → Estudio Completo": "Public · Prompt → Full Studio",
    "Ir al Estudio de Composición con IA": "Jump to AI Composition Studio"
  };

  // Índice limpio sin emojis para compatibilidad 100% con Google Material Symbols (studio-icons.js)
  const STRIP_LEAD_ICON = /^(?:[\u2600-\u27BF\u2300-\u23FF\u25A0-\u25FF\u2B00-\u2BFF\u2190-\u21FF\u23F0-\u23FF]|[\uD83C-\uDBFF][\uDC00-\uDFFF]|\uFE0F)+\s*/gu;
  const ES_TO_EN_CLEAN = {};
  Object.keys(ES_TO_EN).forEach(k => {
    const ck = k.replace(STRIP_LEAD_ICON, "").trim();
    const cv = ES_TO_EN[k].replace(STRIP_LEAD_ICON, "").trim();
    if (ck && cv && !ES_TO_EN_CLEAN[ck]) ES_TO_EN_CLEAN[ck] = cv;
  });

  // Patrones dinámicos ES -> EN
  function translateDynamicText(str) {
    if (!str) return str;
    const trimmed = str.trim();
    if (!trimmed) return str;

    if (ES_TO_EN[trimmed]) {
      return str.replace(trimmed, ES_TO_EN[trimmed]);
    }
    if (ES_TO_EN_CLEAN[trimmed]) {
      return str.replace(trimmed, ES_TO_EN_CLEAN[trimmed]);
    }

    let out = str;
    out = out
      .replace(/\bTonalidad:\s*/g, "Key: ")
      .replace(/\bmayor\b/g, "major")
      .replace(/\bmenor\b/g, "minor")
      .replace(/\b0 alteraciones\b/g, "0 accidentals")
      .replace(/\b(\d+)\s+secciones\b/g, "$1 sections")
      .replace(/\b1 sección\b/g, "1 section")
      .replace(/\bSección\s+(\d+)/g, "Section $1")
      .replace(/\bAcorde\s+(\d+)/g, "Chord $1")
      .replace(/\bAcorde seleccionado:/g, "Selected chord:")
      .replace(/\b(\d+)\s+tiempos\b/g, "$1 beats")
      .replace(/\b1 tiempo\b/g, "1 beat")
      .replace(/\bVariación\s+(\d+)/g, "Variation $1")
      .replace(/\bPosición\s+(\d+\/\d+)/g, "Position $1")
      .replace(/\bRacha:\s*(\d+)/g, "Streak: $1")
      .replace(/\bReposo mín:/g, "Min rest:")
      .replace(/\bClímax:/g, "Peak:")
      .replace(/\bToma lista\b/g, "Take ready")
      .replace(/\bEje espejo activo:/g, "Active mirror axis:")
      .replace(/\bEn vivo:/g, "Live:")
      .replace(/\bLínea sobre\b/g, "Line over")
      .replace(/\bGuardar cambios\b/g, "Save changes")
      .replace(/\bCargando samples HD\b/g, "Loading HD samples")
      .replace(/\bCompás cambiado a\b/g, "Time signature changed to")
      .replace(/\bEstética sonora:/g, "Sound aesthetic:")
      .replace(/\bAcompañamiento:/g, "Accompaniment:")
      .replace(/\bNota pedal y controles de modulación restablecidos\b/g, "Pedal tone and modulation controls reset")
      .replace(/\bProgresión importada\b/g, "Progression imported");

    return out;
  }

  function processElementAttrs(el, lang) {
    const attrs = ["title", "placeholder", "aria-label"];
    let saved = origAttrMap.get(el);
    if (!saved) {
      saved = {};
      attrs.forEach(a => {
        if (el.hasAttribute(a)) saved[a] = el.getAttribute(a);
      });
      origAttrMap.set(el, saved);
    }
    attrs.forEach(a => {
      if (saved[a] === undefined) return;
      const target = lang === "en" ? translateDynamicText(saved[a]) : saved[a];
      if (el.getAttribute(a) !== target) el.setAttribute(a, target);
    });
  }

  function translateSubtree(root, lang) {
    if (!root) return;
    applying = true;
    try {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
        acceptNode(node) {
          const p = node.parentElement;
          if (!p) return NodeFilter.FILTER_REJECT;
          const tag = p.tagName;
          if (tag === "SCRIPT" || tag === "STYLE" || tag === "TEXTAREA" || tag === "CODE" || p.classList.contains("material-symbols-rounded")) {
            return NodeFilter.FILTER_REJECT;
          }
          if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
          return NodeFilter.FILTER_ACCEPT;
        }
      });

      let node;
      while ((node = walker.nextNode())) {
        if (!origTextMap.has(node)) {
          origTextMap.set(node, node.nodeValue);
        }
        const orig = origTextMap.get(node);
        const nextVal = lang === "en" ? translateDynamicText(orig) : orig;
        if (node.nodeValue !== nextVal) {
          node.nodeValue = nextVal;
        }
      }

      if (root.querySelectorAll) {
        root.querySelectorAll("[title],[placeholder],[aria-label]").forEach(el => processElementAttrs(el, lang));
      }
    } finally {
      applying = false;
    }
  }

  function updateLangButton() {
    const btn = document.getElementById("btnLangToggle");
    if (btn) {
      btn.textContent = currentLang === "en" ? "🌐 EN" : "🌐 ES";
      btn.title = currentLang === "en" ? "Switch language: English / Español" : "Cambiar idioma: Español / English";
    }
    document.documentElement.lang = currentLang;
  }

  let pendingMutationRoots = new Set();

  function stopObserver() {
    if (observer) {
      observer.disconnect();
      observer = null;
    }
    pendingMutationRoots.clear();
  }

  function startObserver() {
    if (observer || typeof MutationObserver === "undefined") return;
    observer = new MutationObserver((records) => {
      if (applying || currentLang !== "en") return;
      for (let i = 0; i < records.length; i++) {
        const r = records[i];
        if (r.type === "characterData" && r.target && r.target.parentNode) {
          pendingMutationRoots.add(r.target.parentNode);
        } else if (r.addedNodes && r.addedNodes.length) {
          for (let j = 0; j < r.addedNodes.length; j++) {
            const n = r.addedNodes[j];
            if (n.nodeType === 1) pendingMutationRoots.add(n);
            else if (n.nodeType === 3 && n.parentNode) pendingMutationRoots.add(n.parentNode);
          }
        }
      }
      if (!pendingMutationRoots.size || rafPending) return;
      rafPending = true;
      requestAnimationFrame(() => {
        rafPending = false;
        if (currentLang !== "en") { pendingMutationRoots.clear(); return; }
        const batch = Array.from(pendingMutationRoots);
        pendingMutationRoots.clear();
        batch.forEach(node => {
          if (node && node.isConnected) translateSubtree(node, "en");
        });
      });
    });
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  function setLanguage(lang, silent = false) {
    const next = lang === "en" ? "en" : "es";
    currentLang = next;
    try { localStorage.setItem(LANG_KEY, next); } catch (_) { }
    updateLangButton();
    if (next === "es") stopObserver();
    translateSubtree(document.body, next);
    if (next === "en") startObserver();
    if (!silent && typeof showToast === "function") {
      showToast(next === "en" ? "Language switched to English" : "Idioma cambiado a Español");
    }
  }

  function getLanguage() {
    return currentLang;
  }

  function initI18n() {
    let saved = "es";
    try {
      const s = localStorage.getItem(LANG_KEY);
      if (s === "en" || s === "es") saved = s;
    } catch (_) { }

    document.getElementById("btnLangToggle")?.addEventListener("click", () => {
      setLanguage(currentLang === "es" ? "en" : "es");
    });

    setLanguage(saved, true);
  }

  window.StudioI18n = {
    initI18n,
    setLanguage,
    getLanguage,
    translateDynamicText,
    ES_TO_EN
  };
})();

