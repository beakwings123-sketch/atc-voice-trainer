# ATC Voice Trainer — cloud transcription setup

This app records audio locally, then uploads it after the learner presses **Stop**. The audio is sent to your Cloudflare Worker and forwarded to Groq for speech-to-text. It does leave the device. The browser never receives the Groq or Deepgram API key.

## 1. Create a Groq API key

1. Sign in at https://console.groq.com/
2. Create an API key and keep it private.
3. Do not paste the key into GitHub, the webpage, or this chat.
4. Check current speech-to-text models and account limits at https://console.groq.com/docs/speech-to-text and https://console.groq.com/docs/rate-limits.

The Worker defaults to `whisper-large-v3-turbo`. Free-tier quotas and availability can change; free use is not guaranteed to be unlimited.

## 2. Deploy the Cloudflare Worker

1. Sign in to https://dash.cloudflare.com/.
2. Open **Workers & Pages**, select your Worker, and replace its code with the complete current `worker.js` from this repository.
3. Deploy the Worker.
4. Under **Settings → Variables and Secrets**, configure:
   - Secret `GROQ_API_KEY`: your Groq API key.
   - Secret `APP_TOKEN`: optional shared access token. It is not user authentication and can be extracted from the public webpage's browser storage or network requests.
   - Text variable `ALLOWED_ORIGIN`: `https://beakwings123-sketch.github.io`.
   - Optional text variable `GROQ_MODEL`: `whisper-large-v3-turbo`.
   - Secret `DEEPGRAM_API_KEY`: only if using the separate streaming prototype.
5. Save and redeploy.

### Rate limiting

The Worker supports Cloudflare Rate Limiting bindings:
- `TRANSCRIBE_LIMITER` for `/transcribe`.
- `DEEPGRAM_LIMITER` for `/deepgram-token`.

Create and attach rate-limiting bindings with these exact names in the Worker configuration. The Worker has a best-effort in-memory fallback if bindings are absent, but isolate-local memory is not a reliable distributed limit. Do not treat that fallback as production protection. Choose thresholds based on your own expected training usage and provider quotas.

The Worker also applies a 120-second client-reported duration limit, 24 MB audio limit and 45-second upstream timeout. The duration header is supplied by the browser and is not tamper-proof; use Cloudflare rate limiting and provider-side quota controls as additional protection.

## 3. Configure the website

1. Open https://beakwings123-sketch.github.io/atc-voice-trainer/.
2. Click **⚙ Settings** from either ATC or OPI.
3. Enter your Worker URL, for example `https://your-worker.your-subdomain.workers.dev`.
4. Enter the same optional `APP_TOKEN` if configured.
5. Click **Save transcription settings**, then **Test connection**.

The endpoint and APP_TOKEN are stored in the current browser's localStorage. Repeat setup on every device, browser profile and private browsing session. Do not use a sensitive personal credential as APP_TOKEN.

## 4. Record and transcribe

1. Start an ATC or OPI recording.
2. Speak clearly. The app stops after 120 seconds or after five seconds without detected speech.
3. Press **Stop** to finalize and upload the audio.
4. The returned transcript is passed to the corresponding text-based practice feedback.
5. If the request fails, the recording can be replayed and retried while the page session remains open.

The front end applies a 60-second request timeout. It does not automatically retry quota-related 429 responses. Check your Groq account's current usage and rate limits.

## Privacy and limitations

- Audio is stored temporarily in browser memory for playback, then uploaded to your Worker and forwarded to Groq. It leaves the device.
- The Worker does not intentionally persist the audio or transcript. Groq is a third-party service; review its current data handling and your organization's requirements before use.
- Do not upload real examinations, confidential operational information, or student recordings without informing the speaker and obtaining required consent and organizational approval. For minors, follow applicable parent/guardian consent requirements.
- APP_TOKEN in a public web app is a shared access token, not authentication. Any user of the page can inspect browser storage and requests. Never expose provider API keys.
- The local silence detector is an RMS threshold, not speech recognition. It may mistake quiet speech for silence or background noise for speech.
- The app does not provide phoneme-level pronunciation assessment or official ICAO / PEPEC / EPTA scoring.

## Deepgram streaming prototype

The separate page is:

https://beakwings123-sketch.github.io/atc-voice-trainer/streaming-prototype.html

It streams microphone PCM to Deepgram Nova-3 over WebSocket and displays interim/final transcript segments. It is a technical prototype. Its finalized transcript can be handed back to the main ATC checklist or OPI text review; pronunciation is not assessed. Configure `DEEPGRAM_API_KEY` only as a Cloudflare Worker Secret. The temporary token is used for the WebSocket handshake; token expiry after a successful handshake does not itself prove that an already-open connection will close. Reconnection and long-session behavior still require real-device testing.

Never use this prototype for live operational communications.
