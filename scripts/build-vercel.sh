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
