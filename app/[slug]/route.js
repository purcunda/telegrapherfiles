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
 const sql=db();
 const [asset]=await sql`SELECT v.id,v.url,v.filename FROM assets a JOIN versions v ON v.id=a.active_version AND v.slug=a.slug WHERE a.slug=${slug} AND a.published`;
 if(!asset)return new Response('Resource not found',{status:404,headers:{'Cache-Control':'no-store'}});
 const response=await servePdf(req,asset,{download:new URL(req.url).searchParams.get('download')==='1'});
 if(response.status===200||response.status===206){try{await recordVisit(req,slug,asset.id,response.status)}catch(e){console.warn('[visits] recording failed',e?.name||'Error')}}
 return response;
 }catch(e){console.warn('[pdf] unavailable',e?.name||'Error');return new Response('Resource temporarily unavailable',{status:503,headers:{'Cache-Control':'no-store'}})}
}
export {serve as GET,serve as HEAD};
