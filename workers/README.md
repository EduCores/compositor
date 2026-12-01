# Proxy Seguro en Cloudflare Workers para Compositor

Este Worker te permite publicar **Compositor** para cualquier persona **sin exponer tu API Key de Gemini** en el código ni pedirle clave a tus usuarios.

## Pasos para desplegar gratis (3 minutos)

1. Crea una cuenta gratuita en [dash.cloudflare.com](https://dash.cloudflare.com) (plan Free: **100.000 peticiones/día**).
2. En el menú izquierdo entra a **Workers & Pages → Create → Create Worker**.
3. Ponle un nombre (ej. `compositor-ai-proxy`) y pulsa **Deploy**.
4. Pulsa **Edit code**, borra el código de ejemplo, pega el contenido de [ai-proxy-worker.js](./ai-proxy-worker.js) y pulsa **Deploy**.
5. Ve a **Settings → Variables and Secrets → Add**:
   - **Type:** `Secret`
   - **Variable name:** `GEMINI_API_KEY`
   - **Value:** pega tu clave de Google AI Studio (`aistudio.google.com`) y guarda.
   - *(Opcional seguridad)* Agrega otra variable `ALLOWED_ORIGIN` con el dominio de tu sitio (ej. `https://educores.github.io`).
6. En **Compositor → ⚙ Configurar Modelo**:
   - Proveedor: **Proxy Propio (Cloudflare Worker)**
   - Endpoint URL: `https://compositor-ai-proxy.<tu-subdominio>.workers.dev/api/compose`
   - API Key: déjalo **vacío** (ya vive segura en Cloudflare).

## Audio IA opcional (`/api/audio`)

Si luego conectas un motor de generación de audio real (Vertex Lyria 2, ElevenLabs Music o Replicate MusicGen), agrega en **Cloudflare Secrets**:
- `AUDIO_API_URL` (URL del endpoint)
- `AUDIO_API_KEY` (token secreto)

El botón **Audio IA** de Compositor llamará automáticamente a `/api/audio` y reproducirá la pista generada directo en el panel.

