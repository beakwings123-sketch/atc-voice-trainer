# Unreleased fixes

## Fixed

- **Settings are reachable from both modes.** The 06 Cloud Transcription and 07 Voice Settings cards moved into a header modal (⚙ Settings), so ATC users no longer have to switch to OPI and scroll to configure transcription or change the playback voice.
- **Test connection actually checks Groq configuration.** It calls `/diagnostic` (with a `/health` fallback for older Workers) and reports a missing `GROQ_API_KEY` instead of only proving that the Worker is up. Non-JSON error pages now show the HTTP status instead of a JSON parse error.
- **Worker diagnostics and CORS.**
  - New `GET /diagnostic` returns `groq_configured`, `model`, `app_token_required`, and `deepgram_configured` without leaking secrets.
  - A disallowed Origin now returns JSON with the request origin echoed in `Access-Control-Allow-Origin`, so the browser can show `Origin not allowed` instead of a bare `Failed to fetch`.
  - An oversized `Content-Length` is rejected (413) before `request.formData()` parses the body.
- **Transcription requests are cancellable and bounded.** Each run gets an `AbortController` and a 60-second timeout; stale responses no longer overwrite newer UI. Clearing during an upload cancels it and resets the phase/retry state. Switching tabs while recording is blocked, and hiding the tab stops the microphone.
- **Scoring number handling.** Number extraction understands comma groups (`9,000`) and whole-number boundaries, so `36` no longer matches inside `360`.
- **Streaming prototype feedback loop.** Microphone audio now feeds a zero-gain `AudioContext` sink instead of being connected directly to the speakers, reducing howling/echo while keeping the graph alive.
- **Docs.** README and TRANSCRIPTION_SETUP.md reflect the modal settings, `/diagnostic` test, and the fact that audio is uploaded to Groq after Stop.

## Verified

- `node worker.test.mjs` → 15/15 (health, diagnostic, missing Groq key, APP_TOKEN, wrong origin, happy path, Groq 429/401, non-JSON upstream, oversized Content-Length, Deepgram secret, preflight).
- Browser smoke tests: modal opens/closes from ATC and OPI; Test connection shows HTTP 502 for a non-JSON error and a clear missing-Groq message; 401 then retry succeeds; clearing during an in-flight upload leaves the transcript cleared; switching tabs while recording is blocked; `360` no longer credits `36`.

## Not changed / notes

- Cloudflare Worker deployment remains manual (there is no `wrangler.toml`/CI in the repo). Redeploy after changing `worker.js`.
- No `LICENSE` file was added; choose a license before redistributing or accepting contributions.
- `Standard_Callout_Trainer.html` remains unlinked from the main site/README; it appears to be a separate/legacy tool.
- The streaming prototype still uses 60-second Deepgram tokens without automatic renewal/reconnect, and is not integrated into scoring.
