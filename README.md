# ATC Voice Trainer

A lightweight browser-based aviation radiotelephony and OPI practice tool.

## Open the app

https://beakwings123-sketch.github.io/atc-voice-trainer/

## Current features

- Built-in ATC practice scenarios and editable exercise library.
- OPI interview practice with imported question banks and reference answers.
- Text-to-speech playback with ICAO-style radiotelephony pronunciation options.
- Local microphone recording and playback.
- Manual transcript entry/paste for ATC checklist and OPI text review.
- TXT, DOCX and PPTX question-bank import support.

## Transcription status

Automatic speech transcription is temporarily disabled. The page records and plays audio locally; it does not upload recordings to a transcription provider.

Browser-native speech recognition was previously unreliable on some Android Chrome and iOS Safari combinations, so it is not silently enabled as a fallback.

## Privacy

Recordings remain in the browser session as local audio blobs and are not sent to a transcription service by this version. Save or review important recordings before closing or refreshing the page.

## Deployment

The app is a static GitHub Pages site. See [DEPLOY.md](DEPLOY.md).

This is an independent practice tool, not an official ICAO, PEPEC, EPTA or operator assessment.
