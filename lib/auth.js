import {getServerSession} from 'next-auth';
import GoogleProvider from 'next-auth/providers/google';
const emails=k=>(process.env[k]||'').split(',').map(x=>x.trim().toLowerCase()).filter(Boolean);
export function role(email){const e=(email||'').toLowerCase();return emails('ADMIN_EMAILS').includes(e)?'admin':emails('EDITOR_EMAILS').includes(e)?'editor':null}
export const options={secret:process.env.NEXTAUTH_SECRET,providers:[GoogleProvider({clientId:process.env.GOOGLE_CLIENT_ID||'unconfigured',clientSecret:process.env.GOOGLE_CLIENT_SECRET||'unconfigured'})],session:{strategy:'jwt',maxAge:8*60*60},callbacks:{async signIn({user,profile}){return !!(process.env.NEXTAUTH_SECRET && profile?.email_verified===true && role(user.email))}},pages:{signIn:'/login'}};
export async function authorized(){if(!process.env.NEXTAUTH_SECRET||!process.env.GOOGLE_CLIENT_ID||!process.env.GOOGLE_CLIENT_SECRET)return null;const session=await getServerSession(options);const email=session?.user?.email;return role(email)?{email,role:role(email)}:null}
export function sameOrigin(req){const o=req.headers.get('origin');if(!o)return false;try{return new URL(o).host===req.headers.get('host') && ['https:','http:'].includes(new URL(o).protocol)}catch{return false}}
