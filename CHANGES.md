# Unreleased — reliability and security update

## Changed

- Removed `Standard_Callout_Trainer.html` from the repository. The Worker contains no standard-callout-specific API routes.
- Kept the ATC and OPI workspaces and moved shared transcription settings into the header settings modal, accessible from either workspace.
- Added a visible transcription configuration status in the ATC response area.
- Clarified that recordings are local only until Stop; after Stop, audio is uploaded to the Cloudflare Worker and forwarded to Groq.
- Added an explicit APP_TOKEN warning: it is a shared browser-visible token, not user authentication.
- Added a 120-second browser recording limit, simple local RMS silence guard, and a before-unload warning while recording.
- Added a 120-second client-reported duration guard, 24 MB audio limit and 45-second upstream Groq timeout in the Worker.
- Added optional Cloudflare Rate Limiting bindings: `TRANSCRIBE_LIMITER` and `DEEPGRAM_LIMITER`. The in-memory fallback is best-effort only and is not a production-grade distributed limiter.
- Added bounded retry with exponential backoff for network failures and 502/503/504 responses. HTTP 429 is not automatically retried and now gives quota guidance.
- Changed ATC scoring labels to describe a text checklist rather than communication accuracy. Phrase checks now use whole-phrase boundaries; number checks already use numeric boundaries.
- Fixed streaming audio output to pass through a zero-gain sink rather than audible speaker output.
- Added a 10-minute streaming session cap and up to three reconnect attempts. Audio missed during a disconnect cannot be recovered.
- Added a handoff button in the streaming page to send the finalized transcript back to the main ATC checklist or OPI text review.
- Updated README, transcription setup and deployment documentation.

## Verification performed

- JavaScript syntax checks passed for `index.html`, `streaming-prototype.html`, and `worker.js`.
- Confirmed the standard callout trainer file is absent from the repository tree.
- Confirmed the Worker has no callout-specific routes.
- Confirmed the streaming-to-main-app transcript handoff key is present in both pages.

These are static checks. The Worker test suite and live browser/device tests have not been executed as part of this update. Android Chrome, iOS Safari and desktop browser testing remain required.

## Operational notes

- Cloudflare Worker deployment is separate from GitHub Pages. Redeploy `worker.js` manually in Cloudflare after pulling the repository update.
- Configure Cloudflare Rate Limiting bindings for production protection; the in-memory fallback is not sufficient.
- Never put Groq or Deepgram provider keys in GitHub, browser storage or this chat. Provider keys belong in Cloudflare Worker Secrets.
- Obtain appropriate informed consent before uploading student, minor, assessment or confidential recordings.
