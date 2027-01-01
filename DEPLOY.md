# Deployment

## Front end

The app is hosted as a static GitHub Pages site:

https://beakwings123-sketch.github.io/atc-voice-trainer/

The site is published from the repository's `main` branch. After a commit, allow GitHub Pages a short time to publish, then hard-refresh the page (Ctrl+F5).

## Tencent Cloud transcription backend

The front end now supports post-recording transcription through a separate Tencent Cloud Function. The function source is in:

`backend/tencent-asr-api/`

Follow that folder's README to create a standard Node.js Cloud Function, configure server-side Tencent credentials and an app access token, and enable an HTTP trigger.

After deployment, open **Settings → 08 / CLOUD TRANSCRIPTION** in the app and enter:
- The HTTPS URL of the function's HTTP trigger.
- The separate `ATC_API_TOKEN` value configured in the function.

Do not enter Tencent SecretID or SecretKey in the browser. They belong only in the function environment variables.

Until the function is deployed and configured, local recording/playback and manual transcript entry remain available. The app does not silently fall back to browser-native speech recognition.
