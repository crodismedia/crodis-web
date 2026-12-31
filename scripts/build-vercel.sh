#!/usr/bin/env bash
set -euo pipefail
node --test scripts/test-seo-control.mjs
rm scripts/test-seo-control.mjs
node scripts/optimize-municipio-seo.mjs
rm scripts/optimize-municipio-seo.mjs
node scripts/optimize-priority-workshops-seo.mjs --production
rm scripts/optimize-priority-workshops-seo.mjs
node scripts/resumenes-talleres.mjs
rm scripts/resumenes-talleres.mjs scripts/resumenes-talleres.json
node scripts/audit-analytics-consent.mjs --fix
rm scripts/audit-analytics-consent.mjs
node scripts/fix-valencia-context-buttons.mjs
rm scripts/fix-valencia-context-buttons.mjs
node scripts/index-insignias.mjs
rm scripts/index-insignias.mjs
node scripts/verify-openseo-20261221.mjs
rm scripts/verify-openseo-20261221.mjs scripts/openseo-20261221.json
node scripts/indices-locales.mjs
rm scripts/indices-locales.mjs
node --input-type=module <<'NODE'
// Solo en la copia de despliegue. Las plantillas se conservan para futuras altas.
import fs from 'node:fs';
import path from 'node:path';
const read = f => fs.readFileSync(f, 'utf8');
const save = (f,s) => fs.writeFileSync(f,s);
const mapFile = 'sitemap-municipios.xml';
const catalogFile = 'js/catalogo-municipios-estatico.js';
const source = read(catalogFile);
const entries = JSON.parse(source.match(/Object\.freeze\((\[[\s\S]*\])\);/)[1]);
const previous = new Map(entries.map(e=>[e.ruta,e]));
const active = new Map(), empty = new Set();
for (const name of fs.readdirSync('municipios').sort()) {
  const match = name.match(/-([0-9]{5})\.html$/);
  if (!match) continue;
  const ruta = '/municipios/'+name, codigo = match[1];
  const html = read(ruta.slice(1));
  const count = (html.match(/<article\b[^>]*\bclass=["'][^"']*\btaller-card\b/gi)||[]).length;
  if (!count) {
    if (!/municipio-sin-talleres|0 talleres publicados|no hay talleres publicados/i.test(html)) throw Error('Sin resultados reconocibles '+ruta);
    empty.add(ruta);
    continue;
  }
  const old = previous.get(ruta);
  const nombre = old?.nombre || html.match(/data-municipio="([^"]+)"/)?.[1];
  if (!nombre) throw Error('Falta nombre '+ruta);
  const postales = [...new Set([...html.matchAll(/<p\s+class="ubicacion"[^>]*>([\s\S]*?)<\/p>/gi)].flatMap(m=>m[1].match(/\b(?:03|12|46)\d{3}\b/g)||[]))];
  active.set(ruta,old || {nombre,aliases:[],codigo,ruta,postales});
}
if (active.size+empty.size!==542 || !active.size) throw Error('Inventario municipal incompleto');
const xml = read(mapFile);
const listed = new Set();
const filtered = xml.replace(/<url>[\s\S]*?<\/url>/g,block=>{
  const route = new URL(block.match(/<loc>(.*?)<\/loc>/)[1]).pathname;
  if (empty.has(route)) return '';
  if (!active.has(route) || listed.has(route)) throw Error('URL municipal inesperada '+route);
  listed.add(route);
  return block;
});
const additions = [...active.keys()].filter(r=>!listed.has(r)).map(r=>'  <url><loc>https://www.tallermap.es'+r+'</loc></url>\n').join('');
save(mapFile,filtered.replace('</urlset>',additions+'</urlset>'));
const towns = [...active.values()].sort((a,b)=>a.nombre.localeCompare(b.nombre,'es'));
save(catalogFile,source.replace(/Object\.freeze\(\[[\s\S]*\]\);/,()=> 'Object.freeze('+JSON.stringify(towns)+');'));
const origin = 'https://www.tallermap.es';
function isEmpty(href,file) {
  if (!href.includes('-') || !/-\d{5}(?:\.html)?(?:[?#/]|$)/.test(href)) return false;
  const u = new URL(href,origin+'/'+file);
  return /^(www\.)?tallermap\.es$/.test(u.hostname) && empty.has(u.pathname.replace(/\/$/,'').replace(/\.html$/,'')+'.html');
}
function clean(dir) {
  for (const item of fs.readdirSync(dir,{withFileTypes:true})) {
    if (item.name.startsWith('.') || item.name==='node_modules') continue;
    const file = path.join(dir,item.name);
    if (item.isDirectory()) { clean(file); continue; }
    if (!file.endsWith('.html') || empty.has('/'+file)) continue;
    const html = read(file);
    if (!html.includes('municipios/') && dir!=='municipios') continue;
    let out = html;
    if (dir==='provincias') {
      out = out.replace(/<section\b[^>]*id="provincia-otros-municipios"[^>]*>[\s\S]*?<\/section>/g,section=>{
        const kept = section.replace(/<details>\s*<summary>\d+ municipios aún sin talleres publicados<\/summary>[\s\S]*?<\/details>/g,'');
        return kept.includes('<a ')?kept:'';
      }).replace(/<li\b[^>]*>\s*<a\b[^>]*href=["']([^"']+)["'][^>]*>[\s\S]*?<\/a>\s*<\/li>/gi,(li,url)=>isEmpty(url,file)?'':li);
    }
    out = out.replace(/<a\b[^>]*\bhref=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi,(tag,url,label)=>isEmpty(url,file)?label:tag);
    if (out!==html) save(file,out);
  }
}
clean('.');
for (const route of empty) fs.unlinkSync(route.slice(1));
console.log('Municipios publicados',active.size,'sin talleres retirados',empty.size);
NODE
# Unificar pie de página de las URL públicas, en HTML estático (sin peticiones adicionales).
node --input-type=module <<'NODE'
import fs from 'node:fs';
import path from 'node:path';
function uniformFooter(html) {
  const marker = 'data-tm-footer="uniforme"';
  if (html.includes(marker)) return { html, status: 'already' };
  const mainEnd = [...html.matchAll(/<\/main\s*>/gi)].at(-1);
  if (!mainEnd || !/<body\b[^>]*>/i.test(html) || !/<\/head\s*>/i.test(html) || !/<\/body\s*>/i.test(html)) return { html, status: 'skipped-structure' };
  const cut = mainEnd.index + mainEnd[0].length;
  const before = html.slice(0, cut), after = html.slice(cut);
  const oldFooters = [...after.matchAll(/<footer\b[^>]*>[\s\S]*?<\/footer\s*>/gi)];
  if (oldFooters.length > 1 || oldFooters.some(m => /<(?:form|script|iframe|input|button)\b/i.test(m[0]))) return { html, status: 'skipped-special' };
  const styles = '<style data-tm-footer-css>body[data-tm-footer]{min-height:100vh;min-height:100dvh;display:flex;flex-direction:column}body[data-tm-footer] .tm-footer-unificado{box-sizing:border-box;position:static;inset:auto;flex:0 0 auto;align-self:stretch;width:100%;max-width:none;min-height:0;margin: auto 0 0!important;padding:20px 16px!important;background:#071524!important;color:#e2e8f0!important;text-align:center;content-visibility:visible!important;contain-intrinsic-size:auto!important}body.tm-fondo-azul[data-tm-footer] > .tm-footer-unificado{position:relative;z-index:1}.tm-footer-unificado .tm-footer-inner{max-width:1180px;margin:0 auto;display:grid;gap:12px}.tm-footer-unificado p{margin:0;color:inherit;font-size:13px;line-height:1.55}.tm-footer-unificado nav{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:8px 18px;font-size:14px;line-height:1.5}.tm-footer-unificado a{color:#f1f5f9!important;text-decoration:underline;text-underline-offset:3px;white-space:normal}.tm-footer-unificado a:hover,.tm-footer-unificado a:focus-visible{color:#a7e4ff!important;outline-offset:3px}.tm-footer-unificado .tm-footer-legal{font-size:13px;border-top:1px solid #334155;padding-top:12px}@media(max-width:600px){body[data-tm-footer] .tm-footer-unificado{padding:18px 14px!important}.tm-footer-unificado nav{gap:10px 14px}}</style>';
  const footer = '<footer class="tm-footer-unificado" aria-label="Pie de página TallerMap"><div class="tm-footer-inner">\n<nav aria-label="Navegación del pie de página"><a href="/">Inicio</a><a href="/municipios/">Municipios</a><a href="/provincias/">Provincias</a><a href="/servicios/">Servicios</a><a href="/desguaces.html">Desguaces</a><a href="/pages/registro.html">Registrar taller</a><a href="/pages/contacto.html">Contacto</a></nav>\n<p>© 2026 TallerMap. Todos los derechos reservados. Una plataforma de CRODIS Media.</p>\n<nav class="tm-footer-legal" aria-label="Información legal"><a href="/pages/aviso-legal.html">Aviso legal</a><a href="/pages/privacidad.html">Privacidad</a><a href="/pages/cookies.html">Cookies</a><a href="/pages/accesibilidad.html">Accesibilidad</a><a href="/pages/condiciones-publicacion.html">Condiciones de publicación</a></nav>\n</div></footer>';
  const tail = oldFooters.length ? after.replace(oldFooters[0][0], footer) : after.replace(/<\/body\s*>/i, footer + '\n</body>');
  const output = (before+tail).replace(/<\/head\s*>/i, styles+'\n</head>').replace(/<body\b([^>]*)>/i, '<body$1 '+marker+'>');
  return { html: output, status: oldFooters.length ? 'replaced' : 'added' };
}
const sitemaps = ['sitemap.xml','sitemap-municipios.xml','sitemap-provincias.xml','servicios/sitemap.xml','sitemap-talleres.xml','sitemap-desguaces.xml'];
const urls = new Set(['/','/municipios/','/provincias/','/servicios/','/talleres.html','/pages/aviso-legal.html','/pages/accesibilidad.html']);
for (const sitemap of sitemaps) {
  const xml = fs.readFileSync(sitemap, 'utf8');
  for (const [,loc] of xml.matchAll(/<loc>\s*([^<]+)\s*<\/loc>/g)) {
    const url = new URL(loc.trim());
    if (url.hostname === 'www.tallermap.es' || url.hostname === 'tallermap.es') urls.add(url.pathname);
  }
}
const files = new Set();
const missing = [];
for (const url of urls) {
  const relative = decodeURIComponent(url).replace(/^\/+/, '');
  const candidates = relative.endsWith('.html') ? [relative] : [path.join(relative, 'index.html'), relative+'.html'];
  const file = candidates.find(p => fs.statSync(p, {throwIfNoEntry:false})?.isFile());
  if (file) files.add(file); else missing.push(url);
}
const stats = {};
const skipped = [];
for (const file of files) {
  const html = fs.readFileSync(file, 'utf8');
  const result = uniformFooter(html);
  stats[result.status] = (stats[result.status] || 0) + 1;
  if (result.status.startsWith('skipped')) skipped.push(file);
  if (result.html !== html) fs.writeFileSync(file, result.html);
}
const required = ['index.html','municipios/index.html','provincias/index.html','servicios/index.html','desguaces.html'];
for (const file of required) {
  if (!fs.readFileSync(file, 'utf8').includes('data-tm-footer="uniforme"')) throw new Error('Footer no aplicado en '+file);
}
console.log('FOOTER UNIFICADO', JSON.stringify({urls:urls.size,files:files.size,stats,missing:missing.slice(0,20),missingCount:missing.length,skipped:skipped.slice(0,20)}));
NODE
# Comprobar los metadatos de origen antes de retirar los archivos privados.
if [[ "${VERCEL:-}" == "1" ]]; then
  node --input-type=commonjs <<'NODE'
const fs = require('node:fs');
const files = ['.gitignore', 'README.md'].filter(file => fs.statSync(file, {throwIfNoEntry:false})?.isFile());
console.log('Guardian - archivos de origen comprobados:', files);
fs.writeFileSync('lib/guardian-source.cjs', 'module.exports = ' + JSON.stringify(files) + ';\n');
NODE
  rm -f README.md .gitignore
  node --input-type=commonjs <<'NODE'
const { QualityGuard } = require('./quality-guard.cjs');
const guard = new QualityGuard();
guard.log = guard.generateReport = () => {};
guard.analyzeProject();
const {score, filesAnalyzed, totalWarnings, totalErrors} = guard.metrics;
console.log('Guardian build', JSON.stringify({score, filesAnalyzed, totalWarnings, totalErrors}));
for (const issue of guard.issues.filter(i => i.severity === 'warning' || i.severity === 'error').slice(0, 12)) {
  console.log('Guardian', issue.file, issue.line, issue.message);
}
NODE
fi
rm scripts/build-vercel.sh
