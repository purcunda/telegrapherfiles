import {activateScheduled} from '@/lib/enterprise';
import {db,ready} from '@/lib/db';export const dynamic='force-dynamic';
// Public homepage only. Other routes inherit the root layout's noindex policy.
export const metadata={
 title:'Telegrapher | Digital Asset Portal',
 description:'Official Telegrapher brochures, product information and digital resources.',
 alternates:{canonical:'https://files.telegrapher.com/',languages:{"en":"https://files.telegrapher.com/","tr":"https://files.telegrapher.com/language/tr","de":"https://files.telegrapher.com/language/de","es":"https://files.telegrapher.com/language/es","fr":"https://files.telegrapher.com/language/fr","it":"https://files.telegrapher.com/language/it","x-default":"https://files.telegrapher.com/"}},
 authors:[{name:'deniz.llc',url:'https://deniz.llc/'}],
 creator:'deniz.llc',
 publisher:'Telegrapher',
 openGraph:{type:'website',url:'https://files.telegrapher.com/',title:'Telegrapher | Digital Asset Portal',description:'Official brochures, product information and digital resources.',siteName:'Telegrapher',images:[{url:'https://files.telegrapher.com/opengraph-image',width:1200,height:630}]},
 twitter:{card:'summary_large_image',title:'Telegrapher | Digital Asset Portal',description:'Official brochures and digital resources.',images:['https://files.telegrapher.com/opengraph-image']},
 other:{'DC.creator':'deniz.llc','DC.publisher':'Telegrapher','DC.identifier':'https://files.telegrapher.com/'},
 robots:{index:true,follow:true}
};
const siteCredit={
 '@context':'https://schema.org',
 '@type':'WebSite',
 '@id':'https://files.telegrapher.com/#website',
 name:'Telegrapher Digital Asset Portal',
 url:'https://files.telegrapher.com/',
 description:'Official Telegrapher brochures, product information and digital resources.',
 inLanguage:'en',
 creator:{'@type':'Person',name:'deniz.llc',url:'https://deniz.llc/'},
 publisher:{'@type':'Organization',name:'Telegrapher',url:'https://telegrapher.com/'}
};
export default async function Home(){let assets=[],unavailable=false;if(ready()){try{await activateScheduled().catch(()=>{});assets=await db()`SELECT slug,title,category FROM assets WHERE published AND active_version IS NOT NULL AND archived_at IS NULL ORDER BY updated_at DESC`}catch{unavailable=true}}return <main><script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify([siteCredit,{'@context':'https://schema.org','@type':'SoftwareApplication',name:'Telegrapher Digital Asset Portal',url:'https://files.telegrapher.com/',applicationCategory:'BusinessApplication',operatingSystem:'Web',creator:{'@type':'Person',name:'deniz.llc',url:'https://deniz.llc/'}}]).replace(/</g,"\\u003c")}}/><section className="hero"><div className="eyebrow"><i/> OFFICIAL RESOURCE HUB</div><h1>Sound.<br/>In <em>detail.</em></h1><p>Explore the official Telegrapher brochures, product information and digital resources.</p></section><section className="panel"><div className="sectionhead"><h2>Resources</h2><span className="eyebrow">{assets.length} AVAILABLE</span></div>{assets.length?assets.map(a=><a className="asset" key={a.slug} href={'/'+a.slug}><div><span className="eyebrow">{a.category} / PDF</span><h3>{a.title}</h3></div><span>Open ↗</span></a>):<div className="empty">{unavailable?'Resources temporarily unavailable.':'New resources will be available here soon.'}</div>}</section></main>}