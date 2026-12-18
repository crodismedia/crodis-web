// Restore existing published workshop cards omitted from the general directory.
import fs from 'node:fs';
const approved = new Map([["automoviles-crespo-ford-orihuela-orihuela-4735224f",""],["bmw-benigar-cocentaina-cocentaina-410fc24f",""],["hyundai-koryo-car-ontinyent-ontinyent-78af5359","Hyundai"],["koda-serraimport-elche-elx-elche-7768b655",""],["koda-skomovil-torrevieja-torrevieja-09e069c7",""],["mercedes-benz-vegar-elche-elx-elche-fc9a3a15",""],["serramovil-volkswagen-elche-elx-elche-9af41d4b",""],["toyota-medimotors-premium-elche-elx-elche-22c170fe",""],["visauto-mercedes-benz-denia-denia-3ca2dd47",""]]);
const file = 'talleres.html';
const html = fs.readFileSync(file, 'utf8');
const s = '<div class="listado">', e = '</div><p id="sin-resultados"';
const start = html.indexOf(s) + s.length, end = html.indexOf(e, start);
if (start < s.length || end < 0) throw new Error('No se encontró el listado de talleres');
const body = html.slice(start, end);
const pattern = /<article class="taller"[^>]*>[\s\S]*?<\/article>/g;
if (body.replace(pattern, '').trim()) throw new Error('Formato inesperado del listado');
const slugOf = x => x.match(/href="\/talleres\/([a-z0-9-]+)"/)?.[1];
const titleOf = x => x.match(/<h2>(.*?)<\/h2>/)?.[1];
const cards = [...body.matchAll(pattern)].map(x => x[0]);
const seen = new Set(cards.map(slugOf));
if (seen.has(undefined) || seen.size !== cards.length) throw new Error('Listado sin enlaces únicos');
const sitemap = fs.readFileSync('sitemap-talleres.xml', 'utf8');
const eligible = new Set([...sitemap.matchAll(/<loc>https:\/\/www\.tallermap\.es\/talleres\/([a-z0-9-]+)<\/loc>/g)].map(x => x[1]));
const pending = new Set([...approved.keys()].filter(x => !seen.has(x) && eligible.has(x) && fs.existsSync('talleres/' + x + '/index.html')));
const phoneFix = 'hyundai-koryo-car-ontinyent-ontinyent-78af5359';
const repairPhone = eligible.has(phoneFix) && cards.some(c => slugOf(c) === phoneFix && !c.includes('href="tel:'));
const sources = new Map();
if (pending.size || repairPhone) for (const name of fs.readdirSync('municipios')) {
  if (!name.endsWith('.html')) continue;
  const town = fs.readFileSync('municipios/' + name, 'utf8');
  for (const match of town.matchAll(/<article class="taller-card"[^>]* data-taller-slug="([a-z0-9-]+)"[^>]*>[\s\S]*?<\/article>/g)) {
    if (!pending.has(match[1]) && !(repairPhone && match[1] === phoneFix)) continue;
    if (sources.has(match[1])) throw new Error('Tarjeta municipal duplicada: ' + match[1]);
    sources.set(match[1], match[0]);
  }
}
const knownPhone = card => {
  const clean = (card?.match(/href="tel:([^"]+)"/)?.[1] ?? '').replace(/[\s().-]/g, '');
  return /^\+?[0-9]{6,15}$/.test(clean) ? 'tel:' + clean : '';
};
if (repairPhone) {
  const phone = knownPhone(sources.get(phoneFix));
  if (!phone) throw new Error('No se encontró el teléfono municipal de ' + phoneFix);
  const i = cards.findIndex(c => slugOf(c) === phoneFix);
  cards[i] = cards[i].replace('<div class="enlaces">', '<div class="enlaces"><a href="' + phone + '">Llamar</a>');
}
let count = 0;
for (const slug of pending) {
  const town = sources.get(slug);
  if (!town) throw new Error('Falta tarjeta municipal: ' + slug);
  const title = town.match(/<h3><a[^>]*>([^<]+)<\/a><\/h3>/)?.[1];
  const address = town.match(/<p class="ubicacion">([^<]+)<\/p>/)?.[1];
  const phone = knownPhone(town);
  const maps = town.match(/href="(https:\/\/(?:www\.google\.com\/maps\/[^\s"<>]+|maps\.app\.goo\.gl\/[^\s"<>]+))"[^>]*>Cómo llegar<\/a>/)?.[1];
  if (!title || !address || !maps || slugOf(town) !== slug) throw new Error('Datos municipales incompletos: ' + slug);
  const services = town.match(/<div class="especialidades">([\s\S]*?)<\/div>/)?.[1] || '';
  const badges = approved.get(slug);
  const card = '<article class="taller" data-taller-oficial="true" data-marcas-oficiales="' + badges + '">' +
    '<h2>' + title + '</h2><span class="tm-taller-oficial">Taller oficial' + (badges ? ' — ' + badges : '') + '</span>' +
    '<p>' + address + '</p><p>' + [...services.matchAll(/<span>([^<]+)<\/span>/g)].map(m=>m[1]).join(' · ') + '</p>' +
    '<div class="enlaces">' + (phone ? '<a href="' + phone + '">Llamar</a>' : '') +
    '<a href="/talleres/' + slug + '">Ver ficha</a><a href="' + maps + '" target="_blank" rel="noopener">Cómo llegar</a></div></article>';
  const i = cards.findIndex(c => titleOf(c)?.localeCompare(title, 'es', { sensitivity: 'base' }) > 0);
  cards.splice(i < 0 ? cards.length : i, 0, card);
  count++;
}
if (count || repairPhone) {
  const footer = html.slice(end);
  const output = html.slice(0,start) + cards.join('\n') + footer;
  const resultPattern = /(<p id="resultado"[^>]*>)\d+ talleres(<\/p>)/;
  if (!resultPattern.test(output)) throw new Error('No se encontró el recuento del listado');
  fs.writeFileSync(file, output.replace(resultPattern, (_, a, b) => a + cards.length + ' talleres' + b));
}
console.log('Tarjetas existentes incorporadas al listado: ' + count);
