/**
 * Pure finite state machine reducer for Bolo Sarkar.
 * Zero DOM, browser API, timer, network, or speech side effects.
 * All side effects are returned as declarative effect descriptors.
 */

import {
  DEFAULT_LANG,
  SUPPORTED_LANGS,
  getStationLabel,
  getArrivalStationLabel,
  getTimePrefLabel,
  formatSpokenDate
} from './i18n.js';
import { parseDateExpression, isValidISODate } from './dates.js';
import { searchTrains, matchTrainSelection } from './trains.js';
import { parseUtterance } from './parser.js';
import { STATION_ALIASES, TIME_PREFERENCES, normalizeText } from './lexicon.js';

export const STATES = Object.freeze({
  IDLE: 'IDLE',
  COLLECTING: 'COLLECTING',
  REVIEWING: 'REVIEWING',
  PRESENTING: 'PRESENTING',
  CONFIRMING_SELECTION: 'CONFIRMING_SELECTION',
  SELECTED: 'SELECTED',
  ERROR: 'ERROR'
});

/**
 * Creates a clean initial application state.
 * @param {string} [lang]
 * @returns {object}
 */
export function createInitialState(lang = DEFAULT_LANG) {
  const safeLang = SUPPORTED_LANGS.includes(lang) ? lang : DEFAULT_LANG;
  return {
    status: STATES.IDLE,
    lang: safeLang,
    journey: {
      from: null,
      to: null,
      date: null,
      timePreference: 'any'
    },
    pendingField: null,
    awaitingFieldChoice: false,
    results: [],
    routeSupported: null,
    selectedTrain: null,
    lastPrompt: null,
    errorCode: null
  };
}

function getNextMissingField(journey) {
  if (!journey.from) return 'from';
  if (!journey.to) return 'to';
  if (!journey.date) return 'date';
  return null;
}

function promptKeyForField(field) {
  if (field === 'from') return 'ASK_FROM';
  if (field === 'to') return 'ASK_TO';
  if (field === 'date') return 'ASK_DATE';
  return 'ASK_WHICH_FIELD';
}

function buildReviewPrompt(journey, todayISO, lang) {
  return {
    key: 'CONFIRM_JOURNEY',
    params: {
      from: getStationLabel(journey.from, lang),
      to: getStationLabel(journey.to, lang),
      date: formatSpokenDate(journey.date, todayISO, lang),
      timePreference: getTimePrefLabel(journey.timePreference || 'any', lang)
    }
  };
}

function buildResultsPrompt(trains, lang) {
  const formattedItems = trains
    .map((t, idx) =>
      `${idx + 1}. ${t.name} (${t.departureTime}–${t.arrivalTime}, ${getArrivalStationLabel(t.arrivalStation, lang)}, ${t.travelClass}, ₹${t.fareINR})`
    )
    .join('; ');
  return {
    key: 'RESULTS_HEADER',
    params: {
      count: trains.length,
      list: formattedItems
    }
  };
}

function buildSelectionConfirmPrompt(train, lang) {
  return {
    key: 'CONFIRM_SELECTION',
    params: {
      name: train.name,
      departure: train.departureTime,
      arrival: train.arrivalTime,
      arrivalStation: getArrivalStationLabel(train.arrivalStation, lang),
      fare: train.fareINR
    }
  };
}

function buildHandoffPrompt(train, journey, todayISO, lang) {
  return {
    key: 'HANDOFF_IRCTC',
    params: {
      name: train.name,
      from: getStationLabel(journey.from, lang),
      arrivalStation: getArrivalStationLabel(train.arrivalStation, lang),
      date: formatSpokenDate(journey.date, todayISO, lang)
    }
  };
}

function resolveDirectFieldValue(field, rawValue, todayISO) {
  if (rawValue === null || rawValue === undefined || String(rawValue).trim() === '') {
    return { ok: true, value: field === 'timePreference' ? 'any' : null, cleared: true };
  }
  const str = String(rawValue).trim();

  if (field === 'from' || field === 'to') {
    const upper = str.toUpperCase();
    if (STATION_ALIASES[upper]) {
      return { ok: true, value: upper };
    }
    const norm = normalizeText(str);
    for (const [canonical, spec] of Object.entries(STATION_ALIASES)) {
      if (spec.aliases.some((a) => normalizeText(a) === norm)) {
        return { ok: true, value: canonical };
      }
    }
    return { ok: false, errorKey: 'ASK_CLARIFY_STATION' };
  }

  if (field === 'date') {
    if (isValidISODate(str)) {
      const parsedISO = parseDateExpression(str, todayISO);
      return parsedISO.ok
        ? { ok: true, value: parsedISO.dateISO }
        : { ok: false, errorKey: parsedISO.reason === 'PAST_DATE' ? 'PAST_DATE_ERROR' : 'INVALID_DATE_ERROR' };
    }
    const parsed = parseDateExpression(str, todayISO);
    if (parsed.ok) return { ok: true, value: parsed.dateISO };
    return {
      ok: false,
      errorKey: parsed.reason === 'PAST_DATE' ? 'PAST_DATE_ERROR' : 'INVALID_DATE_ERROR'
    };
  }

  if (field === 'timePreference') {
    if (Object.prototype.hasOwnProperty.call(TIME_PREFERENCES, str)) {
      return { ok: true, value: str };
    }
    const norm = normalizeText(str);
    for (const [pref, aliases] of Object.entries(TIME_PREFERENCES)) {
      if (aliases.some((a) => normalizeText(a) === norm)) {
        return { ok: true, value: pref };
      }
    }
    return { ok: false, errorKey: 'UNCLEAR_INPUT' };
  }

  return { ok: false, errorKey: 'UNCLEAR_INPUT' };
}

function applyJourneyPatch(state, patch, todayISO) {
  const nextJourney = {
    ...state.journey,
    ...patch
  };

  const missing = getNextMissingField(nextJourney);

  if (!missing) {
    const reviewPrompt = buildReviewPrompt(nextJourney, todayISO, state.lang);
    return {
      state: {
        ...state,
        status: STATES.REVIEWING,
        journey: nextJourney,
        pendingField: null,
        awaitingFieldChoice: false,
        results: [],
        routeSupported: null,
        selectedTrain: null,
        lastPrompt: reviewPrompt,
        errorCode: null
      },
      effects: [
        { type: 'STOP_LISTEN' },
        { type: 'SPEAK', key: reviewPrompt.key, params: reviewPrompt.params }
      ]
    };
  }

  const askKey = promptKeyForField(missing);
  const nextPrompt = { key: askKey, params: {} };
  return {
    state: {
      ...state,
      status: STATES.COLLECTING,
      journey: nextJourney,
      pendingField: missing,
      awaitingFieldChoice: false,
      results: [],
      routeSupported: null,
      selectedTrain: null,
      lastPrompt: nextPrompt,
      errorCode: null
    },
    effects: [
      { type: 'SPEAK', key: nextPrompt.key, params: nextPrompt.params }
    ]
  };
}

function executeSearch(state) {
  const { supportedRoute, trains } = searchTrains(state.journey);

  if (!supportedRoute) {
    const prompt = { key: 'NO_SAMPLE_ROUTE', params: {} };
    return {
      state: {
        ...state,
        status: STATES.PRESENTING,
        results: [],
        routeSupported: false,
        selectedTrain: null,
        lastPrompt: prompt,
        errorCode: null
      },
      effects: [
        { type: 'STOP_LISTEN' },
        { type: 'SPEAK', key: prompt.key, params: prompt.params }
      ]
    };
  }

  if (trains.length === 0) {
    const prompt = { key: 'NO_TRAINS_IN_TIME_WINDOW', params: {} };
    return {
      state: {
        ...state,
        status: STATES.PRESENTING,
        results: [],
        routeSupported: true,
        selectedTrain: null,
        lastPrompt: prompt,
        errorCode: null
      },
      effects: [
        { type: 'STOP_LISTEN' },
        { type: 'SPEAK', key: prompt.key, params: prompt.params }
      ]
    };
  }

  const resultsPrompt = buildResultsPrompt(trains, state.lang);
  return {
    state: {
      ...state,
      status: STATES.PRESENTING,
      results: [...trains],
      routeSupported: true,
      selectedTrain: null,
      lastPrompt: resultsPrompt,
      errorCode: null
    },
    effects: [
      { type: 'STOP_LISTEN' },
      { type: 'NOTICE', key: 'SIMULATED_DISCLAIMER' },
      { type: 'SPEAK', key: resultsPrompt.key, params: resultsPrompt.params }
    ]
  };
}

function handleCommand(state, command, index, todayISO) {
  if (command === 'STOP') {
    return {
      state: {
        ...state,
        errorCode: null
      },
      effects: [
        { type: 'STOP_LISTEN' },
        { type: 'CANCEL_SPEECH' },
        { type: 'NOTICE', key: 'STOPPED_NOTICE' }
      ]
    };
  }

  if (command === 'REPEAT') {
    if (!state.lastPrompt) {
      const welcome = { key: 'WELCOME', params: {} };
      return {
        state: { ...state, lastPrompt: welcome },
        effects: [{ type: 'SPEAK', key: welcome.key, params: welcome.params }]
      };
    }
    return {
      state,
      effects: [
        { type: 'SPEAK', key: state.lastPrompt.key, params: state.lastPrompt.params }
      ]
    };
  }

  if (command === 'BACK') {
    if (state.status === STATES.SELECTED || state.status === STATES.CONFIRMING_SELECTION) {
      const resultsPrompt = buildResultsPrompt(state.results, state.lang);
      return {
        state: {
          ...state,
          status: STATES.PRESENTING,
          selectedTrain: null,
          lastPrompt: resultsPrompt,
          errorCode: null
        },
        effects: [
          { type: 'SPEAK', key: resultsPrompt.key, params: resultsPrompt.params }
        ]
      };
    }

    if (state.status === STATES.PRESENTING) {
      const reviewPrompt = buildReviewPrompt(state.journey, todayISO, state.lang);
      return {
        state: {
          ...state,
          status: STATES.REVIEWING,
          selectedTrain: null,
          lastPrompt: reviewPrompt,
          errorCode: null
        },
        effects: [
          { type: 'SPEAK', key: reviewPrompt.key, params: reviewPrompt.params }
        ]
      };
    }

    if (state.status === STATES.REVIEWING) {
      const prompt = { key: 'ASK_DATE', params: {} };
      return {
        state: {
          ...state,
          status: STATES.COLLECTING,
          pendingField: 'date',
          awaitingFieldChoice: false,
          lastPrompt: prompt,
          errorCode: null
        },
        effects: [
          { type: 'SPEAK', key: prompt.key, params: prompt.params }
        ]
      };
    }

    if (state.status === STATES.COLLECTING) {
      const prevField = state.pendingField === 'date' ? 'to' : 'from';
      const prompt = { key: promptKeyForField(prevField), params: {} };
      return {
        state: {
          ...state,
          pendingField: prevField,
          awaitingFieldChoice: false,
          lastPrompt: prompt,
          errorCode: null
        },
        effects: [
          { type: 'SPEAK', key: prompt.key, params: prompt.params }
        ]
      };
    }

    return { state, effects: [] };
  }

  if (command === 'YES') {
    if (state.status === STATES.REVIEWING) {
      return executeSearch(state);
    }
    if (state.status === STATES.CONFIRMING_SELECTION && state.selectedTrain) {
      const handoff = buildHandoffPrompt(state.selectedTrain, state.journey, todayISO, state.lang);
      return {
        state: {
          ...state,
          status: STATES.SELECTED,
          lastPrompt: handoff,
          errorCode: null
        },
        effects: [
          { type: 'STOP_LISTEN' },
          { type: 'SPEAK', key: handoff.key, params: handoff.params }
        ]
      };
    }
    const unclear = { key: 'UNCLEAR_INPUT', params: {} };
    return {
      state: { ...state, lastPrompt: unclear },
      effects: [{ type: 'SPEAK', key: unclear.key, params: unclear.params }]
    };
  }

  if (command === 'NO') {
    if (state.status === STATES.REVIEWING) {
      const prompt = { key: 'ASK_WHICH_FIELD', params: {} };
      return {
        state: {
          ...state,
          awaitingFieldChoice: true,
          lastPrompt: prompt,
          errorCode: null
        },
        effects: [
          { type: 'SPEAK', key: prompt.key, params: prompt.params }
        ]
      };
    }

    if (state.status === STATES.CONFIRMING_SELECTION) {
      const resultsPrompt = buildResultsPrompt(state.results, state.lang);
      return {
        state: {
          ...state,
          status: STATES.PRESENTING,
          selectedTrain: null,
          lastPrompt: resultsPrompt,
          errorCode: null
        },
        effects: [
          { type: 'SPEAK', key: resultsPrompt.key, params: resultsPrompt.params }
        ]
      };
    }

    if (state.status === STATES.PRESENTING) {
      const prompt = { key: 'ASK_WHICH_FIELD', params: {} };
      return {
        state: {
          ...state,
          status: STATES.REVIEWING,
          awaitingFieldChoice: true,
          results: [],
          routeSupported: null,
          selectedTrain: null,
          lastPrompt: prompt,
          errorCode: null
        },
        effects: [
          { type: 'SPEAK', key: prompt.key, params: prompt.params }
        ]
      };
    }

    const unclear = { key: 'UNCLEAR_INPUT', params: {} };
    return {
      state: { ...state, lastPrompt: unclear },
      effects: [{ type: 'SPEAK', key: unclear.key, params: unclear.params }]
    };
  }

  if (command === 'SELECT' && state.status === STATES.PRESENTING) {
    const train = matchTrainSelection(state.results, { index });
    if (!train) {
      const prompt = { key: 'ASK_CLARIFY_TRAIN', params: {} };
      return {
        state: { ...state, lastPrompt: prompt },
        effects: [{ type: 'SPEAK', key: prompt.key, params: prompt.params }]
      };
    }
    const confirmPrompt = buildSelectionConfirmPrompt(train, state.lang);
    return {
      state: {
        ...state,
        status: STATES.CONFIRMING_SELECTION,
        selectedTrain: train,
        lastPrompt: confirmPrompt,
        errorCode: null
      },
      effects: [
        { type: 'SPEAK', key: confirmPrompt.key, params: confirmPrompt.params }
      ]
    };
  }

  return { state, effects: [] };
}

/**
 * Pure finite state machine reducer.
 *
 * @param {object} state
 * @param {object} event
 * @param {{ todayISO: string }} context
 * @returns {{ state: object, effects: Array<object> }}
 */
export function reduce(state, event, context) {
  const todayISO = context?.todayISO;
  if (!event || typeof event.type !== 'string') {
    return { state, effects: [] };
  }

  switch (event.type) {
    case 'SET_LANG': {
      const nextLang = SUPPORTED_LANGS.includes(event.lang) ? event.lang : state.lang;
      return {
        state: { ...state, lang: nextLang },
        effects: []
      };
    }

    case 'RESET': {
      const fresh = createInitialState(state.lang);
      return {
        state: fresh,
        effects: [
          { type: 'STOP_LISTEN' },
          { type: 'CANCEL_SPEECH' },
          { type: 'NOTICE', key: 'RESET_NOTICE' }
        ]
      };
    }

    case 'STOP': {
      return handleCommand(state, 'STOP', undefined, todayISO);
    }

    case 'START': {
      const welcomePrompt = { key: 'WELCOME', params: {} };
      return {
        state: {
          ...state,
          status: STATES.COLLECTING,
          pendingField: getNextMissingField(state.journey) || 'from',
          awaitingFieldChoice: false,
          lastPrompt: welcomePrompt,
          errorCode: null
        },
        effects: [
          { type: 'SPEAK', key: welcomePrompt.key, params: welcomePrompt.params }
        ]
      };
    }

    case 'SPEECH_DONE': {
      const listenableStates = new Set([
        STATES.COLLECTING,
        STATES.REVIEWING,
        STATES.PRESENTING,
        STATES.CONFIRMING_SELECTION
      ]);
      if (listenableStates.has(state.status)) {
        return {
          state,
          effects: [{ type: 'LISTEN' }]
        };
      }
      return { state, effects: [] };
    }

    case 'MIC_ERROR': {
      const code = event.code || 'generic';
      let noticeKey = 'MIC_ERROR_GENERIC';
      if (code === 'not-allowed' || code === 'service-not-allowed') {
        noticeKey = 'MIC_ERROR_NOT_ALLOWED';
      } else if (code === 'no-speech') {
        noticeKey = 'MIC_ERROR_NO_SPEECH';
      } else if (code === 'language-not-supported') {
        noticeKey = 'MIC_ERROR_LANGUAGE_NOT_SUPPORTED';
      } else if (code === 'network') {
        noticeKey = 'MIC_ERROR_NETWORK';
      }

      return {
        state: {
          ...state,
          errorCode: code
        },
        effects: [
          { type: 'STOP_LISTEN' },
          { type: 'NOTICE', key: noticeKey }
        ]
      };
    }

    case 'CMD': {
      return handleCommand(state, event.command, event.index, todayISO);
    }

    case 'CORRECT_FIELD': {
      const allowedFields = new Set(['from', 'to', 'date', 'timePreference']);
      if (!allowedFields.has(event.field)) {
        return { state, effects: [] };
      }

      const resolved = resolveDirectFieldValue(event.field, event.value, todayISO);
      if (!resolved.ok) {
        const errPrompt = { key: resolved.errorKey, params: {} };
        return {
          state: {
            ...state,
            lastPrompt: errPrompt
          },
          effects: [
            { type: 'SPEAK', key: errPrompt.key, params: errPrompt.params }
          ]
        };
      }

      return applyJourneyPatch(state, { [event.field]: resolved.value }, todayISO);
    }

    case 'UTTERANCE': {
      const parsed = parseUtterance(event.alternatives, {
        lang: state.lang,
        state: state.status,
        todayISO,
        pendingField: state.pendingField,
        awaitingFieldChoice: state.awaitingFieldChoice,
        journey: state.journey,
        availableTrains: state.results
      });

      if (parsed.type === 'COMMAND') {
        return handleCommand(state, parsed.payload.command, undefined, todayISO);
      }

      if (parsed.type === 'SELECT_TRAIN' && state.status === STATES.PRESENTING) {
        const confirmPrompt = buildSelectionConfirmPrompt(parsed.payload.train, state.lang);
        return {
          state: {
            ...state,
            status: STATES.CONFIRMING_SELECTION,
            selectedTrain: parsed.payload.train,
            lastPrompt: confirmPrompt,
            errorCode: null
          },
          effects: [
            { type: 'SPEAK', key: confirmPrompt.key, params: confirmPrompt.params }
          ]
        };
      }

      if (parsed.type === 'JOURNEY_UPDATE' || parsed.type === 'CORRECTION') {
        return applyJourneyPatch(state, parsed.payload.fields, todayISO);
      }

      if (parsed.type === 'REQUEST_FIELD_EDIT') {
        const targetField = parsed.payload.field;
        if (targetField === 'timePreference') {
          return applyJourneyPatch(state, { timePreference: 'any' }, todayISO);
        }
        const askKey = promptKeyForField(targetField);
        const prompt = { key: askKey, params: {} };
        return {
          state: {
            ...state,
            status: STATES.COLLECTING,
            pendingField: targetField,
            awaitingFieldChoice: false,
            results: [],
            routeSupported: null,
            selectedTrain: null,
            lastPrompt: prompt,
            errorCode: null
          },
          effects: [
            { type: 'SPEAK', key: prompt.key, params: prompt.params }
          ]
        };
      }

      if (parsed.type === 'DATE_ERROR') {
        const prompt = { key: 'PAST_DATE_ERROR', params: {} };
        return {
          state: { ...state, lastPrompt: prompt },
          effects: [{ type: 'SPEAK', key: prompt.key, params: prompt.params }]
        };
      }

      if (parsed.type === 'AMBIGUOUS') {
        let key = 'UNCLEAR_INPUT';
        if (parsed.payload.reason === 'UNSUPPORTED_OR_AMBIGUOUS_STATION') {
          key = 'ASK_CLARIFY_STATION';
        } else if (parsed.payload.reason === 'AMBIGUOUS_STATION_FIELD') {
          key = 'ASK_WHICH_FIELD';
        } else if (
          parsed.payload.reason === 'AMBIGUOUS_TRAIN_NAME' ||
          parsed.payload.reason === 'OUT_OF_RANGE_ORDINAL'
        ) {
          key = 'ASK_CLARIFY_TRAIN';
        }
        const prompt = { key, params: {} };
        return {
          state: { ...state, lastPrompt: prompt },
          effects: [{ type: 'SPEAK', key: prompt.key, params: prompt.params }]
        };
      }

      const fallback = { key: 'UNCLEAR_INPUT', params: {} };
      return {
        state: { ...state, lastPrompt: fallback },
        effects: [{ type: 'SPEAK', key: fallback.key, params: fallback.params }]
      };
    }

    default:
      return { state, effects: [] };
  }
}
