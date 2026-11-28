import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getTodayISOInIST, isValidISODate, compareISODates,
  addDaysISO, parseDateExpression
} from '../public/js/dates.js';

const TODAY = '2026-11-29';

test('IST date calculation crosses UTC midnight correctly', () => {
  assert.equal(getTodayISOInIST(Date.UTC(2026, 10, 29, 20)), '2026-11-30');
  assert.equal(getTodayISOInIST(Date.UTC(2026, 10, 29, 18)), '2026-11-29');
});

test('ISO validation, comparison and day arithmetic', () => {
  assert.equal(isValidISODate('2026-11-29'), true);
  assert.equal(isValidISODate('2026-02-29'), false);
  assert.equal(isValidISODate('2026-13-01'), false);
  assert.equal(compareISODates('2026-11-28', TODAY), -1);
  assert.equal(compareISODates(TODAY, TODAY), 0);
  assert.equal(compareISODates('2026-11-30', TODAY), 1);
  assert.equal(addDaysISO(TODAY, 1), '2026-11-30');
  assert.equal(addDaysISO(TODAY, 2), '2026-12-01');
});

test('Hindi, Punjabi and English relative dates', () => {
  for (const text of ['aaj', 'आज', 'ਅੱਜ']) assert.deepEqual(parseDateExpression(text, TODAY), {ok:true,dateISO:TODAY});
  for (const text of ['kal', 'कल', 'ਕੱਲ੍ਹ', 'tomorrow']) assert.deepEqual(parseDateExpression(text, TODAY), {ok:true,dateISO:'2026-11-30'});
  for (const text of ['परसों', 'ਪਰਸੋਂ', 'day after tomorrow']) assert.deepEqual(parseDateExpression(text, TODAY), {ok:true,dateISO:'2026-12-01'});
});

test('Numeric dates and localized month names/digits', () => {
  assert.deepEqual(parseDateExpression('2026-12-05', TODAY), {ok:true,dateISO:'2026-12-05'});
  assert.deepEqual(parseDateExpression('05/12/2026', TODAY), {ok:true,dateISO:'2026-12-05'});
  assert.deepEqual(parseDateExpression('15 December', TODAY), {ok:true,dateISO:'2026-12-15'});
  assert.deepEqual(parseDateExpression('१५ दिसंबर', TODAY), {ok:true,dateISO:'2026-12-15'});
  assert.deepEqual(parseDateExpression('੧੫ ਦਸੰਬਰ', TODAY), {ok:true,dateISO:'2026-12-15'});
  assert.deepEqual(parseDateExpression('30 tareekh', TODAY), {ok:true,dateISO:'2026-11-30'});
});

test('weekday resolution and past-date rejection', () => {
  assert.deepEqual(parseDateExpression('Sunday', TODAY), {ok:true,dateISO:TODAY});
  assert.deepEqual(parseDateExpression('सोमवार', TODAY), {ok:true,dateISO:'2026-11-30'});
  assert.deepEqual(parseDateExpression('ਬੁੱਧਵਾਰ', TODAY), {ok:true,dateISO:'2026-12-02'});
  assert.deepEqual(parseDateExpression('2026-11-28', TODAY), {ok:false,reason:'PAST_DATE',dateISO:'2026-11-28'});
  assert.deepEqual(parseDateExpression('15 August', TODAY), {ok:false,reason:'PAST_DATE',dateISO:'2026-08-15'});
  assert.deepEqual(parseDateExpression('Chandigarh se Delhi', TODAY), {ok:false,reason:'UNPARSEABLE'});
});
