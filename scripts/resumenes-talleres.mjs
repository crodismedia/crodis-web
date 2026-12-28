import fs from 'node:fs';
const summaries = JSON.parse(fs.readFileSync('scripts/resumenes-talleres.json','utf8'));
let count = 0;
for (const [slug, {text, services}] of Object.entries(summaries)) {
  if (!/^[a-z0-9-]+$/.test(slug)) throw Error('Slug inválido');
  const path = 'talleres/' + slug + '/index.html';
  if (!fs.existsSync(path)) continue;
  const html = fs.readFileSync(path,'utf8');
  const clean = html.replace(/<p class="resumen-servicios">[^<]*<\/p>/g,'');
  const section = clean.match(/<section class="ficha-servicios-ofrecidos"[^>]*>[\s\S]*?<\/section>/)?.[0];
  const current = [...(section || '').matchAll(/<span>([^<]+)<\/span>/g)].map(m=>m[1]).sort();
  let output = clean;
  if (section && current.length && JSON.stringify(current) === JSON.stringify(services)) {
    const safe = text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
    output = clean.replace(section, () => section.replace('</section>', () => '<p class="resumen-servicios">' + safe + '</p></section>'));
    count++;
  }
  if (output !== html) fs.writeFileSync(path,output);
}
console.log('Resúmenes publicados:',count);
