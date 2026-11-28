# Project status and handoff notes

This repository is the shared Bolo Sarkar prototype. This snapshot is intended for team review and continued development.

## Verified in the local snapshot prepared for this handoff
- Automated Node.js suite: 44 tests passed.
- JavaScript syntax checks for main.js, ui.js and speech.js passed.
- Hindi, Punjabi and English language switching works in the browser version last tested.

## Known issues (not resolved)
- Browser speech recognition is inconsistent across browsers, microphones, accents and code-mixed Hindi/Punjabi/English. Users may need to repeat utterances.
- The date-answer flow has failed in an end-to-end browser test for inputs such as “tomorrow” and “4 December”, even though date-parser and state-machine unit tests pass. Treat this as an open integration bug.
- English-mode transcripts may display some station names in Devanagari rather than Latin script.
- Full manual browser testing and a clean-machine Docker test have not been completed.
- No Whisper, whisper.cpp, faster-whisper or IndicConformer backend is integrated. The current speech layer uses browser capabilities.

## Run and test
Requirements: Node.js 20+; Docker optional.

```bash
npm test
npm run check
docker compose up --build
```

Open http://localhost:3000 after starting the Docker service. Microphone permissions generally require localhost or HTTPS.

## Team workflow
- Treat this repository as the shared source of truth; avoid exchanging ZIP snapshots as the main workflow.
- Use branches and pull requests for substantial changes.
- Before merging, run `npm test` and `npm run check`.
- Update this file and README when setup steps or known issues change.
- Never commit API keys, credentials, OTPs, personal data or real `.env` files. `.env.example` is safe to share.

## Product boundaries
Bolo Sarkar is an independent train-search prototype, not affiliated with Indian Railways or IRCTC. Train data is simulated, not live or bookable. The app does not handle IRCTC login, passwords, OTPs or payments; users complete any booking independently on the official IRCTC service.
