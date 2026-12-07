/**
 * FITAI secure AI proxy — Cloudflare Worker
 *
 * Configure secrets:
 *   wrangler secret put OPENAI_API_KEY
 *   wrangler secret put GEMINI_API_KEY
 *   wrangler secret put ANTHROPIC_API_KEY
 *   wrangler secret put CUSTOM_OPENAI_API_KEY
 *
 * Set vars in wrangler.toml:
 *   ALLOWED_ORIGIN = "https://YOUR-SITE.pages.dev"
 *
 * This starter intentionally supports known provider formats and an
 * OpenAI-compatible custom endpoint. Never accept arbitrary upstream URLs
 * from an unauthenticated browser request (SSRF protection).
 */
const cors = (origin, allowed) => ({
  "Access-Control-Allow-Origin": origin === allowed ? origin : allowed,
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Vary": "Origin"
});

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const allowed = env.ALLOWED_ORIGIN || "";
    const headers = cors(origin, allowed);
    if (request.method === "OPTIONS") return new Response(null, { headers });
    if (origin && allowed && origin !== allowed) {
      return Response.json({ error: "Origin not allowed" }, { status: 403, headers });
    }
    const url = new URL(request.url);
    if (request.method !== "POST" || url.pathname !== "/api/chat") {
      return Response.json({ error: "Not found" }, { status: 404, headers });
    }
    try {
      const body = await request.json();
      const provider = String(body.provider || "").toLowerCase();
      const model = String(body.model || "").slice(0, 120);
      const message = String(body.message || "").slice(0, 12000);
      if (!model || !message) return Response.json({ error: "Model and message are required" }, { status: 400, headers });
      const system = "You are FITAI, a friendly age-appropriate healthy habits assistant. Offer general wellbeing information, balanced food guidance and safe movement ideas. Do not prescribe weight-loss or weight-gain targets, restrictive diets, extreme exercise or medical treatment. Encourage a trusted adult and qualified health professional for health concerns.";
      let upstream, payload, key;
      if (provider === "openai") {
        key = env.OPENAI_API_KEY;
        upstream = "https://api.openai.com/v1/chat/completions";
        payload = { model, messages: [{ role: "system", content: system }, { role: "user", content: message }] };
      } else if (provider === "gemini") {
        key = env.GEMINI_API_KEY;
        upstream = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
        payload = { systemInstruction: { parts: [{ text: system }] }, contents: [{ role: "user", parts: [{ text: message }] }] };
      } else if (provider === "claude") {
        key = env.ANTHROPIC_API_KEY;
        upstream = "https://api.anthropic.com/v1/messages";
        payload = { model, max_tokens: 900, system, messages: [{ role: "user", content: message }] };
      } else if (provider === "custom-openai") {
        key = env.CUSTOM_OPENAI_API_KEY;
        const endpoint = env.CUSTOM_OPENAI_ENDPOINT;
        if (!endpoint || !endpoint.startsWith("https://")) return Response.json({ error: "Set CUSTOM_OPENAI_ENDPOINT to a trusted HTTPS endpoint in Worker vars." }, { status: 400, headers });
        upstream = endpoint;
        payload = { model, messages: [{ role: "system", content: system }, { role: "user", content: message }] };
      } else {
        return Response.json({ error: "Unsupported provider" }, { status: 400, headers });
      }
      if (!key) return Response.json({ error: "This provider's API key is not configured on the server." }, { status: 503, headers });
      const upstreamHeaders = { "Content-Type": "application/json" };
      if (provider === "gemini") upstream += `?key=${encodeURIComponent(key)}`;
      else if (provider === "claude") {
        upstreamHeaders["x-api-key"] = key;
        upstreamHeaders["anthropic-version"] = "2023-06-01";
      } else upstreamHeaders.Authorization = `Bearer ${key}`;

      const response = await fetch(upstream, { method: "POST", headers: upstreamHeaders, body: JSON.stringify(payload) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        return Response.json({ error: data?.error?.message || data?.message || `Provider error ${response.status}` }, { status: 502, headers });
      }
      let answer = "";
      if (provider === "gemini") answer = data?.candidates?.[0]?.content?.parts?.map(p => p.text || "").join("\n") || "";
      else if (provider === "claude") answer = data?.content?.map(p => p.text || "").join("\n") || "";
      else answer = data?.choices?.[0]?.message?.content || "";
      return Response.json({ answer }, { headers });
    } catch (error) {
      return Response.json({ error: "Request could not be processed." }, { status: 400, headers });
    }
  }
};
