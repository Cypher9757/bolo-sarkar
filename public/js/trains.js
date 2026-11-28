/**
 * Simulated sample train dataset and deterministic search/selection helpers.
 * Never represents live schedules, availability, or bookable fares.
 * Pure, DOM-free ES module.
 */
import { ORDINALS, TRAIN_NAME_ALIASES, normalizeText } from './lexicon.js';
export const TIME_WINDOW_RANGES = {
 morning:{startMinutes:5*60,endMinutes:11*60+59},
 afternoon:{startMinutes:12*60,endMinutes:16*60+59},
 evening:{startMinutes:17*60,endMinutes:20*60+59},
 night:{startMinutes:21*60,endMinutes:4*60+59}
};
export function classifyTimeWindow(departureTime) {
 const [hh,mm]=String(departureTime).split(':').map(Number), mins=hh*60+mm;
 if(mins>=300&&mins<=719)return 'morning';
 if(mins>=720&&mins<=1019)return 'afternoon';
 if(mins>=1020&&mins<=1259)return 'evening';
 return 'night';
}
export const SAMPLE_TRAINS=Object.freeze([
 Object.freeze({id:'CDG_SHATABDI',number:'12006',name:'Shatabdi Express',from:'CHANDIGARH',to:'DELHI',arrivalStation:'New Delhi',arrivalStationCode:'NDLS',departureTime:'06:45',arrivalTime:'09:50',travelClass:'CC',fareINR:1150,timeWindow:'morning',isSimulated:true}),
 Object.freeze({id:'CDG_INTERCITY',number:'14508',name:'Intercity Express',from:'CHANDIGARH',to:'DELHI',arrivalStation:'Old Delhi',arrivalStationCode:'DLI',departureTime:'17:30',arrivalTime:'21:55',travelClass:'SL',fareINR:190,timeWindow:'evening',isSimulated:true}),
 Object.freeze({id:'UMB_SHATABDI',number:'12012',name:'Shatabdi Express',from:'AMBALA',to:'DELHI',arrivalStation:'New Delhi',arrivalStationCode:'NDLS',departureTime:'07:30',arrivalTime:'10:05',travelClass:'CC',fareINR:885,timeWindow:'morning',isSimulated:true}),
 Object.freeze({id:'UMB_JAN_SHATABDI',number:'12058',name:'Jan Shatabdi',from:'AMBALA',to:'DELHI',arrivalStation:'Old Delhi',arrivalStationCode:'DLI',departureTime:'16:20',arrivalTime:'19:15',travelClass:'CC',fareINR:395,timeWindow:'afternoon',isSimulated:true}),
 Object.freeze({id:'PTA_INTERCITY',number:'14506',name:'Intercity Express',from:'PATIALA',to:'DELHI',arrivalStation:'Old Delhi',arrivalStationCode:'DLI',departureTime:'05:50',arrivalTime:'10:40',travelClass:'SL',fareINR:170,timeWindow:'morning',isSimulated:true}),
 Object.freeze({id:'PTA_EXPRESS',number:'14626',name:'Express',from:'PATIALA',to:'DELHI',arrivalStation:'New Delhi',arrivalStationCode:'NDLS',departureTime:'15:10',arrivalTime:'19:50',travelClass:'3A',fareINR:720,timeWindow:'afternoon',isSimulated:true})
]);
const SUPPORTED_ORIGINS=new Set(['CHANDIGARH','AMBALA','PATIALA']);
export function searchTrains(query) {
 if(!query||!query.from||!query.to)return {supportedRoute:false,trains:[]};
 if(!SUPPORTED_ORIGINS.has(query.from)||query.to!=='DELHI')return {supportedRoute:false,trains:[]};
 const route=SAMPLE_TRAINS.filter(t=>t.from===query.from&&t.to===query.to),pref=query.timePreference||'any';
 return {supportedRoute:true,trains:pref==='any'?route:route.filter(t=>t.timeWindow===pref)};
}
export function matchTrainSelection(trains,selection) {
 if(!Array.isArray(trains)||!trains.length||!selection)return null;
 if(typeof selection.index==='number'&&Number.isInteger(selection.index))return trains[selection.index-1]||null;
 if(typeof selection.nameOrId!=='string'||!selection.nameOrId.trim())return null;
 const raw=selection.nameOrId.trim(),byId=trains.find(t=>t.id===raw);
 if(byId)return byId;
 const norm=normalizeText(raw),words=norm.split(' ');
 for(const [idxStr,aliases] of Object.entries(ORDINALS)){const idx=Number(idxStr);if(aliases.some(a=>words.includes(a)))return trains[idx-1]||null;}
 let matchedCanonicalName=null,bestAliasLen=0;
 for(const [name,aliases] of Object.entries(TRAIN_NAME_ALIASES))for(const alias of aliases){const matched=alias.includes(' ')?norm.includes(alias):words.includes(alias);if(matched&&alias.length>bestAliasLen){bestAliasLen=alias.length;matchedCanonicalName=name;}}
 if(!matchedCanonicalName)return null;
 if(matchedCanonicalName==='Express'){const containing=trains.filter(t=>t.name.toLowerCase().includes('express'));if(containing.length>1)return null;const exact=trains.filter(t=>t.name==='Express');return exact.length===1?exact[0]:null;}
 const matches=trains.filter(t=>t.name===matchedCanonicalName);return matches.length===1?matches[0]:null;
}
