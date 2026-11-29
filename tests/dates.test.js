import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getTodayISOInIST,
  isValidISODate,
  compareISODates,
  addDaysISO,
  parseDateExpression
} from '../public/js/dates.js';

const FIXED_TODAY = '2026-11-29';

test('getTodayISOInIST uses Asia/Kolkata (+05:30) rather than UTC', () => {
  const utcEvening = Date.UTC(2026, 10, 29, 20, 0, 0);
  assert.equal(getTodayISOInIST(utcEvening), '2026-11-30');

  const utcBeforeISTMidnight = Date.UTC(2026, 10, 29, 18, 0, 0);
  assert.equal(getTodayISOInIST(utcBeforeISTMidnight), '2026-11-29');
});

test('isValidISODate, compareISODates, and addDaysISO behave deterministically', () => {
  assert.equal(isValidISODate('2026-11-29'), true);
  assert.equal(isValidISODate('2026-02-29'), false);
  assert.equal(isValidISODate('2026-13-01'), false);

  assert.equal(compareISODates('2026-11-28', '2026-11-29'), -1);
  assert.equal(compareISODates('2026-11-29', '2026-11-29'), 0);
  assert.equal(compareISODates('2026-11-30', '2026-11-29'), 1);

  assert.equal(addDaysISO('2026-11-29', 1), '2026-11-30');
  assert.equal(addDaysISO('2026-11-29', 2), '2026-12-01');
  assert.equal(addDaysISO('2026-11-29', -1), '2026-11-28');
});

test('parseDateExpression supports Hindi, Punjabi, and English relative words', () => {
  assert.deepEqual(parseDateExpression('aaj', FIXED_TODAY), { ok: true, dateISO: '2026-11-29' });
  assert.deepEqual(parseDateExpression('आज', FIXED_TODAY), { ok: true, dateISO: '2026-11-29' });
  assert.deepEqual(parseDateExpression('ਅੱਜ', FIXED_TODAY), { ok: true, dateISO: '2026-11-29' });

  assert.deepEqual(parseDateExpression('kal', FIXED_TODAY), { ok: true, dateISO: '2026-11-30' });
  assert.deepEqual(parseDateExpression('कल', FIXED_TODAY), { ok: true, dateISO: '2026-11-30' });
  assert.deepEqual(parseDateExpression('ਕੱਲ੍ਹ', FIXED_TODAY), { ok: true, dateISO: '2026-11-30' });
  assert.deepEqual(parseDateExpression('tomorrow', FIXED_TODAY), { ok: true, dateISO: '2026-11-30' });

  assert.deepEqual(parseDateExpression('परसों', FIXED_TODAY), { ok: true, dateISO: '2026-12-01' });
  assert.deepEqual(parseDateExpression('ਪਰਸੋਂ', FIXED_TODAY), { ok: true, dateISO: '2026-12-01' });
});

test('parseDateExpression supports explicit dates and Gurmukhi/Devanagari digits', () => {
  assert.deepEqual(parseDateExpression('2026-12-05', FIXED_TODAY), { ok: true, dateISO: '2026-12-05' });
  assert.deepEqual(parseDateExpression('05/12/2026', FIXED_TODAY), { ok: true, dateISO: '2026-12-05' });
  assert.deepEqual(parseDateExpression('15 December', FIXED_TODAY), { ok: true, dateISO: '2026-12-15' });
  assert.deepEqual(parseDateExpression('१५ दिसंबर', FIXED_TODAY), { ok: true, dateISO: '2026-12-15' });
  assert.deepEqual(parseDateExpression('੧੫ ਦਸੰਬਰ', FIXED_TODAY), { ok: true, dateISO: '2026-12-15' });
  assert.deepEqual(parseDateExpression('30 tareekh', FIXED_TODAY), { ok: true, dateISO: '2026-11-30' });
});

test('parseDateExpression resolves weekdays to today or upcoming occurrence', () => {
  assert.deepEqual(parseDateExpression('Sunday', FIXED_TODAY), { ok: true, dateISO: '2026-11-29' });
  assert.deepEqual(parseDateExpression('सोमवार', FIXED_TODAY), { ok: true, dateISO: '2026-11-30' });
  assert.deepEqual(parseDateExpression('ਬੁੱਧਵਾਰ', FIXED_TODAY), { ok: true, dateISO: '2026-12-02' });
});

test('parseDateExpression rejects dates in the past', () => {
  assert.deepEqual(parseDateExpression('2026-11-28', FIXED_TODAY), {
    ok: false,
    reason: 'PAST_DATE',
    dateISO: '2026-11-28'
  });
  assert.deepEqual(parseDateExpression('15 August', FIXED_TODAY), {
    ok: false,
    reason: 'PAST_DATE',
    dateISO: '2026-08-15'
  });
  assert.deepEqual(parseDateExpression('10 tareekh', FIXED_TODAY), {
    ok: false,
    reason: 'PAST_DATE',
    dateISO: '2026-11-10'
  });
});

test('parseDateExpression returns UNPARSEABLE for non-date text', () => {
  assert.deepEqual(parseDateExpression('Chandigarh se Delhi', FIXED_TODAY), {
    ok: false,
    reason: 'UNPARSEABLE'
  });
});
