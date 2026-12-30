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
2. Go to **OPI INTERVIEW PRACTICE** and scroll to **06 / CLOUD TRANSCRIPTION** (the settings section is shared by ATC and OPI).
3. Enter your Worker URL, for example `https://atc-voice-transcription.YOUR-SUBDOMAIN.workers.dev`.
4. Enter the same `APP_TOKEN` value configured in Cloudflare.
5. Click **Save transcription settings**, then **Test connection**.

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
