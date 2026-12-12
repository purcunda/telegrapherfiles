import {db} from '@/lib/db';
import {eventDetails,shouldRecord} from './visit-parser.mjs';
export async function recordVisit(req,slug,version,status,campaign=null,context=null){
 if(!shouldRecord(req))return;
 const d=eventDetails(req,status),sql=db();if(context){d.source=context.qa?'QA tagged':'QR tagged';if(context.qa)d.traffic='Declared test';}
 await sql.transaction([
 sql`INSERT INTO visit_events(slug,version_id,country,city,device,browser,os,referrer_host,source,action,is_bot,region,visitor_timezone,browser_version,os_version,language,traffic_class,http_status,request_kind,geo_quality,agent_quality,campaign_code) VALUES(${slug},${version},${d.country},${d.city},${d.device},${d.browser},${d.os},${d.ref},${d.source},${d.action},${d.bot},${d.region},${d.tz},${d.browserVersion},${d.osVersion},${d.language},${d.traffic},${d.status},${d.requestKind},${d.geoQuality},${d.agentQuality},${campaign})`,
 sql`UPDATE assets SET visits=visits+1 WHERE slug=${slug}`,
 sql`DELETE FROM visit_events WHERE visited_at < now()-interval '90 days'`
 ]);
}
