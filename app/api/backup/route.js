import {authorized} from '@/lib/auth';
import {db} from '@/lib/db';
import archiver from 'archiver';
import {Readable} from 'node:stream';
import {once} from 'node:events';
export const dynamic='force-dynamic';export const runtime='nodejs';export const maxDuration=120;
export async function GET(req){
 const user=await authorized();if(user?.role!=='admin')return new Response('Unauthorized',{status:403});
 try{const sql=db();const [assets,versions,campaigns,requests,audit,editors,visits,indexes,health,contactCards,cardEvents]=await sql.transaction([
 sql`SELECT * FROM assets`,sql`SELECT * FROM versions`,sql`SELECT * FROM campaigns`,sql`SELECT * FROM publication_requests`,sql`SELECT * FROM audit_log`,sql`SELECT * FROM managed_editors`,sql`SELECT * FROM visit_events`,sql`SELECT * FROM document_index`,sql`SELECT * FROM health_checks`,
 sql`SELECT * FROM contact_cards`,sql`SELECT * FROM card_events WHERE visited_at >= now() - interval '90 days'`],{isolationLevel:'RepeatableRead',readOnly:true});
 const total=versions.reduce((s,v)=>s+Number(v.size),0);if(versions.length>100||total>100*1024*1024)return new Response('Manual ZIP limit: 100 versions or 100 MB. Export the manifest and original files separately.',{status:413});
 const safe=s=>String(s).replace(/[^a-zA-Z0-9._-]/g,'_').slice(0,140);
 const manifest={exportedAt:new Date().toISOString(),type:'manual snapshot',assets,versions:versions.map(v=>({...v,backupFile:'pdf/'+v.id+'-'+safe(v.filename)})),campaigns,publicationRequests:requests,audit,managedEditors:editors,visitEvents:visits,documentIndex:indexes,healthChecks:health,contactCards,cardEvents};
 const archive=archiver('zip',{store:true});const stream=Readable.toWeb(archive);
 const abort=()=>archive.abort();req.signal.addEventListener('abort',abort,{once:true});
 (async()=>{try{archive.append(JSON.stringify(manifest,null,2),{name:'manifest.json'});
 for(const v of versions){if(req.signal.aborted)throw Error('Request aborted');const u=new URL(v.url);if(u.protocol!=='https:'||!u.hostname.endsWith('.public.blob.vercel-storage.com')||u.username||u.password||u.port)throw Error('Invalid storage URL');const r=await fetch(u,{redirect:'error',cache:'no-store',signal:AbortSignal.timeout(45000)});if(!r.ok||!r.body)throw Error('PDF unavailable');const entry=once(archive,'entry');archive.append(Readable.fromWeb(r.body),{name:'pdf/'+v.id+'-'+safe(v.filename)});await entry}
 await archive.finalize()}catch(e){console.warn('[backup] failed',e?.name||'Error');archive.destroy(e)}finally{req.signal.removeEventListener('abort',abort)}})();
 return new Response(stream,{headers:{'Content-Type':'application/zip','Content-Disposition':'attachment; filename="telegrapher-backup-'+new Date().toISOString().slice(0,10)+'.zip"','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
 }catch(e){console.warn('[backup] preparation failed',e?.name||'Error');return new Response('Backup unavailable',{status:500})}
}
