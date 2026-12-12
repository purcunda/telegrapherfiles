import {db,validSlug} from '@/lib/db';
import {activateScheduled} from '@/lib/enterprise';
import {isAlias,handoff} from '@/lib/qr-context.mjs';
export const dynamic='force-dynamic';
export async function GET(req,{params}){
 const {alias}=await params;if(!isAlias(alias))return new Response('Campaign not found',{status:404,headers:{'Cache-Control':'no-store'}});
 try{await activateScheduled().catch(()=>{});const [c]=await db()`SELECT c.slug,c.code FROM campaigns c JOIN assets a ON a.slug=c.slug WHERE left(md5(c.code),20)=${alias} AND c.enabled AND (c.expires_at IS NULL OR c.expires_at>now()) AND a.published AND a.archived_at IS NULL AND a.active_version IS NOT NULL`;
 if(!c||!validSlug(c.slug))return new Response('Campaign expired or unavailable',{status:410,headers:{'Cache-Control':'no-store'}});
 return handoff(req,c.slug,c.code);
 }catch(e){console.warn('[qr] unavailable',e?.name||'Error');return new Response('Resource temporarily unavailable',{status:503,headers:{'Cache-Control':'no-store'}})}
}
export const HEAD=GET;
