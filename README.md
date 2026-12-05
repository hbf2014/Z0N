# SIGNAL Studio — Unbroken Mind

Upload a voice → SIGNAL (the RGB-glitch light figure) acts out every line → record a 9:16 MP4.

- Static site in `public/` (Three.js, no build step).
- `netlify/functions/transcribe.mts` → `/api/transcribe`: owner-only ElevenLabs Scribe word timings.
- Netlify environment variables (scope: Functions): `ELEVENLABS_API_KEY`, `OWNER_PASS`.
- Without a key: use the SRT or QORAAL (text) tab.
