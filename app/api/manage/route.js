import {authorized,sameOrigin} from '@/lib/auth';
import {db,validSlug,baseUrl} from '@/lib/db';
import {validId,notifyIndexNow,activateScheduled} from '@/lib/enterprise';
import {randomBytes} from 'node:crypto';
export const maxDuration=60;
export async function POST(req){
 const user=await authorized();if(!user||!sameOrigin(req))return new Response('Unauthorized',{status:403});
 let dest='/admin/management';
 try{
 const f=await req.formData(),a=String(f.get('action')||''),slug=String(f.get('slug')||''),sql=db();
 const go=(ok)=>Response.redirect(baseUrl()+dest+'?'+(ok?'ok=1':'error=1'),303);
 const text=(k,max)=>String(f.get(k)||'').trim().slice(0,max);
 if(a==='campaign'||a==='toggle_campaign'){
 dest='/admin/campaigns';
 if(a==='campaign'){const name=text('name',120),channel=text('channel',30),raw=text('expiry',32),expiry=raw?new Date(raw+'Z'):null;if(!validSlug(slug)||!name||!['Exhibition','Print','LinkedIn','Instagram','Distributor','Email','Other'].includes(channel)||expiry&&(!Number.isFinite(expiry.getTime())||expiry<=new Date()))return go(false);const code=randomBytes(12).toString('hex');const rows=await sql`INSERT INTO campaigns(code,slug,name,channel,created_by,expires_at) SELECT ${code},slug,${name},${channel},${user.email},${expiry?.toISOString()||null}::timestamptz FROM assets WHERE slug=${slug} AND published AND archived_at IS NULL RETURNING code`;if(!rows.length)return go(false);await sql`INSERT INTO audit_log(slug,action,actor) VALUES(${slug},'campaign_created',${user.email})`}
 else{const code=text('code',24);if(!/^[a-f0-9]{24}$/.test(code))return go(false);const rows=await sql`WITH changed AS (UPDATE campaigns SET enabled=NOT enabled WHERE code=${code} RETURNING slug) INSERT INTO audit_log(slug,action,actor) SELECT slug,'campaign_toggled',${user.email} FROM changed RETURNING slug`;if(!rows.length)return go(false)}return go(true)}
 if(user.role!=='admin')return new Response('Administrator required',{status:403});
 if(a==='archive'||a==='restore'){if(!validSlug(slug))return go(false);await sql.transaction([sql`UPDATE assets SET archived_at=CASE WHEN ${a}='archive' THEN now() ELSE NULL END,published=false,updated_at=now() WHERE slug=${slug}`,sql`UPDATE publication_requests SET status='cancelled' WHERE slug=${slug} AND status IN ('pending','approved')`,sql`INSERT INTO audit_log(slug,action,actor) VALUES(${slug},${a},${user.email})`]);await notifyIndexNow();return go(true)}
 if(a==='approve'||a==='reject'||a==='schedule'){const id=text('id',18);if(!/^\d+$/.test(id))return go(false);const raw=text('schedule',32),at=a==='schedule'?new Date(raw+'Z'):new Date();if(!Number.isFinite(at.getTime())||(a==='schedule'&&at<=new Date()))return go(false);const rows=await sql`UPDATE publication_requests r SET status=${a==='reject'?'rejected':'approved'},scheduled_at=${at.toISOString()}::timestamptz,decided_by=${user.email},decided_at=now() WHERE r.id=${id}::bigint AND r.status='pending' AND EXISTS(SELECT 1 FROM assets x WHERE x.slug=r.slug AND x.archived_at IS NULL) RETURNING slug`;if(!rows.length)return go(false);await sql`INSERT INTO audit_log(slug,action,actor) VALUES(${rows[0].slug},${'request_'+a},${user.email})`;if(await activateScheduled())await notifyIndexNow();return go(true)}
 if(a==='editor'){const email=text('email',254).toLowerCase(),enabled=f.get('enabled')==='yes';if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return go(false);await sql.transaction([sql`INSERT INTO managed_editors(email,enabled,changed_by) VALUES(${email},${enabled},${user.email}) ON CONFLICT(email) DO UPDATE SET enabled=EXCLUDED.enabled,changed_by=EXCLUDED.changed_by,changed_at=now()`,sql`INSERT INTO audit_log(slug,action,actor) VALUES('system',${enabled?'editor_granted':'editor_revoked'},${user.email})`]);return go(true)}
 if(a==='indexnow'){const result=await notifyIndexNow();return Response.redirect(baseUrl()+dest+'?indexnow='+result,303)}
 return go(false);
 }catch(e){console.warn('[management] failed',e?.name||'Error');return Response.redirect(baseUrl()+dest+'?error=1',303)}
}
