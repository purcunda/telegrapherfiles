'use client';
import {useEffect,useRef,useState} from 'react';

const TAU=Math.PI*2;
function drawField(ctx,w,h,t,px,py,mobile){
  ctx.clearRect(0,0,w,h);
  const cy=h*(mobile?.66:.50)+py*h*.045;
  const start=mobile?-w*.12:w*.28;
  const span=mobile?w*1.23:w*.79;
  const radius=Math.min(w*.26,h*.42);
  const glow=ctx.createRadialGradient(w*.76,cy,0,w*.76,cy,Math.max(w*.57,h*.55));
  glow.addColorStop(0,'rgba(36,76,58,.68)');
  glow.addColorStop(.45,'rgba(20,48,38,.35)');
  glow.addColorStop(1,'rgba(8,13,11,0)');
  ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);

  ctx.lineWidth=.65;ctx.strokeStyle='rgba(158,192,169,.075)';
  ctx.beginPath();
  for(let x=0;x<w;x+=32){ctx.moveTo(x,0);ctx.lineTo(x,h)}
  for(let y=0;y<h;y+=32){ctx.moveTo(0,y);ctx.lineTo(w,y)}
  ctx.stroke();

  const count=mobile?23:36,steps=mobile?120:200;
  for(let j=count-1;j>=0;j--){
    const layer=j/(count-1),offset=(layer-.5)*h*.19;
    const bright=j%6===0;
    ctx.beginPath();
    for(let i=0;i<=steps;i++){
      const u=i/steps,x=start+u*span;
      const envelope=Math.pow(Math.max(0,Math.sin(Math.PI*u)),.9);
      const phase=u*12.8-t*1.25+j*.17+px*.85;
      const y=cy+offset+Math.sin(phase)*radius*.40*envelope+
        Math.cos(u*23+t*.72+j*.12)*radius*.13+
        Math.sin(u*6-t*.38)*radius*.09;
      if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
    }
    const alpha=.09+.37*Math.sin(Math.PI*layer);
    ctx.strokeStyle=bright?'rgba(218,244,200,'+Math.min(.85,alpha*1.48)+')':'rgba(105,191,153,'+alpha+')';
    ctx.lineWidth=bright?1.5:.85;
    ctx.stroke();
  }

  const bars=mobile?48:80;
  for(let i=0;i<bars;i++){
    const u=i/(bars-1),x=w*(mobile?.10:.43)+u*w*(mobile?.80:.53);
    const envelope=Math.sin(Math.PI*u);
    const a=(.16+.84*Math.abs(Math.sin(i*.31+t*1.4)*Math.cos(i*.12-t*.62)))*radius*.26*(.35+.65*envelope);
    ctx.fillStyle='rgba(183,213,172,'+(.16+envelope*.22)+')';
    ctx.fillRect(x,h*.86-a,Math.max(1,w*.0025),a);
  }

  // Sparse points drift along the spectral field, without audio or tracking.
  for(let i=0;i<24;i++){
    const u=((i*.61803398875+t*.025)%1+1)%1;
    const x=start+u*span;
    const y=cy+Math.sin(u*12.8-t*1.25+(i%count)*.17+px*.85)*radius*.40*Math.sin(Math.PI*u)+((i%count)/(count-1)-.5)*h*.19;
    ctx.beginPath();ctx.arc(x,y,i%5===0?1.8:1,0,TAU);
    ctx.fillStyle=i%5===0?'rgba(225,252,211,.85)':'rgba(174,217,165,.45)';ctx.fill();
  }
}
export default function QuantumSound(){
  const canvas=useRef(null),field=useRef(null);
  const [paused,setPaused]=useState(false),[reduced,setReduced]=useState(false),[available,setAvailable]=useState(true);
  const pauseRef=useRef(false);
  useEffect(()=>{pauseRef.current=paused},[paused]);
  useEffect(()=>{
    const el=canvas.current,root=field.current;
    if(!el||!root)return;
    const ctx=el.getContext('2d',{alpha:true});
    if(!ctx){setAvailable(false);return}
    const media=window.matchMedia('(prefers-reduced-motion: reduce)');
    let w=0,h=0,dpr=1,t=0,raf=0,last=0,visible=true,dirty=true,mobile=false;
    let targetX=0,targetY=0,px=0,py=0,disposed=false;
    const syncPreference=()=>{setReduced(media.matches);dirty=true;schedule()};
    function measure(){
      const box=root.getBoundingClientRect();
      w=Math.max(1,box.width);h=Math.max(1,box.height);mobile=w<680;
      dpr=Math.min(window.devicePixelRatio||1,mobile?1.5:2);
      el.width=Math.round(w*dpr);el.height=Math.round(h*dpr);
      ctx.setTransform(dpr,0,0,dpr,0,0);
      dirty=true;schedule();
    }
    function schedule(){if(!disposed&&!raf&&visible&&!document.hidden)raf=requestAnimationFrame(frame)}
    function frame(now){
      raf=0;if(disposed||!visible||document.hidden)return;
      const active=!media.matches&&!pauseRef.current;
      const delta=last?Math.min(.05,(now-last)/1000):0;last=now;
      if(active){t+=delta;px+=(targetX-px)*.06;py+=(targetY-py)*.06}
      if(active||dirty){drawField(ctx,w,h,t,px,py,mobile);dirty=false;root.dataset.rendered='true'}
      // An idle frame loop is avoided for reduced motion. Paused controls wake it via custom event.
      if(active)schedule();else last=0;
    }
    const motionChange=()=>{dirty=true;schedule()};
    const move=e=>{if(e.pointerType==='touch'||media.matches||pauseRef.current)return;const r=root.getBoundingClientRect();targetX=(e.clientX-r.left)/r.width-.5;targetY=(e.clientY-r.top)/r.height-.5};
    const leave=()=>{targetX=0;targetY=0};
    const visibility=()=>{if(document.hidden){cancelAnimationFrame(raf);raf=0;last=0}else{dirty=true;schedule()}};
    const parent=root.parentElement;
    const ro=typeof ResizeObserver!=='undefined'?new ResizeObserver(measure):null;ro?.observe(root);
    const io=typeof IntersectionObserver!=='undefined'?new IntersectionObserver(entries=>{visible=entries[0]?.isIntersecting??true;if(!visible){cancelAnimationFrame(raf);raf=0;last=0}else{dirty=true;schedule()}},{threshold:0}):null;io?.observe(root);
    if(media.addEventListener)media.addEventListener('change',syncPreference);else media.addListener(syncPreference);
    window.addEventListener('resize',measure);
    document.addEventListener('visibilitychange',visibility);
    root.addEventListener('quantum-motion-change',motionChange);
    parent?.addEventListener('pointermove',move,{passive:true});
    parent?.addEventListener('pointerleave',leave);
    setReduced(media.matches);measure();
    return()=>{disposed=true;cancelAnimationFrame(raf);ro?.disconnect();io?.disconnect();if(media.removeEventListener)media.removeEventListener('change',syncPreference);else media.removeListener(syncPreference);window.removeEventListener('resize',measure);document.removeEventListener('visibilitychange',visibility);root.removeEventListener('quantum-motion-change',motionChange);parent?.removeEventListener('pointermove',move);parent?.removeEventListener('pointerleave',leave)};
  },[]);
  useEffect(()=>{field.current?.dispatchEvent(new Event('quantum-motion-change'))},[paused,reduced]);
  return <><div ref={field} className="quantum-field" aria-hidden="true" data-quantum-sound="v1">
    <svg className="quantum-fallback" viewBox="0 0 1200 620" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="quantum-line" x1="0" x2="1"><stop stopColor="#34594a" stopOpacity="0"/><stop offset=".55" stopColor="#8ebda0"/><stop offset="1" stopColor="#cde7bc" stopOpacity=".25"/></linearGradient></defs>{Array.from({length:22},(_,i)=><path key={i} d={'M 320 '+(270+i*4)+' C 530 '+(130+i*8)+', 620 '+(460-i*7)+', 780 '+(290+i*5)+' S 1030 '+(135+i*8)+', 1250 '+(320+i*3)} fill="none" stroke="url(#quantum-line)" strokeWidth={i%5===0?1.7:1} opacity={.2+i*.022}/>)}</svg>
    <canvas ref={canvas} className="quantum-canvas"/>
    <div className="quantum-shade"/>
    <div className="quantum-telemetry"><span className="quantum-live-dot"/> SPECTRAL FIELD <span>/</span> {reduced||paused||!available?'STATIC':'ACTIVE'}<small>QUANTUM SOUND · SIGNAL STUDY 01</small></div>
  </div>{available&&!reduced&&<button type="button" className="quantum-motion" onClick={()=>{const next=!paused;pauseRef.current=next;setPaused(next);field.current?.dispatchEvent(new Event('quantum-motion-change'))}}>{paused?'▶ Resume motion':'Ⅱ Pause motion'}</button>}</>;
}
