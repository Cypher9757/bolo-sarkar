/**
 * Browser UI Controller for Bolo Sarkar.
 * Localizes all user-facing strings, renders state snapshots safely,
 * guards optional train fields, and manages tap-to-correct interactions.
 */

import { formatSpokenDate } from './i18n.js';
import { getTodayISOInIST } from './dates.js';

const UI_COPY = {
  hi: {
    docLang: 'hi',
    skipLink: 'मुख्य सामग्री पर जाएं',
    appTitle: 'बोलो सरकार',
    appSubtitle: 'बोलकर ट्रेन खोजें — सरल रेल सहायक',
    disclaimerLabel: 'सूचना:',
    disclaimerText:
      'यह एक सहायक डेमो है। ट्रेन समय-सारणी सांकेतिक है; वास्तविक बुकिंग आधिकारिक IRCTC वेबसाइट पर होगी।',
    voiceHeading: 'आवाज़ सहायक',
    statusIdle: 'तैयार',
    statusListening: 'सुन रहा है...',
    statusSpeaking: 'बोल रहा है...',
    statusError: 'त्रुटि',
    captionLabel: 'आपने कहा:',
    micSpeak: 'बोलें',
    micListening: 'सुन रहा है...',
    btnStop: 'रोकें',
    btnRepeat: 'दोहराएं',
    btnReset: 'नया सफ़र',
    fallbackLabel: 'बोलने में कठिनाई हो तो यहाँ लिखें:',
    fallbackPlaceholder: 'उदाहरण: कल सुबह दिल्ली से अमृतसर 2 टिकट',
    fallbackSubmit: 'भेजें',
    journeyHeading: 'यात्रा विवरण',
    tapCorrectHint: 'बदलने के लिए किसी भी बॉक्स पर टैप करें',
    fields: {
      origin: 'कहाँ से (From)',
      destination: 'कहाँ तक (To)',
      date: 'तारीख (Date)',
      timePreference: 'समय (Time)',
      passengers: 'यात्री (Passengers)',
    },
    editLabel: 'बदलें',
    correctionHeading: 'विवरण सुधारें',
    btnSearch: 'ट्रेन खोजें',
    resultsHeading: 'उपलब्ध ट्रेनें',
    resultsCount: (n) => `${n} ट्रेनें मिलीं`,
    noTrains: 'इस मार्ग के लिए कोई ट्रेन नहीं मिली। कृपया स्टेशन या तारीख बदलकर देखें।',
    selectTrain: 'यह ट्रेन चुनें',
    selectedTrain: 'चुनी गई ट्रेन ✓',
    handoffHeading: 'IRCTC पर बुकिंग के लिए आगे बढ़ें',
    handoffNote:
      'नीचे दिए बटन से IRCTC की आधिकारिक वेबसाइट खुलेगी। कृपया वहाँ लॉगिन करके टिकट पूरा करें।',
    btnCopy: 'विवरण कॉपी करें',
    copiedDone: 'यात्रा विवरण कॉपी हो गया है।',
    btnIrctc: 'IRCTC खोलें ↗',
    footerText: 'बोलो सरकार — वरिष्ठ नागरिकों के लिए सुलभ रेल खोज सहायक',
    timeLabels: {
      morning: 'सुबह (Morning)',
      afternoon: 'दोपहर (Afternoon)',
      evening: 'शाम (Evening)',
      night: 'रात (Night)',
      any: 'कोई भी समय',
    },
    quickDates: {
      today: 'आज',
      tomorrow: 'कल',
    },
    applyBtn: 'लागू करें',
    stationPlaceholder: 'स्टेशन का नाम या कोड लिखें (जैसे: NDLS, ASR)',
    warnings: {
      'insecure-context':
        'माइक्रोफ़ोन के लिए सुरक्षित कनेक्शन (HTTPS) आवश्यक है। कृपया नीचे टाइप करके उपयोग करें।',
      unsupported:
        'इस ब्राउज़र में वॉइस पहचान उपलब्ध नहीं है। कृपया नीचे टाइप करके उपयोग करें।',
      'not-allowed':
        'माइक्रोफ़ोन की अनुमति बंद है। ब्राउज़र सेटिंग से अनुमति दें या नीचे टाइप करें।',
      'no-speech': 'आवाज़ सुनाई नहीं दी। कृपया फिर से “बोलें” दबाएं या नीचे लिखें।',
      default: 'आवाज़ पहचान में समस्या आई। कृपया पुनः प्रयास करें या नीचे लिखें।',
    },
  },
  pa: {
    docLang: 'pa',
    skipLink: 'ਮੁੱਖ ਸਮੱਗਰੀ ਤੇ ਜਾਓ',
    appTitle: 'ਬੋਲੋ ਸਰਕਾਰ',
    appSubtitle: 'ਬੋਲ ਕੇ ਰੇਲ ਲੱਭੋ — ਸੌਖਾ ਰੇਲ ਸਹਾਇਕ',
    disclaimerLabel: 'ਸੂਚਨਾ:',
    disclaimerText:
      'ਇਹ ਇੱਕ ਸਹਾਇਕ ਡੈਮੋ ਹੈ। ਰੇਲ ਸਮਾਂ-ਸਾਰਣੀ ਸੰਕੇਤਕ ਹੈ; ਅਸਲ ਬੁਕਿੰਗ ਅਧਿਕਾਰਤ IRCTC ਵੈੱਬਸਾਈਟ ਤੇ ਹੋਵੇਗੀ।',
    voiceHeading: 'ਆਵਾਜ਼ ਸਹਾਇਕ',
    statusIdle: 'ਤਿਆਰ',
    statusListening: 'ਸੁਣ ਰਿਹਾ ਹੈ...',
    statusSpeaking: 'ਬੋਲ ਰਿਹਾ ਹੈ...',
    statusError: 'ਗਲਤੀ',
    captionLabel: 'ਤੁਸੀਂ ਕਿਹਾ:',
    micSpeak: 'ਬੋਲੋ',
    micListening: 'ਸੁਣ ਰਿਹਾ ਹੈ...',
    btnStop: 'ਰੋਕੋ',
    btnRepeat: 'ਦੁਹਰਾਓ',
    btnReset: 'ਨਵਾਂ ਸਫ਼ਰ',
    fallbackLabel: 'ਬੋਲਣ ਵਿੱਚ ਮੁਸ਼ਕਲ ਹੋਵੇ ਤਾਂ ਇੱਥੇ ਲਿਖੋ:',
    fallbackPlaceholder: 'ਉਦਾਹਰਨ: ਕੱਲ੍ਹ ਸਵੇਰੇ ਦਿੱਲੀ ਤੋਂ ਅੰਮ੍ਰਿਤਸਰ 2 ਟਿਕਟਾਂ',
    fallbackSubmit: 'ਭੇਜੋ',
    journeyHeading: 'ਯਾਤਰਾ ਵੇਰਵਾ',
    tapCorrectHint: 'ਬਦਲਣ ਲਈ ਕਿਸੇ ਵੀ ਬਕਸੇ ਤੇ ਟੈਪ ਕਰੋ',
    fields: {
      origin: 'ਕਿੱਥੋਂ (From)',
      destination: 'ਕਿੱਥੇ ਤੱਕ (To)',
      date: 'ਤਾਰੀਖ਼ (Date)',
      timePreference: 'ਸਮਾਂ (Time)',
      passengers: 'ਯਾਤਰੀ (Passengers)',
    },
    editLabel: 'ਬਦਲੋ',
    correctionHeading: 'ਵੇਰਵਾ ਸੁਧਾਰੋ',
    btnSearch: 'ਰੇਲ ਲੱਭੋ',
    resultsHeading: 'ਉਪਲਬਧ ਰੇਲਾਂ',
    resultsCount: (n) => `${n} ਰੇਲਾਂ ਮਿਲੀਆਂ`,
    noTrains: 'ਇਸ ਰੂਟ ਲਈ ਕੋਈ ਰੇਲ ਨਹੀਂ ਮਿਲੀ। ਕਿਰਪਾ ਕਰਕੇ ਸਟੇਸ਼ਨ ਜਾਂ ਤਾਰੀਖ਼ ਬਦਲੋ।',
    selectTrain: 'ਇਹ ਰੇਲ ਚੁਣੋ',
    selectedTrain: 'ਚੁਣੀ ਗਈ ਰੇਲ ✓',
    handoffHeading: 'IRCTC ਤੇ ਬੁਕਿੰਗ ਲਈ ਅੱਗੇ ਵਧੋ',
    handoffNote:
      'ਹੇਠਾਂ ਦਿੱਤੇ ਬਟਨ ਨਾਲ IRCTC ਦੀ ਅਧਿਕਾਰਤ ਵੈੱਬਸਾਈਟ ਖੁੱਲ੍ਹੇਗੀ। ਕਿਰਪਾ ਕਰਕੇ ਉੱਥੇ ਲੌਗਇਨ ਕਰਕੇ ਟਿਕਟ ਪੂਰੀ ਕਰੋ।',
    btnCopy: 'ਵੇਰਵਾ ਕਾਪੀ ਕਰੋ',
    copiedDone: 'ਯਾਤਰਾ ਵੇਰਵਾ ਕਾਪੀ ਹੋ ਗਿਆ ਹੈ।',
    btnIrctc: 'IRCTC ਖੋਲ੍ਹੋ ↗',
    footerText: 'ਬੋਲੋ ਸਰਕਾਰ — ਬਜ਼ੁਰਗਾਂ ਲਈ ਸੌਖਾ ਰੇਲ ਖੋਜ ਸਹਾਇਕ',
    timeLabels: {
      morning: 'ਸਵੇਰ (Morning)',
      afternoon: 'ਦੁਪਹਿਰ (Afternoon)',
      evening: 'ਸ਼ਾਮ (Evening)',
      night: 'ਰਾਤ (Night)',
      any: 'ਕੋਈ ਵੀ ਸਮਾਂ',
    },
    quickDates: {
      today: 'ਅੱਜ',
      tomorrow: 'ਕੱਲ੍ਹ',
    },
    applyBtn: 'ਲਾਗੂ ਕਰੋ',
    stationPlaceholder: 'ਸਟੇਸ਼ਨ ਦਾ ਨਾਮ ਜਾਂ ਕੋਡ ਲਿਖੋ (ਜਿਵੇਂ: NDLS, ASR)',
    warnings: {
      'insecure-context':
        'ਮਾਈਕ੍ਰੋਫ਼ੋਨ ਲਈ ਸੁਰੱਖਿਅਤ ਕਨੈਕਸ਼ਨ (HTTPS) ਜ਼ਰੂਰੀ ਹੈ। ਕਿਰਪਾ ਕਰਕੇ ਹੇਠਾਂ ਟਾਈਪ ਕਰੋ।',
      unsupported:
        'ਇਸ ਬ੍ਰਾਊਜ਼ਰ ਵਿੱਚ ਆਵਾਜ਼ ਪਛਾਣ ਉਪਲਬਧ ਨਹੀਂ ਹੈ। ਕਿਰਪਾ ਕਰਕੇ ਹੇਠਾਂ ਟਾਈਪ ਕਰੋ।',
      'not-allowed':
        'ਮਾਈਕ੍ਰੋਫ਼ੋਨ ਦੀ ਇਜਾਜ਼ਤ ਬੰਦ ਹੈ। ਸੈਟਿੰਗਾਂ ਤੋਂ ਇਜਾਜ਼ਤ ਦਿਓ ਜਾਂ ਹੇਠਾਂ ਟਾਈਪ ਕਰੋ।',
      'no-speech': 'ਆਵਾਜ਼ ਸੁਣਾਈ ਨਹੀਂ ਦਿੱਤੀ। ਕਿਰਪਾ ਕਰਕੇ ਦੁਬਾਰਾ “ਬੋਲੋ” ਦਬਾਓ ਜਾਂ ਹੇਠਾਂ ਲਿਖੋ।',
      default: 'ਆਵਾਜ਼ ਪਛਾਣ ਵਿੱਚ ਸਮੱਸਿਆ ਆਈ। ਕਿਰਪਾ ਕਰਕੇ ਦੁਬਾਰਾ ਕੋਸ਼ਿਸ਼ ਕਰੋ ਜਾਂ ਹੇਠਾਂ ਲਿਖੋ।',
    },
  },
  en: {
    docLang: 'en',
    skipLink: 'Skip to main content',
    appTitle: 'Bolo Sarkar',
    appSubtitle: 'Voice-First Rail Search Assistant',
    disclaimerLabel: 'Notice:',
    disclaimerText:
      'This is an assistive demo. Train schedules are simulated; final booking takes place on the official IRCTC website.',
    voiceHeading: 'Voice Assistant',
    statusIdle: 'Ready',
    statusListening: 'Listening...',
    statusSpeaking: 'Speaking...',
    statusError: 'Attention',
    captionLabel: 'You said:',
    micSpeak: 'Speak',
    micListening: 'Listening...',
    btnStop: 'Stop',
    btnRepeat: 'Repeat',
    btnReset: 'New Trip',
    fallbackLabel: 'Prefer typing? Enter your request below:',
    fallbackPlaceholder: 'Example: Tomorrow morning Delhi to Amritsar 2 tickets',
    fallbackSubmit: 'Send',
    journeyHeading: 'Journey Summary',
    tapCorrectHint: 'Tap any box to edit',
    fields: {
      origin: 'From (Origin)',
      destination: 'To (Destination)',
      date: 'Travel Date',
      timePreference: 'Time Preference',
      passengers: 'Passengers',
    },
    editLabel: 'Edit',
    correctionHeading: 'Update Journey Field',
    btnSearch: 'Search Trains',
    resultsHeading: 'Available Trains',
    resultsCount: (n) => `${n} train${n === 1 ? '' : 's'} found`,
    noTrains: 'No trains found for this route. Try updating the station or travel date.',
    selectTrain: 'Select Train',
    selectedTrain: 'Selected ✓',
    handoffHeading: 'Continue to IRCTC Booking',
    handoffNote:
      'The button below opens the official IRCTC website in a new tab. Please sign in there to complete your ticket.',
    btnCopy: 'Copy Details',
    copiedDone: 'Journey summary copied to clipboard.',
    btnIrctc: 'Open IRCTC ↗',
    footerText: 'Bolo Sarkar — Accessible Voice Rail Assistant for Older Adults',
    timeLabels: {
      morning: 'Morning',
      afternoon: 'Afternoon',
      evening: 'Evening',
      night: 'Night',
      any: 'Any Time',
    },
    quickDates: {
      today: 'Today',
      tomorrow: 'Tomorrow',
    },
    applyBtn: 'Apply',
    stationPlaceholder: 'Enter station name or code (e.g., NDLS, ASR)',
    warnings: {
      'insecure-context':
        'Microphone access requires a secure (HTTPS) connection. Please use the typing box below.',
      unsupported:
        'Voice recognition is not supported in this browser. Please use the typing box below.',
      'not-allowed':
        'Microphone permission is blocked. Enable access in browser settings or type below.',
      'no-speech': 'No speech was detected. Tap “Speak” again or type your request below.',
      default: 'Could not capture voice input. Please try again or type below.',
    },
  },
};

const POPULAR_STATIONS = [
  { code: 'NDLS', label: { hi: 'नई दिल्ली (NDLS)', pa: 'ਨਵੀਂ ਦਿੱਲੀ (NDLS)', en: 'New Delhi (NDLS)' } },
  { code: 'ASR', label: { hi: 'अमृतसर (ASR)', pa: 'ਅੰਮ੍ਰਿਤਸਰ (ASR)', en: 'Amritsar (ASR)' } },
  { code: 'CDG', label: { hi: 'चंडीगढ़ (CDG)', pa: 'ਚੰਡੀਗੜ੍ਹ (CDG)', en: 'Chandigarh (CDG)' } },
  { code: 'LDH', label: { hi: 'लुधियाना (LDH)', pa: 'ਲੁਧਿਆਣਾ (LDH)', en: 'Ludhiana (LDH)' } },
  { code: 'JUC', label: { hi: 'जालंधर सिटी (JUC)', pa: 'ਜਲੰਧਰ ਸਿਟੀ (JUC)', en: 'Jalandhar City (JUC)' } },
  { code: 'UMB', label: { hi: 'अंबाला कैंट (UMB)', pa: 'ਅੰਬਾਲਾ ਕੈਂਟ (UMB)', en: 'Ambala Cantt (UMB)' } },
];

function addDaysISO(isoDate, deltaDays) {
  const parts = String(isoDate || '').split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return isoDate;
  const dt = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2] + deltaDays));
  return dt.toISOString().slice(0, 10);
}

export function createUIController(handlers = {}) {
  const {
    onLanguageChange = () => {},
    onMicClick = () => {},
    onStopClick = () => {},
    onRepeatClick = () => {},
    onResetClick = () => {},
    onFallbackSubmit = () => {},
    onFieldCorrection = () => {},
    onSearchClick = () => {},
    onSelectTrain = () => {},
  } = handlers;

  const el = {
    skipLink: document.getElementById('skip-link'),
    appTitle: document.getElementById('app-title'),
    appSubtitle: document.getElementById('app-subtitle'),
    disclaimerLabel: document.getElementById('disclaimer-label'),
    disclaimerText: document.getElementById('disclaimer-text'),
    langButtons: Array.from(document.querySelectorAll('.lang-btn')),
    voicePanel: document.getElementById('voice-panel'),
    voiceHeading: document.getElementById('voice-section-heading'),
    speechStatus: document.getElementById('speech-status'),
    assistantPrompt: document.getElementById('assistant-prompt'),
    captionLabel: document.getElementById('caption-label'),
    speechCaption: document.getElementById('speech-caption'),
    voiceWarning: document.getElementById('voice-warning'),
    btnMic: document.getElementById('btn-mic'),
    btnMicText: document.getElementById('btn-mic-text'),
    btnStop: document.getElementById('btn-stop'),
    btnStopText: document.getElementById('btn-stop-text'),
    btnRepeat: document.getElementById('btn-repeat'),
    btnRepeatText: document.getElementById('btn-repeat-text'),
    btnReset: document.getElementById('btn-reset'),
    btnResetText: document.getElementById('btn-reset-text'),
    fallbackForm: document.getElementById('fallback-form'),
    fallbackLabel: document.getElementById('fallback-label'),
    fallbackInput: document.getElementById('fallback-input'),
    btnFallbackSubmit: document.getElementById('btn-fallback-submit'),
    journeyHeading: document.getElementById('journey-section-heading'),
    tapCorrectHint: document.getElementById('tap-correct-hint'),
    tiles: Array.from(document.querySelectorAll('.field-tile')),
    correctionPanel: document.getElementById('correction-panel'),
    correctionHeading: document.getElementById('correction-heading'),
    correctionBody: document.getElementById('correction-body'),
    btnCloseCorrection: document.getElementById('btn-close-correction'),
    btnSearchTrains: document.getElementById('btn-search-trains'),
    btnSearchText: document.getElementById('btn-search-text'),
    resultsSection: document.getElementById('results-section'),
    resultsHeading: document.getElementById('results-section-heading'),
    resultsCount: document.getElementById('results-count'),
    trainList: document.getElementById('train-list'),
    handoffPanel: document.getElementById('handoff-panel'),
    handoffHeading: document.getElementById('handoff-heading'),
    handoffSummary: document.getElementById('handoff-summary'),
    handoffNote: document.getElementById('handoff-note'),
    btnCopySummary: document.getElementById('btn-copy-summary'),
    btnCopyText: document.getElementById('btn-copy-text'),
    btnIrctcText: document.getElementById('btn-irctc-text'),
    copyFeedback: document.getElementById('copy-feedback'),
    footerText: document.getElementById('footer-text'),
  };

  let currentLang = 'hi';
  let activeCorrectionField = null;
  let lastHandoffSummaryText = '';

  function shortLang(lang) {
    return String(lang || 'hi').toLowerCase().startsWith('pa') ? 'pa' : String(lang || 'hi').toLowerCase().startsWith('en') ? 'en' : 'hi';
  }

  function getCopy(lang = currentLang) {
    return UI_COPY[shortLang(lang)] || UI_COPY.hi;
  }

  function applyStaticLocalization(lang) {
    const copy = getCopy(lang);
    const selectedLang = shortLang(lang);
    document.documentElement.lang = copy.docLang;

    if (el.skipLink) el.skipLink.textContent = copy.skipLink;
    if (el.appTitle) el.appTitle.textContent = copy.appTitle;
    if (el.appSubtitle) el.appSubtitle.textContent = copy.appSubtitle;
    if (el.disclaimerLabel) el.disclaimerLabel.textContent = copy.disclaimerLabel;
    if (el.disclaimerText) el.disclaimerText.textContent = copy.disclaimerText;
    if (el.voiceHeading) el.voiceHeading.textContent = copy.voiceHeading;
    if (el.captionLabel) el.captionLabel.textContent = copy.captionLabel;
    if (el.btnStopText) el.btnStopText.textContent = copy.btnStop;
    if (el.btnRepeatText) el.btnRepeatText.textContent = copy.btnRepeat;
    if (el.btnResetText) el.btnResetText.textContent = copy.btnReset;
    if (el.fallbackLabel) el.fallbackLabel.textContent = copy.fallbackLabel;
    if (el.fallbackInput) el.fallbackInput.placeholder = copy.fallbackPlaceholder;
    if (el.btnFallbackSubmit) el.btnFallbackSubmit.textContent = copy.fallbackSubmit;
    if (el.journeyHeading) el.journeyHeading.textContent = copy.journeyHeading;
    if (el.tapCorrectHint) el.tapCorrectHint.textContent = copy.tapCorrectHint;
    if (el.correctionHeading) el.correctionHeading.textContent = copy.correctionHeading;
    if (el.btnSearchText) el.btnSearchText.textContent = copy.btnSearch;
    if (el.resultsHeading) el.resultsHeading.textContent = copy.resultsHeading;
    if (el.handoffHeading) el.handoffHeading.textContent = copy.handoffHeading;
    if (el.handoffNote) el.handoffNote.textContent = copy.handoffNote;
    if (el.btnCopyText) el.btnCopyText.textContent = copy.btnCopy;
    if (el.btnIrctcText) el.btnIrctcText.textContent = copy.btnIrctc;
    if (el.footerText) el.footerText.textContent = copy.footerText;

    for (const [field, labelText] of Object.entries(copy.fields)) {
      const labelEl = document.getElementById(`label-${field}`);
      const editEl = document.getElementById(`edit-${field}`);
      if (labelEl) labelEl.textContent = labelText;
      if (editEl) editEl.textContent = copy.editLabel;
    }

    el.langButtons.forEach((btn) => {
      const isSelected = shortLang(btn.dataset.lang) === selectedLang;
      btn.setAttribute('aria-pressed', String(isSelected));
    });
  }

  function setVoiceState(voiceState) {
    const copy = getCopy(currentLang);
    if (el.voicePanel) {
      el.voicePanel.dataset.voiceState = voiceState;
    }

    const statusMap = {
      idle: copy.statusIdle,
      listening: copy.statusListening,
      speaking: copy.statusSpeaking,
      error: copy.statusError,
    };

    if (el.speechStatus) {
      el.speechStatus.textContent = statusMap[voiceState] || copy.statusIdle;
    }

    const isListening = voiceState === 'listening';
    const isBusy = isListening || voiceState === 'speaking';

    if (el.btnMic) {
      el.btnMic.setAttribute('aria-pressed', String(isListening));
    }
    if (el.btnMicText) {
      el.btnMicText.textContent = isListening ? copy.micListening : copy.micSpeak;
    }
    if (el.btnStop) {
      el.btnStop.disabled = !isBusy;
    }
  }

  function showWarning(codeOrNull) {
    if (!el.voiceWarning) return;
    if (!codeOrNull) {
      el.voiceWarning.hidden = true;
      el.voiceWarning.textContent = '';
      return;
    }
    const copy = getCopy(currentLang);
    el.voiceWarning.textContent = copy.warnings[codeOrNull] || copy.warnings.default;
    el.voiceWarning.hidden = false;
  }

  function setPrompt(text) {
    if (el.assistantPrompt && text) {
      el.assistantPrompt.textContent = text;
    }
  }

  function setCaption(text) {
    if (el.speechCaption) {
      el.speechCaption.textContent = text && String(text).trim() ? text : '—';
    }
  }

  function closeCorrectionPanel() {
    activeCorrectionField = null;
    if (el.correctionPanel) el.correctionPanel.hidden = true;
    if (el.correctionBody) el.correctionBody.innerHTML = '';
    el.tiles.forEach((tile) => {
      tile.classList.remove('is-active');
      tile.setAttribute('aria-expanded', 'false');
    });
  }

  function openCorrectionPanel(field, state) {
    const copy = getCopy(currentLang);
    activeCorrectionField = field;

    el.tiles.forEach((tile) => {
      const active = tile.dataset.field === field;
      tile.classList.toggle('is-active', active);
      tile.setAttribute('aria-expanded', String(active));
    });

    if (!el.correctionPanel || !el.correctionBody) return;
    el.correctionPanel.hidden = false;
    el.correctionBody.innerHTML = '';

    const fieldTitle = copy.fields[field] || field;
    el.correctionHeading.textContent = `${copy.correctionHeading}: ${fieldTitle}`;

    const journey = state?.journey || {};

    if (field === 'origin' || field === 'destination') {
      const chipRow = document.createElement('div');
      chipRow.className = 'chip-row';

      POPULAR_STATIONS.forEach((st) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'choice-chip';
        btn.textContent = st.label[currentLang] || st.label.en;
        btn.addEventListener('click', () => {
          closeCorrectionPanel();
          onFieldCorrection(field, st.code);
        });
        chipRow.appendChild(btn);
      });

      const inputRow = document.createElement('div');
      inputRow.className = 'fallback-row';

      const input = document.createElement('input');
      input.type = 'text';
      input.className = 'text-input';
      input.placeholder = copy.stationPlaceholder;
      input.value = journey[field] || '';

      const apply = document.createElement('button');
      apply.type = 'button';
      apply.className = 'btn btn-primary';
      apply.textContent = copy.applyBtn;
      apply.addEventListener('click', () => {
        const val = input.value.trim();
        if (val) {
          closeCorrectionPanel();
          onFieldCorrection(field, val);
        }
      });

      inputRow.append(input, apply);
      el.correctionBody.append(chipRow, inputRow);
      input.focus();
      return;
    }

    if (field === 'date') {
      const todayISO = getTodayISOInIST();
      const tomorrowISO = addDaysISO(todayISO, 1);

      const chipRow = document.createElement('div');
      chipRow.className = 'chip-row';

      [
        { label: copy.quickDates.today, value: todayISO },
        { label: copy.quickDates.tomorrow, value: tomorrowISO },
      ].forEach((item) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'choice-chip';
        btn.textContent = item.label;
        btn.addEventListener('click', () => {
          closeCorrectionPanel();
          onFieldCorrection('date', item.value);
        });
        chipRow.appendChild(btn);
      });

      const inputRow = document.createElement('div');
      inputRow.className = 'fallback-row';

      const dateInput = document.createElement('input');
      dateInput.type = 'date';
      dateInput.className = 'text-input';
      dateInput.min = todayISO;
      dateInput.value = journey.date || todayISO;

      const apply = document.createElement('button');
      apply.type = 'button';
      apply.className = 'btn btn-primary';
      apply.textContent = copy.applyBtn;
      apply.addEventListener('click', () => {
        if (dateInput.value) {
          closeCorrectionPanel();
          onFieldCorrection('date', dateInput.value);
        }
      });

      inputRow.append(dateInput, apply);
      el.correctionBody.append(chipRow, inputRow);
      dateInput.focus();
      return;
    }

    if (field === 'timePreference') {
      const chipRow = document.createElement('div');
      chipRow.className = 'chip-row';

      ['morning', 'afternoon', 'evening', 'night', 'any'].forEach((slot) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'choice-chip';
        btn.textContent = copy.timeLabels[slot] || slot;
        btn.addEventListener('click', () => {
          closeCorrectionPanel();
          onFieldCorrection('timePreference', slot);
        });
        chipRow.appendChild(btn);
      });

      el.correctionBody.appendChild(chipRow);
      return;
    }

    if (field === 'passengers') {
      const chipRow = document.createElement('div');
      chipRow.className = 'chip-row';

      [1, 2, 3, 4, 5, 6].forEach((count) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'choice-chip';
        btn.textContent = String(count);
        btn.addEventListener('click', () => {
          closeCorrectionPanel();
          onFieldCorrection('passengers', count);
        });
        chipRow.appendChild(btn);
      });

      el.correctionBody.appendChild(chipRow);
    }
  }

  function formatStationDisplay(stationVal, lang) {
    if (!stationVal) return '—';
    if (typeof stationVal === 'object') {
      return (
        stationVal.label?.[lang] ||
        stationVal.name ||
        stationVal.code ||
        '—'
      );
    }
    const known = POPULAR_STATIONS.find(
      (s) => s.code.toUpperCase() === String(stationVal).toUpperCase()
    );
    return known ? known.label[lang] || known.label.en : String(stationVal);
  }

  function renderTrains(trains = [], selectedTrainId = null, lang = currentLang) {
    const copy = getCopy(lang);
    if (!el.resultsSection || !el.trainList) return;

    const list = Array.isArray(trains) ? trains : [];
    el.resultsSection.hidden = false;
    if (el.resultsCount) {
      el.resultsCount.textContent = copy.resultsCount(list.length);
    }

    el.trainList.innerHTML = '';

    if (list.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'train-meta';
      empty.textContent = copy.noTrains;
      el.trainList.appendChild(empty);
      return;
    }

    list.forEach((train, idx) => {
      // Safety guards for optional train properties
      const trainId = train?.id || train?.number || `train-${idx}`;
      const trainNumber = train?.number || train?.trainNumber || '—';
      const trainName =
        (typeof train?.name === 'object'
          ? train.name[lang] || train.name.en
          : train?.name) ||
        train?.trainName ||
        'Express Train';
      const dep = train?.departure || train?.departureTime || '--:--';
      const arr = train?.arrival || train?.arrivalTime || '--:--';
      const duration = train?.duration ? ` • ${train.duration}` : '';
      const classesText = Array.isArray(train?.classes)
        ? train.classes.join(', ')
        : typeof train?.classes === 'string'
        ? train.classes
        : '';
      const fareText = train?.fare ? ` • ₹${train.fare}` : '';
      const isSelected = selectedTrainId != null && String(selectedTrainId) === String(trainId);

      const card = document.createElement('article');
      card.className = `train-card${isSelected ? ' is-selected' : ''}`;
      card.setAttribute('role', 'listitem');

      const top = document.createElement('div');
      top.className = 'train-top';

      const title = document.createElement('h3');
      title.className = 'train-name';
      title.textContent = trainName;

      const badge = document.createElement('span');
      badge.className = 'train-number';
      badge.textContent = `#${trainNumber}`;

      top.append(title, badge);

      const timing = document.createElement('p');
      timing.className = 'train-timing';
      timing.textContent = `${dep} → ${arr}${duration}`;

      const meta = document.createElement('p');
      meta.className = 'train-meta';
      meta.textContent = [classesText, fareText.replace(/^ • /, '')]
        .filter(Boolean)
        .join(' | ');

      const selectBtn = document.createElement('button');
      selectBtn.type = 'button';
      selectBtn.className = `btn btn-block ${isSelected ? 'btn-secondary' : 'btn-primary'}`;
      selectBtn.textContent = isSelected ? copy.selectedTrain : copy.selectTrain;
      selectBtn.addEventListener('click', () => onSelectTrain(train, idx));

      card.append(top, timing);
      if (meta.textContent) card.appendChild(meta);
      card.appendChild(selectBtn);

      el.trainList.appendChild(card);
    });
  }

  function render(state) {
    if (!state) return;
    const lang = state.lang || state.language || currentLang;
    const normalizedLang = shortLang(lang);
    if (normalizedLang !== currentLang) {
      currentLang = normalizedLang;
      applyStaticLocalization(normalizedLang);
    }

    const copy = getCopy(currentLang);
    const journey = state.journey || {};

    const originEl = document.getElementById('val-origin');
    const destEl = document.getElementById('val-destination');
    const dateEl = document.getElementById('val-date');
    const timeEl = document.getElementById('val-timePreference');
    const paxEl = document.getElementById('val-passengers');

    if (originEl) originEl.textContent = formatStationDisplay(journey.origin, currentLang);
    if (destEl) destEl.textContent = formatStationDisplay(journey.destination, currentLang);

    if (dateEl) {
      if (journey.date) {
        try {
          dateEl.textContent = formatSpokenDate(journey.date, getTodayISOInIST(), currentLang) || journey.date;
        } catch (_err) {
          dateEl.textContent = journey.date;
        }
      } else {
        dateEl.textContent = '—';
      }
    }

    if (timeEl) {
      const slot = journey.timePreference || 'any';
      timeEl.textContent = copy.timeLabels[slot] || slot;
    }

    if (paxEl) {
      paxEl.textContent = String(journey.passengers || 1);
    }

    if (el.btnSearchTrains) {
      el.btnSearchTrains.disabled = !(journey.origin && journey.destination && journey.date);
    }

    if (state.promptText) {
      setPrompt(state.promptText);
    }

    const trains = state.trains || state.results || [];
    const selectedTrain = state.selectedTrain || null;
    const selectedTrainId = selectedTrain?.id || selectedTrain?.number || state.selectedTrainId || null;

    if (Array.isArray(trains) && trains.length > 0) {
      renderTrains(trains, selectedTrainId, currentLang);
    } else if (state.phase === 'RESULTS' || state.status === 'RESULTS') {
      renderTrains([], null, currentLang);
    } else if (el.resultsSection) {
      el.resultsSection.hidden = true;
    }

    if (el.handoffPanel) {
      if (selectedTrain && state.status === STATES.SELECTED) {
        el.handoffPanel.hidden = false;
        const tNum = selectedTrain.number || selectedTrain.trainNumber || '';
        const tName =
          (typeof selectedTrain.name === 'object'
            ? selectedTrain.name[currentLang] || selectedTrain.name.en
            : selectedTrain.name) || '';
        const summary = `${formatStationDisplay(journey.origin, currentLang)} → ${formatStationDisplay(
          journey.destination,
          currentLang
        )} | ${journey.date || ''} | #${tNum} ${tName}`.trim();
        lastHandoffSummaryText = summary;
        if (el.handoffSummary) el.handoffSummary.textContent = summary;
      } else {
        el.handoffPanel.hidden = true;
      }
    }
  }

  // Bind DOM listeners once
  el.langButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextLang = btn.dataset.lang;
      if (nextLang) {
        closeCorrectionPanel();
        // Apply visible localization immediately; the app callback synchronizes FSM/speech.
        currentLang = shortLang(nextLang);
        applyStaticLocalization(currentLang);
        onLanguageChange(nextLang);
      }
    });
  });

  if (el.btnMic) el.btnMic.addEventListener('click', () => onMicClick());
  if (el.btnStop) el.btnStop.addEventListener('click', () => onStopClick());
  if (el.btnRepeat) el.btnRepeat.addEventListener('click', () => onRepeatClick());
  if (el.btnReset) {
    el.btnReset.addEventListener('click', () => {
      closeCorrectionPanel();
      onResetClick();
    });
  }

  if (el.fallbackForm) {
    el.fallbackForm.addEventListener('submit', (event) => {
      event.preventDefault();
      const text = el.fallbackInput?.value.trim() || '';
      if (!text) return;
      el.fallbackInput.value = '';
      closeCorrectionPanel();
      onFallbackSubmit(text);
    });
  }

  el.tiles.forEach((tile) => {
    tile.addEventListener('click', () => {
      const field = tile.dataset.field;
      if (!field) return;
      if (activeCorrectionField === field) {
        closeCorrectionPanel();
      } else {
        openCorrectionPanel(field, window.__BOLO_STATE__ || {});
      }
    });
  });

  if (el.btnCloseCorrection) {
    el.btnCloseCorrection.addEventListener('click', () => closeCorrectionPanel());
  }

  if (el.btnSearchTrains) {
    el.btnSearchTrains.addEventListener('click', () => {
      closeCorrectionPanel();
      onSearchClick();
    });
  }

  if (el.btnCopySummary) {
    el.btnCopySummary.addEventListener('click', async () => {
      if (!lastHandoffSummaryText) return;
      try {
        await navigator.clipboard.writeText(lastHandoffSummaryText);
        if (el.copyFeedback) {
          el.copyFeedback.textContent = getCopy(currentLang).copiedDone;
        }
      } catch (_err) {
        if (el.copyFeedback) {
          el.copyFeedback.textContent = lastHandoffSummaryText;
        }
      }
    });
  }

  applyStaticLocalization(currentLang);

  return {
    render,
    setVoiceState,
    showWarning,
    setPrompt,
    setCaption,
    closeCorrectionPanel,
  };
}
