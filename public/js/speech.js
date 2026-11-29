/**
 * Browser Speech Controller (STT + TTS) for Bolo Sarkar.
 * Decouples TTS voice fallback from STT errors, handles async voice loading,
 * guards against stale utterance callbacks, and isolates browser speech APIs.
 */

const LANG_TO_BCP47 = {
  hi: 'hi-IN',
  pa: 'pa-IN',
  en: 'en-IN',
};

const TTS_FALLBACK_ORDER = {
  pa: ['pa-IN', 'hi-IN', 'en-IN'],
  hi: ['hi-IN', 'en-IN'],
  en: ['en-IN', 'en-GB', 'en-US'],
};

function normalizeLanguage(lang) {
  const value = String(lang || 'hi-IN').toLowerCase();
  if (value.startsWith('pa')) return 'pa';
  if (value.startsWith('en')) return 'en';
  return 'hi';
}

function localeForLanguage(lang) {
  const short = normalizeLanguage(lang);
  return LANG_TO_BCP47[short];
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
  let activeLang = 'hi';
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
    const candidates = TTS_FALLBACK_ORDER[normalizeLanguage(lang)] || TTS_FALLBACK_ORDER.hi;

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
    activeLang = lang || activeLang;
    const cleanText = String(text || '').trim();
    if (!cleanText) {
      onSpeechEnd({ completed: true, reason: 'empty' });
      return;
    }

    // Ensure microphone is not capturing TTS audio
    stopListening();
    cancelSpeech();

    const token = ++utteranceToken;

    if (!synthesis || typeof window.SpeechSynthesisUtterance === 'undefined') {
      // Graceful silent completion when TTS API is unavailable
      isSpeaking = false;
      emitState();
      onSpeechEnd({ completed: true, reason: 'unsupported' });
      return;
    }

    const voices = await waitForVoices(350);
    if (token !== utteranceToken) return;

    const utterance = new window.SpeechSynthesisUtterance(cleanText);
    const chosenVoice = selectVoiceForLang(activeLang, voices);

    // Decoupled TTS voice fallback: never throws or triggers STT error
    if (chosenVoice) {
      utterance.voice = chosenVoice;
      utterance.lang = chosenVoice.lang;
    } else {
      utterance.lang = localeForLanguage(activeLang) || 'hi-IN';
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

    // Watchdog timer in case mobile WebView/Chrome fails to fire onend
    const estimatedMs = Math.min(20000, Math.max(3500, cleanText.length * 110));
    safetyTimer = setTimeout(() => finishUtterance('timeout'), estimatedMs);

    try {
      synthesis.speak(utterance);
    } catch (_err) {
      finishUtterance('speak-exception');
    }
  }

  function startListening(lang = activeLang) {
    activeLang = lang || activeLang;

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

    // Stop any active TTS or previous recognition instance cleanly
    cancelSpeech();
    stopListening();

    intentionalAbort = false;
    const rec = new SpeechRecognitionCtor();
    recognition = rec;

    rec.lang = localeForLanguage(activeLang) || 'hi-IN';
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

      // Ignore intentional abort/stop events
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
      if (lang) activeLang = lang;
    },
    speak,
    startListening,
    stopListening,
    cancelSpeech,
    stopAll,
  };
}
