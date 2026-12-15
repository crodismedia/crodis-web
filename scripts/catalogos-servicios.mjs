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
