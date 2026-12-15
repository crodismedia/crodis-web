import fs from 'node:fs'
const root='talleres-temporal'
const all=fs.readdirSync(root).filter(x=>x!=='_GENERACION.txt')
const redirects=JSON.parse(fs.readFileSync('vercel.json')).redirects
const sitemap=fs.readFileSync('sitemap-talleres.xml','utf8')
let stats={},exceptions={}
for(const slug of all){
 const inc=(k,detail=false)=>{stats[k]=(stats[k]||0)+1;if(detail)(exceptions[k]??=[]).push(slug)}
 const tmp=fs.readFileSync(root+'/'+slug+'/index.html','utf8')
 let dest='/talleres/'+slug
 for(let i=0;i<10;i++){let to=redirects.find(r=>r.source===dest)?.destination;if(!to)break;dest=to;inc('redirect')}
 if(!fs.existsSync('.'+dest+'/index.html')){inc('missing',true);continue}
 if(!sitemap.includes(dest+'<')&&!sitemap.includes(dest+'/<'))inc('outside',true)
 const pub=fs.readFileSync('.'+dest+'/index.html','utf8')
 if(!tmp.includes('https://www.tallermap.es/talleres/'+slug+'"'))inc('canonical',true)
 if(!pub.includes('hasOfferCatalog')){inc('need');if(!/id="taller-servicios"[^>]*>\s*<span/.test(pub))inc('other');if(!pub.includes('datos-estructurados-taller'))inc('otherjson')}
 if(!pub.includes('index,follow'))inc('robots')
}
console.log('AUDIT',all.length,JSON.stringify(stats))
for(const [k,v] of Object.entries(exceptions))for(let i=0;i<v.length;i+=12)console.log('EXCEPTION',k,v.slice(i,i+12).join(','))
