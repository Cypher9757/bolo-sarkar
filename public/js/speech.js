/**
 * Browser Speech Controller (STT + TTS) for Bolo Sarkar.
 * Standardized on BCP-47 language codes ('hi-IN', 'pa-IN', 'en-IN').
 * Decouples TTS voice fallback from STT errors, handles async voice loading,
 * guards against stale utterance callbacks, and isolates browser speech APIs.
 */

const SHORT_TO_BCP47 = {
  hi: 'hi-IN',
  pa: 'pa-IN',
  en: 'en-IN',
};

const TTS_FALLBACK_ORDER = {
  'pa-IN': ['pa-IN', 'hi-IN', 'en-IN'],
  'hi-IN': ['hi-IN', 'en-IN'],
  'en-IN': ['en-IN', 'en-GB', 'en-US'],
};

function normalizeLangTag(lang) {
  if (!lang) return 'hi-IN';
  if (SHORT_TO_BCP47[lang]) return SHORT_TO_BCP47[lang];
  return lang;
}

export function createSpeechController(callbacks = {}) {
  const {
    onStateChange = () => {},
    onInterimResult = () => {},
    onFinalResult = () => {},
    onRecognitionError = () => {},
    onSpeechStart = () => {},
    onSpeechEnd = () => {},
  } = callbacks;

  const SpeechRecognitionCtor =
    typeof window !== 'undefined'
      ? window.SpeechRecognition || window.webkitSpeechRecognition || null
      : null;

  const synthesis =
    typeof window !== 'undefined' && 'speechSynthesis' in window
      ? window.speechSynthesis
      : null;

  const isSecure =
    typeof window !== 'undefined' ? Boolean(window.isSecureContext) : false;

  let recognition = null;
  let isListening = false;
  let isSpeaking = false;
  let activeLang = 'hi-IN';
  let cachedVoices = [];
  let utteranceToken = 0;
  let safetyTimer = null;
  let intentionalAbort = false;

  function refreshVoices() {
    if (!synthesis) return [];
    const list = synthesis.getVoices();
    if (Array.isArray(list) && list.length > 0) {
      cachedVoices = list;
    }
    return cachedVoices;
  }

  if (synthesis) {
    refreshVoices();
    if (typeof synthesis.addEventListener === 'function') {
      synthesis.addEventListener('voiceschanged', refreshVoices);
    } else {
      synthesis.onvoiceschanged = refreshVoices;
    }
  }

  function waitForVoices(timeoutMs = 350) {
    if (!synthesis) return Promise.resolve([]);
    const existing = refreshVoices();
    if (existing.length > 0) return Promise.resolve(existing);

    return new Promise((resolve) => {
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        resolve(refreshVoices());
      };
      const timer = setTimeout(done, timeoutMs);
      const handler = () => {
        clearTimeout(timer);
        if (typeof synthesis.removeEventListener === 'function') {
          synthesis.removeEventListener('voiceschanged', handler);
        }
        done();
      };
      if (typeof synthesis.addEventListener === 'function') {
        synthesis.addEventListener('voiceschanged', handler);
      }
    });
  }

  function selectVoiceForLang(lang, voices) {
    if (!Array.isArray(voices) || voices.length === 0) return null;
    const normalized = normalizeLangTag(lang);
    const candidates = TTS_FALLBACK_ORDER[normalized] || ['hi-IN', 'en-IN'];

    for (const tag of candidates) {
      const lowerTag = tag.toLowerCase();
      const exact = voices.find((v) => v.lang && v.lang.toLowerCase() === lowerTag);
      if (exact) return exact;
      const prefix = lowerTag.split('-')[0];
      const partial = voices.find(
        (v) => v.lang && v.lang.toLowerCase().startsWith(prefix + '-')
      );
      if (partial) return partial;
    }
    return voices.find((v) => v.default) || voices[0] || null;
  }

  function emitState() {
    if (isSpeaking) {
      onStateChange('speaking');
    } else if (isListening) {
      onStateChange('listening');
    } else {
      onStateChange('idle');
    }
  }

  function clearSafetyTimer() {
    if (safetyTimer !== null) {
      clearTimeout(safetyTimer);
      safetyTimer = null;
    }
  }

  function cancelSpeech() {
    utteranceToken += 1;
    clearSafetyTimer();
    const wasSpeaking = isSpeaking;
    isSpeaking = false;
    if (synthesis) {
      try {
        synthesis.cancel();
      } catch (_err) {
        // Ignore browser cancel quirks
      }
    }
    if (wasSpeaking) {
      emitState();
    }
  }

  function stopListening() {
    intentionalAbort = true;
    const wasListening = isListening;
    isListening = false;
    if (recognition) {
      try {
        recognition.abort();
      } catch (_err) {
        try {
          recognition.stop();
        } catch (_err2) {
          // Ignore stop errors when already stopped
        }
      }
      recognition = null;
    }
    if (wasListening) {
      emitState();
    }
  }

  function stopAll() {
    cancelSpeech();
    stopListening();
    onStateChange('idle');
  }

  async function speak(text, lang = activeLang) {
    activeLang = normalizeLangTag(lang || activeLang);
    const cleanText = String(text || '').trim();
    if (!cleanText) {
      onSpeechEnd({ completed: true, reason: 'empty' });
      return;
    }

    stopListening();
    cancelSpeech();

    const token = ++utteranceToken;

    if (!synthesis || typeof window.SpeechSynthesisUtterance === 'undefined') {
      isSpeaking = false;
      emitState();
      onSpeechEnd({ completed: true, reason: 'unsupported' });
      return;
    }

    const voices = await waitForVoices(350);
    if (token !== utteranceToken) return;

    const utterance = new window.SpeechSynthesisUtterance(cleanText);
    const chosenVoice = selectVoiceForLang(activeLang, voices);

    if (chosenVoice) {
      utterance.voice = chosenVoice;
      utterance.lang = chosenVoice.lang;
    } else {
      utterance.lang = activeLang;
    }

    utterance.rate = 0.94;
    utterance.pitch = 1.0;

    let finished = false;
    const finishUtterance = (reason) => {
      if (finished || token !== utteranceToken) return;
      finished = true;
      clearSafetyTimer();
      isSpeaking = false;
      emitState();
      onSpeechEnd({ completed: reason === 'end', reason });
    };

    utterance.onstart = () => {
      if (token !== utteranceToken) return;
      isSpeaking = true;
      emitState();
      onSpeechStart();
    };

    utterance.onend = () => finishUtterance('end');
    utterance.onerror = () => finishUtterance('tts-fallback');

    isSpeaking = true;
    emitState();

    const estimatedMs = Math.min(20000, Math.max(3500, cleanText.length * 110));
    safetyTimer = setTimeout(() => finishUtterance('timeout'), estimatedMs);

    try {
      synthesis.speak(utterance);
    } catch (_err) {
      finishUtterance('speak-exception');
    }
  }

  function startListening(lang = activeLang) {
    activeLang = normalizeLangTag(lang || activeLang);

    if (!isSecure) {
      onStateChange('error');
      onRecognitionError('insecure-context');
      return false;
    }

    if (!SpeechRecognitionCtor) {
      onStateChange('error');
      onRecognitionError('unsupported');
      return false;
    }

    cancelSpeech();
    stopListening();

    intentionalAbort = false;
    const rec = new SpeechRecognitionCtor();
    recognition = rec;

    rec.lang = activeLang;
    rec.continuous = false;
    rec.interimResults = true;
    rec.maxAlternatives = 3;

    rec.onstart = () => {
      if (recognition !== rec) return;
      isListening = true;
      emitState();
    };

    rec.onresult = (event) => {
      if (recognition !== rec) return;
      let interimTranscript = '';
      const finalAlternatives = [];

      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        if (result.isFinal) {
          for (let j = 0; j < result.length; j += 1) {
            const altText = String(result[j].transcript || '').trim();
            if (altText && !finalAlternatives.includes(altText)) {
              finalAlternatives.push(altText);
            }
          }
        } else {
          interimTranscript += result[0]?.transcript || '';
        }
      }

      if (interimTranscript.trim()) {
        onInterimResult(interimTranscript.trim());
      }

      if (finalAlternatives.length > 0) {
        isListening = false;
        recognition = null;
        emitState();
        onFinalResult(finalAlternatives);
      }
    };

    rec.onerror = (event) => {
      if (recognition !== rec) return;
      const code = event?.error || 'unknown';
      isListening = false;
      recognition = null;

      if (intentionalAbort || code === 'aborted') {
        emitState();
        return;
      }

      if (code === 'no-speech') {
        emitState();
        onRecognitionError('no-speech');
        return;
      }

      onStateChange('error');
      onRecognitionError(code);
    };

    rec.onend = () => {
      if (recognition === rec) {
        isListening = false;
        recognition = null;
        emitState();
      }
    };

    try {
      rec.start();
      return true;
    } catch (_err) {
      isListening = false;
      recognition = null;
      onStateChange('error');
      onRecognitionError('start-failed');
      return false;
    }
  }

  return {
    get capabilities() {
      return {
        isSecure,
        sttSupported: Boolean(SpeechRecognitionCtor),
        ttsSupported: Boolean(synthesis),
      };
    },
    setLanguage(lang) {
      if (lang) activeLang = normalizeLangTag(lang);
    },
    speak,
    startListening,
    stopListening,
    cancelSpeech,
    stopAll,
  };
}