// Pure helpers used by Editor V4 and build-time tests.
export const statuses={reported:'Notificada',configured:'Redirección configurada',resolved:'Resuelta',inactive:'Registro inactivo',justified:'Exclusión justificada',pending:'Por investigar',needs_google:'Pendiente de Google',error:'Error de comprobación',technical_ok:'Técnicamente correcta'};
export const categories={'404':'404','noindex':'Noindex','canonical':'Canónica alternativa','crawled':'Rastreada sin indexar','openseo':'OpenSEO'};
const approvedForms=new Set(["angel-manuel-penalva-mora-monforte-del-cid","aprovechamientos-y-reciclajes-del-automovil-almoradi","autocat-monovar-s-l-monovar","autodes-burriana-borriana","autodesguace-luque-s-l-alicante","autodesguace-otoniel-alicante","autodesguace-pedro-s-l-alcasser","autodesguace-tres-hermanas-s-l-aspe","autodesguace-valencia-s-l-valencia","autodesguaces-alicante-sl-alicante","autodesguaces-gomez-s-l-catral","autoreciclajes-jf-sl-el-campello","bakkar-motors-sl-alcasser","cap-amunt-desguaces-s-l-almoradi","centro-descontaminacion-sueca-s-l-sueca","delfincar-villena","desgonztruck-s-l-industriales-l-alcudia-de-crespins","desguace-alegre-s-l-naquera","desguace-bonaire-s-l-quart-de-poblet","desguace-callosa-y-taller-fausto-s-l-u-callosa-d-en-sarria","desguace-cortes-s-l-benaguasil","desguace-eco-piezas-s-l-onda","desguace-elostion-onil","desguace-europa-2000-s-l-museros","desguace-fenollet-s-l-llocnou-d-en-fenollet","desguace-gandia-s-l-almoines","desguace-hermanos-pellicer-s-l-quartell","desguace-jose-gimenez-perez-chilches-xilxes","desguace-lorente-s-l-los-montesinos","desguace-malvarrosa-s-l-riba-roja-de-turia","desguace-mm-quart-s-l-quart-de-poblet","desguace-reciclauto-s-l-massamagrell","desguace-rufete-san-vicente-del-raspeig","desguace-sanchez-4x4-s-l-rojales","desguace-sotoca-santa-pola","desguaces-candela-2020-sl-crevillente","desguaces-el-aleman-s-l-alzira","desguaces-hurtado-s-l-elche","desguaces-la-magdalena-s-l-castello","desguaces-masena-s-l-almussafes","desguaces-montserrat-s-l-montserrat","desguaces-mora-s-l-benejuzar","desguaces-penichet-s-l-finestrat","desguaces-raul-sala-c-b-callosa-de-segura","desguaces-redovan-s-l-redovan","desguaces-vinaros-vinaros","desguasax-s-l-sax","despiece-safor-s-l-l-rotova","don-ocasion-v-o-s-l-u-massalaves","eco-recuperaciones-recor-s-l-san-vicente-del-raspeig","francisco-costa-ramis-ondara","gamar-gestion-de-gruas-y-cat-s-l-cullera","gestion-integral-de-vehiculos-cordobes-s-l-carcaixent","gestion-integral-de-vehiculos-cordobes-s-l-sant-joanet","gruas-primitivo-s-l-crevillente","gruas-y-desguaces-el-campeon-s-l-orihuela","gruas-y-desguaces-lopez-s-l-chiva","gruas-y-desguaces-munoz-segorbe","hervisa-castello","jaime-mackintosh-gimeno-naquera","jaime-mackintosh-gimeno-s-l-silla","jose-insa-rodriguez-orihuela","marbun-s-l-lliria","monserrate-cortes-hernandez-bigastro","motores-eurolara-s-l-quart-de-poblet","n-iii-card-s-l-vilamarxant","perez-y-torrado-s-l-valencia","recambios-nora-san-vicente-del-raspeig","reciclajes-ayariz-s-l-alicante","reciclajes-naldo-s-l-u-lliria","reciclatge-tarin-s-l-torrent","reciclyng-gandia-s-l-real-de-gandia","recuperacion-y-transformacion-de-vehiculos-s-l-agullent","recuperaciones-y-desguaces-braceli-s-l-u-alicante","servicios-del-automovil-el-serranet-s-l-torrent","talleres-auto-agost-s-l-agost","valero-y-llopis-s-l-valencia","victory-carlife-s-l-corbera","vito-10-s-l-torrent"]);
export function normalizeURL(raw){
  try{
    const u=new URL(String(raw??'').trim().replace(/[\r\n\t]/g,''));
    if(!['http:','https:'].includes(u.protocol)||!['tallermap.es','www.tallermap.es'].includes(u.hostname)||u.username||u.password||u.port) return null;
    u.hash='';return u.href.length<=6000?u.href:null;
  }catch{return null;}
}
export function publicPath(raw){
  const valid=normalizeURL(raw);if(!valid)return null;
  const u=new URL(valid);let p;try{p=decodeURIComponent(u.pathname)}catch{return null;}
  if(p.includes('\\')||p.includes('//')||/[\x00-\x20]/.test(p)||/(^|\/)\.{1,2}(\/|$)/.test(p))return null;
  if(!/^\/(?:$|(?:talleres|municipios|provincias|servicios|desguace|desguaces)(?:\/[a-z0-9._/-]*)?\/?$|(?:talleres|desguaces|solicitar-pieza|index|contacto|sobre-nosotros)\.html$|(?:municipios\/)?pages\/taller\.html$|pages\/(?:contacto|sobre-nosotros)\.html$)/i.test(p))return null;
  if(/(?:^|\/)(?:admin[^/]*|api|login[^/]*|logout[^/]*)(?:\/|$)/i.test(p))return null;
  return u.pathname+u.search;
}
export function formSlug(raw){const u=normalizeURL(raw);if(!u)return null;const m=/^https:\/\/(?:www\.)?tallermap\.es\/solicitar-pieza\.html\?desguace=([a-z0-9-]+)$/.exec(u);return m&&approvedForms.has(m[1])?m[1]:null;}
export function identity(raw){const u=normalizeURL(raw);if(!u)return null;const a=new URL(u);return a.pathname.replace(/\/$/,'')+a.search;}
// Static fichas have an identity in the path; Vercel may retain legacy query parameters.
export function sameResource(expected,actual){
  if(!expected||!actual)return false;
  if(identity(expected)===identity(actual))return true;
  const e=normalizeURL(expected),a=normalizeURL(actual);if(!e||!a)return false;
  const x=new URL(e),y=new URL(a);
  return !x.search&&/^\/(?:talleres|desguace)\/[a-z0-9-]+\/?$/.test(x.pathname)&&x.pathname.replace(/\/$/,'')===y.pathname.replace(/\/$/,'');
}
export function parseCSV(raw){
  const s=String(raw).replace(/^\uFEFF/,'');
  const first=s.split(/\r?\n/)[0];const sep=first.includes(';')?';':first.includes('\t')?'\t':',';
  const rows=[];let row=[],cell='',quoted=false;
  for(let i=0;i<s.length;i++){const c=s[i];if(c==='"'){if(quoted&&s[i+1]==='"'){cell+='"';i++;}else if(quoted||cell==='')quoted=!quoted;else cell+=c;}else if(!quoted&&(c===sep||c==='\n')){row.push(cell.replace(/\r$/,''));cell='';if(c==='\n'){rows.push(row);row=[];}}else cell+=c;}
  if(quoted)throw Error('CSV incompleto: comillas sin cerrar.');
  if(cell||row.length){row.push(cell);rows.push(row);}
  const header=(rows.shift()||[]).map(s=>s.trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu,''));
  const idx=header.findIndex(x=>['url','pagina','page','url original','url_original'].includes(x));if(idx<0)throw Error('No se encuentra la columna URL/Página. Exporta el listado de ejemplos en CSV.');
  const date=header.findIndex(x=>['ultimo rastreo','last crawled','last crawl','fecha','ultimo_rastreo'].includes(x));
  const result=new Map();let invalid=0,duplicate=0;
  for(const r of rows){if(!r.some(x=>x.trim()))continue;const url=normalizeURL(r[idx]);if(!url){invalid++;continue;}if(result.has(url)){duplicate++;continue;}result.set(url,{url,date:date>=0?String(r[date]||'').slice(0,100):''});}
  return {rows:[...result.values()],invalid,duplicate};
}
export function classify(record,observation,target=null){
  const {status,noindex,canonical,final,soft404,html}=observation;
  const evidence='HTTP '+status+' · destino '+(final||'no disponible')+' · canonical '+(canonical||'no disponible')+' · '+(noindex?'noindex':'sin noindex')+(soft404?' · posible soft 404':'');
  const result=(status,extra='')=>({status,evidence:(evidence+(extra?' · '+extra:'')).slice(0,2500),destination:canonical||final||null});
  if(status===404||status===410){if(record.category==='404'&&['justified','inactive'].includes(record.status))return result(record.status,'Se conserva la baja documentada. '+record.evidence);return result('pending','HTTP de recurso ausente. Investigar identidad antes de restaurar o redirigir.');}
  if(status!==200||!html)return result('error','Respuesta no verificable.');
  if(soft404)return result('pending','La página parece una respuesta de recurso inexistente.');
  if(record.category==='noindex'){
    if(!noindex)return result('needs_google','No se detecta noindex; verificar el estado en Search Console.');
    if(formSlug(record.url)&&target?.status===200&&target.html&&!target.noindex&&!target.soft404&&identity(target.canonical)===identity(target.final)&&identity(target.final)===identity('https://www.tallermap.es/desguace/'+formSlug(record.url)))return result('justified','Formulario autorizado y ficha pública de desguace indexable comprobada.');
    return result('pending','Noindex no justificado automáticamente; revisar intención de indexación.');
  }
  if(record.category==='canonical'){
    if(noindex||!canonical)return result('pending','Origen noindex o sin canonical válida.');
    if(identity(canonical)===identity(record.url)&&identity(final)===identity(record.url))return result('needs_google','Canonical propia; comprobar actualización en Google.');
    if(target?.status===200&&target.html&&!target.noindex&&!target.soft404&&identity(target.canonical)===identity(canonical)&&identity(target.final)===identity(canonical))return result('technical_ok','Destino canónico válido; confirmar equivalencia de contenido antes de justificar.');
    return result('pending','Destino canónico no validado.');
  }
  if(noindex||!canonical)return result('pending','Comprobar robots y canonical.');
  if(record.category==='crawled'){
    if(identity(canonical)===identity(record.url)&&identity(final)===identity(record.url))return result('needs_google','HTML indexable y canonical propia; revisar contenido, enlaces e inspección de Google.');
    return result('pending','Canonical alternativa o redirección; revisar intención.');
  }
  if(record.category==='404'){
    const expected=record.destination||record.url;
    if(sameResource(canonical,final)&&sameResource(expected,final)&&sameResource(expected,canonical))return result('resolved','Página correcta por HTTP; Google puede conservar el 404 histórico.');
    return result('pending','HTTP 200 pero el destino no coincide con la identidad documentada.');
  }
  return result('technical_ok','Comprobación HTTP, no sustituye la auditoría OpenSEO.');
}
export function issueKey(i){return JSON.stringify([String(i.issueType||i.title),normalizeURL(i.url)||String(i.url||'')]);}
export function compareIssues(oldRows,newRows){const old=new Map(oldRows.map(i=>[issueKey(i),i])),now=new Map(newRows.map(i=>[issueKey(i),i]));return {added:[...now].filter(([k])=>!old.has(k)).map(([,i])=>i),absent:[...old].filter(([k])=>!now.has(k)).map(([,i])=>i),shared:[...now.keys()].filter(k=>old.has(k)).length};}
export function csvCell(v){let s=String(v??'');if(/^[=+\-@\t\r]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"';}
