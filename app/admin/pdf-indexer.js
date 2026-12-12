'use client';
export async function indexPdf(id,file,onProgress=()=>{}){
 if(file.size>20*1024*1024)throw Error('Indexing supports PDFs up to 20 MB. File publication is unaffected.');
 const pdfjs=await import(/* webpackIgnore: true */ '/pdfjs/pdf.mjs');pdfjs.GlobalWorkerOptions.workerSrc='/pdfjs/pdf.worker.mjs';
 const task=pdfjs.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false,cMapUrl:'/pdfjs/cmaps/',cMapPacked:true,standardFontDataUrl:'/pdfjs/standard_fonts/',wasmUrl:'/pdfjs/wasm/'});
 let pdf;
 try{pdf=await task.promise;const first=await pdf.getPage(1),viewport=first.getViewport({scale:1}),view=first.getViewport({scale:Math.min(.8,400/viewport.width,520/viewport.height)});const canvas=document.createElement('canvas');canvas.width=Math.ceil(view.width);canvas.height=Math.ceil(view.height);const ctx=canvas.getContext('2d');await first.render({canvasContext:ctx,viewport:view}).promise;const thumbnail=canvas.toDataURL('image/jpeg',.72);
 let text='',read=0;for(let i=1;i<=Math.min(pdf.numPages,100);i++){const p=i===1?first:await pdf.getPage(i),c=await p.getTextContent();text+='\n'+c.items.map(x=>x.str||'').join(' ');read=i;onProgress(i,Math.min(pdf.numPages,100));if(text.length>=180000)break}
 const r=await fetch('/api/document-index',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,text:text.slice(0,180000),thumbnail,pageCount:pdf.numPages,partial:read<pdf.numPages||text.length>180000}),signal:AbortSignal.timeout(30000)});if(!r.ok)throw Error('Index save failed (HTTP '+r.status+')');return {pages:pdf.numPages,hasText:!!text.trim()};
 }finally{if(pdf)await pdf.destroy();else await task.destroy()}
}
