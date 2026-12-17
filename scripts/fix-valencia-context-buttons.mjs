import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import assert from 'node:assert/strict';

function fix(html) {
  return html.replace(/(<div\b[^>]*\bclass=["'][^"']*\bficha-contexto-enlaces\b[^"']*["'][^>]*>)([\s\S]*?)(<\/div>)/gi,
    (_, start, body, end) => start + body.replace(/(<a\b[^>]*\bhref=["'](?:https:\/\/(?:www\.)?tallermap\.es)?\/(municipios\/valencia-46250\.html|provincias\/valencia\.html)["'][^>]*>)([^<]*)(<\/a>)/gi,
      (match, open, path, label, close) => {
        if (!/^\s*Ver talleres en Val[eè]ncia\s*$/i.test(label)) return match;
        return open + (path.startsWith('municipios/') ? 'Valencia Capital' : 'Provincia Valencia') + close;
      }) + end);
}
const sample = '<div class="ficha-contexto-enlaces"><a href="/municipios/valencia-46250.html">Ver talleres en València</a><a href="/provincias/valencia.html">\nVer talleres en Valencia\n</a></div>';
const expected = '<div class="ficha-contexto-enlaces"><a href="/municipios/valencia-46250.html">Valencia Capital</a><a href="/provincias/valencia.html">Provincia Valencia</a></div>';
assert.equal(fix(sample), expected);
assert.equal(fix(expected), expected);
assert.equal(fix('<a href="/provincias/valencia.html">Ver talleres en Valencia</a>'), '<a href="/provincias/valencia.html">Ver talleres en Valencia</a>');
let scanned = 0, changed = 0;
for (const dir of readdirSync('talleres', { withFileTypes: true })) {
  if (!dir.isDirectory()) continue;
  const file = join('talleres', dir.name, 'index.html');
  let original;
  try { original = readFileSync(file, 'utf8'); } catch (e) { if (e.code === 'ENOENT') continue; throw e; }
  scanned++;
  const updated = fix(original);
  if (updated !== original) { writeFileSync(file, updated); changed++; }
}
assert.ok(scanned > 0, 'No workshop HTML found');
console.log('Valencia context buttons: ' + changed + ' updated / ' + scanned + ' scanned.');
