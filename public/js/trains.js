/**
 * Simulated sample train dataset and deterministic search/selection helpers.
 * Never represents live schedules, availability, or bookable fares.
 * Pure, DOM-free ES module.
 */

import { ORDINALS, TRAIN_NAME_ALIASES, normalizeText } from './lexicon.js';

/**
 * Exact time-window boundaries (inclusive, 24-hour HH:MM):
 * - morning:   05:00 – 11:59
 * - afternoon: 12:00 – 16:59
 * - evening:   17:00 – 20:59
 * - night:     21:00 – 04:59
 */
export const TIME_WINDOW_RANGES = {
  morning: { startMinutes: 5 * 60, endMinutes: 11 * 60 + 59 },
  afternoon: { startMinutes: 12 * 60, endMinutes: 16 * 60 + 59 },
  evening: { startMinutes: 17 * 60, endMinutes: 20 * 60 + 59 },
  night: { startMinutes: 21 * 60, endMinutes: 4 * 60 + 59 }
};

/**
 * Classifies a 24h HH:MM departure time into 'morning' | 'afternoon' | 'evening' | 'night'.
 * @param {string} departureTime
 * @returns {'morning'|'afternoon'|'evening'|'night'}
 */
export function classifyTimeWindow(departureTime) {
  const [hh, mm] = String(departureTime).split(':').map(Number);
  const mins = hh * 60 + mm;
  if (mins >= 5 * 60 && mins <= 11 * 60 + 59) return 'morning';
  if (mins >= 12 * 60 && mins <= 16 * 60 + 59) return 'afternoon';
  if (mins >= 17 * 60 && mins <= 20 * 60 + 59) return 'evening';
  return 'night';
}

export const SAMPLE_TRAINS = Object.freeze([
  Object.freeze({
    id: 'CDG_SHATABDI',
    number: '12006',
    name: 'Shatabdi Express',
    from: 'CHANDIGARH',
    to: 'DELHI',
    arrivalStation: 'New Delhi',
    arrivalStationCode: 'NDLS',
    departureTime: '06:45',
    arrivalTime: '09:50',
    travelClass: 'CC',
    fareINR: 1150,
    timeWindow: 'morning',
    isSimulated: true
  }),
  Object.freeze({
    id: 'CDG_INTERCITY',
    number: '14508',
    name: 'Intercity Express',
    from: 'CHANDIGARH',
    to: 'DELHI',
    arrivalStation: 'Old Delhi',
    arrivalStationCode: 'DLI',
    departureTime: '17:30',
    arrivalTime: '21:55',
    travelClass: 'SL',
    fareINR: 190,
    timeWindow: 'evening',
    isSimulated: true
  }),
  Object.freeze({
    id: 'UMB_SHATABDI',
    number: '12012',
    name: 'Shatabdi Express',
    from: 'AMBALA',
    to: 'DELHI',
    arrivalStation: 'New Delhi',
    arrivalStationCode: 'NDLS',
    departureTime: '07:30',
    arrivalTime: '10:05',
    travelClass: 'CC',
    fareINR: 885,
    timeWindow: 'morning',
    isSimulated: true
  }),
  Object.freeze({
    id: 'UMB_JAN_SHATABDI',
    number: '12058',
    name: 'Jan Shatabdi',
    from: 'AMBALA',
    to: 'DELHI',
    arrivalStation: 'Old Delhi',
    arrivalStationCode: 'DLI',
    departureTime: '16:20',
    arrivalTime: '19:15',
    travelClass: 'CC',
    fareINR: 395,
    timeWindow: 'afternoon',
    isSimulated: true
  }),
  Object.freeze({
    id: 'PTA_INTERCITY',
    number: '14506',
    name: 'Intercity Express',
    from: 'PATIALA',
    to: 'DELHI',
    arrivalStation: 'Old Delhi',
    arrivalStationCode: 'DLI',
    departureTime: '05:50',
    arrivalTime: '10:40',
    travelClass: 'SL',
    fareINR: 170,
    timeWindow: 'morning',
    isSimulated: true
  }),
  Object.freeze({
    id: 'PTA_EXPRESS',
    number: '14626',
    name: 'Express',
    from: 'PATIALA',
    to: 'DELHI',
    arrivalStation: 'New Delhi',
    arrivalStationCode: 'NDLS',
    departureTime: '15:10',
    arrivalTime: '19:50',
    travelClass: '3A',
    fareINR: 720,
    timeWindow: 'afternoon',
    isSimulated: true
  })
]);

const SUPPORTED_ORIGINS = new Set(['CHANDIGARH', 'AMBALA', 'PATIALA']);

/**
 * Searches simulated trains for a validated journey query.
 * Delhi ('DELHI') matches all Delhi arrival stations (New Delhi and Old Delhi).
 *
 * @param {{ from: string, to: string, date: string, timePreference?: string }} query
 * @returns {{ supportedRoute: boolean, trains: ReadonlyArray<object> }}
 */
export function searchTrains(query) {
  if (!query || !query.from || !query.to) {
    return { supportedRoute: false, trains: [] };
  }

  const isSupported = SUPPORTED_ORIGINS.has(query.from) && query.to === 'DELHI';
  if (!isSupported) {
    return { supportedRoute: false, trains: [] };
  }

  const routeTrains = SAMPLE_TRAINS.filter(
    (t) => t.from === query.from && t.to === query.to
  );

  const pref = query.timePreference || 'any';
  if (pref === 'any') {
    return { supportedRoute: true, trains: routeTrains };
  }

  const filtered = routeTrains.filter((t) => t.timeWindow === pref);
  return { supportedRoute: true, trains: filtered };
}

/**
 * Resolves a train selection from the currently displayed result list by 1-based index,
 * train ID, or unambiguous train name alias.
 * Ambiguous aliases like generic "Express" return null when multiple trains match.
 *
 * @param {ReadonlyArray<object>} trains
 * @param {{ index?: number, nameOrId?: string }} selection
 * @returns {object | null}
 */
export function matchTrainSelection(trains, selection) {
  if (!Array.isArray(trains) || trains.length === 0 || !selection) {
    return null;
  }

  if (typeof selection.index === 'number' && Number.isInteger(selection.index)) {
    return trains[selection.index - 1] || null;
  }

  if (typeof selection.nameOrId !== 'string' || !selection.nameOrId.trim()) {
    return null;
  }

  const raw = selection.nameOrId.trim();
  const byId = trains.find((t) => t.id === raw);
  if (byId) return byId;

  const norm = normalizeText(raw);
  const words = norm.split(' ');

  // Check ordinal words if passed as string
  for (const [idxStr, aliases] of Object.entries(ORDINALS)) {
    const idx = Number(idxStr);
    if (aliases.some((a) => words.includes(a))) {
      return trains[idx - 1] || null;
    }
  }

  // Check canonical train name aliases (longest/most specific alias first)
  let matchedCanonicalName = null;
  let bestAliasLen = 0;

  for (const [canonicalName, aliases] of Object.entries(TRAIN_NAME_ALIASES)) {
    for (const alias of aliases) {
      const matched = alias.includes(' ')
        ? norm.includes(alias)
        : words.includes(alias);
      if (matched && alias.length > bestAliasLen) {
        bestAliasLen = alias.length;
        matchedCanonicalName = canonicalName;
      }
    }
  }

  if (!matchedCanonicalName) return null;

  // Guard against ambiguous generic "Express"
  if (matchedCanonicalName === 'Express') {
    const expressContaining = trains.filter((t) =>
      t.name.toLowerCase().includes('express')
    );
    if (expressContaining.length > 1) {
      return null;
    }
    const exactExpress = trains.filter((t) => t.name === 'Express');
    return exactExpress.length === 1 ? exactExpress[0] : null;
  }

  const matches = trains.filter((t) => t.name === matchedCanonicalName);
  return matches.length === 1 ? matches[0] : null;
}
