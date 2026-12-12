import {handoff,readContext,clearContext} from '@/lib/qr-context.mjs';
import {shouldRecord} from '@/lib/visit-parser.mjs';
import {activateScheduled} from '@/lib/enterprise';
import {db,validSlug} from '@/lib/db';
import {servePdf} from '@/lib/pdf-proxy';
import {recordVisit} from '@/lib/visits';
export const dynamic='force-dynamic';
export const runtime='nodejs';
export const maxDuration=120;
async function serve(req,{params}){
 const {slug}=await params;
 if(!validSlug(slug)||!process.env.DATABASE_URL)return new Response('Resource not found',{status:404,headers:{'Cache-Control':'no-store'}});
 try{
 const sql=db();await activateScheduled().catch(e=>console.warn('[schedule] unavailable',e?.name||'Error'));
 const [asset]=await sql`SELECT v.id,v.url,v.filename,v.size FROM assets a JOIN versions v ON v.id=a.active_version AND v.slug=a.slug WHERE a.slug=${slug} AND a.published AND a.archived_at IS NULL`;
 if(!asset)return new Response('Resource not found',{status:404,headers:{'Cache-Control':'no-store'}});
 const u=new URL(req.url);const code=u.searchParams.get('campaign');let campaign=null;
 if(code!==null){if(!/^[a-f0-9]{24}$/.test(code))return new Response('Campaign not found',{status:404});const [c]=await sql`SELECT code FROM campaigns WHERE code=${code} AND slug=${slug} AND enabled AND (expires_at IS NULL OR expires_at>now())`;if(!c)return new Response('Campaign expired or unavailable',{status:410,headers:{'Cache-Control':'no-store'}});return handoff(req,slug,c.code)}
 if(u.searchParams.get('src')==='qr')return handoff(req,slug);
 const context=readContext(req,slug);
 if(context?.campaign){const [c]=await sql`SELECT code FROM campaigns WHERE code=${context.campaign} AND slug=${slug} AND enabled AND (expires_at IS NULL OR expires_at>now())`;if(!c)return new Response('Campaign expired or unavailable',{status:410,headers:{'Cache-Control':'no-store','Set-Cookie':clearContext(slug)}});campaign=c.code}
 const response=await servePdf(req,asset,{download:new URL(req.url).searchParams.get('download')==='1'});
 if(response.status===200||response.status===206){try{await recordVisit(req,slug,asset.id,response.status,campaign,context)}catch(e){console.warn('[visits] recording failed',e?.name||'Error')}}
 if(context&&shouldRecord(req)&&(response.status===200||response.status===206))response.headers.append('Set-Cookie',clearContext(slug));
 return response;
 }catch(e){console.warn('[pdf] unavailable',e?.name||'Error');return new Response('Resource temporarily unavailable',{status:503,headers:{'Cache-Control':'no-store'}})}
}
export {serve as GET,serve as HEAD};
