const DEFAULT_ORIGIN = "https://beakwings123-sketch.github.io";
const MAX_AUDIO_BYTES = 24 * 1024 * 1024;
const MAX_RECORDING_SECONDS = 120;
const localBuckets = new Map();

async function rateLimit(env, bindingName, key, limit, windowMs) {
  const binding = env[bindingName];
  if (binding && typeof binding.limit === "function") {
    const result = await binding.limit({ key });
    return result.success === true;
  }
  // Best-effort per-isolate fallback only. Configure a Cloudflare Rate Limiting binding for production-grade limits.
  const now = Date.now();
  const bucketKey = bindingName + ":" + key;
  let bucket = localBuckets.get(bucketKey);
  if (!bucket || now - bucket.start >= windowMs) bucket = { start: now, count: 0 };
  bucket.count++;
  localBuckets.set(bucketKey, bucket);
  return bucket.count <= limit;
}

function json(data, status, origin) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, X-App-Token, X-Recording-Duration",
      "Vary": "Origin",
      "Cache-Control": "no-store"
    }
  });
}

function safeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let out = 0;
  for (let i = 0; i < a.length; i++) out |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return out === 0;
}

export default {
  async fetch(request, env) {
    const requestOrigin = request.headers.get("Origin") || "";
    const allowedOrigin = env.ALLOWED_ORIGIN || DEFAULT_ORIGIN;
    if (requestOrigin !== allowedOrigin) {
      return new Response(JSON.stringify({ error: "Origin not allowed. Set ALLOWED_ORIGIN to the exact page origin." }), {
        status: 403,
        headers: { "Content-Type": "application/json; charset=utf-8", "Access-Control-Allow-Origin": requestOrigin || "null", "Vary": "Origin", "Cache-Control": "no-store" }
      });
    }

    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: {
          "Access-Control-Allow-Origin": allowedOrigin,
          "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type, X-App-Token, X-Recording-Duration",
          "Access-Control-Max-Age": "86400",
          "Vary": "Origin"
        }
      });
    }

    const url = new URL(request.url);
    if (url.pathname !== "/health" && url.pathname !== "/diagnostic" && url.pathname !== "/transcribe" && url.pathname !== "/deepgram-token") {
      return json({ error: "Not found" }, 404, allowedOrigin);
    }

    if (env.APP_TOKEN && !safeEqual(request.headers.get("X-App-Token") || "", env.APP_TOKEN)) {
      return json({ error: "Unauthorized. Check the app access token." }, 401, allowedOrigin);
    }

    if (url.pathname === "/health" && request.method === "GET") {
      return json({ ok: true, service: "ATC Voice Trainer transcription proxy" }, 200, allowedOrigin);
    }

    if (url.pathname === "/diagnostic" && request.method === "GET") {
      return json({ ok: true, service: "ATC Voice Trainer transcription proxy", groq_configured: Boolean(env.GROQ_API_KEY), model: env.GROQ_MODEL || "whisper-large-v3-turbo", app_token_required: Boolean(env.APP_TOKEN), deepgram_configured: Boolean(env.DEEPGRAM_API_KEY) }, 200, allowedOrigin);
    }

    const clientKey = request.headers.get("CF-Connecting-IP") || "unknown";
    if (url.pathname === "/deepgram-token" && request.method === "POST") {
      if (!(await rateLimit(env, "DEEPGRAM_LIMITER", clientKey, 30, 60_000))) return json({ error: "Too many streaming-token requests. Wait one minute and try again." }, 429, allowedOrigin);
      if (!env.DEEPGRAM_API_KEY) {
        return json({ error: "Worker is missing the DEEPGRAM_API_KEY secret." }, 500, allowedOrigin);
      }
      try {
        const upstream = await fetch("https://api.deepgram.com/v1/auth/grant", {
          method: "POST",
          headers: {
            "Authorization": "Token " + env.DEEPGRAM_API_KEY,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({ ttl_seconds: 60 })
        });
        const raw = await upstream.text();
        let result;
        try { result = JSON.parse(raw); } catch { result = { error: raw.slice(0, 300) }; }
        if (!upstream.ok) {
          const message = result?.err_msg || result?.error?.message || result?.message || ("Deepgram token endpoint returned HTTP " + upstream.status);
          return json({ error: String(message).slice(0, 400) }, upstream.status, allowedOrigin);
        }
        if (!result?.access_token) {
          return json({ error: "Deepgram did not return a temporary access token." }, 502, allowedOrigin);
        }
        return json({ access_token: result.access_token, expires_in: result.expires_in || 60 }, 200, allowedOrigin);
      } catch (error) {
        return json({ error: "Could not obtain a Deepgram token: " + String(error?.message || error).slice(0, 250) }, 502, allowedOrigin);
      }
    }

    if (url.pathname !== "/transcribe" || request.method !== "POST") {
      return json({ error: "Method not allowed" }, 405, allowedOrigin);
    }

    if (!(await rateLimit(env, "TRANSCRIBE_LIMITER", clientKey, 8, 300_000))) return json({ error: "Transcription rate limit reached. Wait five minutes or review your service quota." }, 429, allowedOrigin);

    if (!env.GROQ_API_KEY) {
      return json({ error: "Worker is missing the GROQ_API_KEY secret." }, 500, allowedOrigin);
    }

    try {
      const contentLength = Number(request.headers.get("content-length") || 0);
      if (contentLength > MAX_AUDIO_BYTES + 1024 * 1024) {
        return json({ error: "Audio exceeds the 24 MB upload limit. Please record a shorter answer." }, 413, allowedOrigin);
      }
      const duration = Number(request.headers.get("X-Recording-Duration") || 0);
      if (duration > MAX_RECORDING_SECONDS) return json({ error: "Recording exceeds the 120-second limit. Please record a shorter answer." }, 413, allowedOrigin);
      const incoming = await request.formData();
      const file = incoming.get("file");
      if (!(file instanceof File) || !file.size) {
        return json({ error: "No audio file was received." }, 400, allowedOrigin);
      }
      if (file.size > MAX_AUDIO_BYTES) {
        return json({ error: "Audio exceeds the 24 MB upload limit. Please record a shorter answer." }, 413, allowedOrigin);
      }

      const contentType = (file.type || "").toLowerCase();
      const baseType = contentType.split(";")[0].trim();
      const allowedTypes = ["audio/mp4", "audio/webm", "audio/ogg", "audio/wav", "audio/x-wav", "audio/mpeg", "audio/mp3", "audio/m4a", "application/octet-stream"];
      if (baseType && !allowedTypes.includes(baseType) && !contentType.includes("opus")) {
        return json({ error: "Unsupported audio format: " + contentType }, 415, allowedOrigin);
      }

      const payload = new FormData();
      payload.append("file", file, file.name || "pilot-answer.webm");
      payload.append("model", env.GROQ_MODEL || "whisper-large-v3-turbo");
      payload.append("language", "en");
      payload.append("response_format", "json");
      payload.append("temperature", "0");
      payload.append("prompt", "Aviation radiotelephony and airline pilot communication. Terms may include ATC, readback, clearance, runway, heading, flight level, altitude, squawk, QNH, QFE, ILS, approach, go-around, landing gear, hydraulic, engine, turbulence, MAYDAY, PAN PAN, callsign and airline operations. Transcribe exactly what the speaker says. Preserve spoken numbers and do not correct or complete the speaker's words.");

      const upstream = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", {
        method: "POST",
        headers: { "Authorization": "Bearer " + env.GROQ_API_KEY },
        body: payload,
        signal: AbortSignal.timeout(45_000)
      });

      const raw = await upstream.text();
      let result;
      try { result = JSON.parse(raw); } catch { result = { error: raw.slice(0, 500) }; }
      if (!upstream.ok) {
        const message = result?.error?.message || result?.error || ("Groq API returned HTTP " + upstream.status);
        return json({ error: String(message).slice(0, 500), upstreamStatus: upstream.status }, upstream.status, allowedOrigin);
      }

      const text = String(result?.text || "").trim();
      return json({ text, model: env.GROQ_MODEL || "whisper-large-v3-turbo" }, 200, allowedOrigin);
    } catch (error) {
      return json({ error: "Transcription request failed: " + String(error?.message || error).slice(0, 300) }, 500, allowedOrigin);
    }
  }
};
