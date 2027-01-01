# ATC Voice Trainer — Tencent Cloud ASR Web Function

This folder contains the server-side proxy for Tencent Cloud's **Recording File Recognition Flash Version** API. The browser uploads a WAV file to this Web Function, the function forwards it to Tencent ASR, and returns the transcript to the existing ATC / OPI scoring code.

## Architecture

- Runtime: Tencent Cloud SCF Web Function, Node.js 20.19
- HTTP interface: SCF Function URL (HTTPS)
- Request: raw mono 16 kHz WAV body
- Tencent engine: `16k_en`
- No npm dependencies are required.
- Tencent Cloud credentials stay server-side.
- This function does not write audio to disk or persist recordings.

## Environment variables

Configure all five variables in the Tencent Cloud SCF console. Never commit their values to GitHub or put Tencent credentials in the browser.

| Variable | Purpose |
|---|---|
| `TENCENT_APP_ID` | Tencent Cloud ASR AppID |
| `TENCENT_SECRET_ID` | API SecretId |
| `TENCENT_SECRET_KEY` | API SecretKey |
| `ATC_API_TOKEN` | A separate long random token used by the training app |
| `ALLOWED_ORIGINS` | Exact website origin(s), comma-separated; e.g. `https://beakwings123-sketch.github.io` |

Use a dedicated Tencent Cloud API key with only the permissions needed for ASR where the console supports service-level permissions.

## Deploy to Tencent Cloud

1. In the SCF console, choose a mainland China region suitable for your users. Shanghai is a reasonable starting choice for Shandong-based use; use another mainland region if that is closer to your users.
2. Create a function from scratch and select **Web Function** (not Event Function).
3. Choose **Node.js 20.19** as the runtime.
4. Upload this folder as a ZIP package. The ZIP root must contain `index.js`, `package.json`, and the executable `scf_bootstrap` file.
5. Set the function timeout to at least 60 seconds and memory to at least 256 MB.
6. Add the five environment variables above.
7. Create/enable a public **Function URL** for the default version/alias. Choose **Open** authorization because the browser calls it directly; the application-level `X-ATC-Token` is checked by the function. Do not enable CAM authorization unless you also build CAM request signing into the browser.
8. Enable CORS for the exact origin `https://beakwings123-sketch.github.io`, methods `POST` and `OPTIONS`, and headers `Content-Type` and `X-ATC-Token`. The server also returns the corresponding CORS headers and rejects unlisted origins.
9. Deploy and copy the HTTPS Function URL.

The `scf_bootstrap` file starts the Node.js server on `0.0.0.0:9000`, as required by SCF Web Functions. The function URL passes HTTP requests directly to the Web Function, allowing the WAV request body to arrive as binary data.

## Connect the website

Open ATC Voice Trainer → Settings → 08 / CLOUD TRANSCRIPTION.

- API endpoint: paste the HTTPS Function URL.
- App access token: paste the same value you configured as `ATC_API_TOKEN`.
- Save settings.

Do not enter SecretId or SecretKey in the website.

## Request and response

The browser sends the WAV bytes as the raw POST body:

- `Content-Type: audio/wav`
- `X-ATC-Token: <your app token>`

Successful response:

```json
{ "success": true, "transcript": "..." }
```

The upload body is limited to 6 MB. The browser should convert recordings to mono 16 kHz PCM WAV before upload.

## Security and privacy

- The public Function URL is protected by the separate `ATC_API_TOKEN`; do not share that token.
- CORS is not authentication. The function validates both the token and allowed browser origin.
- Configure SCF request quotas / rate controls where available and monitor invocation logs and costs.
- The browser stores the app token locally in its browser settings. Anyone with access to that browser profile can read it.
- This function does not write audio to disk. Tencent ASR processes the submitted audio for recognition. Follow company rules before uploading operational or personal recordings.
