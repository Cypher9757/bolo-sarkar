/** Bolo Sarkar browser entry point. */
import { createInitialState, reduce, STATES } from './stateMachine.js';
import { getTodayISOInIST, parseDateExpression } from './dates.js';
import { parseUtterance } from './parser.js';
import { getMessage } from './i18n.js';
import { createSpeechController } from './speech.js';
import { createUIController } from './ui.js';

let state = createInitialState('hi-IN');
let dispatching = false;
const queue = [];
let lastPromptText = '';
let userStopped = false;

const ui = createUIController({
  onLanguageChange(lang) {
    const locale = ({ hi: 'hi-IN', pa: 'pa-IN', en: 'en-IN' })[lang] || lang;
    userStopped = true;

    // Update application state first so speech API failures cannot block localization.
    dispatch({ type: 'SET_LANG', lang: locale });

    try {
      speech.setLanguage(locale);
      speech.stopAll();
    } catch (error) {
      console.warn('Speech reset failed during language change:', error);
    } finally {
      userStopped = false;
    }

    if (state.status !== STATES.IDLE) {
      dispatch({ type: 'CMD', command: 'REPEAT' });
    }
  },
  onMicClick() {
    userStopped = false;
    if (state.status === STATES.IDLE) dispatch({ type: 'START' });
    else dispatch({ type: 'SPEECH_DONE' });
  },
  onStopClick() {
    userStopped = true;
    speech.stopAll();
    dispatch({ type: 'STOP' });
  },
  onRepeatClick() {
    userStopped = false;
    dispatch({ type: 'CMD', command: 'REPEAT' });
  },
  onResetClick() {
    userStopped = false;
    speech.stopAll();
    ui.setCaption('—');
    dispatch({ type: 'RESET' });
  },
  onFallbackSubmit(text) {
    userStopped = false;
    ui.setCaption(text);
    submitUserAlternatives([text]);
  },
  onFieldCorrection(field, value) {
    userStopped = false;
    const mapped = field === 'origin' ? 'from' : field === 'destination' ? 'to' : field;
    dispatch({ type: 'CORRECT_FIELD', field: mapped, value });
  },
  onSearchClick() {
    userStopped = false;
    dispatch({ type: 'CMD', command: 'YES' });
  },
  onSelectTrain(_train, index) {
    userStopped = false;
    dispatch({ type: 'UTTERANCE', alternatives: [String(index + 1)] });
  }
});

const speech = createSpeechController({
  onStateChange(status) { ui.setVoiceState(status); },
  onInterimResult(text) { ui.setCaption(text); },
  onFinalResult(alternatives) {
    ui.setCaption(alternatives[0] || '');
    submitUserAlternatives(alternatives);
  },
  onRecognitionError(code) {
    dispatch({ type: 'MIC_ERROR', code });
    ui.showWarning(code);
  },
  onSpeechEnd({ completed }) {
    if (completed && !userStopped) dispatch({ type: 'SPEECH_DONE' });
  }
});


function submitUserAlternatives(alternatives) {
  const candidates = Array.isArray(alternatives) ? alternatives : [alternatives];
  // When the assistant is explicitly waiting for a date, resolve date-only
  // answers directly through the FSM's validated field-correction path.
  // This avoids losing a valid date through general intent parsing.
  if (state.status === STATES.COLLECTING && state.pendingField === 'date') {
    const todayISO = getTodayISOInIST();
    for (const candidate of candidates) {
      const text = String(candidate || '').trim();
      if (!text) continue;
      const parsedDate = parseDateExpression(text, todayISO);
      if (parsedDate.ok || parsedDate.reason === 'PAST_DATE') {
        dispatch({ type: 'CORRECT_FIELD', field: 'date', value: text });
        if (parsedDate.ok) {
          const parsedIntent = parseUtterance([text], {
            lang: state.lang,
            state: state.status,
            todayISO,
            pendingField: state.pendingField,
            journey: state.journey
          });
          const timePreference = parsedIntent?.payload?.fields?.timePreference;
          if (timePreference) {
            dispatch({ type: 'CORRECT_FIELD', field: 'timePreference', value: timePreference });
          }
        }
        return;
      }
    }
  }
  dispatch({ type: 'UTTERANCE', alternatives: candidates.map((v) => String(v || '')) });
}

function viewState() {
  const j = state.journey || {};
  return {
    ...state,
    phase: state.status === STATES.PRESENTING ? 'RESULTS' : state.status,
    promptText: state.lastPrompt
      ? getMessage(state.lastPrompt.key, state.lang, state.lastPrompt.params || {})
      : '',
    journey: {
      ...j,
      origin: j.from,
      destination: j.to,
      passengers: 1
    },
    trains: state.results
  };
}

function render() {
  const view = viewState();
  window.__BOLO_STATE__ = view;
  ui.render(view);
}

function executeEffects(effects) {
  for (const effect of effects || []) {
    if (effect.type === 'STOP_LISTEN') speech.stopListening();
    else if (effect.type === 'CANCEL_SPEECH') speech.cancelSpeech();
    else if (effect.type === 'NOTICE') {
      ui.showWarning(null);
    } else if (effect.type === 'SPEAK') {
      if (userStopped) continue;
      const spoken = getMessage(effect.key, state.lang, effect.params || {});
      lastPromptText = spoken;
      speech.speak(spoken, state.lang);
    } else if (effect.type === 'LISTEN') {
      if (!userStopped) speech.startListening(state.lang);
    }
  }
}

function dispatch(event) {
  queue.push(event);
  if (dispatching) return;
  dispatching = true;
  try {
    while (queue.length) {
      const current = queue.shift();
      const result = reduce(state, current, { todayISO: getTodayISOInIST() });
      state = result.state;
      render();
      executeEffects(result.effects);
    }
  } finally {
    dispatching = false;
  }
}

render();
ui.setVoiceState('idle');
if (!speech.capabilities.sttSupported || !speech.capabilities.isSecure) {
  ui.showWarning('unsupported');
}
