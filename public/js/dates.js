/**
 * Pure IST (Asia/Kolkata, UTC+05:30) date utilities and multilingual date parser.
 * Never uses local system timezone. Pure, DOM-free ES module.
 */
import { normalizeText } from './lexicon.js';
const IST_OFFSET_MS = (5 * 60 + 30) * 60 * 1000;
const DAY_MS = 86400000;
const TODAY_TOKENS = ['aaj', 'today', 'आज', 'ਅੱਜ'];
const TOMORROW_TOKENS = ['kal', 'tomorrow', 'कल', 'ਕੱਲ੍ਹ', 'ਕੱਲ'];
const DAY_AFTER_TOKENS = ['parson', 'parso', 'day after tomorrow', 'परसों', 'परसो', 'ਪਰਸੋਂ'];
const MONTH_ALIASES = {
  1: ['january', 'jan', 'जनवरी', 'ਜਨਵਰੀ'], 2: ['february', 'feb', 'फ़रवरी', 'फरवरी', 'ਫ਼ਰਵਰੀ', 'ਫਰਵਰੀ'],
  3: ['march', 'mar', 'मार्च', 'ਮਾਰਚ'], 4: ['april', 'apr', 'अप्रैल', 'ਅਪ੍ਰੈਲ', 'ਅਪਰੈਲ'],
  5: ['may', 'मई', 'ਮਈ'], 6: ['june', 'jun', 'जून', 'ਜੂਨ'], 7: ['july', 'jul', 'जुलाई', 'ਜੁਲਾਈ'],
  8: ['august', 'aug', 'अगस्त', 'ਅਗਸਤ'], 9: ['september', 'sep', 'sept', 'सितंबर', 'सितम्बर', 'ਸਤੰਬਰ'],
  10: ['october', 'oct', 'अक्तूबर', 'अक्टूबर', 'ਅਕਤੂਬਰ'], 11: ['november', 'nov', 'नवंबर', 'नवम्बर', 'ਨਵੰਬਰ'],
  12: ['december', 'dec', 'दिसंबर', 'दिसम्बर', 'ਦਸੰਬਰ']
};
const WEEKDAY_ALIASES = {
  0: ['sunday', 'ravivar', 'itwaar', 'रविवार', 'इतवार', 'ਐਤਵਾਰ'], 1: ['monday', 'somvar', 'somwar', 'सोमवार', 'ਸੋਮਵਾਰ'],
  2: ['tuesday', 'mangalvar', 'mangalwar', 'मंगलवार', 'ਮੰਗਲਵਾਰ'], 3: ['wednesday', 'budhvar', 'budhwar', 'बुधवार', 'ਬੁੱਧਵਾਰ'],
  4: ['thursday', 'guruvar', 'brihaspativar', 'veervar', 'गुरुवार', 'वीरवार', 'ਵੀਰਵਾਰ'],
  5: ['friday', 'shukravar', 'shukrawar', 'शुक्रवार', 'ਸ਼ੁੱਕਰਵਾਰ'],
  6: ['saturday', 'shanivar', 'shaniwar', 'शनिवार', 'ਸ਼ਨਿੱਚਰਵਾਰ', 'ਸ਼ਨੀਵਾਰ']
};
const DEVANAGARI_DIGITS = '०१२३४५६७८९';
const GURMUKHI_DIGITS = '੦੧੨੩੪੫੬੭੮੯';
function toAsciiDigits(str) {
  return str.replace(/[०-९]/g, (ch) => String(DEVANAGARI_DIGITS.indexOf(ch))).replace(/[੦-੯]/g, (ch) => String(GURMUKHI_DIGITS.indexOf(ch)));
}
function pad2(n) { return String(n).padStart(2, '0'); }
function formatUTCDateParts(year, month, day) { return `${String(year).padStart(4, '0')}-${pad2(month)}-${pad2(day)}`; }
export function getTodayISOInIST(now = Date.now()) {
  const epochMs = now instanceof Date ? now.getTime() : Number(now);
  const istDate = new Date(epochMs + IST_OFFSET_MS);
  return formatUTCDateParts(istDate.getUTCFullYear(), istDate.getUTCMonth() + 1, istDate.getUTCDate());
}
export function isValidISODate(iso) {
  if (typeof iso !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  const [y, m, d] = iso.split('-').map(Number);
  if (m < 1 || m > 12 || d < 1 || d > 31) return false;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}
export function compareISODates(a, b) { if (a < b) return -1; if (a > b) return 1; return 0; }
export function addDaysISO(iso, days) {
  if (!isValidISODate(iso)) throw new Error(`Invalid ISO date: ${iso}`);
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d) + days * DAY_MS);
  return formatUTCDateParts(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
}
function finalizeCandidate(dateISO, todayISO) {
  if (!isValidISODate(dateISO)) return { ok: false, reason: 'UNPARSEABLE' };
  if (compareISODates(dateISO, todayISO) < 0) return { ok: false, reason: 'PAST_DATE', dateISO };
  return { ok: true, dateISO };
}
function containsToken(normalized, tokens) {
  const words = normalized.split(' ');
  return tokens.some((tok) => tok.includes(' ') ? normalized.includes(tok) : words.includes(tok));
}
function matchMonth(normalized) {
  const words = normalized.split(' ');
  for (const [monthStr, aliases] of Object.entries(MONTH_ALIASES)) for (const alias of aliases) if (words.includes(alias)) return Number(monthStr);
  return null;
}
function matchWeekday(normalized) {
  const words = normalized.split(' ');
  for (const [dayStr, aliases] of Object.entries(WEEKDAY_ALIASES)) for (const alias of aliases) if (words.includes(alias)) return Number(dayStr);
  return null;
}
export function parseDateExpression(text, todayISO) {
  if (!isValidISODate(todayISO)) throw new Error(`Invalid todayISO: ${todayISO}`);
  if (typeof text !== 'string' || !text.trim()) return { ok: false, reason: 'UNPARSEABLE' };
  const normalized = normalizeText(toAsciiDigits(text));
  const [todayY, todayM, todayD] = todayISO.split('-').map(Number);
  if (containsToken(normalized, DAY_AFTER_TOKENS)) return { ok: true, dateISO: addDaysISO(todayISO, 2) };
  if (containsToken(normalized, TOMORROW_TOKENS)) return { ok: true, dateISO: addDaysISO(todayISO, 1) };
  if (containsToken(normalized, TODAY_TOKENS)) return { ok: true, dateISO: todayISO };
  const isoMatch = normalized.match(/\b(\d{4})-(\d{1,2})-(\d{1,2})\b/);
  if (isoMatch) return finalizeCandidate(formatUTCDateParts(Number(isoMatch[1]), Number(isoMatch[2]), Number(isoMatch[3])), todayISO);
  const dmyFullMatch = normalized.match(/\b(\d{1,2})[/-](\d{1,2})[/-](\d{4})\b/);
  if (dmyFullMatch) return finalizeCandidate(formatUTCDateParts(Number(dmyFullMatch[3]), Number(dmyFullMatch[2]), Number(dmyFullMatch[1])), todayISO);
  const dmyShortMatch = normalized.match(/\b(\d{1,2})[/-](\d{1,2})\b/);
  if (dmyShortMatch) return finalizeCandidate(formatUTCDateParts(todayY, Number(dmyShortMatch[2]), Number(dmyShortMatch[1])), todayISO);
  const monthNum = matchMonth(normalized);
  if (monthNum !== null) {
    const dayBeforeMonth = normalized.match(/\b(\d{1,2})(?:st|nd|rd|th)?\s+[^\d\s]+(?:\s+(\d{4}))?(?!\d)/);
    const monthBeforeDay = normalized.match(/[^\d\s]+\s+(\d{1,2})(?:st|nd|rd|th)?(?:\s+(\d{4}))?\b/);
    const dayMatch = dayBeforeMonth || monthBeforeDay;
    if (dayMatch) return finalizeCandidate(formatUTCDateParts(dayMatch[2] ? Number(dayMatch[2]) : todayY, monthNum, Number(dayMatch[1])), todayISO);
  }
  const tareekhMatch = normalized.match(/\b(\d{1,2})(?:st|nd|rd|th)?\s*(?:tareekh|tarikh|तारीख|तारीक|ਤਰੀਕ|ਤਾਰੀਖ)(?=\s|$)/);
  if (tareekhMatch) return finalizeCandidate(formatUTCDateParts(todayY, todayM, Number(tareekhMatch[1])), todayISO);
  const targetWeekday = matchWeekday(normalized);
  if (targetWeekday !== null) {
    const todayWeekday = new Date(Date.UTC(todayY, todayM - 1, todayD)).getUTCDay();
    const delta = (targetWeekday - todayWeekday + 7) % 7;
    return { ok: true, dateISO: addDaysISO(todayISO, delta) };
  }
  return { ok: false, reason: 'UNPARSEABLE' };
}
