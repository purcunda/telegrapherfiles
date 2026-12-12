import {db,validSlug} from '@/lib/db';import {activateScheduled} from '@/lib/enterprise';import {handoff} from '@/lib/qr-context.mjs';
export const dynamic='force-dynamic';
export async function GET(req,{params}){const {slug}=await params;if(!validSlug(slug))return new Response('Resource not found',{status:404});try{await activateScheduled().catch(()=>{});const [a]=await db()`SELECT slug FROM assets WHERE slug=${slug} AND published AND archived_at IS NULL AND active_version IS NOT NULL`;if(!a)return new Response('Resource not found',{status:404,headers:{'Cache-Control':'no-store'}});return handoff(req,slug)}catch{return new Response('Resource temporarily unavailable',{status:503,headers:{'Cache-Control':'no-store'}})}}
export const HEAD=GET;
