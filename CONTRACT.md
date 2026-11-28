# Bolo Sarkar — Logic Modules Contract

All modules are pure, DOM-free ES modules (`public/js/*.js`) tested via `node --test` (`tests/*.test.js`).

---

## 1. `public/js/lexicon.js`

Canonical dictionaries and alias mappings for stations, time windows, commands, and date keywords across `hi-IN` (Devanagari + Romanized), `pa-IN` (Gurmukhi + Romanized), and `en-IN`.

### Exports
- `STATION_ALIASES: Record<string, { code: string, canonical: string, aliases: string[] }>`
  - Supported canonical keys: `'CHANDIGARH'`, `'AMBALA'`, `'PATIALA'`, `'DELHI'` (represents all Delhi stations: NDLS, DLI, etc.).
  - Includes common Hindi/Punjabi/English variants (e.g., `चंडीगढ़`, `ਚੰਡੀਗੜ੍ਹ`, `chandigarh`, `chd`, `अंबाला`, `ਅੰਬਾਲਾ`, `ambala`, `ambala cantt`, `पटियाला`, `ਪਟਿਆਲਾ`, `patiala`, `दिल्ली`, `नई दिल्ली`, `पुरानी दिल्ली`, `ਦਿੱਲੀ`, `delhi`, `new delhi`, `old delhi`, `dilli`).
- `TIME_PREFERENCES: Record<'any' | 'morning' | 'afternoon' | 'evening' | 'night', string[]>`
- `COMMAND_PATTERNS: Record<'YES' | 'NO' | 'STOP' | 'REPEAT' | 'BACK', string[]>`
- `ORDINALS: Record<number, string[]>` (maps `1..6` to `first`, `pehla`, `पहला`, `ਪਹਿਲਾ`, `doosra`, `दूसरा`, `ਦੂਜਾ`, etc.)
- `TRAIN_NAME_ALIASES: Record<string, string[]>` (`shatabdi`, `jan shatabdi`, `intercity`, `express`, plus Devanagari/Gurmukhi equivalents)
- `FIELD_KEYWORDS: Record<'from' | 'to' | 'date' | 'timePreference', string[]>`
- `normalizeText(input: string): string` — Lowercases, trims, collapses whitespace, strips punctuation while preserving Devanagari (`\u0900-\u097F`) and Gurmukhi (`\u0A00-\u0A7F`) characters.

---

## 2. `public/js/i18n.js`

Centralized UI & TTS string registry. No user-facing text exists outside this module.

### Exports
- `SUPPORTED_LANGS: ['hi-IN', 'pa-IN', 'en-IN']`
- `DEFAULT_LANG: 'hi-IN'`
- `getMessage(key: string, lang?: string, params?: Record<string, string | number>): string`
- `getStationLabel(canonicalCode: string, lang?: string): string`
- `getArrivalStationLabel(arrivalStation: string, lang?: string): string`
- `getTimePrefLabel(pref: 'any' | 'morning' | 'afternoon' | 'evening' | 'night', lang?: string): string`
- `formatSpokenDate(isoDate: string, todayISO: string, lang?: string): string`

---

## 3. `public/js/dates.js`

Pure IST (`Asia/Kolkata`, UTC+05:30) date utilities. Never uses local system timezone.

### Exports
- `getTodayISOInIST(now?: Date | number): string` — Returns `YYYY-MM-DD` in `Asia/Kolkata`.
- `isValidISODate(iso: string): boolean`
- `compareISODates(a: string, b: string): -1 | 0 | 1`
- `addDaysISO(iso: string, days: number): string`
- `parseDateExpression(text: string, todayISO: string): { ok: true, dateISO: string } | { ok: false, reason: 'PAST_DATE' | 'UNPARSEABLE', dateISO?: string }`

---

## 4. `public/js/parser.js`

Stateless N-best utterance interpreter.

### Exports
- `parseUtterance(alternatives: SpeechAlternative[], context?: ParseContext): ParsedIntent`

---

## 5. `public/js/trains.js`

Simulated sample dataset and search/matching helpers.

### Exports
- `TIME_WINDOW_RANGES`
- `classifyTimeWindow(departureTime: string): 'morning' | 'afternoon' | 'evening' | 'night'`
- `SAMPLE_TRAINS: ReadonlyArray<SampleTrain>` (exact 6 simulated trains)
- `searchTrains(query: { from: string; to: string; date: string; timePreference?: string }): { supportedRoute: boolean; trains: ReadonlyArray<SampleTrain> }`
- `matchTrainSelection(trains: ReadonlyArray<SampleTrain>, selection: { index?: number; nameOrId?: string }): SampleTrain | null`

---

## 6. `public/js/stateMachine.js`

Pure finite state machine reducer.

### States
`'IDLE' | 'COLLECTING' | 'REVIEWING' | 'PRESENTING' | 'CONFIRMING_SELECTION' | 'SELECTED' | 'ERROR'`

### Exports
- `STATES`
- `createInitialState(lang?: 'hi-IN' | 'pa-IN' | 'en-IN'): AppState`
- `reduce(state: AppState, event: AppEvent, context: { todayISO: string }): { state: AppState; effects: AppEffect[] }`
