// Completa el JSON-LD a partir de los servicios visibles en el HTML publicado.
// Se conserva cualquier catálogo existente y nunca se importan datos antiguos.
import fs from 'node:fs'
import path from 'node:path'

const entities = {amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' '}
function decode(s) {
  return s.replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi, (_, k) =>
    k.startsWith('#') ? String.fromCodePoint(Number(k.slice(1).replace(/^x/i,'0x'))) : entities[k.toLowerCase()]
  ).replace(/\s+/g,' ').trim()
}

function enrich(html) {
  const block = html.match(/<div\b[^>]*\bid=["']taller-servicios["'][^>]*>([\s\S]*?)<\/div>/i)?.[1]
  if (!block) return html
  const names = [...new Set(Array.from(block.matchAll(/<span\b[^>]*>([\s\S]*?)<\/span>/gi),
    m => decode(m[1].replace(/<[^>]+>/g,''))).filter(n => n && !/^(?:sin especificar|sin servicios|no disponible|por confirmar|consultar|no especificad|pendiente)/i.test(n)))]
  if (!names.length) return html
  return html.replace(/(<script\b[^>]*\bid=["']datos-estructurados-taller["'][^>]*>)([\s\S]*?)(<\/script>)/i,
    (original, start, body, end) => {
      const data = JSON.parse(body)
      if (data['@type'] !== 'AutoRepair' || data.hasOfferCatalog) return original
      data.hasOfferCatalog = {
        '@type':'OfferCatalog', name:'Servicios del taller',
        itemListElement:names.map(name => ({
          '@type':'Offer', itemOffered:{'@type':'Service', name, serviceType:name}
        }))
      }
      return start + JSON.stringify(data).replace(/</g,'\\u003c') + end
    })
}

let updated = 0
for (const dir of fs.readdirSync('talleres',{withFileTypes:true})) {
  if (!dir.isDirectory()) continue
  const file = path.join('talleres',dir.name,'index.html')
  if (!fs.existsSync(file)) continue
  const html = fs.readFileSync(file,'utf8')
  const result = enrich(html)
  if (result === html) continue
  fs.writeFileSync(file,result)
  updated++
}
console.log('Catálogos de servicios añadidos:',updated)

import crypto from 'node:crypto'

const hash=(type,b)=>crypto.createHash('sha1').update(type+' '+b.length+'\0').update(b).digest()
const tree=rows=>hash('tree',Buffer.concat(rows.flatMap(([n,sha])=>[Buffer.from(n+'\0'),sha])))
const rows=[['100644 _GENERACION.txt',Buffer.from('6e2d4f68068fd23829dba2a8b084442dc52e7a40','hex')]]
const all=fs.readdirSync('talleres-temporal').filter(s=>s!=='_GENERACION.txt')
const urls=[...fs.readFileSync('sitemap-talleres.xml','utf8').matchAll(/<loc>https:\/\/www.tallermap.es\/talleres\/([^<\/]+)\/?<\/loc>/g)].map(m=>m[1])
const bits=Buffer.alloc(Math.ceil(urls.length/8))
let checked=0,problems=[]
for(const slug of all){
 const raw=fs.readFileSync('talleres-temporal/'+slug+'/index.html')
 rows.push(['40000 '+slug,tree([['100644 index.html',hash('blob',raw)]])])
 if(slug==='crodis-media-agres-0a86fded')continue
 const html=fs.readFileSync('talleres/'+slug+'/index.html','utf8')
 const i=urls.indexOf(slug)
 if(i<0||!html.includes('https://www.tallermap.es/talleres/'+slug+'"')||!html.includes('hasOfferCatalog')){problems.push(slug);continue}
 bits[i>>3]|=1<<(i%8);checked++
}
rows.sort((a,b)=>Buffer.compare(Buffer.from(a[0].split(' ')[1]+(a[0].startsWith('4')?'/':'')),Buffer.from(b[0].split(' ')[1]+(b[0].startsWith('4')?'/':''))))
console.log('TREE',tree(rows).toString('hex'),all.length,checked,urls.length,problems.length,problems.slice(0,8).join(','))
console.log('BITS',bits.toString('base64'))
