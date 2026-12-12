import {createHash,randomBytes,createCipheriv,createDecipheriv} from 'node:crypto';
export const campaignAlias=code=>createHash('md5').update(code).digest('hex').slice(0,20);
export const isAlias=s=>typeof s==='string'&&/^[0-9a-f]{20}$/.test(s);
const cookie='tg_qr_handoff';
const key=secret=>createHash('sha256').update('telegrapher-qr-handoff-v1\0'+secret).digest();
export function sealContext(slug,campaign,qa,secret,now=Date.now()){
 if(!secret)throw Error('QR handoff not configured');
 const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key(secret),iv);
 const data=Buffer.concat([cipher.update(JSON.stringify({slug,campaign,qa,exp:now+120000})),cipher.final()]);
 return Buffer.concat([iv,cipher.getAuthTag(),data]).toString('base64url');
}
export function openContext(token,slug,secret,now=Date.now()){
 if(!secret||!token||token.length>1000)return null;
 try{const b=Buffer.from(token,'base64url');if(b.length<29)return null;const d=createDecipheriv('aes-256-gcm',key(secret),b.subarray(0,12));d.setAuthTag(b.subarray(12,28));const p=JSON.parse(Buffer.concat([d.update(b.subarray(28)),d.final()]).toString());if(p.slug!==slug||!Number.isFinite(p.exp)||p.exp<=now||p.exp>now+120000||!(p.campaign===null||/^[a-f0-9]{24}$/.test(p.campaign)))return null;return p}catch{return null}
}
export function readContext(req,slug){const token=(req.headers.get('cookie')||'').split(';').map(s=>s.trim()).find(s=>s.startsWith(cookie+'='))?.slice(cookie.length+1);return openContext(token,slug,process.env.NEXTAUTH_SECRET)}
export function clearContext(slug){return cookie+'=; Max-Age=0; Path=/'+slug+'; HttpOnly; Secure; SameSite=Lax'}
export function handoff(req,slug,campaign=null){const u=new URL(req.url),dest='/'+slug+(u.searchParams.get('download')==='1'?'?download=1':'');const headers=new Headers({Location:dest,'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer','X-Robots-Tag':'noindex'});if(req.method==='GET')headers.set('Set-Cookie',cookie+'='+sealContext(slug,campaign,u.searchParams.get('src')==='qa',process.env.NEXTAUTH_SECRET)+'; Max-Age=120; Path=/'+slug+'; HttpOnly; Secure; SameSite=Lax');return new Response(null,{status:302,headers})}
