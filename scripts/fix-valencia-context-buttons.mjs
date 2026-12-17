import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import assert from 'node:assert/strict';

function fix(html) {
  return html.replace(/(<div\b[^>]*\bclass=["'][^"']*\bficha-contexto-enlaces\b[^"']*["'][^>]*>)([\s\S]*?)(<\/div>)/gi,
    (_, start, body, end) => start + body.replace(/(<a\b[^>]*\bhref=["'](?:https:\/\/(?:www\.)?tallermap\.es)?\/(municipios\/valencia-46250\.html|provincias\/valencia\.html|municipios\/(?:alacant-alicante|alicante|alacant)-03014\.html|provincias\/alicante\.html)["'][^>]*>)([^<]*)(<\/a>)/gi,
      (match, open, path, label, close) => {
        if (!/^\s*Ver talleres en (?:Val[eè]ncia|Alicante|Alacant|Alacant\/Alicante|Alicante\/Alacant)\s*$/i.test(label)) return match;
        const capital = path.startsWith('municipios/');
        const name = /valencia/i.test(path) ? 'Valencia' : 'Alicante';
        return open + (capital ? name + ' Capital' : 'Provincia ' + name) + close;
      }) + end);
}
const sample = '<div class="ficha-contexto-enlaces"><a href="/municipios/valencia-46250.html">Ver talleres en València</a><a href="/provincias/valencia.html">\nVer talleres en Valencia\n</a></div>';
const expected = '<div class="ficha-contexto-enlaces"><a href="/municipios/valencia-46250.html">Valencia Capital</a><a href="/provincias/valencia.html">Provincia Valencia</a></div>';
assert.equal(fix(sample), expected);
assert.equal(fix(expected), expected);
assert.equal(fix('<a href="/provincias/valencia.html">Ver talleres en Valencia</a>'), '<a href="/provincias/valencia.html">Ver talleres en Valencia</a>');
const alicante = '<div class="ficha-contexto-enlaces"><a href="/municipios/alacant-alicante-03014.html">Ver talleres en Alicante</a><a href="/provincias/alicante.html">Ver talleres en Alicante</a></div>';
const alicanteExpected = '<div class="ficha-contexto-enlaces"><a href="/municipios/alacant-alicante-03014.html">Alicante Capital</a><a href="/provincias/alicante.html">Provincia Alicante</a></div>';
assert.equal(fix(alicante), alicanteExpected);
assert.equal(fix(alicanteExpected), alicanteExpected);
assert.equal(fix('<div class="ficha-contexto-enlaces"><a href="/municipios/elche-03065.html">Ver talleres en Elche</a><a href="/provincias/alicante.html">Ver talleres en Alicante</a></div>'), '<div class="ficha-contexto-enlaces"><a href="/municipios/elche-03065.html">Ver talleres en Elche</a><a href="/provincias/alicante.html">Provincia Alicante</a></div>');
let scanned = 0, changed = 0, alicanteChanged = 0;
for (const dir of readdirSync('talleres', { withFileTypes: true })) {
  if (!dir.isDirectory()) continue;
  const file = join('talleres', dir.name, 'index.html');
  let original;
  try { original = readFileSync(file, 'utf8'); } catch (e) { if (e.code === 'ENOENT') continue; throw e; }
  scanned++;
  const updated = fix(original);
  if (updated !== original) { writeFileSync(file, updated); changed++; if ((updated.match(/(?:Alicante Capital|Provincia Alicante)/g)||[]).length > (original.match(/(?:Alicante Capital|Provincia Alicante)/g)||[]).length) alicanteChanged++; }
}
assert.ok(scanned > 0, 'No workshop HTML found');
console.log('Valencia and Alicante context buttons: ' + changed + ' updated / ' + scanned + ' scanned; Alicante updated: ' + alicanteChanged + '.');
