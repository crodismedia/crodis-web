import fs from 'node:fs';
import path from 'node:path';
const root=process.cwd();
const map=new Map();
for(const [kind,file] of [['oficial','talleres-oficiales.html'],['recambios','recambios-oficiales.html']]){
 const html=fs.readFileSync(path.join(root,file),'utf8');
 let count=0;
 for(const m of html.matchAll(/<article class="taller"[\s\S]*?<\/article>/g)){
  const slug=m[0].match(/href="\/talleres\/([^"]+)"/)?.[1];
  const badges=m[0].match(/<div class="tm-insignias-fabricante"[^>]*>([\s\S]*?)<\/div>/)?.[1];
  if(!slug||!badges||!/^[a-z0-9-]+$/.test(slug))continue;
  const entry=map.get(slug)||{};
  if(entry[kind])throw Error('Duplicado: '+slug);
  entry[kind]=badges;map.set(slug,entry);count++;
 }
 if(!count)throw Error('Listado sin insignias: '+file);
}
const style='<style>.tm-ficha-fabricantes{margin:12px 0 16px}.tm-ficha-fabricantes h2{font-size:1rem;margin:10px 0 6px;color:inherit}.tm-ficha-fabricantes .tm-insignias-fabricante{display:flex;flex-wrap:wrap;gap:8px}.tm-ficha-fabricantes .tm-insignia-fabricante{display:inline-flex;align-items:center;gap:8px;padding:7px 10px;border:1px solid #c5d5e7;border-radius:8px;background:#fff;color:#173c65;font-size:.85rem;font-weight:600;line-height:1.35;max-width:100%;overflow-wrap:anywhere;box-sizing:border-box}.tm-ficha-fabricantes .tm-logo-fabricante{width:44px;height:32px;object-fit:contain;flex-shrink:0}.tm-ficha-fabricantes .tm-logo-fabricante[hidden]{display:none!important}.tm-ficha-fabricantes .tm-marca-pendiente{color:#4b5563;background:#f3f4f6}.tm-ficha-fabricantes p{font-size:.8rem;margin:8px 0 0}</style>';
const marker='<!-- tm-fabricantes-inicio -->';
function patch(html,entry){
 let next=html.replace(/\n?<!-- tm-fabricantes-inicio -->[\s\S]*?<!-- tm-fabricantes-fin -->/g,'');
 if(!entry)return next;
 const h=/<h1\b[^>]*\bid="taller-nombre"[^>]*>[\s\S]*?<\/h1>/;
 if(!h.test(next))throw Error('Falta encabezado');
 const groups=[['oficial','Servicio oficial registrado'],['recambios','Recambios originales · fuente registrada']].filter(([key])=>entry[key]).map(([key,title])=>'<div class="tm-fabricantes-grupo"><h2>'+title+'</h2><div class="tm-insignias-fabricante">'+entry[key]+'</div></div>').join('');
 const section=marker+'\n'+style+'<section class="tm-ficha-fabricantes" aria-label="Fabricantes registrados">'+groups+'<p>Consulta con el establecimiento la disponibilidad de recambios y las condiciones del servicio.</p></section>\n<!-- tm-fabricantes-fin -->';
 return next.replace(h,m=>m+'\n'+section);
}
const pending=[];const changes=[];let matched=0;
for(const slug of fs.readdirSync(path.join(root,'talleres'))){
 if(!/^[a-z0-9-]+$/.test(slug))continue;
 const file=path.join(root,'talleres',slug,'index.html');
 if(!fs.existsSync(file))continue;
 const html=fs.readFileSync(file,'utf8');
 if(!map.has(slug)&&!html.includes(marker))continue;
 if(map.has(slug))matched++;
 try{const next=patch(html,map.get(slug));if(patch(next,map.get(slug))!==next)throw Error('No idempotente');if(next!==html)changes.push([file,next]);}catch(e){pending.push(slug+': '+e.message)}
}
if(pending.length)throw Error(pending.join('\n'));
for(const [file,next] of changes)fs.writeFileSync(file,next,'utf8');
console.log('FICHAS_FABRICANTES='+matched+' CAMBIADAS='+changes.length+' SIN_FICHA='+(map.size-matched));
