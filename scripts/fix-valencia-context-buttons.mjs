import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import assert from 'node:assert/strict';

function fix(html) {
  return html.replace(/(<div\b[^>]*\bclass=["'][^"']*\bficha-contexto-enlaces\b[^"']*["'][^>]*>)([\s\S]*?)(<\/div>)/gi,
    (_, start, body, end) => start + body.replace(/(<a\b[^>]*\bhref=["'](?:https:\/\/(?:www\.)?tallermap\.es)?\/(municipios\/valencia-46250\.html|provincias\/valencia\.html|municipios\/(?:alacant-alicante|alicante|alacant)-03014\.html|provincias\/alicante\.html|municipios\/(?:castello-de-la-plana-castellon-de-la-plana|castellon-de-la-plana|castello-de-la-plana|castellon|castello)-12040\.html|provincias\/castellon\.html)["'][^>]*>)([^<]*)(<\/a>)/gi,
      (match, open, path, label, close) => {
        if (!/^\s*Ver talleres en (?:Val[eè]ncia|Alicante|Alacant|Alacant\/Alicante|Alicante\/Alacant|Castell[oóò]n?(?: de la Plana)?(?:\s*\/\s*Castell[oóò]n?(?: de la Plana)?)?)\s*$/i.test(label)) return match;
        const capital = path.startsWith('municipios/');
        const name = /valencia/i.test(path) ? 'Valencia' : /castell/i.test(path) ? 'Castellón' : 'Alicante';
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
const castellon = '<div class="ficha-contexto-enlaces"><a href="/municipios/castello-de-la-plana-castellon-de-la-plana-12040.html">Ver talleres en Castellon de la Plana</a><a href="/provincias/castellon.html">Ver talleres en Castellon</a></div>';
const castellonExpected = '<div class="ficha-contexto-enlaces"><a href="/municipios/castello-de-la-plana-castellon-de-la-plana-12040.html">Castellón Capital</a><a href="/provincias/castellon.html">Provincia Castellón</a></div>';
assert.equal(fix(castellon), castellonExpected);
assert.equal(fix(castellonExpected), castellonExpected);
assert.equal(fix('<div class="ficha-contexto-enlaces"><a href="/municipios/onda-12084.html">Ver talleres en Onda</a><a href="/provincias/castellon.html">Ver talleres en Castellón</a></div>'), '<div class="ficha-contexto-enlaces"><a href="/municipios/onda-12084.html">Ver talleres en Onda</a><a href="/provincias/castellon.html">Provincia Castellón</a></div>');
let scanned = 0, changed = 0, alicanteChanged = 0, castellonChanged = 0;
for (const dir of readdirSync('talleres', { withFileTypes: true })) {
  if (!dir.isDirectory()) continue;
  const file = join('talleres', dir.name, 'index.html');
  let original;
  try { original = readFileSync(file, 'utf8'); } catch (e) { if (e.code === 'ENOENT') continue; throw e; }
  scanned++;
  const updated = fix(original);
  if (updated !== original) { writeFileSync(file, updated); changed++; if ((updated.match(/(?:Alicante Capital|Provincia Alicante)/g)||[]).length > (original.match(/(?:Alicante Capital|Provincia Alicante)/g)||[]).length) alicanteChanged++; if ((updated.match(/(?:Castellón Capital|Provincia Castellón)/g)||[]).length > (original.match(/(?:Castellón Capital|Provincia Castellón)/g)||[]).length) castellonChanged++; }
}
assert.ok(scanned > 0, 'No workshop HTML found');
console.log('Valencia, Alicante and Castellon context buttons: ' + changed + ' updated / ' + scanned + ' scanned; Alicante updated: ' + alicanteChanged + '; Castellon updated: ' + castellonChanged + '.');
