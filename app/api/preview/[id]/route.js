import {authorized} from '@/lib/auth';
import {db} from '@/lib/db';
import {servePdf} from '@/lib/pdf-proxy';
export const dynamic='force-dynamic';
export const maxDuration=120;
async function preview(req,{params}){
 if(!await authorized())return new Response('Unauthorized',{status:403,headers:{'Cache-Control':'no-store'}});
 const {id}=await params;if(!/^[0-9a-f-]{36}$/.test(id))return new Response('Not found',{status:404});
 try{const [v]=await db()`SELECT url,filename,size FROM versions WHERE id=${id}::uuid`;if(!v)return new Response('Not found',{status:404});return await servePdf(req,v)}catch{return new Response('Preview unavailable',{status:503})}
}
export {preview as GET,preview as HEAD};
