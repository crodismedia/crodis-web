(() => {
  'use strict';
  const by = id => document.getElementById('v4-openseo-' + id);
  const sync = by('sync'), prev = by('prev'), next = by('next'), severity = by('severity');
  if (!sync || !prev || !next || !severity) return;
  let page = 1, total = 0, auditId = null, busy = false;
  const append = (container, tag, value) => {
    const node = document.createElement(tag);
    node.textContent = String(value ?? '');
    container.append(node);
    return node;
  };
  const labels = {critical:'Crítica', warning:'Advertencia', info:'Informativa'};
  function allowedURL(raw) {
    try {
      const url = new URL(raw);
      return url.protocol === 'https:' && ['tallermap.es','www.tallermap.es'].includes(url.hostname) && !url.username && !url.password && !url.port ? url.href : null;
    } catch { return null; }
  }
  async function load(target, reset = false) {
    if (busy) return;
    if (document.body.dataset.authState !== 'ready') {
      by('status').textContent = 'Inicia sesión como administrador.';
      return;
    }
    busy = true;
    sync.disabled = prev.disabled = next.disabled = severity.disabled = true;
    by('status').textContent = 'Consultando auditoría guardada…';
    by('results').replaceChildren();
    by('summary').replaceChildren();
    if (reset) { page = 1; total = 0; auditId = null; }
    try {
      const {data, error} = await window.supabaseClient.auth.getSession();
      if (error || !data?.session?.access_token) throw Error('Sesión administrativa no disponible.');
      const r = await fetch('/api/seo-audit', {
        method:'POST', cache:'no-store',
        headers:{Authorization:'Bearer ' + data.session.access_token,'Content-Type':'application/json'},
        body:JSON.stringify({source:'openseo',page:target, severity:severity.value, auditId})
      });
      let result;
      try { result = await r.json(); }
      catch { throw Error('Servidor del Editor: HTTP ' + r.status + ' · respuesta no JSON.'); }
      if (!r.ok) throw Error(result.error || ('Servidor del Editor: HTTP ' + r.status));
      if (!result.audit || !Array.isArray(result.issues) || !Array.isArray(result.summary) || !Number.isSafeInteger(result.total)) throw Error('El servidor no devolvió el informe de OpenSEO. Revisa que el Editor y su API pertenezcan a la misma versión.');
      page = result.page; total = result.total; auditId = result.audit.id;
      const date = result.audit.completedAt ? new Date(result.audit.completedAt).toLocaleString('es-ES') : 'fecha no disponible';
      by('status').textContent = 'Auditoría guardada: ' + date + ' · ' + result.audit.pagesCrawled + ' páginas rastreadas · ' + total + ' incidencias del filtro · bloque ' + page;
      const counts = result.classification;
      if (counts && Number.isSafeInteger(counts.justified) && Number.isSafeInteger(counts.review) && counts.justified + counts.review === total) {
        append(by('summary'),'strong','Por revisar: ' + counts.review + ' · Exclusiones noindex justificadas: ' + counts.justified + ' (total del filtro: ' + total + ')');
      } else {
        append(by('summary'),'p','Recuento de exclusiones justificadas no disponible para todo el filtro. Se conservan todos los avisos.');
      }
      for (const s of result.summary) append(by('summary'),'p',(labels[s.severity] || s.severity) + ' · ' + s.title + ': ' + s.count);
      for (const issue of result.issues) {
        const row = document.createElement('div');
        row.className = 'v4-csv-row';
        append(row,'strong',issue.justifiedNoindex === true ? 'Exclusión justificada · Noindex intencionado' : (labels[issue.severity] || issue.severity) + ' · ' + issue.title);
        const url = allowedURL(issue.url);
        if (url) {
          const a = append(row,'a',url);
          a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer';
        }
        append(row,'small',issue.justifiedNoindex === true ? 'Formulario de solicitud de pieza asociado a una ficha pública verificada. Conservar noindex; no requiere corrección.' : issue.howToFix);
        by('results').append(row);
      }
      if (!result.issues.length) append(by('results'),'p','Sin incidencias en este filtro de la auditoría guardada.');
    } catch (error) {
      total = 0;
      by('status').textContent = error.message || 'Error de sincronización.';
    } finally {
      busy = false; sync.disabled = severity.disabled = false;
      prev.disabled = total === 0 || page <= 1; next.disabled = page * 500 >= total;
    }
  }
  sync.addEventListener('click',() => load(1,true));
  severity.addEventListener('change',() => load(1,false));
  prev.addEventListener('click',() => load(page-1));
  next.addEventListener('click',() => load(page+1));
})();
