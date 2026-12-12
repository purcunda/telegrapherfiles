import {db} from '@/lib/db';
function clean(s,max=100){if(!s)return null;try{s=decodeURIComponent(s)}catch{}return s.replace(/[\x00-\x1f\x7f]/g,'').slice(0,max)||null}
export function eventDetails(req){
 const h=req.headers,ua=h.get('user-agent')||'',url=new URL(req.url);
 const bot=/bot|crawl|spider|slurp|preview|headless|curl|wget|facebookexternalhit|bingpreview|scanner/i.test(ua);
 const device=bot?'Bot / automated':/iPad|Tablet|Android(?!.*Mobile)/i.test(ua)?'Tablet':/Mobile|iPhone|Android/i.test(ua)?'Mobile':ua?'Desktop':'Unknown';
 const browser=/Edg\//i.test(ua)?'Edge':/OPR\//i.test(ua)?'Opera':/Firefox|FxiOS/i.test(ua)?'Firefox':/Chrome|CriOS/i.test(ua)?'Chrome':/Safari/i.test(ua)?'Safari':'Other / unknown';
 const os=/iPhone|iPad|iPod/i.test(ua)?'iOS / iPadOS':/Android/i.test(ua)?'Android':/Windows/i.test(ua)?'Windows':/Macintosh|Mac OS X/i.test(ua)?'macOS':/Linux/i.test(ua)?'Linux':'Other / unknown';
 let ref=null;try{const r=new URL(h.get('referer'));if(['http:','https:'].includes(r.protocol))ref=clean(r.hostname,200)}catch{}
 const source=url.searchParams.get('src')==='qr'?'QR':ref?'Referral':'Direct / unknown';
 return {country:clean(h.get('x-vercel-ip-country'),2),city:clean(h.get('x-vercel-ip-city')),device,browser,os,ref,source,action:url.searchParams.get('download')==='1'?'Download request':'PDF open',bot};
}
export async function recordVisit(req,slug,version){
 const range=req.headers.get('range');
 if(req.method!=='GET'||(range&&!/^bytes=0-/.test(range))||/prefetch/i.test(req.headers.get('purpose')||'')||/prefetch/i.test(req.headers.get('sec-purpose')||''))return;
 const d=eventDetails(req),sql=db();
 await sql.transaction([
 sql`INSERT INTO visit_events(slug,version_id,country,city,device,browser,os,referrer_host,source,action,is_bot) VALUES(${slug},${version},${d.country},${d.city},${d.device},${d.browser},${d.os},${d.ref},${d.source},${d.action},${d.bot})`,
 sql`UPDATE assets SET visits=visits+1 WHERE slug=${slug}`,
 sql`DELETE FROM visit_events WHERE visited_at < now()-interval '90 days'`
 ]);
}
