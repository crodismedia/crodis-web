const ENDPOINT = 'https://app.openseo.so/mcp';
const PROJECT = 'eeffbd6b-b906-41af-abdf-65b56e3d3163';
const LIMIT = 500;
// Only forms mapped to the 79 verified public desguace sitemap entries (2026-12-17).
// Unknown/new URLs remain visible for review until explicitly verified.
const APPROVED_FORM_SLUGS = new Set([
  "angel-manuel-penalva-mora-monforte-del-cid",
  "aprovechamientos-y-reciclajes-del-automovil-almoradi",
  "autocat-monovar-s-l-monovar",
  "autodes-burriana-borriana",
  "autodesguace-luque-s-l-alicante",
  "autodesguace-otoniel-alicante",
  "autodesguace-pedro-s-l-alcasser",
  "autodesguace-tres-hermanas-s-l-aspe",
  "autodesguace-valencia-s-l-valencia",
  "autodesguaces-alicante-sl-alicante",
  "autodesguaces-gomez-s-l-catral",
  "autoreciclajes-jf-sl-el-campello",
  "bakkar-motors-sl-alcasser",
  "cap-amunt-desguaces-s-l-almoradi",
  "centro-descontaminacion-sueca-s-l-sueca",
  "delfincar-villena",
  "desgonztruck-s-l-industriales-l-alcudia-de-crespins",
  "desguace-alegre-s-l-naquera",
  "desguace-bonaire-s-l-quart-de-poblet",
  "desguace-callosa-y-taller-fausto-s-l-u-callosa-d-en-sarria",
  "desguace-cortes-s-l-benaguasil",
  "desguace-eco-piezas-s-l-onda",
  "desguace-elostion-onil",
  "desguace-europa-2000-s-l-museros",
  "desguace-fenollet-s-l-llocnou-d-en-fenollet",
  "desguace-gandia-s-l-almoines",
  "desguace-hermanos-pellicer-s-l-quartell",
  "desguace-jose-gimenez-perez-chilches-xilxes",
  "desguace-lorente-s-l-los-montesinos",
  "desguace-malvarrosa-s-l-riba-roja-de-turia",
  "desguace-mm-quart-s-l-quart-de-poblet",
  "desguace-reciclauto-s-l-massamagrell",
  "desguace-rufete-san-vicente-del-raspeig",
  "desguace-sanchez-4x4-s-l-rojales",
  "desguace-sotoca-santa-pola",
  "desguaces-candela-2020-sl-crevillente",
  "desguaces-el-aleman-s-l-alzira",
  "desguaces-hurtado-s-l-elche",
  "desguaces-la-magdalena-s-l-castello",
  "desguaces-masena-s-l-almussafes",
  "desguaces-montserrat-s-l-montserrat",
  "desguaces-mora-s-l-benejuzar",
  "desguaces-penichet-s-l-finestrat",
  "desguaces-raul-sala-c-b-callosa-de-segura",
  "desguaces-redovan-s-l-redovan",
  "desguaces-vinaros-vinaros",
  "desguasax-s-l-sax",
  "despiece-safor-s-l-l-rotova",
  "don-ocasion-v-o-s-l-u-massalaves",
  "eco-recuperaciones-recor-s-l-san-vicente-del-raspeig",
  "francisco-costa-ramis-ondara",
  "gamar-gestion-de-gruas-y-cat-s-l-cullera",
  "gestion-integral-de-vehiculos-cordobes-s-l-carcaixent",
  "gestion-integral-de-vehiculos-cordobes-s-l-sant-joanet",
  "gruas-primitivo-s-l-crevillente",
  "gruas-y-desguaces-el-campeon-s-l-orihuela",
  "gruas-y-desguaces-lopez-s-l-chiva",
  "gruas-y-desguaces-munoz-segorbe",
  "hervisa-castello",
  "jaime-mackintosh-gimeno-naquera",
  "jaime-mackintosh-gimeno-s-l-silla",
  "jose-insa-rodriguez-orihuela",
  "marbun-s-l-lliria",
  "monserrate-cortes-hernandez-bigastro",
  "motores-eurolara-s-l-quart-de-poblet",
  "n-iii-card-s-l-vilamarxant",
  "perez-y-torrado-s-l-valencia",
  "recambios-nora-san-vicente-del-raspeig",
  "reciclajes-ayariz-s-l-alicante",
  "reciclajes-naldo-s-l-u-lliria",
  "reciclatge-tarin-s-l-torrent",
  "reciclyng-gandia-s-l-real-de-gandia",
  "recuperacion-y-transformacion-de-vehiculos-s-l-agullent",
  "recuperaciones-y-desguaces-braceli-s-l-u-alicante",
  "servicios-del-automovil-el-serranet-s-l-torrent",
  "talleres-auto-agost-s-l-agost",
  "valero-y-llopis-s-l-valencia",
  "victory-carlife-s-l-corbera",
  "vito-10-s-l-torrent"
]);
function justifiedNoindex(issue) {
  if (issue.issueType !== 'noindex-page' || issue.severity !== 'info' || typeof issue.url !== 'string') return false;
  const match = /^https:\/\/(?:www\.)?tallermap\.es\/solicitar-pieza\.html\?desguace=([a-z0-9-]+)$/.exec(issue.url);
  return Boolean(match && APPROVED_FORM_SLUGS.has(match[1]));
}
export const config = { maxDuration: 60 };

async function requireAdmin(request) {
  const auth = String(request.headers.authorization || '');
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
  if (!token) return 401;
  const url = process.env.SUPABASE_URL || 'https://cnyptelvbsndpkzbrete.supabase.co';
  const anon = process.env.SUPABASE_ANON_KEY || 'sb_publishable_91-iI-ra1PfQhXraaU8B9Q_TZPzWfEh';
  const r = await fetch(url + '/rest/v1/rpc/es_administrador', {
    method:'POST', headers:{apikey:anon,Authorization:'Bearer '+token,'Content-Type':'application/json'},
    body:'{}', signal:AbortSignal.timeout(8000)
  });
  return r.ok && await r.json() === true ? 200 : 403;
}

async function readRPC(response, id) {
  if (!response.ok) throw Error('MCP HTTP ' + response.status);
  if (!response.headers.get('content-type')?.includes('text/event-stream')) {
    return await response.json();
  }
  const reader = response.body.getReader(), decoder = new TextDecoder();
  let buffer = '';
  try {
    while (true) {
      const {done,value} = await reader.read();
      if (done) break;
      buffer += decoder.decode(value,{stream:true});
      if (buffer.length > 5000000) throw Error('Respuesta MCP demasiado grande');
      let boundary;
      while ((boundary = buffer.search(/\r?\n\r?\n/)) >= 0) {
        const event = buffer.slice(0,boundary);
        buffer = buffer.slice(boundary).replace(/^\r?\n\r?\n/,'');
        const data = event.split(/\r?\n/).filter(line=>line.startsWith('data:')).map(line=>line.slice(5).trimStart()).join('\n');
        if (!data) continue;
        const message = JSON.parse(data);
        if (message.id === id) return message;
      }
    }
    throw Error('Respuesta MCP incompleta');
  } finally { reader.cancel().catch(()=>{}); }
}

async function connect(key) {
  let id = 0, legacy = false, session, negotiated = false;
  let version = '2026-07-28';
  const clientInfo = {name:'TallerMap Editor V4',version:'1.1.0'};
  async function send(method, params, notification = false) {
    const requestId = ++id;
    const headers = {Authorization:'Bearer '+key,'Content-Type':'application/json',Accept:'application/json, text/event-stream'};
    if (method !== 'initialize') headers['MCP-Protocol-Version'] = version;
    if (!legacy) {
      headers['Mcp-Method'] = method;
      if (params.name) headers['Mcp-Name'] = params.name;
      params = {...params,_meta:{'io.modelcontextprotocol/protocolVersion':version,'io.modelcontextprotocol/clientInfo':clientInfo,'io.modelcontextprotocol/clientCapabilities':{}}};
    } else if (session) headers['Mcp-Session-Id'] = session;
    const body = {jsonrpc:'2.0',method,params};
    if (!notification) body.id = requestId;
    let r;
    try {
      r = await fetch(ENDPOINT,{method:'POST',headers,body:JSON.stringify(body),redirect:'error',signal:AbortSignal.timeout(10000)});
    } catch { throw Object.assign(Error('Conexión HTTP fallida'),{stage:method}); }
    session = r.headers.get('mcp-session-id') || session;
    if (!r.ok) {
      await r.body?.cancel().catch(()=>{});
      throw Object.assign(Error('MCP HTTP '+r.status),{status:r.status,stage:method});
    }
    if (notification) { await r.body?.cancel().catch(()=>{}); return; }
    let message;
    try { message = await readRPC(r, requestId); }
    catch { throw Object.assign(Error('Formato de respuesta MCP no válido'),{stage:method}); }
    if (message.id !== requestId || message.error || !message.result) throw Object.assign(Error('Respuesta JSON-RPC no válida'),{stage:method,rpcCode:Number.isInteger(message.error?.code)?message.error.code:undefined});
    return message.result;
  }
  async function initializeLegacy() {
    legacy = true; version = '2025-11-25'; session = undefined;
    const init = await send('initialize',{protocolVersion:version,capabilities:{},clientInfo});
    version = init.protocolVersion || version;
    await send('notifications/initialized',{},true);
  }
  async function tool(name,args) {
    if (!['list_projects','list_site_audits','get_audit_issues','inspect_urls'].includes(name)) throw Error('Herramienta no permitida');
    const params = {name,arguments:args};
    if (!negotiated) {
      try { await initializeLegacy(); }
      catch (error) {
        if ([401,403,429].includes(error.status)) throw error;
        if (![400,404,405,406,415,422].includes(error.status) && ![-32600,-32601,-32602].includes(error.rpcCode)) throw error;
        legacy = false; version = '2026-07-28'; session = undefined;
      }
      negotiated = true;
    }
    const result = await send('tools/call',params);
    if (result.isError || result.resultType === 'error') {
      const message = (result.content || []).filter(x=>x.type==='text').map(x=>String(x.text||'')).join(' ').toLowerCase();
      const reason = /not.found|no.*project|not.*accessible|no encontrado/.test(message) ? 'proyecto no encontrado o no accesible' : /permission|forbidden|unauthoriz|access.denied|scope/.test(message) ? 'permisos insuficientes' : /unknown tool|tool.*not found/.test(message) ? 'operación no disponible' : /validation|invalid.*argument|invalid.*input|schema/.test(message) ? 'parámetros rechazados' : /rate.limit|too many requests/.test(message) ? 'límite de solicitudes' : 'error interno de OpenSEO';
      throw Object.assign(Error('OpenSEO rechazó la consulta'),{stage:name,reason});
    }
    if (result.structuredContent) return result.structuredContent;
    for (const item of result.content || []) {
      if (item.type === 'text') {
        try { const json = JSON.parse(item.text); if (json && typeof json === 'object') return json; } catch {}
      }
    }
    throw Object.assign(Error('OpenSEO no devolvió datos estructurados'),{stage:name});
  }
  return tool;
}

export default async function handler(request,response) {
  response.setHeader('Cache-Control','private, no-store');
  if (request.method !== 'POST') return response.status(405).json({error:'Método no permitido'});
  try {
    const auth = await requireAdmin(request);
    if (auth !== 200) return response.status(auth).json({error:'Acceso administrativo requerido'});
    const key = process.env.OPENSEO_API_KEY?.trim();
    if (!key) return response.status(503).json({error:'Falta configurar OPENSEO_API_KEY en Vercel.'});
    const {page=1,severity='',auditId=null} = request.body || {};
    if (!Number.isSafeInteger(page) || page < 1 || page > 10000 || !['','critical','warning','info'].includes(severity) ||
        (auditId !== null && (typeof auditId !== 'string' || !/^[0-9a-f-]{36}$/i.test(auditId)))) {
      return response.status(400).json({error:'Filtro no válido'});
    }
    const call = await connect(key);
    if (request.body?.action === 'inspect') {
      const raw = request.body.url;
      let url;
      try {
        if (typeof raw !== 'string' || raw.length > 2000) throw Error();
        url = new URL(raw);
        if (!['https:','http:'].includes(url.protocol) || !['tallermap.es','www.tallermap.es'].includes(url.hostname) || url.username || url.password || url.port || url.hash) throw Error();
      } catch { return response.status(400).json({error:'URL de TallerMap no válida'}); }
      const result = await call('inspect_urls',{projectId:PROJECT,urls:[url.href],languageCode:'es-ES'});
      const entry = result.results?.find(x=>x.url===url.href);
      let destination;
      try {
        destination = new URL(entry?.result?.inspectionResultLink);
        if (destination.origin !== 'https://search.google.com' || destination.pathname !== '/search-console/inspect' || destination.searchParams.get('resource_id') !== 'sc-domain:tallermap.es' || !destination.searchParams.get('id')) throw Error();
      } catch { return response.status(502).json({error:'Google no devolvió un enlace de inspección válido. Utiliza la inspección manual.'}); }
      return response.status(200).json({url:url.href,inspectionResultLink:destination.href});
    }
    // Consult the known project directly; OpenSEO itself enforces API-key authorization.
    // A domain-filtered project listing may omit the project even for a valid key.
    const list = await call('list_site_audits',{projectId:PROJECT});
    if (!Array.isArray(list.audits)) throw Object.assign(Error('Lista de auditorías no válida'),{stage:'list_site_audits'});
    if (request.body?.action === 'history') {
      const audits = list.audits.filter(a=>{
        try { const u=new URL(a.startUrl); return u.protocol==='https:' && ['tallermap.es','www.tallermap.es'].includes(u.hostname); } catch { return false; }
      }).map(a=>({id:a.id,status:a.status,startUrl:a.startUrl,pagesCrawled:a.pagesCrawled,pagesTotal:a.pagesTotal,startedAt:a.startedAt,completedAt:a.completedAt,ranLighthouse:a.ranLighthouse,renderedJavaScript:a.renderedJavaScript}));
      return response.status(200).json({audits});
    }
    const audit = list.audits.find(a=>{
      let hostname;
      try { hostname = new URL(a.startUrl).hostname.toLowerCase(); } catch { return false; }
      return ['tallermap.es','www.tallermap.es'].includes(hostname) && a.status==='completed' && (!auditId || a.id===auditId);
    });
    if (!audit) return response.status(404).json({error:'No hay auditoría completada disponible para este filtro.'});
    const result = await call('get_audit_issues',{projectId:PROJECT,auditId:audit.id,page,limit:LIMIT,...(severity?{severity}:{})});
    if (!Array.isArray(result.issues) || !Array.isArray(result.summary) || !Number.isSafeInteger(result.total)) throw Object.assign(Error('Informe no válido'),{stage:'get_audit_issues'});
    // Count justified exclusions for the entire selected severity filter, not just this page.
    let classification = null;
    if (severity === 'critical' || severity === 'warning') {
      classification = {justified:0, review:result.total};
    } else {
      try {
        const exclusions = await call('get_audit_issues',{projectId:PROJECT,auditId:audit.id,issueType:'noindex-page',...(severity?{severity}:{}),page:1,limit:1000});
        if (Array.isArray(exclusions.issues) && Number.isSafeInteger(exclusions.total) && exclusions.total === exclusions.issues.length) {
          const justified = new Set(exclusions.issues.filter(justifiedNoindex).map(i=>i.url)).size;
          if (justified <= result.total) classification = {justified, review:result.total-justified};
        }
      } catch { /* Preserve original report if optional classification count is unavailable. */ }
    }
    const clean = (x,n=2000) => String(x ?? '').slice(0,n);
    return response.status(200).json({
      audit:{id:audit.id,completedAt:audit.completedAt,pagesCrawled:audit.pagesCrawled},
      page,total:result.total,classification,
      summary:result.summary.map(s=>({issueType:clean(s.issueType,80),severity:clean(s.severity,30),title:clean(s.title,200),count:s.count})),
      issues:result.issues.slice(0,LIMIT).map(i=>({severity:clean(i.severity,30),issueType:clean(i.issueType,80),justifiedNoindex:justifiedNoindex(i),title:clean(i.title || i.issueType,200),url:clean(i.url),howToFix:clean(i.howToFix || i.how_to_fix)}))
    });
  } catch (error) {
    const allowedStages = ['initialize','notifications/initialized','tools/call','list_projects','list_site_audits','get_audit_issues','inspect_urls'];
    const stage = allowedStages.includes(error?.stage) ? error.stage : 'validación';
    const code = Number.isInteger(error?.status) ? 'HTTP '+error.status : Number.isInteger(error?.rpcCode) ? 'RPC '+error.rpcCode : error?.reason || 'respuesta no válida';
    console.warn('openseo-audit', stage, code);
    const hint = error?.status === 401 || error?.status === 403 ? ' Revisa la clave y el espacio de trabajo en OpenSEO.' : '';
    return response.status(502).json({error:'OpenSEO: '+stage+' · '+code+'.'+hint+' No se ha iniciado ninguna auditoría.'});
  }
}
