import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SAMPLE_TRAINS,
  TIME_WINDOW_RANGES,
  classifyTimeWindow,
  searchTrains,
  matchTrainSelection
} from '../public/js/trains.js';

test('SAMPLE_TRAINS contains exact 6 simulated trains with consistent time windows', () => {
  assert.equal(SAMPLE_TRAINS.length, 6);
  assert.ok(TIME_WINDOW_RANGES.morning);
  for (const train of SAMPLE_TRAINS) {
    assert.equal(train.isSimulated, true);
    assert.equal(train.timeWindow, classifyTimeWindow(train.departureTime));
    assert.ok(['New Delhi', 'Old Delhi'].includes(train.arrivalStation));
  }
});

test('searchTrains returns all Delhi station arrivals for supported origins', () => {
  const cdg = searchTrains({ from: 'CHANDIGARH', to: 'DELHI', date: '2026-11-30' });
  assert.equal(cdg.supportedRoute, true);
  assert.equal(cdg.trains.length, 2);
  assert.deepEqual(
    cdg.trains.map((t) => [t.name, t.arrivalStation, t.fareINR]),
    [
      ['Shatabdi Express', 'New Delhi', 1150],
      ['Intercity Express', 'Old Delhi', 190]
    ]
  );

  const umb = searchTrains({ from: 'AMBALA', to: 'DELHI', date: '2026-11-30' });
  assert.equal(umb.supportedRoute, true);
  assert.equal(umb.trains.length, 2);

  const pta = searchTrains({ from: 'PATIALA', to: 'DELHI', date: '2026-11-30' });
  assert.equal(pta.supportedRoute, true);
  assert.equal(pta.trains.length, 2);
});

test('searchTrains filters accurately by timePreference window', () => {
  const cdgMorning = searchTrains({
    from: 'CHANDIGARH',
    to: 'DELHI',
    date: '2026-11-30',
    timePreference: 'morning'
  });
  assert.equal(cdgMorning.supportedRoute, true);
  assert.equal(cdgMorning.trains.length, 1);
  assert.equal(cdgMorning.trains[0].id, 'CDG_SHATABDI');

  const ptaAfternoon = searchTrains({
    from: 'PATIALA',
    to: 'DELHI',
    date: '2026-11-30',
    timePreference: 'afternoon'
  });
  assert.equal(ptaAfternoon.trains.length, 1);
  assert.equal(ptaAfternoon.trains[0].id, 'PTA_EXPRESS');
});

test('searchTrains marks unsupported routes clearly', () => {
  const reverse = searchTrains({ from: 'DELHI', to: 'CHANDIGARH', date: '2026-11-30' });
  assert.deepEqual(reverse, { supportedRoute: false, trains: [] });

  const local = searchTrains({ from: 'CHANDIGARH', to: 'AMBALA', date: '2026-11-30' });
  assert.deepEqual(local, { supportedRoute: false, trains: [] });
});

test('matchTrainSelection selects by ordinal or specific name, and rejects ambiguous Express', () => {
  const cdgTrains = searchTrains({ from: 'CHANDIGARH', to: 'DELHI', date: '2026-11-30' }).trains;

  assert.equal(matchTrainSelection(cdgTrains, { index: 1 }).id, 'CDG_SHATABDI');
  assert.equal(matchTrainSelection(cdgTrains, { nameOrId: 'दूसरी' }).id, 'CDG_INTERCITY');
  assert.equal(matchTrainSelection(cdgTrains, { nameOrId: 'ਪਹਿਲੀ' }).id, 'CDG_SHATABDI');
  assert.equal(matchTrainSelection(cdgTrains, { nameOrId: 'Shatabdi' }).id, 'CDG_SHATABDI');
  assert.equal(matchTrainSelection(cdgTrains, { nameOrId: 'Express' }), null);

  const ptaTrains = searchTrains({ from: 'PATIALA', to: 'DELHI', date: '2026-11-30' }).trains;
  assert.equal(matchTrainSelection(ptaTrains, { nameOrId: 'Express' }), null);
  assert.equal(matchTrainSelection(ptaTrains, { nameOrId: 'Intercity' }).id, 'PTA_INTERCITY');
  assert.equal(matchTrainSelection(ptaTrains, { index: 2 }).id, 'PTA_EXPRESS');
});
