/**
 * Centralized native-script strings and formatting helpers for Hindi (hi-IN),
 * Punjabi (pa-IN), and English (en-IN).
 * Pure, DOM-free ES module.
 */

export const SUPPORTED_LANGS = ['hi-IN', 'pa-IN', 'en-IN'];
export const DEFAULT_LANG = 'hi-IN';

const STATION_LABELS = {
  CHANDIGARH: {
    'hi-IN': 'चंडीगढ़',
    'pa-IN': 'ਚੰਡੀਗੜ੍ਹ',
    'en-IN': 'Chandigarh'
  },
  AMBALA: {
    'hi-IN': 'अंबाला',
    'pa-IN': 'ਅੰਬਾਲਾ',
    'en-IN': 'Ambala'
  },
  PATIALA: {
    'hi-IN': 'पटियाला',
    'pa-IN': 'ਪਟਿਆਲਾ',
    'en-IN': 'Patiala'
  },
  DELHI: {
    'hi-IN': 'दिल्ली (सभी स्टेशन)',
    'pa-IN': 'ਦਿੱਲੀ (ਸਾਰੇ ਸਟੇਸ਼ਨ)',
    'en-IN': 'Delhi (All Stations)'
  }
};

const ARRIVAL_STATION_LABELS = {
  'New Delhi': {
    'hi-IN': 'नई दिल्ली',
    'pa-IN': 'ਨਵੀਂ ਦਿੱਲੀ',
    'en-IN': 'New Delhi'
  },
  'Old Delhi': {
    'hi-IN': 'पुरानी दिल्ली',
    'pa-IN': 'ਪੁਰਾਣੀ ਦਿੱਲੀ',
    'en-IN': 'Old Delhi'
  }
};

const TIME_PREF_LABELS = {
  any: {
    'hi-IN': 'कोई भी समय',
    'pa-IN': 'ਕਿਸੇ ਵੀ ਵੇਲੇ',
    'en-IN': 'Any time'
  },
  morning: {
    'hi-IN': 'सुबह',
    'pa-IN': 'ਸਵੇਰ',
    'en-IN': 'Morning'
  },
  afternoon: {
    'hi-IN': 'दोपहर',
    'pa-IN': 'ਦੁਪਹਿਰ',
    'en-IN': 'Afternoon'
  },
  evening: {
    'hi-IN': 'शाम',
    'pa-IN': 'ਸ਼ਾਮ',
    'en-IN': 'Evening'
  },
  night: {
    'hi-IN': 'रात',
    'pa-IN': 'ਰਾਤ',
    'en-IN': 'Night'
  }
};

const MONTHS = {
  'hi-IN': ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्तूबर', 'नवंबर', 'दिसंबर'],
  'pa-IN': ['ਜਨਵਰੀ', 'ਫ਼ਰਵਰੀ', 'ਮਾਰਚ', 'ਅਪ੍ਰੈਲ', 'ਮਈ', 'ਜੂਨ', 'ਜੁਲਾਈ', 'ਅਗਸਤ', 'ਸਤੰਬਰ', 'ਅਕਤੂਬਰ', 'ਨਵੰਬਰ', 'ਦਸੰਬਰ'],
  'en-IN': ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
};

const RELATIVE_DATES = {
  today: { 'hi-IN': 'आज', 'pa-IN': 'ਅੱਜ', 'en-IN': 'Today' },
  tomorrow: { 'hi-IN': 'कल', 'pa-IN': 'ਕੱਲ੍ਹ', 'en-IN': 'Tomorrow' }
};

const MESSAGES = {
  WELCOME: {
    'hi-IN': 'नमस्ते! आप कहाँ से कहाँ जाना चाहते हैं?',
    'pa-IN': 'ਸਤ ਸ੍ਰੀ ਅਕਾਲ! ਤੁਸੀਂ ਕਿੱਥੋਂ ਕਿੱਥੇ ਜਾਣਾ ਚਾਹੁੰਦੇ ਹੋ?',
    'en-IN': 'Namaste! Where would you like to travel from and to?'
  },
  ASK_FROM: {
    'hi-IN': 'आप किस स्टेशन से यात्रा शुरू करेंगे?',
    'pa-IN': 'ਤੁਸੀਂ ਕਿਸ ਸਟੇਸ਼ਨ ਤੋਂ ਯਾਤਰਾ ਸ਼ੁਰੂ ਕਰੋਗੇ?',
    'en-IN': 'Which station will you travel from?'
  },
  ASK_TO: {
    'hi-IN': 'आपको किस शहर जाना है?',
    'pa-IN': 'ਤੁਸੀਂ ਕਿਸ ਸ਼ਹਿਰ ਜਾਣਾ ਹੈ?',
    'en-IN': 'Which city do you want to go to?'
  },
  ASK_DATE: {
    'hi-IN': 'आप किस तारीख को यात्रा करना चाहते हैं?',
    'pa-IN': 'ਤੁਸੀਂ ਕਿਸ ਤਰੀਕ ਨੂੰ ਯਾਤਰਾ ਕਰਨਾ ਚਾਹੁੰਦੇ ਹੋ?',
    'en-IN': 'On which date would you like to travel?'
  },
  ASK_WHICH_FIELD: {
    'hi-IN': 'आप क्या बदलना चाहते हैं — कहाँ से, कहाँ तक, या तारीख?',
    'pa-IN': 'ਤੁਸੀਂ ਕੀ ਬਦਲਣਾ ਚਾਹੁੰਦੇ ਹੋ — ਕਿੱਥੋਂ, ਕਿੱਥੇ, ਜਾਂ ਤਰੀਕ?',
    'en-IN': 'What would you like to change — From, To, or Date?'
  },
  ASK_CLARIFY_STATION: {
    'hi-IN': 'मुझे स्टेशन साफ़ समझ नहीं आया। कृपया चंडीगढ़, अंबाला, पटियाला या दिल्ली में से बताएं।',
    'pa-IN': 'ਮੈਨੂੰ ਸਟੇਸ਼ਨ ਸਾਫ਼ ਸਮਝ ਨਹੀਂ ਆਇਆ। ਕਿਰਪਾ ਕਰਕੇ ਚੰਡੀਗੜ੍ਹ, ਅੰਬਾਲਾ, ਪਟਿਆਲਾ ਜਾਂ ਦਿੱਲੀ ਵਿੱਚੋਂ ਦੱਸੋ।',
    'en-IN': 'I could not match that station. Please choose from Chandigarh, Ambala, Patiala, or Delhi.'
  },
  ASK_CLARIFY_TRAIN: {
    'hi-IN': 'कृपया ट्रेन का नंबर बोलें — पहला या दूसरा — या ट्रेन का पूरा नाम बताएं।',
    'pa-IN': 'ਕਿਰਪਾ ਕਰਕੇ ਟ੍ਰੇਨ ਦਾ ਨੰਬਰ ਬੋਲੋ — ਪਹਿਲਾ ਜਾਂ ਦੂਜਾ — ਜਾਂ ਟ੍ਰੇਨ ਦਾ ਪੂਰਾ ਨਾਮ ਦੱਸੋ।',
    'en-IN': 'Please say the train number — first or second — or state the full train name.'
  },
  CONFIRM_JOURNEY: {
    'hi-IN': '{from} से {to}, {date}, समय: {timePreference}। क्या यह सही है? हाँ या नहीं बोलें।',
    'pa-IN': '{from} ਤੋਂ {to}, {date}, ਸਮਾਂ: {timePreference}। ਕੀ ਇਹ ਸਹੀ ਹੈ? ਹਾਂ ਜਾਂ ਨਹੀਂ ਬੋਲੋ।',
    'en-IN': 'From {from} to {to} on {date}, time: {timePreference}. Is this correct? Say Yes or No.'
  },
  RESULTS_HEADER: {
    'hi-IN': 'उपलब्ध नमूना ट्रेनें ({count}): {list}। कौन सी ट्रेन चुननी है — पहला या दूसरा बोलें।',
    'pa-IN': 'ਉਪਲਬਧ ਨਮੂਨਾ ਟ੍ਰੇਨਾਂ ({count}): {list}। ਕਿਹੜੀ ਟ੍ਰੇਨ ਚੁਣਨੀ ਹੈ — ਪਹਿਲਾ ਜਾਂ ਦੂਜਾ ਬੋਲੋ।',
    'en-IN': 'Sample trains found ({count}): {list}. Which train would you like — say first or second.'
  },
  RESULT_ITEM: {
    'hi-IN': '{index}. {name}, {departure} से {arrival}, {arrivalStation} स्टेशन, {travelClass}, ₹{fare}',
    'pa-IN': '{index}. {name}, {departure} ਤੋਂ {arrival}, {arrivalStation} ਸਟੇਸ਼ਨ, {travelClass}, ₹{fare}',
    'en-IN': '{index}. {name}, {departure} to {arrival}, {arrivalStation} station, {travelClass}, ₹{fare}'
  },
  NO_SAMPLE_ROUTE: {
    'hi-IN': 'इस मार्ग के लिए नमूना ट्रेन डेटा उपलब्ध नहीं है। अभी केवल चंडीगढ़, अंबाला या पटियाला से दिल्ली के नमूना मार्ग उपलब्ध हैं।',
    'pa-IN': 'ਇਸ ਰੂਟ ਲਈ ਨਮੂਨਾ ਟ੍ਰੇਨ ਡੇਟਾ ਉਪਲਬਧ ਨਹੀਂ ਹੈ। ਹਾਲੇ ਸਿਰਫ਼ ਚੰਡੀਗੜ੍ਹ, ਅੰਬਾਲਾ ਜਾਂ ਪਟਿਆਲਾ ਤੋਂ ਦਿੱਲੀ ਦੇ ਨਮੂਨਾ ਰੂਟ ਉਪਲਬਧ ਹਨ।',
    'en-IN': 'Sample train data is not available for this route. Currently only Chandigarh, Ambala, or Patiala to Delhi sample routes are supported.'
  },
  NO_TRAINS_IN_TIME_WINDOW: {
    'hi-IN': 'चुने गए समय में कोई नमूना ट्रेन नहीं मिली। आप समय बदलकर फिर देख सकते हैं।',
    'pa-IN': 'ਚੁਣੇ ਗਏ ਸਮੇਂ ਵਿੱਚ ਕੋਈ ਨਮੂਨਾ ਟ੍ਰੇਨ ਨਹੀਂ ਮਿਲੀ। ਤੁਸੀਂ ਸਮਾਂ ਬਦਲ ਕੇ ਦੁਬਾਰਾ ਦੇਖ ਸਕਦੇ ਹੋ।',
    'en-IN': 'No sample trains were found for that time preference. You can change the time preference to see all trains.'
  },
  SIMULATED_DISCLAIMER: {
    'hi-IN': 'यह केवल अभ्यास के लिए नमूना डेटा है, लाइव रेलवे समय या किराया नहीं है।',
    'pa-IN': 'ਇਹ ਸਿਰਫ਼ ਅਭਿਆਸ ਲਈ ਨਮੂਨਾ ਡੇਟਾ ਹੈ, ਲਾਈਵ ਰੇਲਵੇ ਸਮਾਂ ਜਾਂ ਕਿਰਾਇਆ ਨਹੀਂ ਹੈ।',
    'en-IN': 'This is simulated sample data for practice only, not live railway schedules or bookable fares.'
  },
  CONFIRM_SELECTION: {
    'hi-IN': 'आपने {name} ({departure} से {arrival}, {arrivalStation}, ₹{fare}) चुनी है। क्या इसे पक्का करें? हाँ या नहीं बोलें।',
    'pa-IN': 'ਤੁਸੀਂ {name} ({departure} ਤੋਂ {arrival}, {arrivalStation}, ₹{fare}) ਚੁਣੀ ਹੈ। ਕੀ ਇਸਨੂੰ ਪੱਕਾ ਕਰੀਏ? ਹਾਂ ਜਾਂ ਨਹੀਂ ਬੋਲੋ।',
    'en-IN': 'You selected {name} ({departure} to {arrival}, {arrivalStation}, ₹{fare}). Confirm this choice? Say Yes or No.'
  },
  HANDOFF_IRCTC: {
    'hi-IN': 'आपका चयन तैयार है: {name} ({from} से {arrivalStation}, {date})। यह ऐप टिकट बुक नहीं करता — अब आगे की बुकिंग के लिए IRCTC पर जाएं।',
    'pa-IN': 'ਤੁਹਾਡੀ ਚੋਣ ਤਿਆਰ ਹੈ: {name} ({from} ਤੋਂ {arrivalStation}, {date})। ਇਹ ਐਪ ਟਿਕਟ ਬੁੱਕ ਨਹੀਂ ਕਰਦਾ — ਹੁਣ ਅੱਗੇ ਦੀ ਬੁਕਿੰਗ ਲਈ IRCTC ਤੇ ਜਾਓ।',
    'en-IN': 'Your selection is ready: {name} ({from} to {arrivalStation}, {date}). This app does not book tickets — please proceed to IRCTC to complete your booking.'
  },
  PAST_DATE_ERROR: {
    'hi-IN': 'बीती हुई तारीख मान्य नहीं है। कृपया आज या आने वाली तारीख बताएं।',
    'pa-IN': 'ਬੀਤੀ ਹੋਈ ਤਰੀਕ ਮਾਨਯ ਨਹੀਂ ਹੈ। ਕਿਰਪਾ ਕਰਕੇ ਅੱਜ ਜਾਂ ਆਉਣ ਵਾਲੀ ਤਰੀਕ ਦੱਸੋ।',
    'en-IN': 'Past dates are not valid. Please provide today or an upcoming date.'
  },
  INVALID_DATE_ERROR: {
    'hi-IN': 'तारीख समझ नहीं आई। कृपया आज, कल या कोई तारीख बोलें।',
    'pa-IN': 'ਤਰੀਕ ਸਮਝ ਨਹੀਂ ਆਈ। ਕਿਰਪਾ ਕਰਕੇ ਅੱਜ, ਕੱਲ੍ਹ ਜਾਂ ਕੋਈ ਤਰੀਕ ਬੋਲੋ।',
    'en-IN': 'I could not understand the date. Please say today, tomorrow, or a specific date.'
  },
  UNCLEAR_INPUT: {
    'hi-IN': 'क्षमा करें, समझ नहीं आया। कृपया दोबारा बोलें।',
    'pa-IN': 'ਮਾਫ਼ ਕਰਨਾ, ਸਮਝ ਨਹੀਂ ਆਇਆ। ਕਿਰਪਾ ਕਰਕੇ ਦੁਬਾਰਾ ਬੋਲੋ।',
    'en-IN': 'Sorry, I did not catch that. Please say it again.'
  },
  MIC_ERROR_GENERIC: {
    'hi-IN': 'माइक्रोफ़ोन में समस्या आई है। आप नीचे टाइप या टैप भी कर सकते हैं।',
    'pa-IN': 'ਮਾਈਕ੍ਰੋਫ਼ੋਨ ਵਿੱਚ ਸਮੱਸਿਆ ਆਈ ਹੈ। ਤੁਸੀਂ ਹੇਠਾਂ ਟਾਈਪ ਜਾਂ ਟੈਪ ਵੀ ਕਰ ਸਕਦੇ ਹੋ।',
    'en-IN': 'There was a microphone issue. You can also type or tap below.'
  },
  MIC_ERROR_NO_SPEECH: {
    'hi-IN': 'कोई आवाज़ सुनाई नहीं दी। कृपया फिर से बोलें या टाइप करें।',
    'pa-IN': 'ਕੋਈ ਆਵਾਜ਼ ਸੁਣਾਈ ਨਹੀਂ ਦਿੱਤੀ। ਕਿਰਪਾ ਕਰਕੇ ਫਿਰ ਬੋਲੋ ਜਾਂ ਟਾਈਪ ਕਰੋ।',
    'en-IN': 'No speech was detected. Please try speaking again or type below.'
  },
  MIC_ERROR_NOT_ALLOWED: {
    'hi-IN': 'माइक्रोफ़ोन की अनुमति नहीं मिली। कृपया नीचे फॉर्म में टैप या टाइप करें।',
    'pa-IN': 'ਮਾਈਕ੍ਰੋਫ਼ੋਨ ਦੀ ਇਜਾਜ਼ਤ ਨਹੀਂ ਮਿਲੀ। ਕਿਰਪਾ ਕਰਕੇ ਹੇਠਾਂ ਫਾਰਮ ਵਿੱਚ ਟੈਪ ਜਾਂ ਟਾਈਪ ਕਰੋ।',
    'en-IN': 'Microphone permission was denied. Please tap or type in the form below.'
  },
  MIC_ERROR_LANGUAGE_NOT_SUPPORTED: {
    'hi-IN': 'चुनी गई भाषा में आवाज़ पहचान उपलब्ध नहीं है। आप नीचे टाइप या टैप कर सकते हैं।',
    'pa-IN': 'ਚੁਣੀ ਗਈ ਭਾਸ਼ਾ ਵਿੱਚ ਆਵਾਜ਼ ਪਛਾਣ ਉਪਲਬਧ ਨਹੀਂ ਹੈ। ਤੁਸੀਂ ਹੇਠਾਂ ਟਾਈਪ ਜਾਂ ਟੈਪ ਕਰ ਸਕਦੇ ਹੋ।',
    'en-IN': 'Speech recognition is not supported for this language. You can type or tap below.'
  },
  MIC_ERROR_NETWORK: {
    'hi-IN': 'आवाज़ पहचान के लिए नेटवर्क में समस्या है। कृपया दोबारा बोलें या नीचे टाइप करें।',
    'pa-IN': 'ਆਵਾਜ਼ ਪਛਾਣ ਲਈ ਨੈੱਟਵਰਕ ਵਿੱਚ ਸਮੱਸਿਆ ਹੈ। ਕਿਰਪਾ ਕਰਕੇ ਦੁਬਾਰਾ ਬੋਲੋ ਜਾਂ ਹੇਠਾਂ ਟਾਈਪ ਕਰੋ।',
    'en-IN': 'Network error during speech recognition. Please try again or type below.'
  },
  STOPPED_NOTICE: {
    'hi-IN': 'रुक गया है। जारी रखने के लिए माइक दबाएं या विकल्प चुनें।',
    'pa-IN': 'ਰੁਕ ਗਿਆ ਹੈ। ਜਾਰੀ ਰੱਖਣ ਲਈ ਮਾਈਕ ਦਬਾਓ ਜਾਂ ਵਿਕਲਪ ਚੁਣੋ।',
    'en-IN': 'Stopped. Press the mic or tap an option to continue.'
  },
  RESET_NOTICE: {
    'hi-IN': 'फॉर्म साफ़ कर दिया गया है।',
    'pa-IN': 'ਫਾਰਮ ਸਾਫ਼ ਕਰ ਦਿੱਤਾ ਗਿਆ ਹੈ।',
    'en-IN': 'Form has been cleared.'
  }
};

function resolveLang(lang) {
  return SUPPORTED_LANGS.includes(lang) ? lang : DEFAULT_LANG;
}

/**
 * @param {string} key
 * @param {string} [lang]
 * @param {Record<string, string|number>} [params]
 * @returns {string}
 */
export function getMessage(key, lang = DEFAULT_LANG, params = {}) {
  const activeLang = resolveLang(lang);
  const entry = MESSAGES[key];
  if (!entry) return key;
  const template = entry[activeLang] || entry[DEFAULT_LANG] || key;
  return template.replace(/\{(\w+)\}/g, (_, token) =>
    params[token] !== undefined && params[token] !== null ? String(params[token]) : `{${token}}`
  );
}

/**
 * @param {string} canonicalCode
 * @param {string} [lang]
 * @returns {string}
 */
export function getStationLabel(canonicalCode, lang = DEFAULT_LANG) {
  const activeLang = resolveLang(lang);
  const entry = STATION_LABELS[canonicalCode];
  if (!entry) return canonicalCode || '';
  return entry[activeLang] || entry[DEFAULT_LANG];
}

/**
 * @param {string} arrivalStation
 * @param {string} [lang]
 * @returns {string}
 */
export function getArrivalStationLabel(arrivalStation, lang = DEFAULT_LANG) {
  const activeLang = resolveLang(lang);
  const entry = ARRIVAL_STATION_LABELS[arrivalStation];
  if (!entry) return arrivalStation || '';
  return entry[activeLang] || entry[DEFAULT_LANG];
}

/**
 * @param {string} pref
 * @param {string} [lang]
 * @returns {string}
 */
export function getTimePrefLabel(pref, lang = DEFAULT_LANG) {
  const activeLang = resolveLang(lang);
  const entry = TIME_PREF_LABELS[pref] || TIME_PREF_LABELS.any;
  return entry[activeLang] || entry[DEFAULT_LANG];
}

/**
 * Formats an ISO YYYY-MM-DD date into a natural localized phrase.
 * @param {string} isoDate
 * @param {string} todayISO
 * @param {string} [lang]
 * @returns {string}
 */
export function formatSpokenDate(isoDate, todayISO, lang = DEFAULT_LANG) {
  const activeLang = resolveLang(lang);
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return isoDate || '';

  const [y, m, d] = isoDate.split('-').map(Number);
  const monthName = MONTHS[activeLang][m - 1];
  const formatted = `${d} ${monthName} ${y}`;

  if (todayISO && /^\d{4}-\d{2}-\d{2}$/.test(todayISO)) {
    const tMs = Date.UTC(...todayISO.split('-').map((v, i) => (i === 1 ? Number(v) - 1 : Number(v))));
    const dMs = Date.UTC(y, m - 1, d);
    const diffDays = Math.round((dMs - tMs) / 86400000);
    if (diffDays === 0) return `${RELATIVE_DATES.today[activeLang]} (${formatted})`;
    if (diffDays === 1) return `${RELATIVE_DATES.tomorrow[activeLang]} (${formatted})`;
  }

  return formatted;
}
