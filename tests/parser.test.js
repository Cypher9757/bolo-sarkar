import test from 'node:test';
import assert from 'node:assert/strict';
import { parseUtterance } from '../public/js/parser.js';
import { searchTrains } from '../public/js/trains.js';

const TODAY = '2026-11-29';

test('Station extraction across English, Hindi, Punjabi, and Romanized utterances', () => {
  const r1 = parseUtterance(['Patiala se Delhi'], { todayISO: TODAY });
  assert.equal(r1.type, 'JOURNEY_UPDATE');
  assert.deepEqual(r1.payload.fields, { from: 'PATIALA', to: 'DELHI' });

  const r2 = parseUtterance(['Ambala ton Delhi'], { todayISO: TODAY });
  assert.equal(r2.type, 'JOURNEY_UPDATE');
  assert.deepEqual(r2.payload.fields, { from: 'AMBALA', to: 'DELHI' });

  const r3 = parseUtterance(['Chandigarh to New Delhi'], { todayISO: TODAY });
  assert.equal(r3.type, 'JOURNEY_UPDATE');
  assert.deepEqual(r3.payload.fields, { from: 'CHANDIGARH', to: 'DELHI' });

  const r4 = parseUtterance(['मुझे पटियाला से दिल्ली जाना है'], { todayISO: TODAY });
  assert.equal(r4.type, 'JOURNEY_UPDATE');
  assert.deepEqual(r4.payload.fields, { from: 'PATIALA', to: 'DELHI' });

  const r5 = parseUtterance(['ਮੈਨੂੰ ਅੰਬਾਲੇ ਤੋਂ ਦਿੱਲੀ ਜਾਣਾ ਹੈ'], { todayISO: TODAY });
  assert.equal(r5.type, 'JOURNEY_UPDATE');
  assert.deepEqual(r5.payload.fields, { from: 'AMBALA', to: 'DELHI' });
});

test('Complete utterances extract origin, destination, date, and time preference together', () => {
  const res = parseUtterance(['Chandigarh se Delhi kal subah'], { todayISO: TODAY });
  assert.equal(res.type, 'JOURNEY_UPDATE');
  assert.deepEqual(res.payload.fields, {
    from: 'CHANDIGARH',
    to: 'DELHI',
    date: '2026-11-30',
    timePreference: 'morning'
  });

  const paRes = parseUtterance(['ਚੰਡੀਗੜ੍ਹ ਤੋਂ ਦਿੱਲੀ ਪਰਸੋਂ ਸ਼ਾਮ'], { todayISO: TODAY });
  assert.equal(paRes.type, 'JOURNEY_UPDATE');
  assert.deepEqual(paRes.payload.fields, {
    from: 'CHANDIGARH',
    to: 'DELHI',
    date: '2026-12-01',
    timePreference: 'evening'
  });
});

test('Date extraction and past-date rejection through dates.js', () => {
  const tomorrow = parseUtterance(['कल'], { todayISO: TODAY, pendingField: 'date' });
  assert.equal(tomorrow.type, 'JOURNEY_UPDATE');
  assert.deepEqual(tomorrow.payload.fields, { date: '2026-11-30' });

  const past = parseUtterance(['2026-11-28'], { todayISO: TODAY, pendingField: 'date' });
  assert.equal(past.type, 'DATE_ERROR');
  assert.equal(past.payload.reason, 'PAST_DATE');
});

test('Time preferences resolve to canonical windows', () => {
  assert.deepEqual(parseUtterance(['morning'], { todayISO: TODAY }).payload.fields, {
    timePreference: 'morning'
  });
  assert.deepEqual(parseUtterance(['दोपहर'], { todayISO: TODAY }).payload.fields, {
    timePreference: 'afternoon'
  });
  assert.deepEqual(parseUtterance(['ਸ਼ਾਮ'], { todayISO: TODAY }).payload.fields, {
    timePreference: 'evening'
  });
  assert.deepEqual(parseUtterance(['raat'], { todayISO: TODAY }).payload.fields, {
    timePreference: 'night'
  });
  assert.deepEqual(parseUtterance(['any time'], { todayISO: TODAY }).payload.fields, {
    timePreference: 'any'
  });
});

test('Commands YES, NO, STOP, REPEAT, BACK across languages', () => {
  assert.equal(parseUtterance(['हाँ'], { todayISO: TODAY }).payload.command, 'YES');
  assert.equal(parseUtterance(['ਹਾਂਜੀ'], { todayISO: TODAY }).payload.command, 'YES');
  assert.equal(parseUtterance(['Nahi'], { todayISO: TODAY }).payload.command, 'NO');
  assert.equal(parseUtterance(['ਨਹੀਂ'], { todayISO: TODAY }).payload.command, 'NO');
  assert.equal(parseUtterance(['Ruko'], { todayISO: TODAY }).payload.command, 'STOP');
  assert.equal(parseUtterance(['ਦੁਬਾਰਾ'], { todayISO: TODAY }).payload.command, 'REPEAT');
  assert.equal(parseUtterance(['पीछे'], { todayISO: TODAY }).payload.command, 'BACK');
});

test('Field corrections update only the targeted field', () => {
  const c1 = parseUtterance(['Nahi, parson'], {
    todayISO: TODAY,
    state: 'REVIEWING',
    journey: { from: 'CHANDIGARH', to: 'DELHI', date: '2026-11-30', timePreference: 'any' }
  });
  assert.equal(c1.type, 'CORRECTION');
  assert.deepEqual(c1.payload.fields, { date: '2026-12-01' });

  const c2 = parseUtterance(['Date kal kar do'], {
    todayISO: TODAY,
    state: 'REVIEWING',
    journey: { from: 'CHANDIGARH', to: 'DELHI', date: '2026-12-05', timePreference: 'any' }
  });
  assert.equal(c2.type, 'CORRECTION');
  assert.deepEqual(c2.payload.fields, { date: '2026-11-30' });

  const c3 = parseUtterance(['From Ambala'], {
    todayISO: TODAY,
    state: 'REVIEWING',
    journey: { from: 'CHANDIGARH', to: 'DELHI', date: '2026-11-30', timePreference: 'any' }
  });
  assert.equal(c3.type, 'CORRECTION');
  assert.deepEqual(c3.payload.fields, { from: 'AMBALA' });

  const c4 = parseUtterance(['Nahi, Ambala'], {
    todayISO: TODAY,
    state: 'REVIEWING',
    journey: { from: 'CHANDIGARH', to: 'DELHI', date: '2026-11-30', timePreference: 'any' }
  });
  assert.equal(c4.type, 'CORRECTION');
  assert.deepEqual(c4.payload.fields, { from: 'AMBALA' });
});

test('Partial utterances fill only known fields without inventing missing ones', () => {
  const onlyFrom = parseUtterance(['Chandigarh'], { todayISO: TODAY, pendingField: 'from' });
  assert.equal(onlyFrom.type, 'JOURNEY_UPDATE');
  assert.deepEqual(onlyFrom.payload.fields, { from: 'CHANDIGARH' });

  const onlyTo = parseUtterance(['Delhi'], {
    todayISO: TODAY,
    pendingField: 'to',
    journey: { from: 'CHANDIGARH', to: null, date: null, timePreference: 'any' }
  });
  assert.equal(onlyTo.type, 'JOURNEY_UPDATE');
  assert.deepEqual(onlyTo.payload.fields, { to: 'DELHI' });
});

test('Train selection by Hindi/Punjabi ordinals and train name, without confusing date numbers', () => {
  const availableTrains = searchTrains({
    from: 'CHANDIGARH',
    to: 'DELHI',
    date: '2026-11-30'
  }).trains;

  const firstHi = parseUtterance(['पहली'], {
    todayISO: TODAY,
    state: 'PRESENTING',
    availableTrains
  });
  assert.equal(firstHi.type, 'SELECT_TRAIN');
  assert.equal(firstHi.payload.trainId, 'CDG_SHATABDI');

  const secondPa = parseUtterance(['ਦੂਜੀ'], {
    todayISO: TODAY,
    state: 'PRESENTING',
    availableTrains
  });
  assert.equal(secondPa.type, 'SELECT_TRAIN');
  assert.equal(secondPa.payload.trainId, 'CDG_INTERCITY');

  const numericChoice = parseUtterance(['2'], {
    todayISO: TODAY,
    state: 'PRESENTING',
    availableTrains
  });
  assert.equal(numericChoice.type, 'SELECT_TRAIN');
  assert.equal(numericChoice.payload.trainId, 'CDG_INTERCITY');

  const ambiguousTrain = parseUtterance(['Express'], {
    todayISO: TODAY,
    state: 'PRESENTING',
    availableTrains
  });
  assert.equal(ambiguousTrain.type, 'AMBIGUOUS');

  const inCollecting = parseUtterance(['2'], {
    todayISO: TODAY,
    state: 'COLLECTING',
    pendingField: 'date',
    availableTrains
  });
  assert.notEqual(inCollecting.type, 'SELECT_TRAIN');
});

test('Ambiguous/unknown stations and N-best alternatives fallback', () => {
  const unknownCity = parseUtterance(['Ludhiana se Delhi'], { todayISO: TODAY });
  assert.equal(unknownCity.type, 'JOURNEY_UPDATE');
  assert.deepEqual(unknownCity.payload.fields, { from: 'LUDHIANA', to: 'DELHI' });

  const isolatedUnknown = parseUtterance(['Ludhiana'], { todayISO: TODAY });
  assert.equal(isolatedUnknown.type, 'AMBIGUOUS');

  const nBest = parseUtterance(
    [
      { transcript: 'blah blah', confidence: 0.99 },
      { transcript: 'Ambala se Delhi kal', confidence: 0.41 }
    ],
    { todayISO: TODAY }
  );
  assert.equal(nBest.type, 'JOURNEY_UPDATE');
  assert.deepEqual(nBest.payload.fields, {
    from: 'AMBALA',
    to: 'DELHI',
    date: '2026-11-30'
  });
  assert.equal(nBest.matchedAlternative, 'Ambala se Delhi kal');
});
