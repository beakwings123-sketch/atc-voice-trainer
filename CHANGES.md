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
