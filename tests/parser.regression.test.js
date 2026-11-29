import test from 'node:test';
import assert from 'node:assert/strict';
import { parseUtterance } from '../public/js/parser.js';
import { normalizeText } from '../public/js/lexicon.js';
import { parseDateExpression } from '../public/js/dates.js';
import { searchTrains } from '../public/js/trains.js';

const TODAY = '2026-11-29';
const FULL = { from: 'CHANDIGARH', to: 'DELHI', date: '2026-11-30', timePreference: 'any' };
const trains = searchTrains({ from: 'CHANDIGARH', to: 'DELHI', date: '2026-11-30' }).trains;

const parse = (text, ctx = {}) => parseUtterance([text], { todayISO: TODAY, ...ctx });

test('normalizeText preserves Devanagari/Gurmukhi combining marks and unifies nukta forms', () => {
  assert.equal(normalizeText('दिल्ली'), 'दिल्ली');
  assert.equal(normalizeText('ਮੈਨੂੰ ਅੰਬਾਲੇ ਤੋਂ ਦਿੱਲੀ ਜਾਣਾ ਹੈ'), 'ਮੈਨੂੰ ਅੰਬਾਲੇ ਤੋਂ ਦਿੱਲੀ ਜਾਣਾ ਹੈ');
  assert.equal(normalizeText('Haan, JI!'), 'haan ji');
  // precomposed (U+0A36 / U+095D) and decomposed spellings must compare equal
  assert.equal(normalizeText('\u0A36\u0A3E\u0A2E'), normalizeText('\u0A38\u0A3C\u0A3E\u0A2E'));
  assert.equal(normalizeText('चंडीगढ\u093C'), normalizeText('चंडीग\u095D'));
});

test('dates: Devanagari/Gurmukhi digits with month names parse (no \\b after Indic letters)', () => {
  assert.deepEqual(parseDateExpression('१५ दिसंबर', TODAY), { ok: true, dateISO: '2026-12-15' });
  assert.deepEqual(parseDateExpression('੧੫ ਦਸੰਬਰ', TODAY), { ok: true, dateISO: '2026-12-15' });
  assert.deepEqual(parseDateExpression('३० तारीख', TODAY), { ok: true, dateISO: '2026-11-30' });
  assert.deepEqual(parseDateExpression('੩੦ ਤਰੀਕ', TODAY), { ok: true, dateISO: '2026-11-30' });
});

test('#1 compound confirmations are YES; compound negations are NO; mixed is ambiguous', () => {
  for (const t of ['haan theek hai', 'haan ji', 'yes confirm', 'ji haan', 'हाँ जी', 'हाँ ठीक है', 'ਹਾਂ ਜੀ', 'ਹਾਂ ਠੀਕ ਹੈ', 'bilkul sahi hai', 'ok theek hai']) {
    const r = parse(t, { state: 'REVIEWING', journey: FULL });
    assert.equal(r.type, 'COMMAND', t);
    assert.equal(r.payload.command, 'YES', t);
  }
  for (const t of ['nahi nahi', 'nahi ji', 'galat hai', 'ना ना', 'ਨਹੀਂ ਜੀ', 'no change']) {
    const r = parse(t, { state: 'REVIEWING', journey: FULL });
    assert.equal(r.type, 'COMMAND', t);
    assert.equal(r.payload.command, 'NO', t);
  }
  const mixed = parse('haan nahi', { state: 'REVIEWING', journey: FULL });
  assert.equal(mixed.type, 'AMBIGUOUS');
  assert.equal(mixed.payload.reason, 'CONFLICTING_COMMANDS');
  assert.equal(parse('ji').type, 'UNCLEAR');
});

test('#4 unsupported city is never silently dropped', () => {
  assert.deepEqual(parse('Ludhiana se Delhi').payload.fields, { from: 'LUDHIANA', to: 'DELHI' });
  assert.deepEqual(parse('Delhi se Ludhiana').payload.fields, { from: 'DELHI', to: 'LUDHIANA' });
  assert.deepEqual(parse('Ambala se Amritsar').payload.fields, { from: 'AMBALA', to: 'AMRITSAR' });
  // three places: never guess
  const via = parse('Ambala se Ludhiana ho kar Delhi');
  assert.equal(via.type, 'AMBIGUOUS');
  assert.equal(via.payload.reason, 'TOO_MANY_PLACES');
  const three = parse('Chandigarh Ambala Delhi');
  assert.equal(three.type, 'AMBIGUOUS');
  // unlisted city next to a postposition is still caught
  assert.deepEqual(parse('Sirsa se Delhi').payload.fields, { from: 'SIRSA', to: 'DELHI' });
  assert.deepEqual(parse('Patiala se Sirsa tak').payload.fields, { from: 'PATIALA', to: 'SIRSA' });
  // "from here" cannot be resolved -> ask, do not guess
  const here = parse('yahan se Delhi');
  assert.equal(here.type, 'AMBIGUOUS');
  assert.equal(here.payload.reason, 'UNSUPPORTED_OR_AMBIGUOUS_STATION');
  assert.equal(parse('ਘਰ ਤੋਂ ਦਿੱਲੀ').type, 'AMBIGUOUS');
  // single unsupported city as an answer to "which station?" is kept; otherwise ambiguous
  assert.deepEqual(parse('Ludhiana', { pendingField: 'from' }).payload.fields, { from: 'LUDHIANA' });
  assert.equal(parse('Ludhiana').type, 'AMBIGUOUS');
});

test('#4 N-best: a lower-ranked alternative cannot override one that flagged an unsupported city', () => {
  const r = parseUtterance(
    [{ transcript: 'Ambala se Ludhiana ho kar Delhi' }, { transcript: 'Ambala se Delhi' }],
    { todayISO: TODAY }
  );
  assert.equal(r.type, 'AMBIGUOUS');
  const r2 = parseUtterance(['blah blah', 'Ambala se Delhi'], { todayISO: TODAY });
  assert.equal(r2.type, 'JOURNEY_UPDATE');
});

test('no false unsupported-place hits on ordinary journey sentences', () => {
  const cases = [
    ['Mujhe Patiala ton Delhi kal subah di train chahidi hai', { from: 'PATIALA', to: 'DELHI', date: '2026-11-30', timePreference: 'morning' }],
    ['मुझे अंबाला से दिल्ली कल जाना है', { from: 'AMBALA', to: 'DELHI', date: '2026-11-30' }],
    ['Chandigarh se Delhi aaj shaam ko', { from: 'CHANDIGARH', to: 'DELHI', date: '2026-11-29', timePreference: 'evening' }],
    ['ਪਟਿਆਲੇ ਤੋਂ ਦਿੱਲੀ ਪਰਸੋਂ ਸਵੇਰੇ', { from: 'PATIALA', to: 'DELHI', date: '2026-12-01', timePreference: 'morning' }],
    ['Ambala cantt se new delhi kal', { from: 'AMBALA', to: 'DELHI', date: '2026-11-30' }]
  ];
  for (const [text, fields] of cases) {
    const r = parse(text);
    assert.equal(r.type, 'JOURNEY_UPDATE', text);
    assert.deepEqual(r.payload.fields, fields, text);
  }
});

test('#5 Punjabi oblique forms and Hindi/Romanized equivalents', () => {
  const expected = { from: 'AMBALA', to: 'DELHI' };
  for (const t of [
    'ਮੈਨੂੰ ਅੰਬਾਲੇ ਤੋਂ ਦਿੱਲੀ ਜਾਣਾ ਹੈ',
    'ਅੰਬਾਲੇ ਤੋਂ ਦਿੱਲੀ',
    'ਦਿੱਲੀ ਜਾਣਾ ਹੈ ਅੰਬਾਲੇ ਤੋਂ',
    'मुझे अंबाले से दिल्ली जाना है',
    'अंबाला से दिल्ली',
    'mujhe ambale se delhi jana hai',
    'ambale ton dilli'
  ]) {
    const r = parse(t);
    assert.equal(r.type, 'JOURNEY_UPDATE', t);
    assert.deepEqual(r.payload.fields, expected, t);
  }
  assert.deepEqual(parse('ਪਟਿਆਲੇ ਤੋਂ ਦਿੱਲੀ ਜਾਣਾ ਹੈ').payload.fields, { from: 'PATIALA', to: 'DELHI' });
  // ਤੋਂ marks the FROM place even for a single station, regardless of which field is pending
  assert.deepEqual(parse('ਦਿੱਲੀ ਤੋਂ', { pendingField: 'to' }).payload.fields, { from: 'DELHI' });
  assert.deepEqual(parse('ਅੰਬਾਲੇ ਤੋਂ ਦਿੱਲੀ ਕੱਲ੍ਹ ਸ਼ਾਮ').payload.fields, {
    from: 'AMBALA', to: 'DELHI', date: '2026-11-30', timePreference: 'evening'
  });
});

test('#6 parsing is language-independent: context.lang never changes the result', () => {
  const text = 'ਅੰਬਾਲੇ ਤੋਂ ਦਿੱਲੀ ਕੱਲ੍ਹ';
  const results = ['hi-IN', 'pa-IN', 'en-IN', undefined, 'xx'].map((lang) => parse(text, { lang }));
  for (const r of results) assert.deepEqual(r, results[0]);
  assert.equal(parse('haan', { lang: 'pa-IN' }).payload.command, 'YES');
  assert.equal(parse('ਹਾਂ', { lang: 'en-IN' }).payload.command, 'YES');
});

test('weak cue words (se / to / tak) alone are not corrections or field-edit requests', () => {
  assert.equal(parse('Patiala se Delhi').type, 'JOURNEY_UPDATE');
  assert.equal(parse('to').type, 'UNCLEAR');
  assert.equal(parse('se').type, 'UNCLEAR');
  assert.equal(parse('ਤੋਂ').type, 'UNCLEAR');
  const inReview = parse('Ambala se Delhi', { state: 'REVIEWING', journey: FULL });
  assert.equal(inReview.type, 'CORRECTION');
  // strong cues still work
  assert.equal(parse('kahan se', { state: 'REVIEWING', journey: FULL }).type, 'REQUEST_FIELD_EDIT');
  assert.equal(parse('change date', { state: 'REVIEWING', journey: FULL }).payload.field, 'date');
  assert.equal(parse('date badlo', { state: 'REVIEWING', journey: FULL }).payload.field, 'date');
});

test('dates are never confused with train ordinals while results are shown', () => {
  const ctx = { state: 'PRESENTING', availableTrains: trains, journey: FULL };
  const kalKarDo = parse('kal kar do', ctx);
  assert.notEqual(kalKarDo.type, 'SELECT_TRAIN');
  assert.deepEqual(kalKarDo.payload.fields, { date: '2026-11-30' });
  assert.notEqual(parse('kar do', ctx).type, 'SELECT_TRAIN');
  const dec5 = parse('5 december', ctx);
  assert.equal(dec5.type, 'CORRECTION');
  assert.deepEqual(dec5.payload.fields, { date: '2026-12-05' });
  assert.equal(parse('2 tareekh', ctx).type === 'SELECT_TRAIN', false);
  assert.equal(parse('Ambala se Delhi', ctx).type, 'CORRECTION');
  assert.equal(parse('subah', ctx).type, 'CORRECTION');
  // genuine choices still work, with harmless filler
  for (const [t, id] of [['doosra', 'CDG_INTERCITY'], ['do number wali', 'CDG_INTERCITY'], ['second train please', 'CDG_INTERCITY'], ['पहला वाला', 'CDG_SHATABDI'], ['ਪਹਿਲੀ', 'CDG_SHATABDI'], ['Shatabdi', 'CDG_SHATABDI'], ['intercity express', 'CDG_INTERCITY']]) {
    const r = parse(t, ctx);
    assert.equal(r.type, 'SELECT_TRAIN', t);
    assert.equal(r.payload.trainId, id, t);
  }
  assert.equal(parse('teesra', ctx).payload.reason, 'OUT_OF_RANGE_ORDINAL');
  assert.equal(parse('express', ctx).type, 'AMBIGUOUS');
});

test('re-selection while confirming a train, and "no + choice" in selection states', () => {
  const ctx = { state: 'CONFIRMING_SELECTION', availableTrains: trains, journey: FULL };
  assert.equal(parse('doosri', ctx).payload.trainId, 'CDG_INTERCITY');
  assert.equal(parse('nahi doosri', ctx).payload.trainId, 'CDG_INTERCITY');
  assert.equal(parse('nahi', ctx).payload.command, 'NO');
  assert.equal(parse('no, intercity', { ...ctx, state: 'PRESENTING' }).payload.trainId, 'CDG_INTERCITY');
  assert.notEqual(parse('2', { state: 'COLLECTING', pendingField: 'date', availableTrains: trains }).type, 'SELECT_TRAIN');
});

test('conflicting time preferences are flagged, not silently resolved', () => {
  const r = parse('subah ya shaam', { state: 'REVIEWING', journey: FULL });
  assert.equal(r.type, 'AMBIGUOUS');
  assert.equal(r.payload.reason, 'AMBIGUOUS_TIME_PREFERENCE');
  assert.deepEqual(parse('kabhi bhi', { state: 'REVIEWING', journey: FULL }).payload.fields, { timePreference: 'any' });
});

test('parser output never exposes internal flags and never mutates its input', () => {
  const alts = [{ transcript: 'Patiala se Delhi kal', confidence: 0.9 }];
  const snapshot = JSON.stringify(alts);
  const r = parseUtterance(alts, { todayISO: TODAY });
  assert.equal('isExplicitCorrection' in r, false);
  assert.equal(JSON.stringify(alts), snapshot);
});
