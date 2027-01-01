# Change log

## Simplification — local recording only

- Removed the Cloudflare Worker transcription backend and its tests.
- Removed Groq batch transcription and Deepgram streaming prototype.
- Removed Worker URL, APP_TOKEN, provider connection checks and related browser storage settings.
- Removed provider-specific setup documentation.
- Kept the ATC and OPI practice workspaces, exercise libraries, playback and scoring/review logic.
- Kept microphone recording and local playback; automatic transcription is temporarily disabled.
- Added editable transcript fields so learners can paste or enter a transcript for the existing text-based practice review.

## Verification

Static source checks are required after each change. Device-level microphone and playback testing on Android Chrome, iOS Safari and desktop browsers remains necessary.


## 2027-01-01 — Tencent Cloud ASR integration

- Added a Tencent Cloud ASR serverless proxy under `backend/tencent-asr-api/`.
- Added browser settings for the backend endpoint and separate app token.
- ATC and OPI recordings are converted to mono 16 kHz WAV and sent to the configured endpoint after Stop.
- Returned transcripts automatically populate the existing ATC / OPI fields and trigger the existing scoring functions.
- Browser-native speech recognition is no longer started by the main recording flow.
- Tencent credentials remain server-side; no secret keys are committed.
- Deployment and Tencent account configuration are still required before cloud transcription becomes active.
