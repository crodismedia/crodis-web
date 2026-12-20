import fs from 'node:fs';
import path from 'node:path';

const ROOT=process.cwd();
const DIR=path.join(ROOT,'talleres');
const MIN=30;
const MAX=65;

function decodeHtml(value){
  return String(value??'')
    .replace(/&#(\d+);/g,(_,n)=>String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi,(_,n)=>String.fromCodePoint(parseInt(n,16)))
    .replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'")
    .replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&');
}
function esc(value){
  return String(value??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
}
function shortCity(city){
  const parts=String(city||'').split('/').map(x=>x.trim()).filter(Boolean);
  return parts.at(-1)||String(city||'').trim();
}
function makeTitle(name,city){
  const local=shortCity(city);
  const candidates=[
    `${name} en ${local} | TallerMap`,
    `${name} | ${local} | TallerMap`,
    `${name} | Taller mecánico | TallerMap`,
    `${name} | TallerMap`
  ];
  for(const title of candidates){
    if(title.length>=MIN&&title.length<=MAX)return title;
  }
  for(const title of candidates){
    if(title.length<=MAX)return title;
  }
  const suffix=' | TallerMap';
  const max=Math.max(20,MAX-suffix.length-1);
  let short=name.slice(0,max).trim();
  const cut=short.lastIndexOf(' ');
  if(cut>=Math.floor(max*0.65))short=short.slice(0,cut).trim();
  return `${short}…${suffix}`;
}

if(!fs.existsSync(DIR))throw new Error('No existe /talleres');

let scanned=0,changed=0,stillLong=0,stillShort=0;
for(const entry of fs.readdirSync(DIR,{withFileTypes:true})){
  if(!entry.isDirectory())continue;
  const file=path.join(DIR,entry.name,'index.html');
  if(!fs.existsSync(file))continue;
  let html=fs.readFileSync(file,'utf8');
  const titleMatch=html.match(/<title>([\s\S]*?)<\/title>/i);
  if(!titleMatch)continue;
  scanned++;
  const current=decodeHtml(titleMatch[1].replace(/<[^>]+>/g,'')).trim();
  const titleNeedsShortening=current.length<MIN||current.length>MAX;

  const nameMatch=html.match(/<h1[^>]*id=["']taller-nombre["'][^>]*>([\s\S]*?)<\/h1>/i);
  const cityMatch=html.match(/<p><strong>Municipio:<\/strong>\s*([\s\S]*?)<\/p>/i);
  if(!nameMatch||!cityMatch)continue;

  const name=decodeHtml(nameMatch[1].replace(/<[^>]+>/g,'')).trim();
  const city=decodeHtml(cityMatch[1].replace(/<[^>]+>/g,'')).trim();
  if(!name||!city)continue;

  const local=shortCity(city);
  const standardTitle=current===`${name} | Taller en ${local} | TallerMap`;
  const next=titleNeedsShortening||standardTitle ? makeTitle(name,city) : current;
  if(next.length>MAX)stillLong++;
  if(next.length<MIN)stillShort++;
  const original=html;
  if(next!==current)html=html.replace(titleMatch[0],()=>`<title>${esc(next)}</title>`);
  const meta=html.match(/<meta\s+name="description"\s+content="([^"]*)"\s*\/?>/i);
  const standardDescription=`Consulta teléfono, dirección, horarios, servicios y cómo llegar a ${name} en ${city}.`;
  if(meta&&decodeHtml(meta[1])===standardDescription){
    const schema=html.match(/<script\b[^>]*id="datos-estructurados-taller"[^>]*>([\s\S]*?)<\/script>/i);
    if(schema){
      let data;
      try{data=JSON.parse(schema[1]);}catch{}
      const street=data?.address?.streetAddress;
      if(typeof street==='string'&&street.trim()){
        const location=`${name} en ${city}, ${street.trim()}.`;
        const topics=['servicios','cómo llegar'];
        if(data.telephone)topics.unshift('teléfono');
        if(data.openingHoursSpecification?.length)topics.splice(-1,0,'horario');
        const last=topics.pop();
        const detail=` Consulta ${topics.join(", ")} y ${last}.`;
        const description=location.length+detail.length<=165 ? location+detail : `${name} en ${city}.${detail}`;
        if(description.length<=165){
          html=html.replace(meta[0],()=>`<meta name="description" content="${esc(description)}">`);
        }
      }
    }
  }
  if(html!==original){
    fs.writeFileSync(file,html,'utf8');
    changed++;
  }
}
console.log(`TITLES_ESCANEADOS=${scanned}`);
console.log(`FICHAS_SEO_ACTUALIZADAS=${changed}`);
console.log(`TITLES_AUN_LARGOS=${stillLong}`);
console.log(`TITLES_AUN_CORTOS=${stillShort}`);
if(stillLong>0||stillShort>0)process.exitCode=1;

// Recupera la optimización prioritaria tras regenerar las fichas desde el Editor V4.
await import('./optimize-priority-workshops-seo.mjs');
