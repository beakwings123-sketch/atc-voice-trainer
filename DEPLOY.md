# Deploying the 2.1 fixes

## 1. Frontend (GitHub Pages)

1. Commit the changed files to a branch and open a PR, or copy them into the repo root:
   - `index.html`
   - `streaming-prototype.html`
   - `README.md`
   - `TRANSCRIPTION_SETUP.md`
   - `CHANGES.md` (new)
   - `worker.test.mjs` (new)
   - `package.json` (new)
2. Let GitHub Pages redeploy, then hard-refresh the page (Ctrl+F5).
3. You should see a **⚙ Settings** button in the header. Open it: the 06 Cloud Transcription and 07 Voice Settings cards should be inside the modal, and the modal should open from both ATC and OPI tabs.

## 2. Cloudflare Worker

The Worker is deployed separately from the Pages site. The repo has no `wrangler.toml`/CI, so use the dashboard or add Wrangler config yourself.

Dashboard path:

1. Cloudflare dashboard → Workers & Pages → your ATC Worker → **Deployment** → **Create new** / replace `worker.js`.
2. Add/verify variables and secrets:
   - `GROQ_API_KEY` (secret) — required for `/transcribe`
   - `APP_TOKEN` (optional secret) — if set, the app must send the same token
   - `ALLOWED_ORIGIN` = `https://beakwings123-sketch.github.io` (exact origin, no trailing slash)
   - `GROQ_MODEL` (optional) — defaults to `whisper-large-v3-turbo`
3. If you use Wrangler, create a `wrangler.toml` (name, main `worker.js`, compatibility date) and keep secrets in `wrangler secret put`, not in the repo.

Test the new Worker directly:

```bash
# Should report whether Groq is configured, without leaking the key
curl -sS https://YOUR-WORKER.workers.dev/diagnostic \
  -H "X-App-Token: YOUR_APP_TOKEN_IF_USED"

# Real transcription smoke test
curl -sS -X POST https://YOUR-WORKER.workers.dev/transcribe \
  -H "X-App-Token: YOUR_APP_TOKEN_IF_USED" \
  -F "file=@./sample.webm;type=audio/webm" \
  -F "mode=atc"
```

Then in the app: record a 5–15 second answer, press Stop, and check that the transcript appears. Use **Test connection** first; it should now say “GROQ_API_KEY is not configured” if the Worker secret is missing, rather than falsely reporting “ready”.

If you keep the old Worker, the app still falls back to `/health`, but the Groq-configured check will be unavailable. Redeploy to get the full fix.

## 3. Files included

- `index.html` — settings modal, cancellable/timeout transcription, tab-switch guard, scoring fixes, clearer test errors.
- `worker.js` — `/diagnostic`, JSON 403 with CORS echo, early oversized-body rejection.
- `streaming-prototype.html` — zero-gain audio sink (no direct mic-to-speakers feedback loop).
- `worker.test.mjs`, `package.json` — reproducible Worker tests (`npm run test:worker`).
- `CHANGES.md` — full change list and verification notes.

## Note

No `LICENSE` file is included. Choose a license before redistributing or accepting contributions.
