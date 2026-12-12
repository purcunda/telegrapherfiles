export async function servePdf(req,asset,{download=false}={}){
  let url;
  try{url=new URL(asset.url)}catch{return new Response('Resource unavailable',{status:503})}
  if(url.protocol!=='https:'||!url.hostname.endsWith('.public.blob.vercel-storage.com')||url.username||url.password||url.port)return new Response('Resource unavailable',{status:503});
  const headers={'Accept-Encoding':'identity'};
  const range=req.headers.get('range');
  if(range){if(!/^bytes=(?:\d+-\d*|-\d+)$/.test(range))return new Response('Invalid range',{status:416});headers.Range=range}
  const upstream=await fetch(url,{method:req.method==='HEAD'?'HEAD':'GET',headers,redirect:'error',cache:'no-store',signal:AbortSignal.timeout(120000)});
  if(![200,206,416].includes(upstream.status)){upstream.body?.cancel().catch(()=>{});return new Response('Resource unavailable',{status:502})}
  const out=new Headers({'Content-Type':'application/pdf','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex','Accept-Ranges':'bytes'});
  const name=String(asset.filename||'document.pdf').replace(/[\r\n\x00-\x1f]/g,'_').slice(0,200);
  const safe=name.replace(/[^a-zA-Z0-9._-]/g,'_')||'document.pdf';
  out.set('Content-Disposition',(download?'attachment':'inline')+'; filename="'+safe+'"; filename*=UTF-8\'\''+encodeURIComponent(name).replace(/['()*]/g,c=>'%'+c.charCodeAt(0).toString(16)));
  for(const h of ['content-length','content-range','last-modified','etag']){const value=upstream.headers.get(h);if(value)out.set(h,value)}
  return new Response(req.method==='HEAD'?null:upstream.body,{status:upstream.status,headers:out});
}
