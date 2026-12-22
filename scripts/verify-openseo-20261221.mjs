// Validar el HTML final después de los generadores de portada, municipios y fichas.
import fs from 'node:fs';
const audit=JSON.parse(fs.readFileSync(new URL('./openseo-20261221.json',import.meta.url),'utf8'));
const site='https://www.tallermap.es';
const read=file=>fs.readFileSync(file,'utf8');
const filename=p=>p.slice(1)+(p.endsWith('.html')?'':'/index.html');
const decode=s=>s.replace(/&(?:amp|quot|apos|lt|gt|#39|#x27|nbsp);/g,m=>({'&amp;':'&','&quot;':'"','&apos;':"'",'&lt;':'<','&gt;':'>','&#39;':"'",'&#x27;':"'",'&nbsp;':' '})[m]);
const esc=s=>s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const getTitle=h=>decode(h.match(/<title\b[^>]*>([^<]*)<\/title>/i)?.[1]||'').trim();
const attr=(tag,k)=>decode(tag.match(new RegExp('\\s'+k+'\\s*=\\s*(["\'])(.*?)\\1','i'))?.[2]||'');
const meta=(h,k)=>attr((h.match(/<meta\b[^>]*>/gi)||[]).find(m=>attr(m,'name')===k)||'','content');
const canon=h=>attr((h.match(/<link\b[^>]*>/gi)||[]).find(m=>attr(m,'rel')==='canonical')||'','href');
const normal=t=>t.toLocaleLowerCase('es').replace(/\s+/g,' ').trim();
const problems=[];
const totals={titles:0,unique:0,descriptions:0,direct:0,canonical:0,noindex:0};
const paths=new Set(Object.values(audit).flat());
const updates=new Map();
const special=new Map([
 ['/talleres/talleres-aguilar-alicante-sant-vicent-del-raspeig-83290bad','Talleres Aguilar Alicante en San Vicente del Raspeig'],
 ['/talleres/talleres-aguilar-alicante-s-l-san-vicente-del-raspeig-092f924f','Talleres Aguilar Alicante S.L. en San Vicente del Raspeig']
]);
const shortened=new Map([
 ['Renault Trucks Olgan: vehículos industriales en Palma de Gandía','Renault Trucks Olgan en Palma de Gandía'],
 ['Taller del Automóvil Plaza Mar 2: mecánica rápida en Alicante','Taller del Automóvil Plaza Mar 2 en Alicante']
]);
const owners=new Map();
const register=(p,t)=>{const key=normal(t);if(!owners.has(key))owners.set(key,new Set());owners.get(key).add(p)};
for(const [,p] of read('sitemap-talleres.xml').matchAll(/<loc>https:\/\/www\.tallermap\.es(\/talleres\/[^<]+)<\/loc>/g)){
 if(fs.existsSync(filename(p)))register(p,getTitle(read(filename(p))));
}
for(const f of fs.readdirSync('municipios').filter(f=>f.endsWith('.html')))register('/municipios/'+f,getTitle(read('municipios/'+f)));
const home=read('index.html');
const provinces=['alicante','castellon','valencia'].map(name=>'/provincias/'+name+'.html');
const links=h=>new Set((h.match(/<a\b[^>]*>/gi)||[]).map(a=>attr(a,'href').replace(site,'').replace(/\/$/,'')));
const entry=links(home);
const direct=new Set(provinces.filter(p=>entry.has(p)).flatMap(p=>[...links(read(filename(p)))]));
for(const p of paths){
 const file=filename(p);
 if(!fs.existsSync(file)){problems.push(['missing',p]);continue}
 const html=read(file),head=html.match(/<head\b[^>]*>[\s\S]*?<\/head>/i)?.[0];
 if(!head||canon(head).replace(/\/$/,'')!==site+p||/\bnoindex\b/i.test(meta(head,'robots'))){problems.push(['canonical/robots',p]);continue}
 const old=getTitle(head);
 let title=old;
 if(special.has(p)&&/Talleres Aguilar Alicante/i.test(old))title=special.get(p);
 if(audit['title-too-long'].includes(p)&&old.length>60){
   title=shortened.get(old) || old.replace(/\s*\|\s*TallerMap$/i,'');
 }
 if(title!==old){
   if(!title||title.length>60||[...(owners.get(normal(title))||[])].some(u=>u!==p)){
     problems.push(['unsafe title',p,title]);continue
   }
   const next=head.replace(/<title\b[^>]*>[^<]*<\/title>/i,()=>'<title>'+esc(title)+'</title>').replace(/<meta\b[^>]*>/gi,m=>
     attr(m,'property')==='og:title'||attr(m,'name')==='twitter:title'?m.replace(/\bcontent=(["']).*?\1/i,()=>'content="'+esc(title)+'"'):m);
   if(getTitle(next)!==title||canon(next)!==canon(head)||meta(next,'robots')!==meta(head,'robots'))throw Error('Cabecera inválida '+p);
   owners.get(normal(old))?.delete(p);
   register(p,title);
   updates.set(file,html.replace(head,()=>next));
 }
 if(audit['deep-page'].includes(p)){
   if(direct.has(p))totals.direct++; else problems.push(['depth',p]);
 }
 if(audit['meta-description-too-long'].includes(p)){
   const d=meta(head,'description');
   if(d.length>=70&&d.length<=160)totals.descriptions++;else problems.push(['description',p,d.length]);
 }
}
for(const k of ['title-too-long','duplicate-title'])for(const p of audit[k]){
 const f=filename(p);if(!fs.existsSync(f))continue;
 const t=getTitle(updates.get(f)||read(f));
 if(t&&t.length<=60&&owners.get(normal(t))?.size===1)totals[k==='duplicate-title'?'unique':'titles']++;
 else problems.push(['title',p,t]);
}
for(const f of ['index.html','servicios/index.html']){
 if(canon(read(f))===site+'/'+f.replace('index.html',''))totals.canonical++;else problems.push(['canonical',f]);
}
if(/\bnoindex\b/i.test(meta(read('solicitar-pieza.html'),'robots')))totals.noindex=(read('sitemap-desguaces.xml').match(/<loc>/g)||[]).length;
for(const [f,h] of updates)fs.writeFileSync(f,h);
console.log('OPEN21',JSON.stringify({...totals,updated:updates.size,problems:problems.length,urls:paths.size}));
for(const issue of problems.slice(0,20))console.warn('OPEN21_DETAIL',JSON.stringify(issue));
