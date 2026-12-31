# ATC Voice Trainer

A browser-based aviation radiotelephony and OPI practice tool. It plays ATC instructions or OPI questions, records the learner's response, sends audio to a configured cloud transcription service, and displays a basic text-based practice checklist.

## Open the app

https://beakwings123-sketch.github.io/atc-voice-trainer/

## Current features

- Built-in ATC practice scenarios and editable exercise library.
- OPI interview practice with imported question banks and reference answers.
- Browser speech-synthesis playback.
- Local microphone recording and playback, followed by cloud transcription through your Cloudflare Worker and Groq.
- Separate Deepgram Nova-3 streaming page; finalized text can be sent back to the main ATC checklist or OPI text review.
- Basic phrase and number matching feedback. This is not phoneme-level pronunciation scoring or a complete readback assessment.
- TXT / DOCX import for ATC and OPI material; PPTX import for OPI topic decks.
- Responsive desktop and mobile layout.

## Settings

Click **⚙ Settings** from either ATC or OPI. The same settings modal is shared by both workspaces. Worker URL and optional APP_TOKEN are stored in the current browser's localStorage; configure each device/browser separately. APP_TOKEN is a shared access token visible to users of the public webpage, not user authentication.

## Audio, privacy and consent

- Recording is created locally by MediaRecorder. When the learner presses Stop, the audio is uploaded to the configured Cloudflare Worker, which forwards it to Groq for transcription. The audio therefore leaves the device.
- The Worker does not intentionally persist the audio or transcript, but Groq is a third-party processor. Review the current provider terms, retention and data-processing settings before use.
- Do not upload real checkride, company assessment, confidential operational, personal or student recordings unless the speaker has been informed and the appropriate consent and organizational approval have been obtained. For minors, obtain the required parent/guardian consent and follow applicable school/company policies.
- Closing the page or browser before a recording is stopped and uploaded may lose that recording. Replay is available only while the page session retains the audio.
- The app attempts to stop recordings after 120 seconds or after five seconds with no detected speech. Silence detection is a simple local RMS threshold and may not detect quiet speech reliably.
- Browser microphone access requires HTTPS and permission.

## Scoring limitations

ATC feedback is a basic text checklist: normalized phrase matching and detection of numbers extracted from the controller instruction. Whole-phrase boundaries reduce substring false positives, but the score does not assess word order comprehensively, phonetic realization, pronunciation, prosody, timing, or operational correctness. It is not a reliable measure of communication accuracy and is not an official ICAO, PEPEC, EPTA, airline or regulator assessment.

OPI feedback is also based on transcript text and cannot reliably score pronunciation, fluency, listening comprehension or multi-turn interaction.

## Worker protection

The Worker enforces origin checks, optional APP_TOKEN checks, upload-size and client-reported duration limits, upstream timeout, and best-effort per-isolate throttling. For production use, configure Cloudflare Rate Limiting bindings named `TRANSCRIBE_LIMITER` and `DEEPGRAM_LIMITER`. The in-memory fallback is not a robust distributed rate limiter. A public browser app cannot keep a shared APP_TOKEN secret from its users.

See [TRANSCRIPTION_SETUP.md](TRANSCRIPTION_SETUP.md) for deployment details and [DEPLOY.md](DEPLOY.md) for the current release checklist.

## Important

This is an independent training aid. Always follow approved company procedures, current AIP and actual ATC clearances.
