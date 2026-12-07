function fold(v){return String(v??"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim();}

function provinceName(v){const f=fold(v);return /valencia/.test(f)?"Valencia":/alicante|alacant/.test(f)?"Alicante":/castell/.test(f)?"Castellón":String(v??"").trim();}

function addressParts(street,postal,city,region){
 const clean=v=>String(v??"").replace(/\s+/g," ").trim(),code=clean(postal)==="46901" && fold(city)==="torrent" && fold(street).includes("jose maria simo nogues") && /\b46900\b/.test(street) ? "46900" : clean(postal),town=clean(city),province=provinceName(region);
 const aliases=[fold(town),...town.split("/").map(fold)].filter(Boolean),sameTown=v=>aliases.some(a=>fold(v)===a||fold(v).startsWith(a+" "));
 const regionAliases=[fold(region),...fold(region).split("/").map(s=>s.trim()),fold(province),"province of "+fold(province)];
 let p=clean(street).split(",").map(s=>s.trim()).filter(Boolean),embeddedTown="";
 while(p.length&&(regionAliases.includes(fold(p.at(-1)))||/^(espana|spain)$/i.test(fold(p.at(-1)))))p.pop();
 if(p.length&&sameTown(p.at(-1)))embeddedTown=p.pop();
 if(code&&p.length){const last=p.at(-1),m=last.match(/^(\d{5})(?:\s+(.+))?$/);if(m&&m[1]===code){p.pop();if(m[2])embeddedTown=m[2];}else if(last.endsWith(" "+code))p[p.length-1]=last.slice(0,-6).trim();}
 while(p.length&&sameTown(p.at(-1)))p.pop();
 if(code && town && province){
  const suffixes=[" ES"," España"," Spain",""].map(v=>" "+code+" "+town+" "+province+v);
  p=p.map(v=>{const suffix=suffixes.find(s=>fold(v).endsWith(" "+fold(s)));return suffix?v.slice(0,-suffix.length).trim():v;}).filter(Boolean);
 }
 if(code && p.length && p[0].startsWith(code+" "))p[0]=p[0].slice(code.length).trim();
 const streetAddress=p.filter(Boolean).join(", ");
 return {streetAddress,postalCode:code,display:[streetAddress,[code,embeddedTown||town].filter(Boolean).join(" "),province].filter(Boolean).join(", ")};
}

function categoryName(name){return /\bdesguaces?\b/i.test(name)?name:`Desguace ${name}`;}

function seoTitle(name,city){return `${categoryName(name)}${city?" en "+city:""} | TallerMap`;}

function seoDescription(name,city){return `${categoryName(name)}${city?" en "+city:""}. Consulta dirección, teléfono, horario, servicios y disponibilidad de recambios usados.`.slice(0,155);}

function actionIcon(kind){return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${kind==="telefono"?'<path d="M22 16.9v3a2 2 0 0 1-2.2 2 18 18 0 0 1-7.9-2.8 18 18 0 0 1-5.5-5.5 18 18 0 0 1-2.8-7.9A2 2 0 0 1 5.6 3.5h3a2 2 0 0 1 2 1.7l.5 2.8a2 2 0 0 1-.6 2l-1.3 1.3a14 14 0 0 0 5.5 5.5l1.3-1.3a2 2 0 0 1 2-.6l2.8.5a2 2 0 0 1 1.2 1.5Z"/>':kind==="mapa"?'<path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>':'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18"/>'}</svg>`;}

function patch(html){
 const esc=v=>String(v??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");
 const m=html.match(/(<script type="application\/ld\+json">)([\s\S]*?)(<\/script>)/),schema=JSON.parse(m[2]),a=schema.address||{},name=schema.name,city=a.addressLocality||"",province=provinceName(a.addressRegion),addr=addressParts(a.streetAddress,a.postalCode,city,a.addressRegion);
 if(!name||!city||!province||!addr.streetAddress||(addr.display.match(/\b\d{5}\b/g)||[]).length>1)throw Error("Dirección a revisar: "+addr.display);
 schema.address.streetAddress=addr.streetAddress;schema.address.addressRegion=province;if(addr.postalCode)schema.address.postalCode=addr.postalCode;
 let h=html.replace(m[0],()=>m[1]+JSON.stringify(schema).replace(/</g,"\\u003c")+m[3]).replace(/<title>[^<]*<\/title>/,()=>`<title>${esc(seoTitle(name,city))}</title>`).replace(/<meta name="description" content="[^"]*">/,()=>`<meta name="description" content="${esc(seoDescription(name,city))}">`).replace(/<div class="dg-local">[^<]*<\/div>/,()=>`<div class="dg-local">${esc(city)} · ${esc(province)}</div>`).replace(/<h1>[^<]*<\/h1>/,()=>`<h1>${esc(categoryName(name))}</h1>`).replace(/<p><strong>Dirección:<\/strong><br>[^<]*<\/p>/,()=>`<p><strong>Dirección:</strong><br>${esc(addr.display)}</p>`).replace(/<p><strong>Provincia:<\/strong> [^<]*<\/p>/,()=>`<p><strong>Provincia:</strong> ${esc(province)}</p>`).replace(/<p><strong>Código postal:<\/strong> [^<]*<\/p>/,()=>`<p><strong>Código postal:</strong> ${esc(addr.postalCode)}</p>`).replace(/<p>Esta ficha de TallerMap reúne los datos públicos disponibles de [^<]*<\/p>\s*/,"").replace(/\.actions\{[^}]*\}\.actions a\{[^}]*\}\.actions a:hover,\.actions a:focus\{[^}]*\}/,()=>css).replace(/<div class="actions">([\s\S]*?)<\/div>/,(_all,inner)=>`<div class="actions">${[...inner.matchAll(/<a\b([^>]*)>([^<]*)<\/a>/g)].map(m=>{const kind=/href="tel:/.test(m[1])?"telefono":m[2]==="Cómo llegar"?"mapa":m[2]==="Web"?"web":null;if(!kind)throw Error("Enlace desconocido");return `<a class="accion-${kind}"${m[1]}>${actionIcon(kind)}${kind==="telefono"?"Llamar":m[2]}</a>`;}).join("")}</div>`);
 const links=x=>[...x.matchAll(/href="([^"]*)"/g)].map(m=>m[1]);
 if(!h.includes(css)||h.includes("Esta ficha de TallerMap reúne")||!h.includes("Solicitar pieza")||JSON.stringify(links(h))!==JSON.stringify(links(html)))throw Error("Validación HTML");
 return h;
}
const css = ".actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:20px}.actions a{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:40px;padding:0 12px;border:1px solid currentColor;border-radius:8px;text-decoration:none;font-size:.9rem;font-weight:500;line-height:1.2}.actions a:focus-visible{outline:2px solid currentColor;outline-offset:3px}.actions a:hover{filter:brightness(.85)}.actions .accion-telefono{color:#188038}.actions .accion-mapa{color:#1967d2}.actions .accion-web{color:#475569}.actions svg{width:16px;height:16px;flex:none}";
export { provinceName,addressParts,categoryName,seoTitle,seoDescription,actionIcon,patch,css };
