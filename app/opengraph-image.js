import {ImageResponse} from 'next/og';
export const size={width:1200,height:630};
export const contentType='image/png';
export default function Image(){return new ImageResponse(<div style={{display:'flex',flexDirection:'column',width:'100%',height:'100%',background:'#101010',color:'#f6f6f4',padding:'70px 90px',justifyContent:'space-between',fontFamily:'sans-serif'}}><div style={{display:'flex',fontSize:28,letterSpacing:6}}>TELEGRAPHER / DIGITAL ASSETS</div><div style={{display:'flex',flexDirection:'column',fontSize:110,lineHeight:1,fontWeight:700}}><div>Sound.</div><div style={{color:'#b7c7ac'}}>In detail.</div></div><div style={{display:'flex',fontSize:28,color:'#b7c7ac'}}>Official brochures · Product information · Resources</div></div>,size)}
