# Deployment

## Front end

The app is hosted as a static GitHub Pages site:

https://beakwings123-sketch.github.io/atc-voice-trainer/

The site is published from the repository's `main` branch. After a commit, allow GitHub Pages a short time to publish, then hard-refresh the page (Ctrl+F5).

## Tencent Cloud transcription backend

The front end supports post-recording transcription through a Tencent Cloud SCF **Web Function**. The source package is in:

`backend/tencent-asr-api/`

Follow that folder's README. Important setup points:

- Create a **Web Function**, not an Event Function.
- Runtime: **Node.js 20.19**.
- Upload the backend folder as a ZIP whose root contains `index.js`, `package.json`, and executable `scf_bootstrap`.
- Configure the five server-side environment variables.
- Enable a public **Function URL** with **Open** authorization and CORS limited to `https://beakwings123-sketch.github.io`, methods `POST, OPTIONS`, headers `Content-Type, X-ATC-Token`.
- Set the timeout to at least 60 seconds and memory to at least 256 MB.

After deployment, open the Function URL in a browser. A JSON response with `"status":"online"` confirms that the web server is reachable. Then open **Settings → 08 / CLOUD TRANSCRIPTION** in ATC Voice Trainer and enter:

- The HTTPS Function URL.
- The separate `ATC_API_TOKEN` value configured in the function.

Do not enter Tencent SecretId or SecretKey in the browser. They belong only in the function environment variables.

Until the function is deployed and configured, local recording/playback and manual transcript entry remain available. The app does not silently fall back to browser-native speech recognition.
