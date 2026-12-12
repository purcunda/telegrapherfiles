import {put} from '@vercel/blob';
import {authorized,sameOrigin} from '@/lib/auth';
export const runtime='nodejs';
export const maxDuration=60;
export async function POST(req){
  const user=await authorized();if(!user||!sameOrigin(req))return Response.json({error:'Please sign in again.'},{status:403});
  try {
    const form=await req.formData(),file=form.get('file'),pathname=form.get('pathname');
    if(!(file instanceof File)||file.size<5||file.size>3*1024*1024||typeof pathname!=='string'||!/^assets\/[0-9a-f-]{36}\.pdf$/.test(pathname))return Response.json({error:'Invalid PDF or size limit exceeded.'},{status:400});
    if(new TextDecoder().decode(await file.slice(0,5).arrayBuffer())!=='%PDF-')return Response.json({error:'File is not a valid PDF.'},{status:400});
    console.info('[upload-small] validated PDF');
    const blob=await put(pathname,file,{access:'public',contentType:'application/pdf',addRandomSuffix:false,allowOverwrite:false,abortSignal:AbortSignal.timeout(40000)});
    console.info('[upload-small] storage completed');
    return Response.json({pathname:blob.pathname});
  }catch(e){console.warn('[upload-small] failure',e?.name||'Error');return Response.json({error:'Storage upload failed. Please retry.'},{status:502})}
}