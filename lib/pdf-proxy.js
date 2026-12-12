const MAX=50*1024*1024;
const SMALL=4*1024*1024;
const error=(message,status=502,extra={})=>new Response(message,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...extra}});
export function pdfRange(range,length){
 if(!range)return null;
 const m=/^bytes=(\d*)-(\d*)$/.exec(range);
 if(!m||(!m[1]&&!m[2]))return false;
 let start=m[1]?Number(m[1]):Math.max(0,length-Number(m[2])),end=m[1]&&m[2]?Math.min(length-1,Number(m[2])):length-1;
 if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<0||start>=length||end<start||(!m[1]&&Number(m[2])<=0))return false;
 return {start,end};
}
export function isPdf(bytes){return bytes.length>=8&&bytes[0]===37&&bytes[1]===80&&bytes[2]===68&&bytes[3]===70&&bytes[4]===45}
function outputHeaders(asset,download){const h=new Headers({'Content-Type':'application/pdf','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex','Accept-Ranges':'bytes','X-Frame-Options':'SAMEORIGIN'});
 const name=String(asset.filename||'document.pdf').replace(/[\r\n\x00-\x1f]/g,'_').slice(0,200);
 const safe=name.replace(/[^a-zA-Z0-9._-]/g,'_')||'document.pdf';
 h.set('Content-Disposition',(download?'attachment':'inline')+'; filename="'+safe+'"; filename*=UTF-8\'\''+encodeURIComponent(name).replace(/['()*]/g,c=>'%'+c.charCodeAt(0).toString(16)));return h}
function byteStream(bytes){let pos=0;return new ReadableStream({pull(controller){if(pos>=bytes.length){controller.close();return}const end=Math.min(bytes.length,pos+256*1024);controller.enqueue(bytes.subarray(pos,end));pos=end}})}
export async function servePdf(req,asset,{download=false}={}){
 let url;try{url=new URL(asset.url)}catch{return error('Resource unavailable',503)}
 if(url.protocol!=='https:'||!url.hostname.endsWith('.public.blob.vercel-storage.com')||url.username||url.password||url.port)return error('Resource unavailable',503);
 const out=outputHeaders(asset,download),range=req.headers.get('range'),expected=Number(asset.size)||0;
 // Fetch verified bytes rather than forwarding an upstream stream or an unverified length.
 // The upload service limits PDFs to 50 MiB. Larger bodies are sent in stream chunks.
 let upstream,bytes;
 for(let attempt=0;attempt<2;attempt++){
   try{
     const source=new URL(url);if(attempt)source.searchParams.set('_tg_retry',String(Date.now()));
     upstream=await fetch(source,{method:'GET',headers:{'Accept-Encoding':'identity'},redirect:'error',cache:'no-store',signal:AbortSignal.timeout(45000)});
     if(upstream.status!==200){await upstream.body?.cancel().catch(()=>{});continue}
     const declared=Number(upstream.headers.get('content-length'));
     if(declared>MAX){await upstream.body?.cancel().catch(()=>{});return error('PDF exceeds allowed size',413)}
     const reader=upstream.body?.getReader();if(!reader)continue;
     let chunks=[],size=0;
     try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>MAX){await reader.cancel();return error('PDF exceeds allowed size',413)}chunks.push(value)}}finally{reader.releaseLock()}
     const b=new Uint8Array(size);let offset=0;for(const ch of chunks){b.set(ch,offset);offset+=ch.byteLength}
     if(!isPdf(b)||(expected>0&&b.length!==expected)){console.warn('[pdf] invalid body',{expected,received:b.length,attempt});continue}
     bytes=b;break;
   }catch(e){console.warn('[pdf] storage read failed',e?.name||'Error')}
 }
 if(!bytes)return error('PDF temporarily unavailable. Please retry.',502);
 const r=pdfRange(range,bytes.length);
 if(r===false)return error('Invalid byte range',416,{'Content-Range':'bytes */'+bytes.length,'Accept-Ranges':'bytes'});
 let body=bytes,status=200;
 if(r){body=bytes.subarray(r.start,r.end+1);status=206;out.set('Content-Range','bytes '+r.start+'-'+r.end+'/'+bytes.length)}
 out.set('Content-Length',String(body.byteLength));
 if(upstream){for(const k of ['etag','last-modified']){const v=upstream.headers.get(k);if(v)out.set(k,v)}}
 return new Response(req.method==='HEAD'?null:body.byteLength<=SMALL?body:byteStream(body),{status,headers:out});
}
