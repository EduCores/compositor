/**
 * Cloudflare Worker Proxy Seguro para Compositor
 * ---------------------------------------------------------
 * - Mantiene tu GEMINI_API_KEY 100% oculta en Cloudflare Secrets
 *   (NUNCA la pongas en el frontend ni en GitHub).
 * - Incluye rate-limit por IP y CORS configurable.
 * - Rutas:
 *     POST /api/compose -> Gemini 2.5 Flash / Pro (JSON estructurado)
 *     POST /api/audio   -> Conector opcional de Audio IA (Lyria / API externa)
 *
 * Variables secretas en Cloudflare Dashboard (Settings -> Variables and Secrets):
 *   GEMINI_API_KEY   (obligatoria, tipo Secret)
 *   ALLOWED_ORIGIN   (opcional, ej: https://educores.github.io)
 *   AUDIO_API_URL    (opcional, endpoint externo de audio IA)
 *   AUDIO_API_KEY    (opcional, tipo Secret, Bearer token del servicio de audio)
 */

const DEFAULT_GEMINI_MODEL = "gemini-3.8-flash";
const GEMINI_MODEL_RE = /^gemini-[\w.-]{2,40}$/i;

const RATE_WINDOW_MS = 10 * 60 * 1000; // 10 minutos
const RATE_MAX_REQ = 24;               // máx 24 llamadas por IP cada 10 min
const ipBuckets = new Map();

function checkRateLimit(ip) {
  const now = Date.now();
  const entry = ipBuckets.get(ip);
  if (!entry || now > entry.resetAt) {
    ipBuckets.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }
  if (entry.count >= RATE_MAX_REQ) return false;
  entry.count++;
  return true;
}

function corsHeaders(request, env) {
  const reqOrigin = request.headers.get("Origin") || "*";
  const allowed = (env.ALLOWED_ORIGIN || "").trim();
  const allowOrigin = !allowed ? "*" : (reqOrigin === allowed ? allowed : "null");
  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin"
  };
}

function jsonResp(body, status, headers) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...headers }
  });
}

export default {
  async fetch(request, env) {
    const headers = corsHeaders(request, env);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers });
    }
    if (request.method !== "POST") {
      return jsonResp({ error: "Usa POST" }, 405, headers);
    }

    const ip = request.headers.get("CF-Connecting-IP") || "anon";
    if (!checkRateLimit(ip)) {
      return jsonResp({ error: "Límite temporal alcanzado. Espera unos minutos e intenta de nuevo." }, 429, headers);
    }

    const url = new URL(request.url);
    let payload;
    try {
      payload = await request.json();
    } catch (_) {
      return jsonResp({ error: "Cuerpo JSON inválido" }, 400, headers);
    }

    // --------------------------------------------------------
    // RUTA 1: POST /api/compose (Gemini Simbólico + ABC)
    // --------------------------------------------------------
    if (url.pathname === "/" || url.pathname.endsWith("/api/compose")) {
      if (!env.GEMINI_API_KEY) {
        return jsonResp({ error: "Falta configurar el secreto GEMINI_API_KEY en Cloudflare." }, 500, headers);
      }

      const requestedModel = String(payload.model || DEFAULT_GEMINI_MODEL).trim();
      const model = GEMINI_MODEL_RE.test(requestedModel) ? requestedModel : DEFAULT_GEMINI_MODEL;
      const systemPrompt = String(payload.systemPrompt || "").slice(0, 18000);
      const userPrompt = String(payload.userPrompt || "").slice(0, 24000);
      const temperature = Math.max(0.1, Math.min(1.2, Number(payload.temperature) || 0.68));

      if (!userPrompt) {
        return jsonResp({ error: "Falta userPrompt" }, 400, headers);
      }

      const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(env.GEMINI_API_KEY)}`;
      const gRes = await fetch(geminiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: "user", parts: [{ text: userPrompt }] }],
          generationConfig: {
            responseMimeType: "application/json",
            temperature
          }
        })
      });

      if (!gRes.ok) {
        const errTxt = (await gRes.text()).slice(0, 260);
        return jsonResp({ error: `Gemini HTTP ${gRes.status}: ${errTxt}` }, gRes.status, headers);
      }

      const gData = await gRes.json();
      const parts = gData?.candidates?.[0]?.content?.parts || [];
      const text = parts.filter(pt => !pt.thought && typeof pt.text === "string").map(pt => pt.text).join("") || parts[0]?.text || "";
      return jsonResp({ text, model }, 200, headers);
    }

    // --------------------------------------------------------
    // RUTA 2: POST /api/audio (Conector opcional de Audio IA)
    // --------------------------------------------------------
    if (url.pathname.endsWith("/api/audio")) {
      if (!env.AUDIO_API_URL || !env.AUDIO_API_KEY) {
        return jsonResp({
          error: "Audio IA aún no configurado en el Worker (agrega AUDIO_API_URL y AUDIO_API_KEY en Cloudflare Secrets)."
        }, 501, headers);
      }

      const aRes = await fetch(env.AUDIO_API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${env.AUDIO_API_KEY}`
        },
        body: JSON.stringify({
          prompt: String(payload.prompt || "").slice(0, 2000),
          bpm: Number(payload.bpm) || 100,
          key: String(payload.key || "C major"),
          durationSec: Math.max(8, Math.min(60, Number(payload.durationSec) || 24)),
          lyrics: String(payload.lyrics || "").slice(0, 2000)
        })
      });

      if (!aRes.ok) {
        const errTxt = (await aRes.text()).slice(0, 240);
        return jsonResp({ error: `Audio API HTTP ${aRes.status}: ${errTxt}` }, aRes.status, headers);
      }

      const cType = aRes.headers.get("Content-Type") || "";
      if (cType.startsWith("audio/")) {
        const buf = await aRes.arrayBuffer();
        const bytes = new Uint8Array(buf);
        let bin = "";
        for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
        return jsonResp({ audioBase64: btoa(bin), mimeType: cType }, 200, headers);
      }

      const aData = await aRes.json();
      return jsonResp(aData, 200, headers);
    }

    return jsonResp({ error: "Ruta no encontrada" }, 404, headers);
  }
};

