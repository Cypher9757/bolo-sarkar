/**
 * Canonical dictionaries, station aliases, command lexicons, and text normalization
 * for Hindi (hi-IN), Punjabi (pa-IN), and English (en-IN).
 * Pure, DOM-free ES module.
 */

export const STATION_ALIASES = {
  CHANDIGARH: {
    code: 'CDG',
    canonical: 'CHANDIGARH',
    aliases: [
      'chandigarh',
      'chd',
      'cdg',
      'chandigadh',
      'चंडीगढ़',
      'चंडीगढ',
      'चन्डीगढ़',
      'ਚੰਡੀਗੜ੍ਹ',
      'ਚੰਡੀਗੜ'
    ]
  },
  AMBALA: {
    code: 'UMB',
    canonical: 'AMBALA',
    aliases: [
      'ambala',
      'ambale',
      'ambala cantt',
      'ambala cantonment',
      'ambala city',
      'umb',
      'अंबाला',
      'अंबाले',
      'अम्बाला',
      'अंबाला कैंट',
      'ਅੰਬਾਲਾ',
      'ਅੰਬਾਲੇ',
      'ਅੰਬਾਲਾ ਛਾਉਣੀ',
      'ਅੰਬਾਲਾ ਕੈਂਟ'
    ]
  },
  PATIALA: {
    code: 'PTA',
    canonical: 'PATIALA',
    aliases: [
      'patiala',
      'patiale',
      'pta',
      'पटियाला',
      'ਪਟਿਆਲਾ',
      'ਪਟਿਆਲੇ'
    ]
  },
  DELHI: {
    code: 'DELHI_ALL',
    canonical: 'DELHI',
    aliases: [
      'delhi',
      'new delhi',
      'old delhi',
      'dilli',
      'nai dilli',
      'purani dilli',
      'ndls',
      'dli',
      'दिल्ली',
      'नई दिल्ली',
      'पुरानी दिल्ली',
      'ਦਿੱਲੀ',
      'ਨਵੀਂ ਦਿੱਲੀ',
      'ਪੁਰਾਣੀ ਦਿੱਲੀ'
    ]
  }
};

export const TIME_PREFERENCES = {
  morning: [
    'morning',
    'subah',
    'savere',
    'सुबह',
    'सवेरे',
    'ਸਵੇਰ',
    'ਸਵੇਰੇ'
  ],
  afternoon: [
    'afternoon',
    'dopahar',
    'दोपहर',
    'ਦੁਪਹਿਰ'
  ],
  evening: [
    'evening',
    'shaam',
    'sham',
    'शाम',
    'ਸ਼ਾਮ'
  ],
  night: [
    'night',
    'raat',
    'रात',
    'ਰਾਤ'
  ],
  any: [
    'any time',
    'anytime',
    'kabhi bhi',
    'koi bhi samay',
    'कभी भी',
    'कोई भी समय',
    'ਕਿਸੇ ਵੀ ਵੇਲੇ',
    'ਕਦੇ ਵੀ'
  ]
};

export const COMMAND_PATTERNS = {
  YES: [
    'yes',
    'yeah',
    'yep',
    'ok',
    'okay',
    'confirm',
    'haan',
    'han',
    'hanji',
    'haanji',
    'ji haan',
    'theek hai',
    'sahi hai',
    'bilkul',
    'हां',
    'हाँ',
    'हांजी',
    'हाँ जी',
    'जी हां',
    'ठीक है',
    'सही है',
    'ਹਾਂ',
    'ਹਾਂਜੀ',
    'ਹਾਂ ਜੀ',
    'ਠੀਕ ਹੈ',
    'ਸਹੀ ਹੈ'
  ],
  NO: [
    'no',
    'nope',
    'nah',
    'wrong',
    'change',
    'nahi',
    'nahin',
    'na',
    'galat',
    'badlo',
    'नहीं',
    'नही',
    'ना',
    'गलत',
    'बदलो',
    'ਨਹੀਂ',
    'ਨਾ',
    'ਗਲਤ',
    'ਬਦਲੋ'
  ],
  STOP: [
    'stop',
    'ruko',
    'rukiye',
    'band karo',
    'रुको',
    'रुकिए',
    'बंद करो',
    'ਰੁਕੋ',
    'ਰੁਕ ਜਾਓ',
    'ਬੰਦ ਕਰੋ'
  ],
  REPEAT: [
    'repeat',
    'again',
    'dobara',
    'phir se',
    'fir se',
    'दोबारा',
    'फिर से',
    'ਦੁਬਾਰਾ',
    'ਫਿਰ ਤੋਂ'
  ],
  BACK: [
    'back',
    'go back',
    'previous',
    'peeche',
    'piche',
    'wapas',
    'पीछे',
    'वापस',
    'ਪਿੱਛੇ',
    'ਵਾਪਸ'
  ]
};

export const ORDINALS = {
  1: ['1', 'one', 'first', '1st', 'ek', 'pehla', 'pehli', 'पहला', 'पहली', 'एक', 'ਪਹਿਲਾ', 'ਪਹਿਲੀ', 'ਇੱਕ'],
  2: ['2', 'two', 'second', '2nd', 'do', 'doosra', 'doosri', 'dusra', 'dusri', 'दूसरा', 'दूसरी', 'दो', 'ਦੂਜਾ', 'ਦੂਜੀ', 'ਦੋ'],
  3: ['3', 'three', 'third', '3rd', 'teen', 'teesra', 'teesri', 'tisra', 'तीसरा', 'तीसरी', 'तीन', 'ਤੀਜਾ', 'ਤੀਜੀ', 'ਤਿੰਨ'],
  4: ['4', 'four', 'fourth', '4th', 'chaar', 'chautha', 'chauthi', 'चौथा', 'चौथी', 'चार', 'ਚੌਥਾ', 'ਚੌਥੀ', 'ਚਾਰ'],
  5: ['5', 'five', 'fifth', '5th', 'paanch', 'panchva', 'पांचवां', 'पाँचवाँ', 'पांच', 'ਪੰਜਵਾਂ', 'ਪੰਜ'],
  6: ['6', 'six', 'sixth', '6th', 'chhah', 'chhatha', 'छठा', 'छह', 'ਛੇਵਾਂ', 'ਛੇ']
};

export const TRAIN_NAME_ALIASES = {
  'Shatabdi Express': ['shatabdi express', 'shatabdi', 'शताब्दी एक्सप्रेस', 'शताब्दी', 'ਸ਼ਤਾਬਦੀ ਐਕਸਪ੍ਰੈਸ', 'ਸ਼ਤਾਬਦੀ'],
  'Jan Shatabdi': ['jan shatabdi', 'janshatabdi', 'जन शताब्दी', 'जनशताब्दी', 'ਜਨ ਸ਼ਤਾਬਦੀ'],
  'Intercity Express': ['intercity express', 'intercity', 'इंटरसिटी एक्सप्रेस', 'इंटरसिटी', 'ਇੰਟਰਸਿਟੀ ਐਕਸਪ੍ਰੈਸ', 'ਇੰਟਰਸਿਟੀ'],
  'Express': ['express', 'एक्सप्रेस', 'ਐਕਸਪ੍ਰੈਸ']
};

export const FIELD_KEYWORDS = {
  from: ['from', 'se', 'source', 'origin', 'kahan se', 'से', 'कहाँ से', 'कहां से', 'ਤੋਂ', 'ਕਿੱਥੋਂ'],
  to: ['to', 'tak', 'destination', 'kahan tak', 'जाना', 'तक', 'कहाँ', 'कहां', 'ਨੂੰ', 'ਤੱਕ', 'ਕਿੱਥੇ'],
  date: ['date', 'tareekh', 'tarikh', 'din', 'kab', 'तारीख', 'दिन', 'कब', 'ਤਰੀਕ', 'ਦਿਨ', 'ਕਦੋਂ'],
  timePreference: ['time', 'samay', 'waqt', 'समय', 'वक्त', 'ਸਮਾਂ', 'ਵੇਲਾ']
};

/**
 * Normalizes text while preserving Latin, Devanagari (\u0900-\u097F), and Gurmukhi (\u0A00-\u0A7F).
 * Combining marks (\p{M}: vowel signs, nasalisation, virama, nukta) MUST be kept: dropping them
 * destroys Indic words. NFC is applied first so precomposed and decomposed nukta forms compare equal.
 * @param {string} input
 * @returns {string}
 */
export function normalizeText(input) {
  if (typeof input !== 'string') return '';
  return input
    .normalize('NFC')
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\s/-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}