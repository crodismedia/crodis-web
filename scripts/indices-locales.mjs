import fs from 'node:fs';
function enhance(path,html){
 if(html.includes('data-local-index'))return html;
 const style='<style data-local-index>.tm-local{margin:1rem 0 1.5rem;padding:1rem;background:#f5f9ff;color:#20344b;border:1px solid #dce6f1;border-radius:14px;overflow-wrap:anywhere}.tm-local h2{font-size:1.15rem;margin:0 0 .6rem;color:inherit}.tm-local summary{cursor:pointer;padding:.65rem 0;color:#174e85}.tm-local ul{padding:0;list-style:none;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,16rem),1fr));gap:.6rem}.tm-local li{padding:.7rem;background:white;border-radius:8px}.tm-local a{color:#1258a0;text-decoration:underline;text-underline-offset:3px}.tm-local li>a{display:block;padding:.28rem 0}.tm-local nav{display:flex;flex-wrap:wrap;gap:.45rem}.tm-local nav a{padding:.5rem .7rem;border-radius:9px;background:white}.tm-local dl{margin:0}.tm-local dl div{display:flex;justify-content:space-between;gap:.3rem;flex-wrap:wrap}.tm-local dd{margin:0}[id^="local-"]{scroll-margin-top:7rem}[id^="local-"]:target{outline:2px solid #367acc}</style>';
 const box=body=>'<div class="tm-local">'+body+'</div>';
 let out=html;
 if(path==='desguaces.html'){
 out=html.replace(/<div id="lista-desguaces-([a-z]+)"[^>]*>[\s\S]*?<\/section>/g,(list,prov)=>{
 const places=new Map();
 const cards=list.replace(/<article class="desguace-card"[^>]*><p class="desguace-localidad">([^<]+)<\/p>/g,(start,city)=>{
 const id='local-'+prov+'-'+city.replace(/&#39;/g,'').normalize('NFD').toLowerCase().replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-');
 if(places.has(id)){places.get(id).n++;return start}
 places.set(id,{city,n:1});return start.replace('<article ','<article id="'+id+'" ');
 });
 if(!places.size)return list;
 return box('<h3>Ir a una localidad</h3><nav aria-label="Localidades de '+prov+'">'+Array.from(places,([id,p])=>'<a href="#'+id+'">'+p.city+' ('+p.n+')</a>').join('')+'</nav>')+cards;
 });
 }else if(path==='servicios/neumaticos.html'){
 const links=['alacant-alicante-03014','torrevieja-03133'].map((s,i)=>'<a href="/municipios/'+s+'.html#local-neumaticos">Neumáticos en '+['Alicante','Torrevieja'][i]+'</a>').join('');
 out=html.replace('<h2>Busca también por ubicación</h2></div>',m=>m+box('<nav aria-label="Talleres de neumáticos por ciudad">'+links+'</nav>'));
 }else{
 const town=html.match(/data-municipio="([^"]+)"/)?.[1];
 if(!town)return html;
 const name=({Benicarlo:'Benicarló',Gandia:'Gandía',Vinaroz:'Vinaròs','Castellon de la Plana':'Castellón de la Plana'})[town]||town;
 const cards=Array.from(html.matchAll(/<article class="taller-card"[^>]*>[\s\S]*?<\/article>/g),m=>{
 const row=m[0],link=row.match(/<h3><a [^>]*href="(\/talleres\/[^"]+)">([^<]+)<\/a>/);
 if(!link)return null;
 return {link:'<a href="'+link[1]+'">'+link[2]+'</a>',tags:row.match(/class="especialidades">([\s\S]*?)<\/div>/)?.[1]||'',tel:row.match(/href="tel:([+\d ]+)"/)?.[1],hours:row.match(/<details class="taller-horario">[\s\S]*?<\/details>/)?.[0]||''};
 }).filter(Boolean);
 const services=[['Neumaticos','Neumáticos','neumaticos'],['Cambio Aceite Filtros','Cambio de aceite y filtros','filtros'],['Chapa Pintura','Chapa y pintura','chapa'],['Motocicletas','Talleres de motos','motos'],['Mecanica General','Mecánica general','mecanica'],['Lavado Detailing','Lavado y detailing','lavado']];
 const fine=town==='Finestrat';
 const groups=services.map(([tag,title,id])=>{
 if(fine&&id!=='filtros'||!fine&&town!=='Sax'&&['lavado','mecanica'].includes(id))return '';
 const matches=cards.filter(c=>c.tags.includes('>'+tag+'<'));
 if(!matches.length)return '';
 const entries=matches.map(c=>'<li>'+c.link+(fine&&c.tel?'<a href="tel:'+c.tel+'">'+c.tel+'</a>':'')+(fine?c.hours:'')+'</li>').join('');
 return '<details id="local-'+id+'"><summary>'+(fine?'Ver talleres con este servicio':title+' en '+name)+' ('+matches.length+')</summary><ul>'+entries+'</ul></details>';
 }).join('');
 if(groups)out=html.replace('<div class="cabecera-seccion">',m=>box('<h2>'+(fine?'¿Dónde cambiar el aceite y los filtros en Finestrat?':'Talleres por especialidad en '+name)+'</h2>'+groups)+m);
 }
 return out===html?html:out.replace('</head>',style+'</head>');
}
for(const path of [
  "municipios/finestrat-03069.html",
  "municipios/sax-03123.html",
  "municipios/alacant-alicante-03014.html",
  "municipios/torrevieja-03133.html",
  "desguaces.html",
  "servicios/neumaticos.html",
  "municipios/benicarlo-12027.html",
  "municipios/benidorm-03031.html",
  "municipios/castello-de-la-plana-castellon-de-la-plana-12040.html",
  "municipios/elx-elche-03065.html",
  "municipios/gandia-46131.html",
  "municipios/sagunt-sagunto-46220.html",
  "municipios/valencia-46250.html",
  "municipios/vinaros-12138.html"
]){
 if(!fs.existsSync(path))continue;
 const source=fs.readFileSync(path,'utf8');
 const result=enhance(path,source);
 if(result!==source)fs.writeFileSync(path,result);
 console.log('Índice local',path,result.length-source.length);
}
