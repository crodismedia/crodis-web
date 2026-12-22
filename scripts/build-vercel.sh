#!/usr/bin/env bash
set -euo pipefail
node --test scripts/test-seo-control.mjs
rm scripts/test-seo-control.mjs
node scripts/optimize-municipio-seo.mjs
rm scripts/optimize-municipio-seo.mjs
node scripts/optimize-priority-workshops-seo.mjs --production
rm scripts/optimize-priority-workshops-seo.mjs
node scripts/audit-analytics-consent.mjs --fix
rm scripts/audit-analytics-consent.mjs
node scripts/fix-valencia-context-buttons.mjs
rm scripts/fix-valencia-context-buttons.mjs
node scripts/index-insignias.mjs
rm scripts/index-insignias.mjs
rm scripts/build-vercel.sh
