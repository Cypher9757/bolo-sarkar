import test from 'node:test';
import assert from 'node:assert/strict';
import { STATES, createInitialState, reduce } from '../public/js/stateMachine.js';

const TODAY = '2026-11-29';

test('START transitions from IDLE to COLLECTING and SPEECH_DONE starts listening', () => {
  const s0 = createInitialState('hi-IN');
  assert.equal(s0.status, STATES.IDLE);

  const { state: s1, effects: e1 } = reduce(s0, { type: 'START' }, { todayISO: TODAY });
  assert.equal(s1.status, STATES.COLLECTING);
  assert.equal(s1.pendingField, 'from');
  assert.deepEqual(e1, [{ type: 'SPEAK', key: 'WELCOME', params: {} }]);

  const { state: s2, effects: e2 } = reduce(s1, { type: 'SPEECH_DONE' }, { todayISO: TODAY });
  assert.equal(s2.status, STATES.COLLECTING);
  assert.deepEqual(e2, [{ type: 'LISTEN' }]);
});

test('Missing fields are asked one at a time in order: from -> to -> date -> REVIEWING', () => {
  let { state } = reduce(createInitialState('en-IN'), { type: 'START' }, { todayISO: TODAY });

  ({ state } = reduce(state, { type: 'UTTERANCE', alternatives: ['Chandigarh'] }, { todayISO: TODAY }));
  assert.equal(state.status, STATES.COLLECTING);
  assert.equal(state.journey.from, 'CHANDIGARH');
  assert.equal(state.pendingField, 'to');
  assert.equal(state.lastPrompt.key, 'ASK_TO');

  ({ state } = reduce(state, { type: 'UTTERANCE', alternatives: ['Delhi'] }, { todayISO: TODAY }));
  assert.equal(state.status, STATES.COLLECTING);
  assert.equal(state.journey.to, 'DELHI');
  assert.equal(state.pendingField, 'date');
  assert.equal(state.lastPrompt.key, 'ASK_DATE');

  let effects;
  ({ state, effects } = reduce(state, { type: 'UTTERANCE', alternatives: ['tomorrow'] }, { todayISO: TODAY }));
  assert.equal(state.status, STATES.REVIEWING);
  assert.equal(state.journey.date, '2026-11-30');
  assert.equal(state.pendingField, null);
  assert.equal(effects[0].type, 'STOP_LISTEN');
  assert.equal(effects[1].type, 'SPEAK');
  assert.equal(effects[1].key, 'CONFIRM_JOURNEY');
});

test('Complete single-turn utterance skips redundant questions and goes directly to REVIEWING', () => {
  const { state: s1 } = reduce(createInitialState('hi-IN'), { type: 'START' }, { todayISO: TODAY });
  const { state: s2, effects } = reduce(
    s1,
    { type: 'UTTERANCE', alternatives: ['पटियाला से दिल्ली कल सुबह'] },
    { todayISO: TODAY }
  );
  assert.equal(s2.status, STATES.REVIEWING);
  assert.deepEqual(s2.journey, {
    from: 'PATIALA',
    to: 'DELHI',
    date: '2026-11-30',
    timePreference: 'morning'
  });
  assert.equal(effects[1].key, 'CONFIRM_JOURNEY');
});

test('Contextual YES and NO: journey confirmation vs train selection confirmation', () => {
  const { state: s1 } = reduce(createInitialState('en-IN'), { type: 'START' }, { todayISO: TODAY });
  const { state: reviewing } = reduce(
    s1,
    { type: 'UTTERANCE', alternatives: ['Chandigarh to Delhi tomorrow'] },
    { todayISO: TODAY }
  );
  assert.equal(reviewing.status, STATES.REVIEWING);

  const { state: afterNoReview, effects: noReviewEff } = reduce(
    reviewing,
    { type: 'UTTERANCE', alternatives: ['No'] },
    { todayISO: TODAY }
  );
  assert.equal(afterNoReview.status, STATES.REVIEWING);
  assert.equal(afterNoReview.awaitingFieldChoice, true);
  assert.equal(noReviewEff[0].key, 'ASK_WHICH_FIELD');

  const { state: presenting, effects: presEff } = reduce(
    reviewing,
    { type: 'UTTERANCE', alternatives: ['Yes'] },
    { todayISO: TODAY }
  );
  assert.equal(presenting.status, STATES.PRESENTING);
  assert.equal(presenting.results.length, 2);
  assert.ok(presEff.some((e) => e.type === 'NOTICE' && e.key === 'SIMULATED_DISCLAIMER'));

  const { state: confirmingSel } = reduce(
    presenting,
    { type: 'UTTERANCE', alternatives: ['first'] },
    { todayISO: TODAY }
  );
  assert.equal(confirmingSel.status, STATES.CONFIRMING_SELECTION);
  assert.equal(confirmingSel.selectedTrain.id, 'CDG_SHATABDI');

  const { state: backToPresenting } = reduce(
    confirmingSel,
    { type: 'UTTERANCE', alternatives: ['Nahi'] },
    { todayISO: TODAY }
  );
  assert.equal(backToPresenting.status, STATES.PRESENTING);
  assert.equal(backToPresenting.selectedTrain, null);

  const { state: confirmingSecond } = reduce(
    backToPresenting,
    { type: 'UTTERANCE', alternatives: ['Intercity'] },
    { todayISO: TODAY }
  );
  const { state: selected, effects: handoffEff } = reduce(
    confirmingSecond,
    { type: 'UTTERANCE', alternatives: ['Haan'] },
    { todayISO: TODAY }
  );
  assert.equal(selected.status, STATES.SELECTED);
  assert.equal(handoffEff[1].key, 'HANDOFF_IRCTC');
});

test('Field correction updates only targeted field and clears stale results', () => {
  let { state } = reduce(createInitialState('en-IN'), { type: 'START' }, { todayISO: TODAY });
  ({ state } = reduce(
    state,
    { type: 'UTTERANCE', alternatives: ['Chandigarh to Delhi tomorrow'] },
    { todayISO: TODAY }
  ));
  ({ state } = reduce(state, { type: 'CMD', command: 'YES' }, { todayISO: TODAY }));
  assert.equal(state.status, STATES.PRESENTING);
  assert.equal(state.results.length, 2);

  const { state: corrected } = reduce(
    state,
    { type: 'CORRECT_FIELD', field: 'from', value: 'AMBALA' },
    { todayISO: TODAY }
  );
  assert.equal(corrected.status, STATES.REVIEWING);
  assert.equal(corrected.journey.from, 'AMBALA');
  assert.equal(corrected.journey.to, 'DELHI');
  assert.equal(corrected.journey.date, '2026-11-30');
  assert.deepEqual(corrected.results, []);
  assert.equal(corrected.routeSupported, null);
  assert.equal(corrected.selectedTrain, null);
});

test('Unsupported route explains sample data unavailability without inventing trains', () => {
  let { state } = reduce(createInitialState('en-IN'), { type: 'START' }, { todayISO: TODAY });
  ({ state } = reduce(
    state,
    { type: 'UTTERANCE', alternatives: ['Ludhiana se Delhi kal'] },
    { todayISO: TODAY }
  ));
  assert.equal(state.status, STATES.REVIEWING);

  const { state: resState, effects } = reduce(state, { type: 'CMD', command: 'YES' }, { todayISO: TODAY });
  assert.equal(resState.status, STATES.PRESENTING);
  assert.equal(resState.routeSupported, false);
  assert.deepEqual(resState.results, []);
  assert.equal(effects[1].key, 'NO_SAMPLE_ROUTE');
});

test('STOP preserves journey; RESET clears all state; REPEAT and BACK work cleanly', () => {
  let { state } = reduce(createInitialState('hi-IN'), { type: 'START' }, { todayISO: TODAY });
  ({ state } = reduce(
    state,
    { type: 'UTTERANCE', alternatives: ['अंबाला से दिल्ली कल'] },
    { todayISO: TODAY }
  ));
  assert.equal(state.status, STATES.REVIEWING);

  const { state: stopped, effects: stopEff } = reduce(
    state,
    { type: 'UTTERANCE', alternatives: ['रुको'] },
    { todayISO: TODAY }
  );
  assert.equal(stopped.journey.from, 'AMBALA');
  assert.equal(stopped.journey.to, 'DELHI');
  assert.equal(stopped.journey.date, '2026-11-30');
  assert.deepEqual(stopEff, [
    { type: 'STOP_LISTEN' },
    { type: 'CANCEL_SPEECH' },
    { type: 'NOTICE', key: 'STOPPED_NOTICE' }
  ]);

  const { effects: repEff } = reduce(stopped, { type: 'CMD', command: 'REPEAT' }, { todayISO: TODAY });
  assert.equal(repEff[0].type, 'SPEAK');
  assert.equal(repEff[0].key, 'CONFIRM_JOURNEY');

  const { state: backed } = reduce(stopped, { type: 'CMD', command: 'BACK' }, { todayISO: TODAY });
  assert.equal(backed.status, STATES.COLLECTING);
  assert.equal(backed.pendingField, 'date');
  assert.equal(backed.journey.from, 'AMBALA');

  const { state: resetState, effects: resetEff } = reduce(backed, { type: 'RESET' }, { todayISO: TODAY });
  assert.equal(resetState.status, STATES.IDLE);
  assert.deepEqual(resetState.journey, {
    from: null,
    to: null,
    date: null,
    timePreference: 'any'
  });
  assert.deepEqual(resetState.results, []);
  assert.equal(resetState.selectedTrain, null);
  assert.ok(resetEff.some((e) => e.key === 'RESET_NOTICE'));
});

test('MIC_ERROR records errorCode and emits appropriate NOTICE without erasing journey', () => {
  let { state } = reduce(createInitialState('en-IN'), { type: 'START' }, { todayISO: TODAY });
  ({ state } = reduce(state, { type: 'UTTERANCE', alternatives: ['Chandigarh'] }, { todayISO: TODAY }));

  const cases = [
    ['not-allowed', 'MIC_ERROR_NOT_ALLOWED'],
    ['no-speech', 'MIC_ERROR_NO_SPEECH'],
    ['language-not-supported', 'MIC_ERROR_LANGUAGE_NOT_SUPPORTED'],
    ['network', 'MIC_ERROR_NETWORK'],
    ['audio-capture', 'MIC_ERROR_GENERIC']
  ];

  for (const [code, expectedKey] of cases) {
    const { state: next, effects } = reduce(state, { type: 'MIC_ERROR', code }, { todayISO: TODAY });
    assert.equal(next.errorCode, code);
    assert.equal(next.journey.from, 'CHANDIGARH');
    assert.equal(next.status, STATES.COLLECTING);
    assert.deepEqual(effects, [
      { type: 'STOP_LISTEN' },
      { type: 'NOTICE', key: expectedKey }
    ]);
  }
});

test('Reducer purity and determinism: input state is never mutated', () => {
  const initial = createInitialState('en-IN');
  const snapshot = JSON.stringify(initial);
  const out1 = reduce(initial, { type: 'START' }, { todayISO: TODAY });
  const out2 = reduce(initial, { type: 'START' }, { todayISO: TODAY });

  assert.equal(JSON.stringify(initial), snapshot);
  assert.deepEqual(out1, out2);
});
