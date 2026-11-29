import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialState, reduce, STATES } from '../public/js/stateMachine.js';
import { addDaysISO, getTodayISOInIST } from '../public/js/dates.js';

const context = { todayISO: getTodayISOInIST() };

test('end-to-end logic: journey confirmation, sample results, train selection and handoff', () => {
  let state = createInitialState('hi-IN');
  let result = reduce(state, { type: 'START' }, context);
  state = result.state;
  assert.equal(state.status, STATES.COLLECTING);

  result = reduce(state, {
    type: 'UTTERANCE',
    alternatives: [`Patiala se Delhi ${addDaysISO(context.todayISO, 1)} morning`]
  }, context);
  state = result.state;
  assert.equal(state.status, STATES.REVIEWING);
  assert.equal(state.journey.from, 'PATIALA');
  assert.equal(state.journey.to, 'DELHI');

  result = reduce(state, { type: 'CMD', command: 'YES' }, context);
  state = result.state;
  assert.equal(state.status, STATES.PRESENTING);
  assert.equal(state.results.length, 1);

  result = reduce(state, { type: 'UTTERANCE', alternatives: ['first'] }, context);
  state = result.state;
  assert.equal(state.status, STATES.CONFIRMING_SELECTION);
  assert.ok(state.selectedTrain);

  result = reduce(state, { type: 'CMD', command: 'YES' }, context);
  state = result.state;
  assert.equal(state.status, STATES.SELECTED);
  assert.ok(state.selectedTrain);
});
