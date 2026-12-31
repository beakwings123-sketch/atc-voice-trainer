# ATC Voice Trainer — Cloud transcription setup

This adds phone-side recording plus automatic cloud transcription. The browser never receives the Groq API key. Audio is uploaded only after the learner presses **Stop**.

## 1. Create a free Groq API key

1. Sign in at https://console.groq.com/
2. Create an API key.
3. Keep it private. Do not paste it into the GitHub repository or the webpage.
4. Check current speech-to-text models and account limits at https://console.groq.com/docs/speech-to-text and https://console.groq.com/docs/rate-limits.

The Worker uses `whisper-large-v3-turbo` by default. Groq's free-tier limits and availability can change; free use is not guaranteed to be unlimited.

## 2. Deploy the Cloudflare Worker

1. Sign in to https://dash.cloudflare.com/
2. Open **Workers & Pages** → **Create** → **Create Worker**.
3. Name it, for example, `atc-voice-transcription`.
4. Open the Worker editor and replace its starter code with the complete contents of `worker.js` from this repository.
5. Deploy the Worker.
6. Open **Settings** → **Variables and Secrets** and add these values:
   - Secret `GROQ_API_KEY`: your Groq API key.
   - Secret `APP_TOKEN`: create a long random token (recommended).
   - Text variable `ALLOWED_ORIGIN`: `https://beakwings123-sketch.github.io`
   - Optional text variable `GROQ_MODEL`: `whisper-large-v3-turbo`
7. Save and redeploy if prompted.

The Cloudflare Workers Free plan currently lists 100,000 requests/day and a 100 MB incoming request-body limit on Free zones. Groq's current published Free Plan Limits table lists 10 requests/minute, 100 requests/day, and 1,800 audio seconds/hour plus 7,200 audio seconds/day for Whisper models; your account Limits page is authoritative and these values may change. The transcription proxy itself rejects audio larger than 24 MB. Check Groq's current limits at https://console.groq.com/docs/rate-limits and Cloudflare's limits at: https://developers.cloudflare.com/workers/platform/limits/

## 3. Configure the website

1. Open https://beakwings123-sketch.github.io/atc-voice-trainer/
2. Click **⚙ Settings** in the header (the same modal works in ATC and OPI modes) and open **06 / CLOUD TRANSCRIPTION**.
3. Enter your Worker URL, for example `https://atc-voice-transcription.YOUR-SUBDOMAIN.workers.dev`.
4. Enter the same `APP_TOKEN` value configured in Cloudflare.
5. Click **Save transcription settings**, then **Test connection**. The test calls `/diagnostic` (falling back to `/health` on older Workers) and checks whether `GROQ_API_KEY` is configured, so a Worker-only health check cannot falsely report success.

The endpoint and app token are stored in this browser's localStorage. Repeat this setup on another phone/browser.

## 4. Test

1. Start an ATC or OPI recording.
2. Speak for 5–15 seconds.
3. Press **Stop**.
4. The recording is saved locally and uploaded automatically. The transcript is passed to the existing scoring logic.
5. If the upload or transcription fails, the audio remains available through **Replay recording**; use **Retry transcription** after correcting the configuration or when the service is available again.

## Notes and limitations

- The app records locally with MediaRecorder; it does not use the browser's SpeechRecognition API.
- Supported browser recording formats depend on the device. The Worker forwards the original audio file to Groq.
- Android Chrome and iOS Safari require HTTPS and microphone permission.
- Free API quotas, model names, rate limits and availability can change. A 429 response generally means the account's rate limit or quota was reached.
- Speech-to-text is not phoneme-level pronunciation scoring. The existing ATC / OPI scoring remains text-based and should not be treated as an official ICAO, PEPEC, EPTA or operator assessment.
- The Worker checks the request Origin and can require an APP_TOKEN, but a token used by a public browser app is visible to an authorized user in browser storage/network requests. Do not treat it as strong user authentication or expose the Groq key.


## Live streaming prototype: Deepgram Nova-3

The repository also includes an isolated browser prototype at:

`https://beakwings123-sketch.github.io/atc-voice-trainer/streaming-prototype.html`

It does not replace the existing Groq batch transcription or change ATC / OPI scoring. It streams microphone PCM audio to Deepgram Nova-3 over WebSocket and displays interim and finalized transcript segments.

### Additional Cloudflare Worker secret

Keep the existing settings and add:

- Secret: `DEEPGRAM_API_KEY`
- Create the Deepgram API key with **Member** permissions or higher so it can call the temporary-token grant endpoint.
- Do not put the Deepgram API key in GitHub or in the browser.

The Worker now exposes `POST /deepgram-token`. It calls Deepgram's `/v1/auth/grant` endpoint and returns a short-lived token (60-second requested TTL). The browser uses that token only for the WebSocket handshake. The active WebSocket may remain connected after the token expires.

### Test procedure

1. Deploy the latest `worker.js` to the existing Cloudflare Worker.
2. Add the `DEEPGRAM_API_KEY` secret and save / redeploy.
3. Open the Streaming STT Prototype link from the main trainer's Cloud Transcription section.
4. Enter the same Worker URL and optional `APP_TOKEN`, save, then choose **Test Worker**.
5. Test from Android Chrome and iOS Safari separately.
6. Read the four sample ATC phrases exactly as shown. Compare digits, callsign, runway and frequency with the actual words spoken.

The prototype uses mono PCM 16 kHz, 100 ms audio chunks, interim results, 400 ms endpointing and Nova-3 keyterm hints. Partial results may change; only `is_final` segments are accumulated. The original spoken numbers are not automatically normalized or corrected.

### Current limitations

- This is a first technical prototype, not yet integrated into the main ATC / OPI scoring pipeline.
- The audio capture uses AudioWorklet where available, with a ScriptProcessor fallback.
- It has not yet been end-to-end tested on physical Android / iOS devices. Browser support, microphone interruptions, network reconnection and real aviation-number accuracy still require testing.
- Temporary tokens require a Deepgram API key with sufficient permissions. If token generation returns 403, check the key's role in Deepgram Console.
- Do not use this prototype for live operational communications. It is for training and technical evaluation only.
