# ATC Voice Trainer

A browser-based aviation radiotelephony practice tool. It plays ATC instructions, captures a pilot readback, displays speech-recognition output, and provides a simple practice score.

## Open the app

After GitHub Pages is enabled, the site will be available at:

https://beakwings123-sketch.github.io/atc-voice-trainer/

## Current features

- Built-in ATC practice scenarios: IFR clearance, taxi, climb/frequency change, weather deviation and go-around.
- Controller instruction playback using the browser's speech synthesis.
- Pilot response transcription by uploading the recording to your own Cloudflare Worker, which calls Groq Whisper (no browser speech-recognition vendor required).
- Optional Deepgram Nova-3 streaming STT prototype (separate page; not wired into the scoring pipeline).
- Microphone audio recording and playback (where supported).
- Basic keyword and number matching feedback (not phoneme-level pronunciation scoring).
- Import custom practice scripts as TXT or DOCX.
- Responsive layout for desktop and mobile browsers.

## Import format

Use a blank line between exchanges. Each exchange should contain an `ATC:` line and optionally a `PILOT:` example:

```text
ATC: Shandong Airlines 218, climb to flight level 280. Contact Shanghai Control on 125 decimal 75.
PILOT: Climb to flight level 280, contact Shanghai Control 125 decimal 75, Shandong Airlines 218.

ATC: Shandong Airlines 218, go around. Fly runway heading and climb to 3,000 feet.
PILOT: Going around, runway heading, climb to 3,000 feet, Shandong Airlines 218.
```

## Settings

Click **⚙ Settings** in the header. The **06 / Cloud Transcription** and **07 / Voice Settings** cards live in this modal and are available in both ATC and OPI modes. Save your Worker URL and optional `APP_TOKEN` there.

**Test connection** calls `/diagnostic` (with a `/health` fallback for older Workers) and reports whether `GROQ_API_KEY` is configured. A `/health` 200 alone does not prove Groq is ready.

## Browser and privacy notes

- Recommended: a recent version of Google Chrome or Microsoft Edge.
- Microphone access requires HTTPS (GitHub Pages provides HTTPS) and user permission.
- Speech synthesis voices depend on the browser and operating system.
- Cloud transcription requires your own Worker and Groq account; free-tier quotas apply. See TRANSCRIPTION_SETUP.md.
- Documents (.txt/.docx/.pptx) are parsed in the browser by this static app. DOCX/PPTX import loads JSZip/Mammoth from a CDN, so it needs internet on first use.
- Before you press Stop, audio stays on your device. After Stop it is uploaded to your Cloudflare Worker and then to Groq for transcription; the Worker does not store the audio. Transcripts are returned to the browser and are not saved by the Worker.
- No training document is intentionally uploaded to this repository by the app.

## Scoring

The ATC score is a weighted keyword/number check (65% key phrases, 35% numbers). It is not a pronunciation, prosody or full phraseology assessment, and it is not an official ICAO/PEPEC/EPTA/operator assessment. The OPI review is text-only.

## Important

This is an independent practice aid. Its score is a simple keyword/number comparison and is **not** an official ICAO, PEPEC, EPTA, airline or regulator assessment. Always follow approved company procedures and current phraseology standards.

## Enable GitHub Pages

In the repository, open **Settings → Pages**. Under **Build and deployment**, choose **Deploy from a branch**, select branch **main** and folder **/(root)**, then save. Wait for GitHub Pages to finish publishing.
