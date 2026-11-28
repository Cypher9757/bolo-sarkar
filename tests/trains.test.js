import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SAMPLE_TRAINS, TIME_WINDOW_RANGES, classifyTimeWindow,
  searchTrains, matchTrainSelection
} from '../public/js/trains.js';

test('six sample trains are explicitly simulated and time windows match', () => {
  assert.equal(SAMPLE_TRAINS.length, 6);
  for (const train of SAMPLE_TRAINS) {
    assert.equal(train.isSimulated, true);
    assert.equal(train.timeWindow, classifyTimeWindow(train.departureTime));
    assert.ok(['New Delhi','Old Delhi'].includes(train.arrivalStation));
  }
  assert.equal(TIME_WINDOW_RANGES.morning.startMinutes, 300);
  assert.equal(TIME_WINDOW_RANGES.night.endMinutes, 299);
});

test('time-window boundaries are inclusive', () => {
  assert.equal(classifyTimeWindow('04:59'), 'night');
  assert.equal(classifyTimeWindow('05:00'), 'morning');
  assert.equal(classifyTimeWindow('11:59'), 'morning');
  assert.equal(classifyTimeWindow('12:00'), 'afternoon');
  assert.equal(classifyTimeWindow('16:59'), 'afternoon');
  assert.equal(classifyTimeWindow('17:00'), 'evening');
  assert.equal(classifyTimeWindow('20:59'), 'evening');
  assert.equal(classifyTimeWindow('21:00'), 'night');
});

test('supported routes include all station-specific Delhi arrivals', () => {
  const result = searchTrains({from:'CHANDIGARH',to:'DELHI',date:'2026-11-30'});
  assert.equal(result.supportedRoute, true);
  assert.equal(result.trains.length, 2);
  assert.deepEqual(result.trains.map(t=>t.arrivalStation), ['New Delhi','Old Delhi']);
  assert.equal(searchTrains({from:'AMBALA',to:'DELHI'}).trains.length, 2);
  assert.equal(searchTrains({from:'PATIALA',to:'DELHI'}).trains.length, 2);
});

test('time preference filtering and unsupported routes', () => {
  assert.equal(searchTrains({from:'CHANDIGARH',to:'DELHI',timePreference:'morning'}).trains[0].id, 'CDG_SHATABDI');
  assert.equal(searchTrains({from:'PATIALA',to:'DELHI',timePreference:'afternoon'}).trains[0].id, 'PTA_EXPRESS');
  assert.deepEqual(searchTrains({from:'DELHI',to:'CHANDIGARH'}), {supportedRoute:false,trains:[]});
});

test('selection supports ordinals and specific aliases, rejects ambiguous Express', () => {
  const cdg = searchTrains({from:'CHANDIGARH',to:'DELHI'}).trains;
  assert.equal(matchTrainSelection(cdg,{index:1}).id,'CDG_SHATABDI');
  assert.equal(matchTrainSelection(cdg,{nameOrId:'दूसरी'}).id,'CDG_INTERCITY');
  assert.equal(matchTrainSelection(cdg,{nameOrId:'ਪਹਿਲੀ'}).id,'CDG_SHATABDI');
  assert.equal(matchTrainSelection(cdg,{nameOrId:'Shatabdi'}).id,'CDG_SHATABDI');
  assert.equal(matchTrainSelection(cdg,{nameOrId:'Express'}),null);
  const pta = searchTrains({from:'PATIALA',to:'DELHI'}).trains;
  assert.equal(matchTrainSelection(pta,{nameOrId:'Express'}),null);
  assert.equal(matchTrainSelection(pta,{nameOrId:'Intercity'}).id,'PTA_INTERCITY');
});
