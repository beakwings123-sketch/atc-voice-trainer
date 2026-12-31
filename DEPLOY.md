# Deploying the reliability and security update

## 1. GitHub Pages

The app is published from the `main` branch at:

https://beakwings123-sketch.github.io/atc-voice-trainer/

After commits complete, wait for Pages to publish and hard-refresh the site (Ctrl+F5). The shared **⚙ Settings** modal is available from both ATC and OPI.

## 2. Cloudflare Worker

The Worker is deployed separately from GitHub Pages. Replace its code with the current repository `worker.js`, then deploy.

Required / optional variables:
- `GROQ_API_KEY` (Secret) — required for batch transcription.
- `APP_TOKEN` (Secret, optional) — shared access token only, not authentication.
- `ALLOWED_ORIGIN` — `https://beakwings123-sketch.github.io`.
- `GROQ_MODEL` (optional) — defaults to `whisper-large-v3-turbo`.
- `DEEPGRAM_API_KEY` (Secret, optional) — required only for streaming prototype.

For stronger throttling, attach Cloudflare Rate Limiting bindings named `TRANSCRIBE_LIMITER` and `DEEPGRAM_LIMITER`. Without these bindings, the Worker uses a best-effort in-memory fallback which is not reliable across isolates or deployments. The Worker also checks a client-reported 120-second maximum recording duration and a 24 MB upload limit, and aborts a Groq request after 45 seconds.

## 3. Verification

- Check `GET /diagnostic` for Worker configuration flags; it does not return provider secrets.
- Test a short recording and confirm a transcript is returned.
- Test a recording with no speech: the browser should stop and skip upload.
- Test a recording beyond 120 seconds: the browser should stop automatically.
- Test a quota / rate-limit response and confirm the app shows a 429-specific hint.
- Test the shared settings modal from both ATC and OPI.
- Test Android Chrome, iOS Safari and desktop Chromium browsers. These device tests are still required; a static code check is not a substitute.

## 4. Scope

- `index.html`: shared settings status, privacy notice, basic silence / duration guards, timeout and 429 guidance, whole-phrase checklist matching.
- `worker.js`: origin and token checks, optional Cloudflare rate-limit bindings, duration and size checks, and upstream timeout.
- `streaming-prototype.html`: isolated Deepgram streaming test page; not connected to main scoring.
- `Standard_Callout_Trainer.html`: removed from this repository as requested.

No claim of live mobile end-to-end testing is made by this release.
