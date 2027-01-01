# ATC Voice Trainer — Tencent Cloud ASR API

This folder contains a server-side proxy for Tencent Cloud's **Recording File Recognition Flash Version** API. It is designed for post-recording transcription: the browser uploads a WAV file, the function forwards the audio to Tencent ASR, and returns the transcript to the existing ATC / OPI scoring code.

## Why this API

- English engine: `16k_en`
- Synchronous response
- WAV input
- Tencent Cloud credentials stay on the server
- No audio is written to disk or stored by this function

Official API: https://cloud.tencent.com/document/api/1093/52097

## Function environment variables

Configure these in the Tencent Cloud Function console. Never put their values in GitHub or in the browser.

| Variable | Purpose |
|---|---|
| `TENCENT_APP_ID` | Tencent Cloud ASR AppID |
| `TENCENT_SECRET_ID` | ASR API SecretId |
| `TENCENT_SECRET_KEY` | ASR API SecretKey |
| `ATC_API_TOKEN` | A separate long random token used by the training app |
| `ALLOWED_ORIGINS` | Exact website origin(s), comma-separated; e.g. `https://beakwings123-sketch.github.io` |

Use a dedicated Tencent Cloud API key with only the permissions needed for ASR where the console supports service-level permissions. Do not reuse a general-purpose key.

## Deploy

1. In Tencent Cloud, enable Speech Recognition (ASR) and confirm the Flash Recording File Recognition service is available.
2. Create a standard Cloud Function using a currently supported Node.js runtime (prefer Node.js 20.x or newer supported by the console).
3. Upload this folder's contents as the function code. Set the handler to `index.main_handler`.
4. Add the environment variables above.
5. Add an HTTP trigger with POST and OPTIONS support, and enable binary/body base64 delivery if the trigger offers that option.
6. Set a function timeout of at least 60 seconds and memory of at least 256 MB.
7. Test with a short WAV file before connecting the browser app.

The function accepts a raw WAV request body and the `X-ATC-Token` header. It returns JSON:

```json
{ "success": true, "transcript": "..." }
```

## Security and limits

- The function rejects requests without the private app token and rejects origins not listed in `ALLOWED_ORIGINS`.
- CORS is not authentication. Keep `ATC_API_TOKEN` private and configure rate limiting / request quotas at the HTTP trigger or API gateway if available.
- The browser token is stored locally in the user's browser settings. It is not an ASR credential, but anyone who can use that browser profile can read it.
- The upload body is limited to 6 MB. The front end should convert recordings to mono 16 kHz PCM WAV before upload.
- No audio file is persisted by this code. Tencent's service handles the submitted audio for recognition; check your organization's rules before uploading operational or personal recordings.

## Test

Use a short WAV file and send it as the raw request body:

```bash
curl -X POST "YOUR_FUNCTION_URL" \
  -H "Content-Type: audio/wav" \
  -H "X-ATC-Token: YOUR_ATC_API_TOKEN" \
  --data-binary "@sample.wav"
```
