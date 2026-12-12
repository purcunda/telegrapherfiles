'use client';import {useState,useRef} from 'react';import {useRouter} from 'next/navigation';import {signOut} from 'next-auth/react';import {upload} from '@vercel/blob/client';import QRCode from 'qrcode';
export default function Dashboard({assets,versions,user,base}){const router=useRouter();const [busy,setBusy]=useState(false),[msg,setMsg]=useState(''),[slug,setSlug]=useState(''),[title,setTitle]=useState(''),[category,setCategory]=useState('Brochure'),[file,setFile]=useState(null),[progress,setProgress]=useState(null),[stage,setStage]=useState('');const controller=useRef(null);const fileInput=useRef(null);const pending=useRef(null);
async function post(body){const r=await fetch('/api/assets',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(45000)});const data=await r.json().catch(()=>({}));if(!r.ok)throw new Error(data.error||('Save failed: HTTP '+r.status));}
async function run(fn){setBusy(true);setMsg('');try{await fn();setMsg('Saved successfully.');router.refresh()}catch(e){setMsg(e.name==='TimeoutError'?'Request timed out. Refresh the asset list before retrying.':e.message||'Operation failed')}finally{setBusy(false);setStage('');setProgress(null);controller.current=null}}
function send(e){
e.preventDefault();if(busy)return;
if(!file||!file.name.toLowerCase().endsWith('.pdf')||file.size>50*1024*1024||file.size<5){setMsg('Choose a valid PDF up to 50 MB.');return}
const metadata={action:'upload',slug,title,category,filename:file.name};
const identity=JSON.stringify([file.name,file.size,file.lastModified,slug,title,category]);
run(async()=>{
  let saved=pending.current?.identity===identity?pending.current:null;
  if(!saved){
    const abort=new AbortController();controller.current=abort;
    const timer=setTimeout(()=>abort.abort(),Math.max(120000,Math.ceil(file.size/100000)*1000));
    setProgress(0);setStage('Preparing upload…');
    try{
      let blob;const pathname='assets/'+crypto.randomUUID()+'.pdf';
      if(file.size<=3*1024*1024){
        setStage('Uploading PDF to storage…');
        const form=new FormData();form.append('file',file);form.append('pathname',pathname);
        const response=await fetch('/api/upload-small',{method:'POST',body:form,signal:abort.signal});
        const data=await response.json().catch(()=>({}));
        if(!response.ok)throw new Error(data.error||('Upload failed: HTTP '+response.status));
        blob=data;
      }else{
        blob=await upload(pathname,file,{access:'public',handleUploadUrl:'/api/upload',contentType:'application/pdf',multipart:file.size>8*1024*1024,abortSignal:abort.signal,onUploadProgress:({percentage})=>{setStage('Uploading PDF to storage…');setProgress(Math.round(percentage))}});
      }
      saved={identity,pathname:blob.pathname};pending.current=saved;
    }catch(err){if(abort.signal.aborted)throw new Error('Upload canceled or timed out. Please try again.');throw err}finally{clearTimeout(timer);controller.current=null}
  }
  setProgress(100);setStage('Verifying PDF and saving database record…');
  await post({...metadata,pathname:saved.pathname});
  pending.current=null;setFile(null);if(fileInput.current)fileInput.current.value='';setSlug('');setTitle('');
})
}
async function qr(s,svg){try{const url=base+'/'+s;const data=svg?'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(await QRCode.toString(url,{type:'svg',margin:4})):await QRCode.toDataURL(url,{width:1024,margin:4});const a=document.createElement('a');a.href=data;a.download=s+(svg?'.svg':'.png');a.click()}catch{setMsg('QR generation failed')}}
return <main><div className="sectionhead"><div><span className="eyebrow">MANAGEMENT CONSOLE</span><h1>Asset manager.</h1><p>{user.email} · {user.role}</p></div><button className="secondary" onClick={()=>signOut({callbackUrl:'/'})}>Sign out</button></div><div className="stats">{[['Assets',assets.length],['Published',assets.filter(a=>a.published).length],['Link visits',assets.reduce((s,a)=>s+Number(a.visits),0)]].map(([k,v])=><div className="panel" key={k}><div className="eyebrow">{k}</div><strong>{v}</strong></div>)}</div><section className="panel"><h2>Upload PDF</h2><p>Use an existing slug to add a new version. Publishing is a separate action. Only public marketing files may be uploaded.</p><form onSubmit={send}><label>Title<input required maxLength={160} value={title} onChange={e=>setTitle(e.target.value)}/></label><label>Permanent slug<input required pattern="[a-z0-9][a-z0-9\-]{0,79}" value={slug} onChange={e=>setSlug(e.target.value)} placeholder="brochure"/></label><label>Category<select value={category} onChange={e=>setCategory(e.target.value)}>{['Brochure','Catalogue','Manual','Media'].map(x=><option key={x}>{x}</option>)}</select></label><label>PDF file<input ref={fileInput} required type="file" accept="application/pdf,.pdf" onChange={e=>setFile(e.target.files?.[0])}/></label><button disabled={busy}>{busy?(stage||'Saving…'):'Upload version'}</button>{busy&&stage&&<button type="button" className="secondary" disabled={!controller.current} onClick={()=>controller.current?.abort()}>Cancel upload</button>}</form>{progress!==null&&<div style={{marginTop:16}}><progress max={100} value={progress} style={{width:'100%',accentColor:'#b7c7ac'}}/><p role="status">{stage} {progress}%</p></div>}<p role="status">{msg}</p></section><section className="panel"><h2>Digital assets</h2>{!assets.length&&<p>No files uploaded yet.</p>}{assets.map(a=><article className="assetcard" key={a.slug}><div className="sectionhead"><div><span className="eyebrow">{a.category} · {a.published?'PUBLISHED':'UNPUBLISHED'}</span><h3>{a.title}</h3><p className="break">{base+'/'+a.slug}</p></div><span>{a.visits} visits</span></div><div className="actions"><button className="secondary" onClick={async()=>{try{await navigator.clipboard.writeText(base+'/'+a.slug);setMsg('Link copied')}catch{setMsg('Copy the link shown above')}}}>Copy link</button><button className="secondary" onClick={()=>qr(a.slug,false)}>QR PNG</button><button className="secondary" onClick={()=>qr(a.slug,true)}>QR SVG</button>{a.published&&<button disabled={busy} className="secondary" onClick={()=>run(()=>post({slug:a.slug,action:'unpublish'}))}>Unpublish</button>}</div><details><summary>Version history / publish</summary>{versions.filter(v=>v.slug===a.slug).map(v=><div className="asset" key={v.id}><div className="break">{v.filename}<p className="muted">{new Date(v.created_at).toLocaleDateString('en-GB')} · {(Number(v.size)/1048576).toFixed(2)} MB</p></div><button disabled={busy||(a.published&&a.active_version===v.id)} onClick={()=>run(()=>post({slug:a.slug,action:'publish',version:v.id}))}>{a.published&&a.active_version===v.id?'Active':'Publish'}</button></div>)}</details></article>)}</section></main>}