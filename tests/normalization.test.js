import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeText } from '../public/js/lexicon.js';
import { parseDateExpression } from '../public/js/dates.js';
import { searchTrains, matchTrainSelection } from '../public/js/trains.js';

test('Unicode matras and combining marks survive normalization', () => {
  assert.equal(normalizeText('ਅੱਜ'),'ਅੱਜ');
  assert.equal(normalizeText('सोमवार'),'सोमवार');
  assert.equal(normalizeText('ਦੂਜੀ'),'ਦੂਜੀ');
});

test('Punjabi dates and ordinals remain parseable', () => {
  assert.deepEqual(parseDateExpression('ਅੱਜ','2026-11-29'),{ok:true,dateISO:'2026-11-29'});
  assert.deepEqual(parseDateExpression('੧੫ ਦਸੰਬਰ','2026-11-29'),{ok:true,dateISO:'2026-12-15'});
  const trains=searchTrains({from:'CHANDIGARH',to:'DELHI'}).trains;
  assert.equal(matchTrainSelection(trains,{nameOrId:'ਪਹਿਲੀ'}).id,'CDG_SHATABDI');
});
