"use strict";

const crypto = require("node:crypto");

const HOST = "asr.cloud.tencent.com";
const PATH_PREFIX = "/asr/flash/v1/";
const MAX_AUDIO_BYTES = 6 * 1024 * 1024;
const requestLimits = new Map();

function json(statusCode, payload, origin) {
  return {
    statusCode,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "access-control-allow-origin": origin || "null",
      "access-control-allow-methods": "POST, OPTIONS",
      "access-control-allow-headers": "Content-Type",
      "access-control-max-age": "600",
      "vary": "Origin"
    },
    body: JSON.stringify(payload)
  };
}

function encodeRFC3986(value) {
  return encodeURIComponent(String(value)).replace(/[!'()*]/g, c =>
    "%" + c.charCodeAt(0).toString(16).toUpperCase()
  );
}

function signTencentRequest(params, secretKey, appId) {
  const sorted = Object.keys(params).sort();
  const query = sorted.map(key =>
    encodeRFC3986(key) + "=" + encodeRFC3986(params[key])
  ).join("&");
  const path = PATH_PREFIX + appId;
  const source = "POST" + HOST + path + "?" + query;
  return {
    query,
    authorization: crypto.createHmac("sha1", secretKey).update(source).digest("base64")
  };
}

function getHeader(headers, name) {
  if (!headers) return "";
  const key = Object.keys(headers).find(k => k.toLowerCase() === name.toLowerCase());
  return key ? String(headers[key]) : "";
}

function getBodyBuffer(body) {
  if (Buffer.isBuffer(body)) return body;
  if (typeof body !== "string") return Buffer.alloc(0);
  return Buffer.from(body, "binary");
}

function getAllowedOrigin(requestOrigin) {
  const configured = (process.env.ALLOWED_ORIGINS || "").split(",").map(x => x.trim()).filter(Boolean);
  if (!requestOrigin) return configured[0] || "";
  return configured.includes(requestOrigin) ? requestOrigin : "";
}

function timingSafeTokenMatch(expected, supplied) {
  if (!expected || !supplied) return false;
  const expectedBuffer = Buffer.from(expected, "utf8");
  const suppliedBuffer = Buffer.from(supplied, "utf8");
  return expectedBuffer.length === suppliedBuffer.length &&
    crypto.timingSafeEqual(expectedBuffer, suppliedBuffer);
}

exports.main_handler = async (event) => {
  const headers = event.headers || {};
  const requestOrigin = getHeader(headers, "origin");
  const allowedOrigin = getAllowedOrigin(requestOrigin);

  if (requestOrigin && !allowedOrigin) {
    return json(403, { success: false, error: "Origin is not allowed." }, "null");
  }

  const method = String(event.httpMethod || "POST").toUpperCase();
  if (method === "GET") {
    return json(200, { success: true, service: "ATC Tencent ASR", status: "online" }, allowedOrigin);
  }
  if (method === "OPTIONS") {
    return {
      statusCode: 204,
      headers: {
        "access-control-allow-origin": allowedOrigin || "null",
        "access-control-allow-methods": "POST, OPTIONS",
        "access-control-allow-headers": "Content-Type, X-ATC-Token",
        "access-control-max-age": "600",
        "vary": "Origin"
      },
      body: ""
    };
  }
  if (method !== "POST") return json(405, { success: false, error: "Method not allowed." }, allowedOrigin);

  const clientAddress = (getHeader(headers, "x-forwarded-for").split(",")[0] || getHeader(headers, "x-real-ip") || "unknown").trim();
  const now = Date.now();
  const windowMs = 60 * 1000;
  const dayMs = 24 * 60 * 60 * 1000;
  const limit = requestLimits.get(clientAddress) || [];
  const recent = limit.filter(t => now - t < dayMs);
  const perMinute = recent.filter(t => now - t < windowMs).length;
  if (perMinute >= 10 || recent.length >= 100) {
    requestLimits.set(clientAddress, recent);
    return json(429, { success: false, error: "Too many transcription requests. Please wait before trying again." }, allowedOrigin);
  }
  recent.push(now);
  requestLimits.set(clientAddress, recent);
  if (requestLimits.size > 2000) {
    for (const [key, times] of requestLimits) {
      if (!times.some(t => now - t < dayMs)) requestLimits.delete(key);
      if (requestLimits.size <= 1500) break;
    }
  }

  const appId = process.env.TENCENT_APP_ID || "";
  const secretId = process.env.TENCENT_SECRET_ID || "";
  const secretKey = process.env.TENCENT_SECRET_KEY || "";
  if (!appId || !secretId || !secretKey) {
    return json(503, { success: false, error: "Tencent ASR credentials are not configured on the server." }, allowedOrigin);
  }

  const contentType = getHeader(headers, "content-type").toLowerCase();
  if (!contentType.includes("audio/wav") && !contentType.includes("application/octet-stream")) {
    return json(415, { success: false, error: "Upload a WAV audio file. The browser app prepares WAV before sending." }, allowedOrigin);
  }

  if (event.bodyTooLarge) {
    return json(413, { success: false, error: "Audio exceeds the 6 MB upload limit." }, allowedOrigin);
  }

  const audio = getBodyBuffer(event.body);
  if (!audio.length) return json(400, { success: false, error: "Audio body is empty." }, allowedOrigin);
  if (audio.length > MAX_AUDIO_BYTES) {
    return json(413, { success: false, error: "Audio exceeds the 6 MB upload limit." }, allowedOrigin);
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const params = {
    engine_type: "16k_en",
    filter_punc: "0",
    first_channel_only: "1",
    secretid: secretId,
    timestamp: String(timestamp),
    voice_format: "wav",
    word_info: "1"
  };
  const signed = signTencentRequest(params, secretKey, appId);
  const url = "https://" + HOST + PATH_PREFIX + encodeRFC3986(appId) + "?" + signed.query;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 55000);
  try {
    const upstream = await fetch(url, {
      method: "POST",
      headers: {
        "Authorization": signed.authorization,
        "Content-Type": "application/octet-stream"
      },
      body: audio,
      signal: controller.signal
    });
    const result = await upstream.json().catch(() => ({}));
    if (!upstream.ok || Number(result.code) !== 0) {
      return json(502, {
        success: false,
        error: result.message || "Tencent ASR request failed.",
        providerCode: result.code ?? null,
        requestId: result.request_id || null
      }, allowedOrigin);
    }

    const transcript = Array.isArray(result.flash_result)
      ? result.flash_result.map(item => item && item.text ? item.text : "").filter(Boolean).join(" ").trim()
      : "";
    return json(200, {
      success: true,
      transcript,
      requestId: result.request_id || null,
      audioDurationMs: Number(result.audio_duration) || null,
      engine: "tencent-asr-16k_en"
    }, allowedOrigin);
  } catch (error) {
    const timedOut = error && error.name === "AbortError";
    return json(504, {
      success: false,
      error: timedOut ? "Tencent ASR request timed out." : "Could not reach Tencent ASR."
    }, allowedOrigin);
  } finally {
    clearTimeout(timeout);
  }
};

exports._test = { signTencentRequest, encodeRFC3986 };

if (require.main === module) {
  const http = require("node:http");
  const port = Number(process.env.PORT) || 9000;

  const server = http.createServer((req, res) => {
    const chunks = [];
    let size = 0;
    let bodyTooLarge = false;

    req.on("data", chunk => {
      size += chunk.length;
      if (size > MAX_AUDIO_BYTES) {
        bodyTooLarge = true;
        chunks.length = 0;
      } else if (!bodyTooLarge) {
        chunks.push(chunk);
      }
    });

    req.on("end", async () => {
      try {
        const result = await exports.main_handler({
          httpMethod: req.method,
          headers: req.headers,
          body: bodyTooLarge ? Buffer.alloc(0) : Buffer.concat(chunks),
          bodyTooLarge
        });
        res.writeHead(result.statusCode || 500, result.headers || {});
        res.end(result.body || "");
      } catch (error) {
        console.error("Unhandled request error:", error);
        const fallback = json(500, { success: false, error: "Internal server error." }, "");
        res.writeHead(fallback.statusCode, fallback.headers);
        res.end(fallback.body);
      }
    });

    req.on("error", error => {
      console.error("Incoming request error:", error);
      if (!res.headersSent) {
        const fallback = json(400, { success: false, error: "Invalid request." }, "");
        res.writeHead(fallback.statusCode, fallback.headers);
        res.end(fallback.body);
      }
    });
  });

  server.headersTimeout = 15000;
  server.requestTimeout = 65000;
  server.listen(port, "0.0.0.0", () => {
    console.log(`ATC Tencent ASR Web Function listening on 0.0.0.0:${port}`);
  });
}
