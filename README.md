# Bolo Sarkar — बोलो सरकार

A voice-first, multilingual train-search assistant prototype designed to make the journey-search process easier for older adults and first-time smartphone users.

## What it does

- Accepts Hindi, Punjabi and English speech where supported by the browser.
- Parses supported station names, dates and time preferences, including common Romanized/code-mixed phrases.
- Reads journey details back for confirmation and supports corrections by voice or touch.
- Shows a small set of **simulated sample trains** for supported routes.
- Hands the user off to the official IRCTC train-search website after selection.

## Important limitations

- Train schedules, availability and fares are simulated. They are not live or bookable data.
- Browser speech recognition and speech synthesis availability varies by browser, device, language and network.
- This project is an independent prototype and is not affiliated with Indian Railways or IRCTC.
- The app does not collect credentials, OTPs or payments and does not book tickets.

## Run locally

Requires Node.js 20 or newer for the test suite.

```bash
npm test
```

The app is static and can be served by any static HTTP server. For example:

```bash
npx serve public -l 3000
```

Open `http://localhost:3000`. Microphone access generally requires HTTPS or localhost.

## Run with Docker

```bash
docker compose up --build
```

Open `http://localhost:3000`.

## Supported demo routes

Sample data currently covers Chandigarh, Ambala or Patiala to Delhi. Other routes are not represented by the sample dataset.

## Project structure

- `public/js/lexicon.js`, `dates.js`, `parser.js`: multilingual input and date parsing.
- `public/js/stateMachine.js`: journey flow and confirmation logic.
- `public/js/trains.js`: clearly simulated train data and selection helpers.
- `public/js/speech.js`, `ui.js`, `main.js`: browser speech, interface and orchestration.
- `tests/`: automated logic and integration tests.
