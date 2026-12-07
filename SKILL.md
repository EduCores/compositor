---
name: compositor-studio
description: >
  Documento de capacidades ("skills") del proyecto Compositor v1 — estudio musicalweb con círculo de quintas, motor de audio, IA multi-proveedor, Magenta, Lyria, DAW/VST3, partitura/MusicXML, MIDI y PWA.
  Usar como contexto al abrir este repositorio en cualquier IDE con agente IA (Cursor, Windsurf, Claude Code, Copilot, OpenCode, etc.).
  Cargar cuando se pida: entender el proyecto, modificar módulos studio-*.js, añadir estilos/armonizaciones/proveedores IA, depurar audio/MIDI, compilar el wrapper VST3 o desplegar el proxy de Cloudflare.
---

# Compositor v1 — Documento de Skills del Proyecto

> **Propósito:** Este archivo es la "memoria técnica" del proyecto. Léelo por completo antes de
> tocar código. Está escrito para que un agente IA de **otro IDE** pueda trabajar con el mismo
> nivel de contexto que si hubiera explorado el repositorio desde cero.
>
> **Cómo usarlo en otro IDE:** copia este archivo como `SKILL.md`, `AGENTS.md` o regla de proyecto
> (`.cursorrules`, `.windsurfrules`, `.github/copilot-instructions.md`) y pide al agente:
> *"Usa SKILL.md como contexto del proyecto"*. También puedes pegarlo directamente en el chat.

---

## 0. Resumen ejecutivo

**Compositor** es una PWA de composición musical en español (con i18n ES/EN) que combina:

- Un **círculo de quintas interactivo** con 12 tonalidades, 9 modos y 19 cualidades de acorde.
- Un **secuenciador de hasta 8 compases** con 25 estilos rítmicos, 4 buses de audio y samples HD.
- Un **estudio de melodía, bajo y batería** con edición paso a paso y generación automática.
- **IA multi-proveedor** (Gemini, OpenAI, OpenRouter, Ollama, proxy propio) con criticado teórico local.
- **Magenta (RNN local)** y **Lyria Realtime** para generación musical neuronal.
- **Exportación**: MIDI multipista, MusicXML 3.1, stems WAV, partitura SVG imprimible, ChordPro.
- **Integración DAW**: Web MIDI de 4 canales y un **plugin VST3 nativo (JUCE 8 + WebView2)**.
- **Laboratorio creativo**: armonía negativa, euclidianos 3D, Kaoss XY, overdub, jam y oído.
- Interfaz **liquid glass**, iconos Material Symbols, tema claro/oscuro y funcionamiento offline.

Todo el código es **JavaScript clásico (no ES modules)**: cada `studio-*.js` es una IIFE que
publica un único objeto global `window.Studio*`. El "núcleo" (datos, estado y motor de playback)
vive en el `<script>` principal de `index.html`.

---

## 1. Mapa de archivos

| Archivo | Rol |
|---|---|
| `index.html` (~282 KB) | Núcleo: `CIRCLE_DATA`, `CHORD_QUALITIES`, `STYLE_PATTERNS`, `state`, motor de playback/síntesis, secuenciador, serialización y toda la UI estática. Scripts inline en líneas ~1552, 1582 y 3209–6442. |
| `studio.css`, `liquid-glass.css` | Estilos base y sistema visual "liquid glass" (cristal, orbes, splash). |
| `studio-theory.js` | Teoría musical, voice leading, parser ABC, crítico melódico, diagramas de mástil. |
| `studio-audio.js` | Motor de audio: samples, mixer, FX, master, batería/bajo, MIDI SMF, Web MIDI. |
| `studio-ui.js` | Piano QWERTY, mástil, piano roll, ChordPro, undo/redo, proyectos JSON, PWA. |
| `studio-compose.js` | Plantillas, modulación, curva de tensión, grabación/mic, batería 2D/3D, partitura, MusicXML, stems WAV. |
| `studio-pro.js` | Autoguardado, importadores de texto y `.mid`, afinador, vúmetro, loop A-B, tema, ayuda. |
| `studio-lab.js` | Laboratorio: armonía negativa, mood morph, euclidianos, Kaoss, overdub, escenario, oído. |
| `studio-bass.js` | Estudio de bajo 5 cuerdas, 10 estilos rítmicos, timbres HD. |
| `studio-daw-bridge.js` | Salida Web MIDI 4 canales, drag & drop y estado del plugin JUCE. |
| `studio-magenta.js` | ImprovRNN + DrumsRNN en navegador, con fallback local. |
| `studio-lyria.js` | Streaming Lyria Realtime por WebSocket, grabación y export WAV. |
| `studio-ai.js` | Orquestador IA multi-proveedor, prompts, validación y modo sin clave. |
| `studio-poly3d.js` | Octaedro de acordes diatónicos en canvas 2D con proyección 3D. |
| `studio-icons.js` | Sustitución de emojis por Material Symbols + MutationObserver. |
| `studio-i18n.js` | Traducción ES↔EN dinámica con preservación del texto original. |
| `sw.js` | Service Worker PWA: caché de app, samples y fuentes. |
| `workers/ai-proxy-worker.js` | Proxy Cloudflare: `/api/compose` + `/api/audio`, rate-limit y CORS. |
| `ai-proxy-worker/` | Variante Wrangler del proxy (v1) con `wrangler.toml`. |
| `vst3-wrapper/` | Plugin JUCE 8 (`Compositor v1.vst3` + Standalone), WebView2 en Windows. |
| `manifest.webmanifest`, `icon.svg` | PWA e iconografía. |
| `respaldo/` | Copia de seguridad HTML (ignorada por Git). |
| `.codegraph/` | Base de datos de grafo de código (ignorada). |
| `links_no subir.txt` | Referencias a musicca.com (ignorado). |

### Orden de carga (importantísimo)

Los scripts se cargan con `defer` al final de `index.html` (líneas 6443–6456):

```
studio-theory → studio-audio → studio-ui → studio-compose → studio-pro → studio-lab
→ studio-bass → studio-daw-bridge → studio-magenta → studio-lyria → studio-ai
→ studio-poly3d → studio-icons → studio-i18n
```

**Regla:** si añades un módulo, regístralo aquí **y** en `sw.js` (`ASSETS`) y en
`vst3-wrapper/CMakeLists.txt` (`juce_add_binary_data`) si debe empaquetarse en el VST3.
Los parámetros `?v=NN` son cache-busting: súbelos al modificar un archivo y actualiza la misma
URL en `sw.js` y en el array `ASSETS` del service worker.

---

## 2. Modelo de datos y contratos

### 2.1 `state` (núcleo, definido en `index.html` ~3349)

```js
state = {
  selectedIndex: 0,          // índice en CIRCLE_DATA (0..11)
  isMinorCenter: false,      // centro menor vs mayor
  mode: "major",             // uno de los 9 modos de StudioTheory.MODES
  useLatin: true,            // nombres Do/Re/Mi vs C/D/E
  useFlatTritone: false,     // triton: Fa♯ (6♯) vs Sol♭ (6♭)
  showStaffs: false, clef: "treble",
  bpm: 100, timeSignature: "4/4", style: "Pop 1",
  loop: true, metronome: false, countIn: false,
  voiceLeading: true, openVoicing: false, useRealSamples: true,
  polyphonicRoll: false, loopAB: { enabled, startBar, endBar },
  autoTransposeCircle: false, midiRecord: false,
  melodyTimbre: "piano", bassTimbre: "bass", melodyNoteLen: 1,
  fx: { reverb, chorus, humanize },
  motions: { density, octave, syncopation },
  workspaceMode: "all",      // browse | create | arrange | all
  volumes: { chords, bass, drums, melody },
  sections: [ ... ],         // ver 2.2
  selectedSectionIdx: 0, selectedChordIdx: 0,
  isPlaying: false, playingOnlySection: null
}
```

### 2.2 Estructura de una sección

```js
{
  id: "sec-1", title: "", repeat: 1, variation: 1,
  lyrics: "",                 // ChordPro: "[Do]letra..."
  melody: [ { step, midi, len } ... ],
  chords: [ { root, quality, duration, inversion, bass } ... ],
  // Campos opcionales generados por módulos:
  customBass: [...], customDrums: [...], dynamics, mute, pedalTone, ...
}
```

- `root` = clase de altura 0–11 (Do=0). `quality` = id de `CHORD_QUALITIES` (19 valores).
- `duration` en pasos de corchea (4 = un compás de 4/4).
- `bass` = pitch class opcional para slash chords (`C/E`).
- Serialización: `serializeSong()` → objeto guardado en `localStorage["compositor_musicca_v1"]`.
  Los módulos **siempre** deben mutar `state.sections` y luego llamar a las funciones de
  sincronización (`renderSequencer()`, `buildPlaybackPlan()`, `StudioCompose.renderAllCompose()`,
  `StudioUI.pushUndoSnapshot()`).

### 2.3 Constantes globales del núcleo

| Global | Contenido |
|---|---|
| `CIRCLE_DATA` | 12 entradas: `majAng/majLat`, `minAng/minLat`, `root`, `minRoot`, `accType`, `accCount`, `scaleLat/scaleAng`; el índice 6 tiene escala dual `F#/Gb`. |
| `CHORD_QUALITIES` | 19 cualidades con `intervals` (maj, min, 7, maj7, m7, dim, aug, sus2, sus4, add9, 6, m6, maj9, m9, 9, 11, 13, m7b5, 7b9). |
| `STYLE_PATTERNS` | 25 estilos: Pop 1–5, Rock 1–2, Melódico 1–4, Hip hop 1–2, Disco 1–2, Reggae 1–2, Jazz 1–4, Blues 1–2, Clásico 1–2. Cada uno define `swing`, `chordMode`, `chords`, `bass`, `drums`. |
| `SECTION_TITLE_PRESETS` | Intro, Verso, Pre-coro, Coro, Puente, Solo, Cierre, Outro, etc. |
| `KEY_SIG_STEPS` | Posiciones de sostenidos/bemoles para claves de sol, fa, contralto y tenor. |
| `NOTES_SHARP/FLAT_LAT/ANG` | Nombres de notas en español e inglés. |

### 2.4 Funciones globales del núcleo (las usan todos los módulos)

```
mod12(n)                         getNoteLabel(semitone)
getQualityObj(id)                getDiatonicChords(index)
showToast(msg)                   renderSequencer()
buildPlaybackPlan(onlySectionIdx) syncLivePlaybackPlan()
startPlayback(onlySectionIdx, startAt)  stopPlayback()
playChordSound(chord)            addChordToActiveSection(chordObj)
ensureSelectionValid()           serializeSong()
getAudioCtx()                    encodeWavFromAudioBuffer()
triggerDownload(blob, name)      nextSectionUid
```

### 2.5 Claves de `localStorage`

| Clave | Contenido |
|---|---|
| `compositor_musicca_v1` | Canción/estado serializado (autoguardado). |
| `compositor_projects_v1` | Gestor de proyectos JSON. |
| `compositor_ai_cfg_v1` | Proveedor, endpoint, clave, modelo, temperatura. |
| `compositor_theme_v1` | `light` / `dark`. |
| `compositor_lang_v1` | `es` / `en`. |
| `compositor_chord_view_v1` | `3d` / `table` del octaedro. |

---

## 3. Catálogo de skills (capacidades)

Cada skill indica **dónde vive** y **cómo invocarlo**. Los nombres `Studio*` son globales
(`window.StudioTheory`, etc.).

### S01 · Armonía y teoría musical — `StudioTheory`
- 9 modos (mayor, menor, dórico, frigio, lidio, mixolidio, menor armónica, pentatónicas) y 19 cualidades.
- Voice leading con `getVoicedChord()` (conserva raíz/3ª/7ª/tensiones; `openVoicing`), `normalizeHarmonyInterval()`, `getChordTension()` (0–100), slash chords (`getEffectiveBassPitchClass()`).
- `getChordSuggestions()` con sustitución mediante, intercambio modal ♭VI–♭VII y transformaciones neo-riemannianas L/R; `reharmonizeMelody()` devuelve 3 alternativas.
- Diagramas SVG de mástil guitarra/ukelele (`renderFretboardSVG()`), detección de acordes desde MIDI (`detectChordFromMidiNotes()`).
- Parser ABC completo: `L:`, `K:`, alteraciones, silencios, ligaduras, acordes `[CEG]`, cuantización a corcheas y puntuación armónica.
- Crítico melódico `refineMelodyMusically()` y red de seguridad `composeMusicalFallbackMelody()`.
- `describeSectionHarmonyForMelodist()` genera el plano armónico por compás (`tones`, `avoid`, `scaleAbc`) para el prompt IA.
- Usado por: IA, Magenta, Lab, Compose, Bass, Poly3D.

### S02 · Motor de audio y samples — `StudioAudio`
- Bancos HD reales con caché: Salamander (piano), FluidR3_GM (bajo/melodía), samples de batería; fallback de síntesis offline si falla el CORS.
- Mixer de 4 buses → master con filter Kaoss → HP/LP → soft-clip → compresor → analizadores L/R (vúmetro).
- Reverb convolutivo sintético con pre-delay 24 ms, chorus estéreo, sidechain/ducking, vinilo crackle, bit-crush.
- 5 estéticas maestras en vivo: `studio`, `lofi`, `ambient`, `synthwave`, `chiptune`.
- Síntesis: piano eléctrico, 6 timbres de bajo (B0–G3), batería con microvariación de afinación (±1.5 %), melodía con 2ª voz armónica.
- Compases soportados: 4/4, 2/4, 2/2, 3/4, 3/8, 5/4, 6/8, 7/8 (`TIME_SIG_META`), grooves y acentos métricos (`humanize()`).
- Kaoss XY (`setKaossXY`), overdub (`setOverdubBuffer`), tap tempo y Web MIDI (`connectWebMidi`).
- MIDI SMF multipista: 480 ticks/quarter, canales 1 acordes / 3 bajo / 10 batería GM / 2 melodía; `exportMultiTrackMIDI()`.

### S03 · Secuenciador y playback — núcleo (`index.html`)
- Rejilla de 8 compases × 16 pasos, selección de acordes, mutes, dinámicas, loop y loop A-B.
- `buildPlaybackPlan()` convierte `state.sections` en eventos; `scheduleEnhancedStep()` los dispara hacia audio interno o hacia el DAW bridge.
- 25 estilos de `STYLE_PATTERNS` con `swing`, `chordMode` (block/arp/swell/skank/comp/alberti) y patrones de kick/snare/hat/rim/ride/openHat.
- Controles: played/stop, compás a compás, metrónomo, count-in, tempo con tap.

### S04 · Composición avanzada — `StudioCompose`
- 7 plantillas de estructura (`pop_full`, `ballad`, `rock`, …) con intro/verso/pre-coro/coro/puente/cierre.
- Modulación con acorde pivote V7 (`modulateActiveSection()`), curva SVG de tensión cliqueable.
- Grabación de melodía en vivo (teclado/MIDI) y **detección de pitch por micrófono** (YIN).
- Reharmonizador inverso: melodía → 3 armonizaciones.
- Editor de batería de 16 pasos con vista radial 2D y visualización 3D en canvas.
- Métricas de lírica (sílabas españolas con diptongos/hiatos, esquema de rimas A–H).
- Partitura SVG multi-instrumento (sol/fa/contralto/tenor, TAB guitarra/ukelele) y **MusicXML 3.1** de 4 partes.
- **4 stems WAV** vía `OfflineAudioContext(2, …, 44100)`.

### S05 · Estudio de bajo — `StudioBass`
- Diapasón interactivo de 5 cuerdas (B0–G2, MIDI 23–55), 10 estilos rítmicos.
- Línea autogenerada desde `StudioAudio.getSmartBassEvents()`: walking, slap, arpeggio, reggae, slash chords y pedal tone.
- Edición manual: selección múltiple, borrado, nudge, preview; 6 timbres HD seleccionables.

### S06 · Laboratorio creativo — `StudioLab`
- Trayectoria armónica viva sobre el círculo de quintas (SVG con flechas).
- **Armonía negativa** (eje tónica–quinta, estilo Jacob Collier) y **Mood Morph** por emoción.
- Modulación (pivote, ii–V7 secundario) y curva de tensión propia.
- **Ritmos euclidianos E(k,n)** con anillos 3D en canvas (rotación, inercia, auto-spin) y preview.
- Kaoss Pad, overdub con `MediaRecorder`, modo escenario con guía de jam y desafíos de oído con puntaje.

### S07 · IA multi-proveedor — `StudioAI`
- Proveedores: **Gemini** (`gemini-3.8-flash`, `generateContent`), **OpenAI** (`gpt-4o-mini`), **OpenRouter**, **Ollama** local (`qwen2.5:7b`, `localhost:11434`) y **Proxy propio** (Cloudflare/Vercel Edge).
- Adaptadores HTTP con salida JSON forzada; Gemini recupera 503 con reintento y descubre modelos alternativos ante 404/429/503.
- Flujo en 2 pasos: prompt maestro → JSON validado + **melodista ABC** → crítico teórico local.
- `validateAndNormalizeAiSong()` normaliza notas, cualidades, estilos y secciones; `extractJsonFromText()` limpia respuestas.
- **Modo sin API key**: copiar prompt maestro al portapapeles y pegar el JSON, o generar audio vía proxy.

### S08 · Magenta local — `StudioMagenta`
- Carga bajo demanda `@magenta/music@1.23.1` (jsDelivr, fallback unpkg), sin clave y 0 KB al abrir.
- **ImprovRNN** (`chord_pitches_improv`) sobre la progresión exacta + **DrumsRNN** (`drum_kit_rnn`).
- Mapeo de las 19 cualidades a símbolos Magenta; conversión NoteSequence ↔ piano roll; siempre pasa por `refineMelodyMusically()`.
- Fallback 100 % local si no hay red: motivos rítmicos + 4 grooves predefinidos.

### S09 · Lyria Realtime — `StudioLyria`
- WebSocket `BidiGenerateMusic` (`models/lyria-realtime-exp`): `setup` → `clientContent` (weightedPrompts + BPM/escala) → `playbackControl`.
- Mapeo exacto 1:1 de los 12 índices del círculo a escalas Lyria + pistas de estética.
- Reproduce PCM16 48 kHz estéreo con `AudioBufferSourceNode` programados; graba hasta 120 s y exporta WAV RIFF de 44 bytes.
- Sin clave: delega en `StudioAI.renderAiAudioTrack()`.

### S10 · DAW Bridge y VST3 — `StudioDawBridge` + `vst3-wrapper/`
- `isJuceHost()` detecta `window.__JUCE__.backend`; eventos `midiOut`, `dragMidi`, `stateChanged`, `hostTransport`, `loadPluginState`.
- Sin JUCE: Web MIDI (`MIDIOutput.send`) con note-off programado y CC 123 all-notes-off.
- 4 canales: 1 acordes, 2 melodía+2ª voz, 3 bajo, 10 batería GM.
- Drag & drop de `.mid` completos o por pista al arreglo del DAW.
- `getStateInformation`/`setStateInformation` guardan la canción dentro de `.flp`, `.als`, `.rpp`, `.cpr`.
- Plugin: JUCE 8.0.6 + WebView2 (Windows), CMake 3.22+, C++17, formatos VST3 y Standalone; JUCE se descarga automáticamente con `FetchContent`.

### S11 · UI, undo y proyectos — `StudioUI`
- Piano QWERTY (Z–M acordes de la escala, Q–P notas C4–E5) y piano táctil; mástil; resaltado de notas MIDI externas.
- Piano roll con selección múltiple, borrado y nudge.
- Editor ChordPro con preview; gestor de proyectos JSON (guardar/exportar/importar).
- **Undo/redo** con 50 snapshots de todo el estado (`pushUndoSnapshot()`, `undo()`, `redo()`).
- Transposición global, registro PWA (`sw.js`) y precarga de samples en el primer gesto del usuario.

### S12 · Utilidades Pro — `StudioPro`
- Autoguardado debounce 1.2 s; importador inteligente de progresiones en texto (notas ES/EN, ♯/♭, secciones ES/EN, limpieza de CifraClub/Ultimate Guitar).
- Importador binario SMF (`MThd`/`MTrk`, VLQ, running status, tempo/compás).
- Afinador cromático por micrófono, vúmetro estéreo, diapasón de escala 12 trastes, cursor de partitura, loop A-B, tema claro/oscuro, modal de ayuda y atajos DAW.

### S13 · Octaedro polifónico — `StudioPoly3D`
- 8 caras triangulares = 7 grados + cresta de tónica; proyección 3D en canvas 2D con inercia, auto-spin y partículas.
- Clic = escuchar acorde, doble clic = añadir al secuenciador; `setViewMode("3d"|"table")`.
- Pausa de `requestAnimationFrame` fuera del viewport (`IntersectionObserver`).

### S14 · Iconos e i18n — `StudioIcons` / `StudioI18n`
- `ICON_MAP` emoji → Material Symbols Rounded, con `TreeWalker` + `MutationObserver` para DOM dinámico.
- `ES_TO_EN` con `WeakMap` que preserva textos/atributos originales; español por defecto; sincronizado con `document.documentElement.lang`.

### S15 · PWA offline — `sw.js`
- Cachés `compositor-studio-v153` y `compositor-samples-v1`.
- **Cache-first** para samples (tonejs.github.io, jsDelivr) y fuentes (Google Fonts); **network-first** con fallback a caché para el mismo origen.

### S16 · Proxy seguro — `workers/`
- `POST /api/compose`: Gemini con `GEMINI_API_KEY` como Secret, modelos whitelist `/^gemini-[\w.-]{2,40}$/i`, rate-limit 24 req/IP/10 min, CORS configurable (`ALLOWED_ORIGIN`).
- `POST /api/audio`: conector opcional con `AUDIO_API_URL` + `AUDIO_API_KEY`, devuelve `audioBase64` o JSON.
- Variante `ai-proxy-worker/` para despliegue con Wrangler (`npx wrangler secret put GEMINI_API_KEY && npx wrangler deploy`).

---

## 4. Recetas de trabajo (flujos habituales)

### Añadir un estilo rítmico
1. Insertar entrada en `STYLE_PATTERNS` (`index.html` ~3578) con `swing`, `chordMode`, `chords`, `bass`, `drums`.
2. Añadir el `<li data-style="...">` en el dropdown (~6136).
3. Actualizar el array de estilos válidos de `StudioAI` (`VALID_STYLES` / `normalizeStyle`) y el prompt maestro.
4. Subir `?v=` de `index.html` y el `ASSETS` de `sw.js`.

### Añadir una cualidad de acorde
1. `CHORD_QUALITIES` en `index.html` (intervalos).
2. `QUALITY_STYLE` en `studio-poly3d.js` y `chordToMagentaSymbol()` en `studio-magenta.js`.
3. Aliases en `StudioAI` (`QUALITY_ALIASES`) y plantillas en `studio-theory.js` (`identifyChordFromPitchClasses`).

### Añadir un proveedor de IA
1. Entrada en `PROVIDER_DEFAULTS` (`studio-ai.js`) con endpoint y modelo por defecto.
2. Ramificar en `callAiProvider()` respetando el formato de salida JSON del proveedor.
3. Actualizar el `<select>` del panel IA en `index.html` y las opciones de configuración.
4. Si el proveedor debe ir en el proxy, añadir ruta en `workers/ai-proxy-worker.js`.

### Añadir un módulo nuevo
1. Crear `studio-nombre.js` como IIFE: `window.StudioNombre = { init, ... }`.
2. Cargarlo con `<script defer src="./studio-nombre.js?v=1">` **después** de sus dependencias.
3. Registrarlo en `sw.js` (`ASSETS`) y, si aplica, en `CMakeLists.txt` (`juce_add_binary_data`).
4. Añadir textos nuevos a `studio-i18n.js` (`ES_TO_EN`) e iconos a `studio-icons.js` (`ICON_MAP`).

### Modificar la interfaz
- Usa clases `card`, `studio-shell`, `studio-tabs` / `studio-pane`, `chip-btn` y arquitectura liquid-glass.
- Todo texto nuevo en español debe tener entrada en `ES_TO_EN`; todo emoji debe tener icono en `ICON_MAP`.
- Los elementos dinámicos son traducidos/iconizados automáticamente por los `MutationObserver`.

### Compilar el plugin VST3 (Windows)
```powershell
cd vst3-wrapper
cmake -B build -G "Visual Studio 17 2022" -A x64
cmake --build build --config Release
Copy-Item -Recurse "build\CompositorV1_artefacts\Release\VST3\Compositor v1.vst3" "C:\Program Files\Common Files\VST3\"
```
Requisitos: Build Tools C++ de VS 2022 y CMake 3.22+. JUCE 8.0.6 se descarga solo.

### Desplegar el proxy
- Cloudflare Dashboard: crear Worker, pegar `workers/ai-proxy-worker.js`, Secret `GEMINI_API_KEY`, opcional `ALLOWED_ORIGIN`, `AUDIO_API_URL`, `AUDIO_API_KEY`.
- En la app: ⚙ Configurar Modelo → "Proxy Propio (Cloudflare Worker)" + URL `https://…/api/compose` y **API Key vacía**.

---

## 5. Convenciones y trampas (gotchas)

1. **No hay módulos ES**: usa IIFEs y globals `window.Studio*`. No `import`/`export`.
2. **El núcleo está en `index.html`**: `state`, `CIRCLE_DATA`, `mod12`, `showToast`, `renderSequencer`, `buildPlaybackPlan`, `serializeSong`, `startPlayback` NO están en los `studio-*.js`. Un módulo que los use asume que el script inline ya corrió.
3. **Sincronización**: mutar `state` no basta; llama a `renderAllStudio()` / `renderSequencer()` / `buildPlaybackPlan()` / `StudioUI.pushUndoSnapshot()` según corresponda.
4. **Cache-busting**: cada `?v=NN` debe actualizarse en `index.html` **y** en `sw.js`; si no, los usuarios ven código viejo.
5. **Notación**: pitch class 0 = Do/C. `mod12()` para enarmonías. El índice 6 del círculo tiene doble escritura F♯/G♭ (`useFlatTritone`).
6. **Seguridad**: las claves de API **nunca** en el frontend; solo Secrets de Cloudflare o configuración local del usuario (Ollama).
7. **Audio**: `AudioContext` debe crearse/reanudarse en un gesto del usuario (`getAudioCtx()`); los samples remotos pueden fallar por CORS → existe fallback sintético.
8. **JUCE**: en modo desarrollo el plugin lee la carpeta padre (`COMPOSITOR_DEV_WEB_ROOT`); en Release empaqueta los archivos con `juce_add_binary_data`.
9. **Idioma**: la UI es español por defecto; el i18n guarda el texto original en `WeakMap` para restaurar sin pérdida. No traduzcas a mano textos que ya pasan por `StudioI18n`.
10. **Accesibilidad**: `prefers-reduced-motion` desactiva splash/orbes/animaciones; los botones llevan `title` y `aria-label`.

---

## 6. Dependencias externas y red

| Recurso | Uso |
|---|---|
| `fonts.googleapis.com` (Material Symbols) | Iconografía vía `StudioIcons`. |
| `tonejs.github.io/audio/salamander`, `cdn.jsdelivr.net/…/FluidR3_GM` | Samples HD; cacheados por `sw.js`. |
| Gemini API (`generativelanguage.googleapis.com`) | `StudioAI` y `StudioLyria` (WebSocket). |
| OpenAI / OpenRouter / Ollama | Proveedores alternativos de IA. |
| `@magenta/music@1.23.1` (jsDelivr/unpkg) + checkpoints de Google Storage | RNN locales. |
| Cloudflare Workers | Proxy de API key y audio opcional. |
| Web MIDI / `getUserMedia` / `MediaRecorder` / Web Audio | MIDI, micrófono, overdub y síntesis. |

---

## 7. Verificación rápida

- Abrir `index.html` (o `http://localhost`) → cargan los 14 módulos y desaparece el splash.
- Círculo: cambiar tonalidad/modo, escuchar acorde, añadir al secuenciador.
- Playback: 25 estilos, metrónomo, loop, bajo/batería/melodía en 4 buses.
- Exportar: `.mid` 4 pistas, MusicXML, stems WAV, imprimir partitura.
- IA: configurar proveedor; probar modo sin clave (copiar/pegar prompt).
- DAW: conectar Web MIDI o cargar `Compositor v1.vst3` y verificar canales 1/2/3/10 y persistencia.
- PWA: instalar app y recargar offline (samples y fuentes desde caché).
- i18n: botón 🌐 ES/EN sin perder textos dinámicos; tema claro/oscuro persistente.

---

*Generado a partir del análisis estático del repositorio (index.html, 14 módulos `studio-*.js`, `sw.js`, proxy Cloudflare y wrapper JUCE). Mantener este documento sincronizado cuando cambie la arquitectura.*
