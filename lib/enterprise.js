import {db} from '@/lib/db';
export const INDEXNOW_KEY='1ac3b5d18ec644c4a7e2c74fe86891ab';
export async function notifyIndexNow(){
 try{const r=await fetch('https://api.indexnow.org/indexnow',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({host:'files.telegrapher.com',key:INDEXNOW_KEY,keyLocation:'https://files.telegrapher.com/'+INDEXNOW_KEY+'.txt',urlList:['https://files.telegrapher.com/',...['tr','de','es','fr','it'].map(l=>'https://files.telegrapher.com/language/'+l)]}),signal:AbortSignal.timeout(4000)});return r.status}catch{return 0}
}
export async function activateScheduled(){
 const sql=db();
 // Choose latest due approval per document, atomically activate and audit. Older due requests are superseded.
 const changed=await sql`WITH locked AS MATERIALIZED (SELECT a.slug FROM assets a WHERE a.archived_at IS NULL AND EXISTS(SELECT 1 FROM publication_requests r WHERE r.slug=a.slug AND r.status='approved' AND r.scheduled_at<=now()) FOR UPDATE OF a SKIP LOCKED), due AS (SELECT DISTINCT ON (r.slug) r.id,r.slug,r.version_id,r.decided_by FROM publication_requests r JOIN locked a ON a.slug=r.slug WHERE r.status='approved' AND r.scheduled_at<=now() ORDER BY r.slug,r.scheduled_at DESC,r.id DESC), activated AS (UPDATE assets a SET active_version=d.version_id,published=true,updated_at=now() FROM due d WHERE a.slug=d.slug AND a.archived_at IS NULL RETURNING a.slug,d.id,d.decided_by), completed AS (UPDATE publication_requests r SET status=CASE WHEN r.id=a.id THEN 'published' ELSE 'superseded' END FROM activated a WHERE r.slug=a.slug AND r.status='approved' AND r.scheduled_at<=now() RETURNING r.id) INSERT INTO audit_log(slug,action,actor) SELECT slug,'scheduled_publish',COALESCE(decided_by,'system') FROM activated RETURNING slug`;
 if(changed.length)await notifyIndexNow();return changed.length;
}
export async function requestPublication(slug,id,user){
 const sql=db();
 const rows=await sql`INSERT INTO publication_requests(slug,version_id,requested_by) SELECT a.slug,v.id,${user.email} FROM assets a JOIN versions v ON v.slug=a.slug WHERE a.slug=${slug} AND v.id=${id}::uuid AND a.archived_at IS NULL RETURNING id`;
 if(!rows.length)throw Error('Version unavailable');
}
export const validId=s=>typeof s==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
