# ATC Voice Trainer

A lightweight browser-based aviation radiotelephony and OPI practice tool.

## Open the app

https://beakwings123-sketch.github.io/atc-voice-trainer/

## Current features

- Built-in ATC practice scenarios and editable exercise library.
- OPI interview practice with imported question banks and reference answers.
- Text-to-speech playback with ICAO-style radiotelephony pronunciation options.
- Local microphone recording and playback.
- Tencent Cloud ASR integration for post-recording transcription (requires the separate server function to be deployed and configured).
- Automatic transcript handoff to the existing ATC checklist and OPI text-review scoring.
- Manual transcript entry/paste remains available.
- TXT, DOCX and PPTX question-bank import support.

## Transcription architecture

The browser records audio locally, converts the recording to mono 16 kHz PCM WAV, then sends it to a separately deployed Tencent Cloud Function. The function calls Tencent Cloud's English recording-file recognition Flash API and returns the transcript. The existing scoring code remains in the browser.

The browser does not call Tencent directly and does not contain Tencent SecretID / SecretKey. The API endpoint and a separate app access token are entered in **Settings → 08 / CLOUD TRANSCRIPTION** and stored in that browser's local storage.

The cloud transcription path is inactive until the Tencent function is deployed and the endpoint/token are configured. Without configuration, recording, playback and manual transcript entry continue to work.

## Backend deployment

See [backend/tencent-asr-api/README.md](backend/tencent-asr-api/README.md) for the Tencent Cloud Function code, environment variables and deployment steps.

## Privacy

Recordings are retained locally for replay in the current browser session. If cloud transcription is configured, pressing Stop uploads the audio to Tencent Cloud for recognition. The backend code does not write uploaded audio to disk. Do not upload company operational recordings or personal information unless permitted by your organization's rules.

## Deployment

The front end is a static GitHub Pages site. See [DEPLOY.md](DEPLOY.md).

This is an independent practice tool, not an official ICAO, PEPEC, EPTA or operator assessment.
