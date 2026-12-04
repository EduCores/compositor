/**
 * Cloudflare Worker Proxy para Compositor v1 (Studio AI)
 * Protege tu GEMINI_API_KEY u OPENAI_API_KEY en el servidor sin cambiar tu frontend HTML/JS.
 *
 * Despliegue rápido (gratis hasta 100.000 req/día en Cloudflare):
 *   cd ai-proxy-worker
 *   npx wrangler secret put GEMINI_API_KEY
 *   npx wrangler deploy
 */

const ALLOWED_ORIGINS = [
  "https://educores.github.io",
  "http://localhost",
  "http://127.0.0.1"
];

function corsHeaders(origin) {
  const allowed = origin && ALLOWED_ORIGINS.some(o => origin.startsWith(o)) ? origin : "*";
  return {
    "Access-Control-Allow-Origin": allowed,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Content-Type": "application/json; charset=utf-8"
  };
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const headers = corsHeaders(origin);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers });
    }
    if (request.method !== "POST") {
      return new Response(JSON.stringify({ error: "Use POST" }), { status: 405, headers });
    }

    try {
      const { model = "gemini-3.8-flash", systemPrompt = "", userPrompt = "", temperature = 0.68 } = await request.json();
      if (!userPrompt || userPrompt.length > 24000) {
        return new Response(JSON.stringify({ error: "Prompt inválido o demasiado largo" }), { status: 400, headers });
      }
      if (!env.GEMINI_API_KEY) {
        return new Response(JSON.stringify({ error: "Falta GEMINI_API_KEY en secretos del Worker" }), { status: 500, headers });
      }

      const safeModel = /^[a-zA-Z0-9._-]+$/.test(model) ? model : "gemini-3.8-flash";
      const safeTemp = Math.max(0.1, Math.min(1.2, Number(temperature) || 0.68));
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${safeModel}:generateContent?key=${encodeURIComponent(env.GEMINI_API_KEY)}`;

      const upstream = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: "user", parts: [{ text: userPrompt }] }],
          generationConfig: { responseMimeType: "application/json", temperature: safeTemp }
        })
      });

      const data = await upstream.json();
      if (!upstream.ok) {
        return new Response(JSON.stringify({ error: data?.error?.message || "Upstream AI error" }), { status: upstream.status, headers });
      }
      const parts = data?.candidates?.[0]?.content?.parts || [];
      const text = parts.filter(pt => !pt.thought && typeof pt.text === "string").map(pt => pt.text).join("") || parts[0]?.text || "{}";
      return new Response(JSON.stringify({ text }), { status: 200, headers });
    } catch (err) {
      return new Response(JSON.stringify({ error: err.message || "Worker error" }), { status: 500, headers });
    }
  }
};

