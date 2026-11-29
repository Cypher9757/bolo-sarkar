/**
 * Stateless multilingual N-best speech utterance parser for Bolo Sarkar.
 * Supports Hindi (Devanagari), Punjabi (Gurmukhi), English, and Romanized/code-mixed speech.
 * Pure, DOM-free ES module.
 *
 * DESIGN DECISION (context.lang): parsing is deliberately LANGUAGE-INDEPENDENT.
 * All lexicons are matched in all languages at once. Reasons: speech recognition may fall back
 * to a different language than the UI language (e.g. Punjabi -> Hindi), users code-mix, and
 * recognisers return Latin script for Hindi/Punjabi. `context.lang` is accepted and ignored.
 *
 * DESIGN DECISION (unsupported places): a place the user explicitly names is NEVER dropped.
 * Places outside the supported set are returned as free-text values (upper-cased token, e.g.
 * 'LUDHIANA') so the journey is read back honestly and search reports "no sample route".
 * Three or more places in one utterance (e.g. via-routes) are AMBIGUOUS, never guessed.
 */

import {
  STATION_ALIASES,
  TIME_PREFERENCES,
  COMMAND_PATTERNS,
  ORDINALS,
  FIELD_KEYWORDS,
  TRAIN_NAME_ALIASES,
  normalizeText
} from './lexicon.js';
import { parseDateExpression } from './dates.js';
import { matchTrainSelection } from './trains.js';

const FROM_POSTPOSITIONS = new Set(['se', 'ton', 'toh', 'से', 'ਤੋਂ']);
const TO_POSTPOSITIONS = new Set([
  'tak', 'nu', 'ko', 'jana', 'jaana', 'jaane',
  'तक', 'नू', 'को', 'जाना', 'जाने',
  'ਨੂੰ', 'ਤੱਕ', 'ਜਾਣਾ', 'ਜਾਣ'
]);
const PLACE_TRIGGER_AFTER = new Set(['se', 'ton', 'toh', 'से', 'ਤੋਂ', 'tak', 'तक', 'ਤੱਕ', 'nu', 'ko', 'को', 'ਨੂੰ']);
const FROM_PREPOSITIONS = new Set(['from']);
const TO_PREPOSITIONS = new Set(['to']);

const WEAK_CUE_WORDS = new Set(['to', 'se', 'tak', 'से', 'तक', 'ਤੋਂ', 'ਨੂੰ', 'ਤੱਕ', 'जाना']);

const UNSUPPORTED_CITY_TOKENS = new Set([
  'ludhiana', 'लुधियाना', 'ਲੁਧਿਆਣਾ',
  'amritsar', 'अमृतसर', 'ਅੰਮ੍ਰਿਤਸਰ',
  'jalandhar', 'जालंधर', 'ਜਲੰਧਰ',
  'jaipur', 'जयपुर', 'ਜੈਪੁਰ',
  'mumbai', 'मुंबई', 'ਮੁੰਬਈ',
  'shimla', 'शिमला', 'ਸ਼ਿਮਲਾ',
  'panipat', 'पानीपत', 'ਪਾਣੀਪਤ',
  'karnal', 'करनाल', 'ਕਰਨਾਲ',
  'bathinda', 'बठिंडा', 'ਬਠਿੰਡਾ',
  'mohali', 'मोहाली', 'ਮੋਹਾਲੀ',
  'rajpura', 'राजपुरा', 'ਰਾਜਪੁਰਾ',
  'kurukshetra', 'कुरुक्षेत्र', 'ਕੁਰੂਕਸ਼ੇਤਰ',
  'rohtak', 'रोहतक', 'ਰੋਹਤਕ',
  'jammu', 'जम्मू', 'ਜੰਮੂ'
]);

const ACTION_VERBS_NOISE = new Set([
  'kar', 'do', 'karo', 'kardo', 'karna', 'chahiye', 'jana', 'hai', 'hain',
  'mujhe', 'mainu', 'menu', 'change', 'set', 'make', 'it', 'please', 'train',
  'dikhao', 'dikha', 'batao', 'search', 'find', 'book', 'select', 'choose',
  'कर', 'दो', 'करो', 'जाना', 'है', 'मुझे', 'ट्रेन', 'दिखाओ', 'बताओ', 'चुनो',
  'ਕਰ', 'ਦੋ', 'ਕਰੋ', 'ਜਾਣਾ', 'ਹੈ', 'ਮੈਨੂੰ', 'ਟ੍ਰੇਨ', 'ਦਿਖਾਓ', 'ਦੱਸੋ', 'ਚੁਣੋ'
]);

const COMMAND_FILLER = new Set(['ji', 'जी', 'ਜੀ', 'please', 'plz', 'hai', 'hain', 'है', 'ਹੈ']);

const SELECTION_FILLER = new Set([
  'number', 'no', 'nambar', 'नंबर', 'ਨੰਬਰ', 'wali', 'wala', 'vali', 'वाली', 'वाला', 'ਵਾਲੀ', 'ਵਾਲਾ',
  'train', 'ट्रेन', 'ਟ੍ਰੇਨ', 'select', 'choose', 'chuno', 'chunna', 'चुनो', 'ਚੁਣੋ', 'book',
  'chahiye', 'chahidi', 'chahida', 'चाहिए', 'ਚਾਹੀਦੀ', 'ਚਾਹੀਦਾ', 'ji', 'जी', 'ਜੀ', 'please',
  'ko', 'ki', 'ke', 'की', 'को', 'ਨੂੰ', 'hai', 'है', 'ਹੈ', 'mujhe', 'मुझे', 'ਮੈਨੂੰ', 'mainu', 'menu',
  'the', 'i', 'want', 'take', 'pick', 'kar', 'karo', 'kardo', 'कर', 'करो', 'ਕਰ', 'ਕਰੋ', 'dikhao'
]);
const HOMOGRAPH_ORDINALS = new Set(['do', 'दो', 'ਦੋ']);
const DOING_VERBS = new Set(['kar', 'karo', 'kardo', 'कर', 'करो', 'ਕਰ', 'ਕਰੋ', 'de', 'दे']);

const EXTRA_NON_PLACE_WORDS = [
  'main', 'mai', 'hum', 'aap', 'is', 'us', 'isse', 'usse', 'kahan', 'kaha', 'kidhar', 'ke', 'ki',
  'ka', 'का', 'के', 'की', 'liye', 'लिए', 'ਲਈ', 'di', 'da', 'de', 'ਦੀ', 'ਦਾ', 'ਦੇ', 'the', 'and', 'or',
  'tomorrow', 'today', 'aaj', 'kal'
];

function splitWords(normalized) {
  return normalized ? normalized.split(' ') : [];
}

function extractTranscripts(alternatives) {
  if (!Array.isArray(alternatives)) return [];
  const seen = new Set();
  const list = [];
  for (const alt of alternatives) {
    const raw =
      typeof alt === 'string'
        ? alt
        : alt && typeof alt.transcript === 'string'
          ? alt.transcript
          : '';
    const trimmed = raw.trim();
    if (trimmed && !seen.has(trimmed)) {
      seen.add(trimmed);
      list.push(trimmed);
    }
  }
  return list;
}

function buildEntries(aliasMap) {
  const entries = [];
  for (const [canonical, spec] of Object.entries(aliasMap)) {
    const list = Array.isArray(spec) ? spec : spec.aliases;
    for (const alias of list) {
      const norm = normalizeText(alias);
      if (norm) entries.push({ canonical, norm, words: splitWords(norm) });
    }
  }
  entries.sort((a, b) => b.words.length - a.words.length || b.norm.length - a.norm.length);
  return entries;
}

const STATION_ENTRIES = buildEntries(STATION_ALIASES);
const TIME_ENTRIES = buildEntries(TIME_PREFERENCES);
const COMMAND_ENTRIES = buildEntries(COMMAND_PATTERNS);

function matchesAt(words, i, entryWords) {
  if (i + entryWords.length > words.length) return false;
  for (let k = 0; k < entryWords.length; k++) {
    if (words[i + k] !== entryWords[k]) return false;
  }
  return true;
}

const NON_PLACE_WORDS = (() => {
  const set = new Set();
  const add = (w) => normalizeText(w).split(' ').forEach((t) => t && set.add(t));
  ACTION_VERBS_NOISE.forEach(add);
  COMMAND_FILLER.forEach(add);
  SELECTION_FILLER.forEach(add);
  EXTRA_NON_PLACE_WORDS.forEach(add);
  for (const e of COMMAND_ENTRIES) e.words.forEach((w) => set.add(w));
  for (const e of TIME_ENTRIES) e.words.forEach((w) => set.add(w));
  for (const list of Object.values(ORDINALS)) list.forEach(add);
  for (const list of Object.values(FIELD_KEYWORDS)) list.forEach(add);
  for (const list of Object.values(TRAIN_NAME_ALIASES)) list.forEach(add);
  return set;
})();

const UNRESOLVABLE_PLACE_WORDS = new Set([
  'yahan', 'yaha', 'wahan', 'vahan', 'here', 'there', 'ghar', 'home',
  'यहाँ', 'यहां', 'वहाँ', 'वहां', 'घर', 'ਇੱਥੇ', 'ਏਥੇ', 'ਉੱਥੇ', 'ਘਰ'
]);

const DATE_PROBE_TODAY = '2000-01-01';

function isDateWord(word) {
  if (/\d/.test(word)) return true;
  const direct = parseDateExpression(word, DATE_PROBE_TODAY);
  if (direct.ok || direct.reason === 'PAST_DATE') return true;
  const month = parseDateExpression(`15 ${word}`, DATE_PROBE_TODAY);
  return month.ok || month.reason === 'PAST_DATE';
}

function isPlaceCandidate(word) {
  if (UNRESOLVABLE_PLACE_WORDS.has(word)) return true;
  if ([...word].length < 3) return false;
  if (NON_PLACE_WORDS.has(word)) return false;
  if (isDateWord(word)) return false;
  return true;
}

function findPlaces(words) {
  const used = new Array(words.length).fill(false);
  const places = [];

  for (const entry of STATION_ENTRIES) {
    for (let i = 0; i + entry.words.length <= words.length; i++) {
      if (!matchesAt(words, i, entry.words)) continue;
      let free = true;
      for (let k = 0; k < entry.words.length; k++) if (used[i + k]) free = false;
      if (!free) continue;
      for (let k = 0; k < entry.words.length; k++) used[i + k] = true;
      places.push({ kind: 'known', canonical: entry.canonical, start: i, end: i + entry.words.length });
    }
  }

  for (let i = 0; i < words.length; i++) {
    if (!used[i] && UNSUPPORTED_CITY_TOKENS.has(words[i])) {
      used[i] = true;
      places.push({ kind: 'unknown', value: words[i].toUpperCase(), start: i, end: i + 1 });
    }
  }

  for (let i = 0; i < words.length; i++) {
    if (used[i]) continue;
    const afterTrigger = i + 1 < words.length && PLACE_TRIGGER_AFTER.has(words[i + 1]);
    const afterFrom = i > 0 && FROM_PREPOSITIONS.has(words[i - 1]);
    if ((afterTrigger || afterFrom) && isPlaceCandidate(words[i])) {
      used[i] = true;
      places.push({ kind: 'unknown', value: words[i].toUpperCase(), word: words[i], start: i, end: i + 1 });
    }
  }

  places.sort((a, b) => a.start - b.start);

  for (const p of places) {
    const next = p.end < words.length ? words[p.end] : '';
    const prev = p.start > 0 ? words[p.start - 1] : '';
    if (FROM_POSTPOSITIONS.has(next) || FROM_PREPOSITIONS.has(prev)) p.role = 'from';
    else if (TO_POSTPOSITIONS.has(next) || TO_PREPOSITIONS.has(prev)) p.role = 'to';
    else p.role = null;
  }

  const deduped = [];
  for (const p of places) {
    const prev = deduped[deduped.length - 1];
    if (prev && prev.kind === 'known' && p.kind === 'known' && prev.canonical === p.canonical && p.start <= prev.end) {
      prev.end = Math.max(prev.end, p.end);
      prev.role = prev.role || p.role;
      continue;
    }
    deduped.push(p);
  }
  return deduped;
}

function placeValue(p) {
  return p.kind === 'known' ? p.canonical : p.value;
}

function resolvePlaces(places, context) {
  const pendingField = context?.pendingField || null;
  const journey = context?.journey || {};
  const isCorrection = Boolean(context?.isCorrection);

  if (places.length === 0) return {};

  const unresolvable = places.find((p) => p.kind === 'unknown' && UNRESOLVABLE_PLACE_WORDS.has(p.word));
  if (unresolvable) return { ambiguousStation: unresolvable.word };

  if (places.length >= 3) {
    return { ambiguousStation: places.map(placeValue).join(' '), reason: 'TOO_MANY_PLACES' };
  }

  if (places.length === 2) {
    let from = null;
    let to = null;
    for (const p of places) {
      if (p.role === 'from' && !from) from = p;
      if (p.role === 'to' && !to) to = p;
    }
    if (!from && !to) {
      from = places[0];
      to = places[1];
    } else if (from && !to) {
      to = places.find((p) => p !== from);
    } else if (!from && to) {
      from = places.find((p) => p !== to);
    }
    if (placeValue(from) === placeValue(to)) {
      return { ambiguousStation: placeValue(from) };
    }
    return { from: placeValue(from), to: placeValue(to) };
  }

  const single = places[0];
  const value = placeValue(single);
  if (single.role === 'from') return { from: value };
  if (single.role === 'to') return { to: value };
  if (pendingField === 'from' || pendingField === 'to') return { [pendingField]: value };
  if (single.kind === 'unknown') return { ambiguousStation: value };

  if (isCorrection) {
    if (value === 'DELHI' && journey.to !== 'DELHI') return { to: 'DELHI' };
    if (value !== 'DELHI' && journey.to === 'DELHI' && journey.from !== value) return { from: value };
    return { ambiguousFieldForStation: value };
  }

  if (!journey.from && value !== 'DELHI') return { from: value };
  if (!journey.to && value === 'DELHI') return { to: 'DELHI' };
  if (journey.from && !journey.to && value !== journey.from) return { to: value };
  return { ambiguousFieldForStation: value };
}

function extractTimePreferences(words) {
  const used = new Set();
  const prefs = new Set();
  for (const entry of TIME_ENTRIES) {
    for (let i = 0; i + entry.words.length <= words.length; i++) {
      if (!matchesAt(words, i, entry.words)) continue;
      let free = true;
      for (let k = 0; k < entry.words.length; k++) if (used.has(i + k)) free = false;
      if (!free) continue;
      for (let k = 0; k < entry.words.length; k++) used.add(i + k);
      prefs.add(entry.canonical);
    }
  }
  return { prefs, used };
}

function extractExplicitFieldCue(words) {
  const joined = words.join(' ');
  for (const [field, keywords] of Object.entries(FIELD_KEYWORDS)) {
    for (const kw of keywords) {
      const nkw = normalizeText(kw);
      if (!nkw || WEAK_CUE_WORDS.has(nkw)) continue;
      if (nkw.includes(' ')) {
        if (` ${joined} `.includes(` ${nkw} `)) return field;
      } else if (words.includes(nkw)) {
        return field;
      }
    }
  }
  return null;
}

function parsePureCommand(words) {
  if (words.length === 0) return null;
  const commands = new Set();
  let i = 0;
  while (i < words.length) {
    const entry = COMMAND_ENTRIES.find((e) => matchesAt(words, i, e.words));
    if (entry) {
      commands.add(entry.canonical);
      i += entry.words.length;
    } else if (COMMAND_FILLER.has(words[i])) {
      i += 1;
    } else {
      return null;
    }
  }
  if (commands.size === 0) return null;
  if (commands.size > 1) return { conflict: true };
  return { command: [...commands][0] };
}

function findLeadingCommand(words) {
  for (const entry of COMMAND_ENTRIES) {
    if (matchesAt(words, 0, entry.words)) {
      return { command: entry.canonical, rest: words.slice(entry.words.length) };
    }
  }
  return null;
}

const SELECTION_STATES = new Set(['PRESENTING', 'CONFIRMING_SELECTION']);

function parseOrdinalOrTrain(words, availableTrains) {
  if (!Array.isArray(availableTrains) || availableTrains.length === 0 || words.length === 0) {
    return null;
  }
  if (findPlaces(words).length > 0) return null;
  if (extractTimePreferences(words).prefs.size > 0) return null;
  if (words.some((w) => isDateWord(w) && !ordinalIndexForToken(w))) return null;

  const hasDoingVerb = words.some((w) => DOING_VERBS.has(w));
  const ordinalIdxs = new Set();
  const leftovers = [];
  for (const w of words) {
    const idx = ordinalIndexForToken(w);
    if (idx) {
      if (HOMOGRAPH_ORDINALS.has(w) && hasDoingVerb) continue;
      ordinalIdxs.add(idx);
    } else if (!SELECTION_FILLER.has(w)) {
      leftovers.push(w);
    }
  }

  if (ordinalIdxs.size > 1) return { kind: 'AMBIGUOUS', reason: 'AMBIGUOUS_TRAIN_NAME' };
  if (ordinalIdxs.size === 1) {
    if (leftovers.length > 0) return null;
    const idx = [...ordinalIdxs][0];
    const train = matchTrainSelection(availableTrains, { index: idx });
    return train ? { kind: 'MATCHED', train } : { kind: 'AMBIGUOUS', reason: 'OUT_OF_RANGE_ORDINAL' };
  }

  if (leftovers.length === 0) return null;
  const nameText = leftovers.join(' ');
  const byName = matchTrainSelection(availableTrains, { nameOrId: nameText });
  if (byName) return { kind: 'MATCHED', train: byName };
  if (leftovers.some((w) => ['express', 'एक्सप्रेस', 'ਐਕਸਪ੍ਰੈਸ'].includes(w))) {
    return { kind: 'AMBIGUOUS', reason: 'AMBIGUOUS_TRAIN_NAME' };
  }
  return null;
}

const ORDINAL_TOKEN_TO_INDEX = (() => {
  const map = new Map();
  for (const [idxStr, aliases] of Object.entries(ORDINALS)) {
    for (const a of aliases) map.set(normalizeText(a), Number(idxStr));
  }
  return map;
})();

function ordinalIndexForToken(word) {
  return ORDINAL_TOKEN_TO_INDEX.get(word) || 0;
}

function selectionResult(choice, transcript) {
  if (choice.kind === 'MATCHED') {
    return {
      type: 'SELECT_TRAIN',
      payload: { trainId: choice.train.id, train: choice.train },
      transcript
    };
  }
  return { type: 'AMBIGUOUS', payload: { reason: choice.reason }, transcript };
}

function parseContentClause(normalized, context) {
  const todayISO = context?.todayISO;
  const isCorrection = Boolean(context?.isCorrection);
  const words = splitWords(normalized);
  const explicitFieldCue = extractExplicitFieldCue(words);

  const places = findPlaces(words);
  const resolution = resolvePlaces(places, context);

  if (resolution.ambiguousStation) {
    return {
      type: 'AMBIGUOUS',
      payload: {
        reason: resolution.reason || 'UNSUPPORTED_OR_AMBIGUOUS_STATION',
        value: resolution.ambiguousStation
      }
    };
  }

  if (resolution.ambiguousFieldForStation) {
    if (explicitFieldCue === 'from' || explicitFieldCue === 'to') {
      resolution[explicitFieldCue] = resolution.ambiguousFieldForStation;
      delete resolution.ambiguousFieldForStation;
    } else {
      return {
        type: 'AMBIGUOUS',
        payload: { reason: 'AMBIGUOUS_STATION_FIELD', station: resolution.ambiguousFieldForStation }
      };
    }
  }

  const time = extractTimePreferences(words);
  if (time.prefs.size > 1) {
    return { type: 'AMBIGUOUS', payload: { reason: 'AMBIGUOUS_TIME_PREFERENCE' } };
  }
  const timePreference = time.prefs.size === 1 ? [...time.prefs][0] : null;

  const consumed = new Set(time.used);
  for (const p of places) for (let k = p.start; k < p.end; k++) consumed.add(k);
  const dateSearchText = words.filter((_, i) => !consumed.has(i)).join(' ');
  const dateResult = todayISO
    ? parseDateExpression(dateSearchText, todayISO)
    : { ok: false, reason: 'UNPARSEABLE' };

  if (!dateResult.ok && dateResult.reason === 'PAST_DATE') {
    return { type: 'DATE_ERROR', payload: { reason: 'PAST_DATE', dateISO: dateResult.dateISO } };
  }

  const fields = {};
  if (resolution.from) fields.from = resolution.from;
  if (resolution.to) fields.to = resolution.to;
  if (dateResult.ok) fields.date = dateResult.dateISO;
  if (timePreference) fields.timePreference = timePreference;

  if (Object.keys(fields).length > 0) {
    return {
      type: 'JOURNEY_UPDATE',
      isExplicitCorrection: isCorrection || Boolean(explicitFieldCue),
      payload: { fields }
    };
  }

  if (explicitFieldCue) {
    return { type: 'REQUEST_FIELD_EDIT', payload: { field: explicitFieldCue } };
  }

  return { type: 'UNCLEAR', payload: { reason: 'NO_MATCH' } };
}

function parseSingleTranscript(rawTranscript, context) {
  const normalized = normalizeText(rawTranscript);
  if (!normalized) {
    return { type: 'UNCLEAR', payload: { reason: 'EMPTY' }, transcript: rawTranscript };
  }

  const words = splitWords(normalized);
  const stateName = context?.state || 'IDLE';
  const availableTrains = context?.availableTrains || [];
  const canSelect = SELECTION_STATES.has(stateName);

  const pure = parsePureCommand(words);
  if (pure) {
    if (pure.conflict) {
      return { type: 'AMBIGUOUS', payload: { reason: 'CONFLICTING_COMMANDS' }, transcript: rawTranscript };
    }
    return { type: 'COMMAND', payload: { command: pure.command }, transcript: rawTranscript };
  }

  const leading = findLeadingCommand(words);
  if (leading) {
    const rest = leading.rest;
    const restText = rest.join(' ');

    if (leading.command === 'NO') {
      if (canSelect) {
        const choice = parseOrdinalOrTrain(rest, availableTrains);
        if (choice) return selectionResult(choice, rawTranscript);
      }
      const sub = parseContentClause(restText, { ...context, isCorrection: true });
      if (sub.type === 'JOURNEY_UPDATE') {
        return { type: 'CORRECTION', payload: sub.payload, transcript: rawTranscript };
      }
      if (sub.type === 'AMBIGUOUS' || sub.type === 'DATE_ERROR' || sub.type === 'REQUEST_FIELD_EDIT') {
        return { ...sub, transcript: rawTranscript };
      }
      const remaining = rest.filter((w) => !ACTION_VERBS_NOISE.has(w));
      if (remaining.length === 0) {
        return { type: 'COMMAND', payload: { command: 'NO' }, transcript: rawTranscript };
      }
      return { type: 'AMBIGUOUS', payload: { reason: 'UNCLEAR_CORRECTION' }, transcript: rawTranscript };
    }

    if (leading.command === 'YES') {
      const remaining = rest.filter((w) => !ACTION_VERBS_NOISE.has(w) && !COMMAND_FILLER.has(w));
      if (remaining.length === 0) {
        return { type: 'COMMAND', payload: { command: 'YES' }, transcript: rawTranscript };
      }
    }
  }

  if (canSelect) {
    const choice = parseOrdinalOrTrain(words, availableTrains);
    if (choice) return selectionResult(choice, rawTranscript);
  }

  const content = parseContentClause(normalized, {
    ...context,
    isCorrection:
      stateName === 'REVIEWING' ||
      stateName === 'PRESENTING' ||
      Boolean(context?.awaitingFieldChoice)
  });

  if (content.type === 'JOURNEY_UPDATE') {
    return {
      type: content.isExplicitCorrection ? 'CORRECTION' : 'JOURNEY_UPDATE',
      payload: content.payload,
      transcript: rawTranscript
    };
  }
  return { ...content, transcript: rawTranscript };
}

/**
 * Parses speech recognition N-best alternatives into a structured intent.
 * Never mutates input or relies on confidence scores. Language-independent (see file header).
 */
export function parseUtterance(alternatives, context = {}) {
  const transcripts = extractTranscripts(alternatives);
  if (transcripts.length === 0) {
    return { type: 'UNCLEAR', payload: { reason: 'EMPTY' }, transcript: '', matchedAlternative: '' };
  }

  for (const transcript of transcripts) {
    const parsed = parseSingleTranscript(transcript, context);
    if (parsed.type !== 'UNCLEAR') {
      return { ...parsed, matchedAlternative: transcript };
    }
  }

  return {
    type: 'UNCLEAR',
    payload: { reason: 'NO_MATCH' },
    transcript: transcripts[0],
    matchedAlternative: transcripts[0]
  };
}