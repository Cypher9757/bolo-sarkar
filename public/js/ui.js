/**
 * Browser UI Controller for Bolo Sarkar.
 * Renders FSM state snapshots (`status`, `lang`, `journey.{from,to,date,timePreference}`,
 * `results`, `routeSupported`, `selectedTrain`, `lastPrompt`, `errorCode`) using `i18n.js`.
 */

import {
  DEFAULT_LANG,
  SUPPORTED_LANGS,
  getMessage,
  getStationLabel,
  getArrivalStationLabel,
  getTimePrefLabel,
  formatSpokenDate,
} from './i18n.js';
import { getTodayISOInIST, addDaysISO } from './dates.js';
import { STATES } from './stateMachine.js';

const SUPPORTED_STATION_CODES = ['CHANDIGARH', 'AMBALA', 'PATIALA', 'DELHI'];

const UI_COPY = {
  'hi-IN': {
    docLang: 'hi',
    skipLink: 'मुख्य सामग्री पर जाएं',
    appTitle: 'बोलो सरकार',
    appSubtitle: 'बोलकर ट्रेन खोजें — सरल रेल सहायक',
    disclaimerLabel: 'सूचना:',
    idlePrompt: 'नमस्ते! शुरू करने के लिए नीचे “बोलें” बटन दबाएं।',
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
    fallbackPlaceholder: 'उदाहरण: कल सुबह चंडीगढ़ से दिल्ली',
    fallbackSubmit: 'भेजें',
    journeyHeading: 'यात्रा विवरण',
    tapCorrectHint: 'बदलने के लिए किसी भी बॉक्स पर टैप करें',
    fields: {
      from: 'कहाँ से (From)',
      to: 'कहाँ तक (To)',
      date: 'तारीख (Date)',
      timePreference: 'समय (Time)',
    },
    editLabel: 'बदलें',
    correctionHeading: 'विवरण सुधारें',
    btnSearch: 'ट्रेन खोजें',
    resultsHeading: 'उपलब्ध नमूना ट्रेनें',
    resultsCount: (n) => `${n} नमूना ट्रेनें मिलीं`,
    simulatedTag: 'नमूना डेटा',
    selectTrain: 'यह ट्रेन चुनें',
    confirmTrain: 'चयन पक्का करें ✓',
    cancelTrain: 'बदलें',
    selectedTrain: 'चुनी गई ट्रेन ✓',
    handoffHeading: 'IRCTC पर बुकिंग के लिए आगे बढ़ें',
    handoffNote:
      'यह ऐप टिकट बुक नहीं करता। नीचे दिए बटन से IRCTC की आधिकारिक वेबसाइट खुलेगी — कृपया वहाँ लॉगिन करके टिकट पूरा करें।',
    btnCopy: 'विवरण कॉपी करें',
    copiedDone: 'यात्रा विवरण कॉपी हो गया है।',
    btnIrctc: 'IRCTC खोलें ↗',
    footerText: 'बोलो सरकार — वरिष्ठ नागरिकों के लिए सुलभ रेल खोज सहायक',
    quickDates: {
      today: 'आज',
      tomorrow: 'कल',
    },
    applyBtn: 'लागू करें',
    stationPlaceholder: 'स्टेशन का नाम लिखें (जैसे: चंडीगढ़, अंबाला, पटियाला, दिल्ली)',
    envWarnings: {
      'insecure-context':
        'माइक्रोफ़ोन के लिए सुरक्षित कनेक्शन (HTTPS या localhost) आवश्यक है। कृपया नीचे टाइप या टैप करके उपयोग करें।',
      unsupported:
        'इस ब्राउज़र में वॉइस पहचान उपलब्ध नहीं है। कृपया नीचे टाइप या टैप करके उपयोग करें।',
    },
  },
  'pa-IN': {
    docLang: 'pa',
    skipLink: 'ਮੁੱਖ ਸਮੱਗਰੀ ਤੇ ਜਾਓ',
    appTitle: 'ਬੋਲੋ ਸਰਕਾਰ',
    appSubtitle: 'ਬੋਲ ਕੇ ਰੇਲ ਲੱਭੋ — ਸੌਖਾ ਰੇਲ ਸਹਾਇਕ',
    disclaimerLabel: 'ਸੂਚਨਾ:',
    idlePrompt: 'ਸਤ ਸ੍ਰੀ ਅਕਾਲ! ਸ਼ੁਰੂ ਕਰਨ ਲਈ ਹੇਠਾਂ “ਬੋਲੋ” ਬਟਨ ਦਬਾਓ।',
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
    fallbackPlaceholder: 'ਉਦਾਹਰਨ: ਕੱਲ੍ਹ ਸਵੇਰੇ ਚੰਡੀਗੜ੍ਹ ਤੋਂ ਦਿੱਲੀ',
    fallbackSubmit: 'ਭੇਜੋ',
    journeyHeading: 'ਯਾਤਰਾ ਵੇਰਵਾ',
    tapCorrectHint: 'ਬਦਲਣ ਲਈ ਕਿਸੇ ਵੀ ਬਕਸੇ ਤੇ ਟੈਪ ਕਰੋ',
    fields: {
      from: 'ਕਿੱਥੋਂ (From)',
      to: 'ਕਿੱਥੇ ਤੱਕ (To)',
      date: 'ਤਾਰੀਖ਼ (Date)',
      timePreference: 'ਸਮਾਂ (Time)',
    },
    editLabel: 'ਬਦਲੋ',
    correctionHeading: 'ਵੇਰਵਾ ਸੁਧਾਰੋ',
    btnSearch: 'ਰੇਲ ਲੱਭੋ',
    resultsHeading: 'ਉਪਲਬਧ ਨਮੂਨਾ ਰੇਲਾਂ',
    resultsCount: (n) => `${n} ਨਮੂਨਾ ਰੇਲਾਂ ਮਿਲੀਆਂ`,
    simulatedTag: 'ਨਮੂਨਾ ਡੇਟਾ',
    selectTrain: 'ਇਹ ਰੇਲ ਚੁਣੋ',
    confirmTrain: 'ਚੋਣ ਪੱਕੀ ਕਰੋ ✓',
    cancelTrain: 'ਬਦਲੋ',
    selectedTrain: 'ਚੁਣੀ ਗਈ ਰੇਲ ✓',
    handoffHeading: 'IRCTC ਤੇ ਬੁਕਿੰਗ ਲਈ ਅੱਗੇ ਵਧੋ',
    handoffNote:
      'ਇਹ ਐਪ ਟਿਕਟ ਬੁੱਕ ਨਹੀਂ ਕਰਦਾ। ਹੇਠਾਂ ਦਿੱਤੇ ਬਟਨ ਨਾਲ IRCTC ਦੀ ਅਧਿਕਾਰਤ ਵੈੱਬਸਾਈਟ ਖੁੱਲ੍ਹੇਗੀ — ਕਿਰਪਾ ਕਰਕੇ ਉੱਥੇ ਲੌਗਇਨ ਕਰਕੇ ਟਿਕਟ ਪੂਰੀ ਕਰੋ।',
    btnCopy: 'ਵੇਰਵਾ ਕਾਪੀ ਕਰੋ',
    copiedDone: 'ਯਾਤਰਾ ਵੇਰਵਾ ਕਾਪੀ ਹੋ ਗਿਆ ਹੈ।',
    btnIrctc: 'IRCTC ਖੋਲ੍ਹੋ ↗',
    footerText: 'ਬੋਲੋ ਸਰਕਾਰ — ਬਜ਼ੁਰਗਾਂ ਲਈ ਸੌਖਾ ਰੇਲ ਖੋਜ ਸਹਾਇਕ',
    quickDates: {
      today: 'ਅੱਜ',
      tomorrow: 'ਕੱਲ੍ਹ',
    },
    applyBtn: 'ਲਾਗੂ ਕਰੋ',
    stationPlaceholder: 'ਸਟੇਸ਼ਨ ਦਾ ਨਾਮ ਲਿਖੋ (ਜਿਵੇਂ: ਚੰਡੀਗੜ੍ਹ, ਅੰਬਾਲਾ, ਪਟਿਆਲਾ, ਦਿੱਲੀ)',
    envWarnings: {
      'insecure-context':
        'ਮਾਈਕ੍ਰੋਫ਼ੋਨ ਲਈ ਸੁਰੱਖਿਅਤ ਕਨੈਕਸ਼ਨ (HTTPS ਜਾਂ localhost) ਜ਼ਰੂਰੀ ਹੈ। ਕਿਰਪਾ ਕਰਕੇ ਹੇਠਾਂ ਟਾਈਪ ਜਾਂ ਟੈਪ ਕਰੋ।',
      unsupported:
        'ਇਸ ਬ੍ਰਾਊਜ਼ਰ ਵਿੱਚ ਆਵਾਜ਼ ਪਛਾਣ ਉਪਲਬਧ ਨਹੀਂ ਹੈ। ਕਿਰਪਾ ਕਰਕੇ ਹੇਠਾਂ ਟਾਈਪ ਜਾਂ ਟੈਪ ਕਰੋ।',
    },
  },
  'en-IN': {
    docLang: 'en',
    skipLink: 'Skip to main content',
    appTitle: 'Bolo Sarkar',
    appSubtitle: 'Voice-First Rail Search Assistant',
    disclaimerLabel: 'Notice:',
    idlePrompt: 'Namaste! Press “Speak” below to start or type your trip details.',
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
    fallbackPlaceholder: 'Example: Tomorrow morning Chandigarh to Delhi',
    fallbackSubmit: 'Send',
    journeyHeading: 'Journey Summary',
    tapCorrectHint: 'Tap any box to edit',
    fields: {
      from: 'From (Origin)',
      to: 'To (Destination)',
      date: 'Travel Date',
      timePreference: 'Time Preference',
    },
    editLabel: 'Edit',
    correctionHeading: 'Update Journey Field',
    btnSearch: 'Search Trains',
    resultsHeading: 'Available Sample Trains',
    resultsCount: (n) => `${n} sample train${n === 1 ? '' : 's'} found`,
    simulatedTag: 'Simulated',
    selectTrain: 'Select Train',
    confirmTrain: 'Confirm Selection ✓',
    cancelTrain: 'Change',
    selectedTrain: 'Selected ✓',
    handoffHeading: 'Continue to IRCTC Booking',
    handoffNote:
      'This app does not book tickets. The button below opens the official IRCTC website in a new tab — sign in there to complete your ticket.',
    btnCopy: 'Copy Details',
    copiedDone: 'Journey summary copied to clipboard.',
    btnIrctc: 'Open IRCTC ↗',
    footerText: 'Bolo Sarkar — Accessible Voice Rail Assistant for Older Adults',
    quickDates: {
      today: 'Today',
      tomorrow: 'Tomorrow',
    },
    applyBtn: 'Apply',
    stationPlaceholder: 'Enter station name (e.g., Chandigarh, Ambala, Patiala, Delhi)',
    envWarnings: {
      'insecure-context':
        'Microphone access requires a secure (HTTPS or localhost) connection. Please type or tap below.',
      unsupported:
        'Voice recognition is not supported in this browser. Please type or tap below.',
    },
  },
};

function resolveLang(lang) {
  return SUPPORTED_LANGS.includes(lang) ? lang : DEFAULT_LANG;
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
    onConfirmSelection = () => {},
    onCancelSelection = () => {},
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
    voiceNotice: document.getElementById('voice-notice'),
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
    resultsSimDisclaimer: document.getElementById('results-sim-disclaimer'),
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

  let currentLang = DEFAULT_LANG;
  let activeCorrectionField = null;
  let lastHandoffSummaryText = '';
  let latestState = null;

  function getCopy(lang = currentLang) {
    return UI_COPY[resolveLang(lang)];
  }

  function applyStaticLocalization(lang) {
    const activeLang = resolveLang(lang);
    const copy = getCopy(activeLang);
    document.documentElement.lang = copy.docLang;

    if (el.skipLink) el.skipLink.textContent = copy.skipLink;
    if (el.appTitle) el.appTitle.textContent = copy.appTitle;
    if (el.appSubtitle) el.appSubtitle.textContent = copy.appSubtitle;
    if (el.disclaimerLabel) el.disclaimerLabel.textContent = copy.disclaimerLabel;
    if (el.disclaimerText) {
      el.disclaimerText.textContent = getMessage('SIMULATED_DISCLAIMER', activeLang);
    }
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
    if (el.resultsSimDisclaimer) {
      el.resultsSimDisclaimer.textContent = getMessage('SIMULATED_DISCLAIMER', activeLang);
    }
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
      const isSelected = btn.dataset.lang === activeLang;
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