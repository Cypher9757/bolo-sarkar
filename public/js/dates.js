import { normalizeText } from './lexicon.js';
const OFFSET=19800000, DAY=86400000;
const TODAY=['aaj','today','आज','ਅੱਜ'], TOMORROW=['kal','tomorrow','कल','ਕੱਲ੍ਹ','ਕੱਲ'], AFTER=['parson','parso','day after tomorrow','परसों','परसो','ਪਰਸੋਂ'];
const MONTHS={1:['january','jan','जनवरी','ਜਨਵਰੀ'],2:['february','feb','फ़रवरी','फरवरी','ਫ਼ਰਵਰੀ','ਫਰਵਰੀ'],3:['march','mar','मार्च','ਮਾਰਚ'],4:['april','apr','अप्रैल','ਅਪ੍ਰੈਲ','ਅਪਰੈਲ'],5:['may','मई','ਮਈ'],6:['june','jun','जून','ਜੂਨ'],7:['july','jul','जुलाई','ਜੁਲਾਈ'],8:['august','aug','अगस्त','ਅਗਸਤ'],9:['september','sep','sept','सितंबर','सितम्बर','ਸਤੰਬਰ'],10:['october','oct','अक्तूबर','अक्टूबर','ਅਕਤूबर'],11:['november','nov','नवंबर','नवम्बर','ਨਵੰਬਰ'],12:['december','dec','दिसंबर','दिसम्बर','ਦਸੰਬਰ']};
const WEEKDAYS={0:['sunday','ravivar','itwaar','रविवार','इतवार','ਐਤਵਾਰ'],1:['monday','somvar','somwar','सोमवार','ਸੋਮਵਾਰ'],2:['tuesday','mangalvar','mangalwar','मंगलवार','ਮੰਗਲਵਾਰ'],3:['wednesday','budhvar','budhwar','बुधवार','ਬੁੱਧਵਾਰ'],4:['thursday','guruvar','brihaspativar','veervar','गुरुवार','वीरवार','ਵੀਰਵਾਰ'],5:['friday','shukravar','shukrawar','शुक्रवार','ਸ਼ੁੱਕਰਵਾਰ'],6:['saturday','shanivar','shaniwar','शनिवार','ਸ਼ਨਿੱਚਰਵਾਰ','ਸ਼ਨੀਵਾਰ']};
const ascii=s=>s.replace(/[०-९]/g,c=>'0123456789'['०१२३४५६७८९'.indexOf(c)]).replace(/[੦-੯]/g,c=>'0123456789'['੦੧੨੩੪੫੬੭੮੯'.indexOf(c)]);
const pad=n=>String(n).padStart(2,'0'); const iso=(y,m,d)=>`${String(y).padStart(4,'0')}-${pad(m)}-${pad(d)}`;
export function getTodayISOInIST(now=Date.now()){const t=new Date((now instanceof Date?now.getTime():Number(now))+OFFSET);return iso(t.getUTCFullYear(),t.getUTCMonth()+1,t.getUTCDate());}
export function isValidISODate(s){if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s))return false;const [y,m,d]=s.split('-').map(Number),t=new Date(Date.UTC(y,m-1,d));return t.getUTCFullYear()===y&&t.getUTCMonth()===m-1&&t.getUTCDate()===d;}
export function compareISODates(a,b){return a<b?-1:a>b?1:0;}
export function addDaysISO(s,n){if(!isValidISODate(s)||!Number.isInteger(n))throw new Error('Invalid date or day offset');const [y,m,d]=s.split('-').map(Number),t=new Date(Date.UTC(y,m-1,d)+n*DAY);return iso(t.getUTCFullYear(),t.getUTCMonth()+1,t.getUTCDate());}
function finish(s,today){if(!isValidISODate(s))return {ok:false,reason:'UNPARSEABLE'};return compareISODates(s,today)<0?{ok:false,reason:'PAST_DATE',dateISO:s}:{ok:true,dateISO:s};}
function token(s,list){const w=s.split(' ');return list.some(x=>x.includes(' ')?s.includes(x):w.includes(x));}
export function parseDateExpression(text,todayISO){if(!isValidISODate(todayISO))throw new Error(`Invalid todayISO: ${todayISO}`);if(typeof text!=='string'||!text.trim())return {ok:false,reason:'UNPARSEABLE'};const n=normalizeText(ascii(text)),[y,m,d]=todayISO.split('-').map(Number);if(token(n,AFTER))return {ok:true,dateISO:addDaysISO(todayISO,2)};if(token(n,TOMORROW))return {ok:true,dateISO:addDaysISO(todayISO,1)};if(token(n,TODAY))return {ok:true,dateISO:todayISO};
let a=n.match(/(?:^|\s)(\d{4})-(\d{1,2})-(\d{1,2})(?:$|\s)/);if(a)return finish(iso(+a[1],+a[2],+a[3]),todayISO);
a=n.match(/(?:^|\s)(\d{1,2})[/-](\d{1,2})[/-](\d{4})(?:$|\s)/);if(a)return finish(iso(+a[3],+a[2],+a[1]),todayISO);
a=n.match(/(?:^|\s)(\d{1,2})[/-](\d{1,2})(?:$|\s)/);if(a)return finish(iso(y,+a[2],+a[1]),todayISO);
for(const [mn,aliases] of Object.entries(MONTHS)){
  const foundMonth = aliases.find(alias => n.includes(alias));
  if(foundMonth){
    let mat = n.match(/(?:^|\s)(\d{1,2})(?:st|nd|rd|th)?\s+[^\d\s]+(?:\s+(\d{4}))?(?=\s|$)/u);
    if(mat) return finish(iso(mat[2] ? +mat[2] : y, +mn, +mat[1]), todayISO);
    mat = n.match(/(?:^|\s)[^\d\s]+\s+(\d{1,2})(?:st|nd|rd|th)?(?:\s+(\d{4}))?(?=\s|$)/u);
    if(mat) return finish(iso(mat[2] ? +mat[2] : y, +mn, +mat[1]), todayISO);
  }
}
a=n.match(/(?:^|\s)(\d{1,2})(?:st|nd|rd|th)?\s*(?:tareekh|tarikh|तारीख|तारीक|ਤਰੀਕ|ਤਾਰੀਖ)(?=\s|$)/u);if(a)return finish(iso(y,m,+a[1]),todayISO);
for(const [wd,aliases] of Object.entries(WEEKDAYS)){if(aliases.some(x=>n.split(' ').includes(x))){const delta=(+wd-new Date(Date.UTC(y,m-1,d)).getUTCDay()+7)%7;return {ok:true,dateISO:addDaysISO(todayISO,delta)};}}return {ok:false,reason:'UNPARSEABLE'};}
