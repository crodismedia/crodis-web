import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { verifiedWorkshopRoute } from './municipal-workshop-route.mjs';

// Una ruta por ficha; nunca se inventan direcciones ni identificadores.
const ROOT = process.cwd();
const ANCHOR = /<a\b[^>]*>[\s\S]*?<\/a\s*>/gi;
const ARTICLE = /<article\b[^>]*>[\s\S]*?<\/article\s*>/gi;
const HREF = /\bhref\s*=\s*(["'])(.*?)\1/i;
const decode = s => String(s || '').replace(/&amp;|&#38;|&#x26;/gi, '&').replace(/&quot;/gi, '"').replace(/&#39;|&apos;/gi, "'");
const escape = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const validSlug = s => /^[a-z0-9-]{2,180}$/i.test(s || '');
const clean = s => String(s || '').replace(/\s+/g,' ').trim();

function route(raw) {
  try {
    const u = new URL(decode(raw));
    if (u.protocol !== 'https:' || !['google.com','www.google.com','maps.google.com'].includes(u.hostname)) return '';
    if (!/^\/maps\/(?:search|dir)\/?$/i.test(u.pathname)) return '';
    const dest = clean(u.searchParams.get('destination') || u.searchParams.get('query'));
    if (!dest || /^(?:España|Spain|ubicaci[oó]n no indicada)$/i.test(dest)) return '';
    const pid = u.searchParams.get('destination_place_id') || u.searchParams.get('query_place_id') || '';
    const out = 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(dest) +
      (pid && /^[A-Za-z0-9_-]+$/.test(pid) ? '&destination_place_id=' + encodeURIComponent(pid) : '');
    return out.length <= 2048 ? out : '';
  } catch { return ''; }
}
function mapAnchor(a) {
  const opening = a.slice(0, a.indexOf('>') + 1);
  const title = clean(a.replace(/<[^>]+>/g,' '));
  return /(?:acci[oó]n-mapa|enlace-google-maps|tm-como-llegar)/i.test(opening) ||
    /c[oó]mo\s+llegar|abrir\s+en\s+google\s+maps/i.test(title) ||
    /aria-label\s*=\s*["'][^"']*(?:c[oó]mo llegar|en Google Maps)/i.test(opening);
}
function getRoute(a) {
  return mapAnchor(a) ? route(a.slice(0,a.indexOf('>')+1).match(HREF)?.[2]) : '';
}
function slugIn(block) {
  const attr = block.match(/\bdata-taller-slug\s*=\s*["']([a-z0-9-]+)["']/i)?.[1];
  if (validSlug(attr)) return attr;
  const href = block.match(/\bhref\s*=\s*["'](?:https:\/\/www\.tallermap\.es)?\/talleres\/([a-z0-9-]+)\/?(?:index\.html)?(?:[?#][^"']*)?["']/i)?.[1];
  return validSlug(href) ? href : '';
}
function files(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e => {
    const p = path.join(dir,e.name);
    return e.isDirectory() ? files(p) : e.isFile() && /\.html$/i.test(e.name) ? [p] : [];
  });
}
function selfTest() {
  const old = 'https://www.google.com/maps/search/?api=1&amp;query=Calle%20Mayor%2C%204%2C%20Espa%C3%B1a&amp;query_place_id=ChIJtest';
  const expected = 'https://www.google.com/maps/dir/?api=1&destination=Calle%20Mayor%2C%204%2C%20Espa%C3%B1a&destination_place_id=ChIJtest';
  assert.equal(route(old), expected);
  assert.equal(route(expected), expected);
  assert.equal(route('https://example.com/maps/search/?query=x'), '');
  assert.equal(route('https://www.google.com/maps/search/?api=1&query=Espa%C3%B1a'), '');
  assert.equal(slugIn('<article data-taller-slug="test-123">'), 'test-123');
  assert.equal(slugIn('<a href="/talleres/test-123">Ver ficha</a>'), 'test-123');
  assert.equal(getRoute('<a class="accion-mapa" href="'+old+'">Cómo llegar</a>'),expected);
  assert.equal(getRoute('<a href="'+old+'">Web</a>'),'');
}
selfTest();
if (process.argv.includes('--self-test')) { console.log('Pruebas unitarias de enlaces: OK'); process.exit(0); }

const municipal = files(path.join(ROOT,'municipios'));
const details = files(path.join(ROOT,'talleres'));
const others = ['provincias','servicios','pages'].flatMap(d=>files(path.join(ROOT,d)))
  .concat(['index.html','talleres.html','taller.html'].map(p=>path.join(ROOT,p)).filter(p=>fs.existsSync(p)));
const all = [...new Set([...municipal,...details,...others])];
const routes = new Map();
const conflicts = new Set();

function remember(slug, value, priority) {
  if (!validSlug(slug) || !value) return;
  const explicit = verifiedWorkshopRoute(slug);
  if (explicit) { routes.set(slug,{url:route(explicit),priority:100}); return; }
  const hasId = value.includes('&destination_place_id=');
  const weight = priority + (hasId ? 20 : 0);
  const old = routes.get(slug);
  if (old && old.url !== value && old.priority === weight && hasId) conflicts.add(slug);
  if (!old || weight > old.priority) routes.set(slug,{url:value,priority:weight});
}
function detailSlug(file) {
  const rel = path.relative(path.join(ROOT,'talleres'),file).split(path.sep);
  return rel.length===2 && rel[1]==='index.html' && validSlug(rel[0]) ? rel[0] : '';
}
for (const file of municipal) {
  const html = fs.readFileSync(file,'utf8');
  for (const card of html.match(ARTICLE) || []) {
    const slug = slugIn(card);
    for (const a of card.match(ANCHOR) || []) remember(slug,getRoute(a),10);
  }
}
for (const file of details) {
  const slug = detailSlug(file);
  if (!slug) continue;
  const html = fs.readFileSync(file,'utf8');
  for (const a of html.match(ANCHOR) || []) remember(slug,getRoute(a),5);
}
// Si hay IDs contradictorios no se propagan entre fichas; cada enlace se convierte
// conservando su propio destino. Las excepciones verificadas explícitas prevalecen.
for (const slug of conflicts) routes.delete(slug);

let pagesChanged=0, linksChanged=0, checked=0, unresolved=0, detailsChecked=0, cardCount=0;
const issues=[];
function updateAnchors(html, slug, file) {
  return html.replace(ANCHOR,a=>{
    if (!mapAnchor(a)) return a;
    const opening = a.slice(0,a.indexOf('>')+1);
    const match = opening.match(HREF);
    const current = getRoute(a);
    // Solo enlaces Maps conocidos: no convertir enlaces externos o mapas ajenos.
    if (!current) {
      if (match && /google\.com\/maps/i.test(decode(match[2]))) {
        unresolved++;
        if(issues.length<20) issues.push(path.relative(ROOT,file));
      }
      return a;
    }
    const target = routes.get(slug)?.url || current;
    checked++;
    const replacement = opening.replace(HREF,(_,q)=>'href='+q+escape(target)+q);
    let tail = a.slice(opening.length);
    // Conserva iconos y estilos; unifica el texto si era la etiqueta antigua.
    tail = tail.replace(/Abrir en Google Maps/gi,'Cómo llegar');
    const next = replacement+tail;
    if(next!==a) linksChanged++;
    return next;
  });
}
for (const file of all) {
  const html=fs.readFileSync(file,'utf8');
  const slug=detailSlug(file);
  let next;
  if (slug) {
    detailsChecked++;
    next=updateAnchors(html,slug,file);
  } else {
    next=html.replace(ARTICLE,card=>{
      const s=slugIn(card);
      if(!s) return card;
      cardCount++;
      return updateAnchors(card,s,file);
    });
  }
  if(next!==html) {
    pagesChanged++;
    if(!process.argv.includes('--check')) fs.writeFileSync(file,next,'utf8');
  }
}
console.log(JSON.stringify({fichas:detailsChecked,tarjetas:cardCount,paginas:all.length,rutasPorFicha:routes.size,enlacesComprobados:checked,enlacesModificados:linksChanged,paginasModificadas:pagesChanged,idsEnConflicto:[...conflicts],enlacesSinResolver:unresolved,muestrasSinResolver:issues},null,2));
if(process.argv.includes('--check') && pagesChanged) process.exitCode=1;
