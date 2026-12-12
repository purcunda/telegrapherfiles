import {userAgentFromString} from 'next/server.js';
const clean=(s,max=100)=>{if(typeof s!=='string'||!s.trim())return null;try{s=decodeURIComponent(s)}catch{}return s.replace(/[\x00-\x1f\x7f]/g,'').trim().slice(0,max)||null};
const version=s=>typeof s==='string'&&/^\d+(?:[._]\d+){0,4}$/.test(s)?s.replaceAll('_','.'):null;
function timezone(s){try{if(s){new Intl.DateTimeFormat('en',{timeZone:s});return s}}catch{}return null}
export function eventDetails(req,status=200){
 const h=req.headers,ua=h.get('user-agent')||'',url=new URL(req.url),p=userAgentFromString(ua.slice(0,2048));
 const bot=!!p.isBot||/bot|crawl|spider|slurp|preview|headless|curl|wget|facebookexternalhit|bingpreview|scanner|python-requests|node-fetch|undici|postmanruntime/i.test(ua);
 const browser=clean(p.browser?.name,50),os=clean(p.os?.name,50);
 const known=!!browser&&/Chrome|Chromium|Firefox|Safari|Edge|Opera|Samsung Internet|Brave|Vivaldi|IE|Internet Explorer/i.test(browser);
 const type=p.device?.type;
 const device=bot?'Automated':type==='mobile'?'Mobile':type==='tablet'?'Tablet':type?clean(type,30):known&&os?'Desktop / reported':'Not reported';
 const countryRaw=clean(h.get('x-vercel-ip-country'),2)?.toUpperCase();
 const country=countryRaw&&/^[A-Z]{2}$/.test(countryRaw)&&!['XX','ZZ'].includes(countryRaw)?countryRaw:null;
 const region=clean(h.get('x-vercel-ip-country-region'),30);
 const city=clean(h.get('x-vercel-ip-city'));
 const tz=timezone(clean(h.get('x-vercel-ip-timezone'),80));
 const lang=h.get('accept-language')?.split(',')[0]?.split(';')[0]?.trim();
 const language=lang&&/^[A-Za-z]{2,8}(?:-[A-Za-z0-9]{1,8}){0,3}$/.test(lang)?lang:null;
 let ref=null;try{const r=new URL(h.get('referer'));if(['http:','https:'].includes(r.protocol))ref=clean(r.hostname,200)}catch{}
 const tag=url.searchParams.get('src');
 const traffic=tag==='qa'?'Declared test':bot?'Likely automated':known?'Browser reported':'Unclassified';
 const source=tag==='qa'?'QA tagged':tag==='qr'?'QR tagged':ref===url.hostname?'Portal':ref?'Referral':'Direct / unavailable';
 const range=h.get('range');
 return {country,region,city,tz,device,browser:browser||'Not reported',browserVersion:version(p.browser?.version),os:os||'Not reported',osVersion:version(p.os?.version),language,ref,source,action:url.searchParams.get('download')==='1'?'Download request':'PDF open',bot,traffic,status,requestKind:range?'Initial range':'Full request',geoQuality:country?(city?'Country + city':'Country only'):'Unavailable',agentQuality:known&&os?'Browser + OS':browser||os?'Partial':'Unavailable'};
}
export function shouldRecord(req){const range=req.headers.get('range');return req.method==='GET'&&(!range||/^bytes=0-/.test(range))&&!/prefetch|prerender/i.test(req.headers.get('purpose')||'')&&!/prefetch|prerender/i.test(req.headers.get('sec-purpose')||'')}
