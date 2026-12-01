# Compositor v1 — Wrapper VST3 (JUCE 8 + WebView2)

Envuelve la app web (`index.html` + `studio-*.js`) dentro de un plugin nativo **`Compositor v1.vst3`** + app **Standalone** compatible con FL Studio, Ableton Live, Reaper, Cubase, Studio One y Logic.

## Qué incluye el plugin VST3
- **Misma interfaz y motor musical**: lee automáticamente los archivos web de la carpeta padre en desarrollo y los embebe en el `.vst3` al compilar Release.
- **MIDI Out nativo de 4 canales**:
  - **Canal 1**: Acordes (con Voice Leading / Open Voicing)
  - **Canal 2**: Melodía + 2ª voz armónica
  - **Canal 3**: Bajo inteligente (Walking Bass / Slap / Arpegio / Reggae)
  - **Canal 10**: Batería General MIDI (incluye Ritmos Euclidianos)
- **Sync de transporte con el DAW**: lee BPM, Compás y Play/Stop desde el host (`AudioPlayHead`).
- **Drag & Drop directo al arreglo**: los botones de la pestaña **MIDI USB y Proyectos → Conexión DAW** arrastran archivos `.mid` completos (4 pistas) o individuales (Acordes / Melodía / Bajo / Batería) directamente a las pistas del DAW.
- **Guardado dentro del proyecto del DAW**: `getStateInformation` / `setStateInformation` persiste la composición dentro del `.flp`, `.als`, `.rpp` o `.cpr`.

## Cómo compilar en Windows (3 pasos)
Requisitos: [Visual Studio Build Tools (C++)](https://visualstudio.microsoft.com/downloads/#build-tools-for-visual-studio-2022) y [CMake 3.22+](https://cmake.org/download/). JUCE 8 se descarga automáticamente.

```powershell
cd vst3-wrapper
cmake -B build -G "Visual Studio 17 2022" -A x64
cmake --build build --config Release
```

Al terminar, copia el plugin generado a la carpeta de VST3 de Windows:
```powershell
Copy-Item -Recurse "build\CompositorV1_artefacts\Release\VST3\Compositor v1.vst3" "C:\Program Files\Common Files\VST3\"
```

Luego escanea plugins en tu DAW y carga **Compositor v1** en una pista MIDI/Instrumento.

