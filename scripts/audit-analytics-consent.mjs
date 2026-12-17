import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

const root=process.cwd();
const fix=process.argv.includes('--fix');
const version='20261216-consent-audit-2';
const tag='<script defer src="/js/cookie-consent.js?v='+version+'"></script>';
const host=/(?:googletagmanager\.com|(?:^|[./])google-analytics\.com|analytics\.google\.com|stats\.g\.doubleclick\.net)/i;
const tracker=/(?:googletagmanager\.com|google-analytics\.com|analytics\.google\.com|stats\.g\.doubleclick\.net|(?:\b(?:window\.)?gtag\s*\(|\bga\s*\()\s*['"](?:config|event|js|create|send)['"])/i;
const consentScript=/<script\b[^>]*\bsrc\s*=\s*["'](?:\/|(?:\.\.\/)*)(?:js\/)cookie-consent\.js(?:\?[^"']*)?["'][^>]*>\s*<\/script\s*>/gi;
const attr=(s,k)=>s.match(new RegExp('\\b'+k+'\\s*=\\s*(?:"([^"]*)"|\\x27([^\\x27]*)\\x27|([^\\s>]+))','i'))?.slice(1).find(x=>x!==undefined)||'';
function stripDirect(html){
 let removed=0;
 const remove=()=>{removed++;return ''};
 let next=html.replace(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi,(all,attrs,body)=>{
  const src=attr(attrs,'src');
  if(src&&host.test(src))return remove();
  if(src||!tracker.test(body))return all;
  // Remove only the standalone standard GA bootstrap, never mixed application code.
  const rest=body.replace(/\/\*[\s\S]*?\*\//g,'')
   .replace(/^\s*\/\/[^\r\n]*/gm,'')
   .replace(/window\.dataLayer\s*=\s*window\.dataLayer\s*\|\|\s*\[\s*\]\s*;?/g,'')
   .replace(/function\s+gtag\s*\(\s*\)\s*\{\s*(?:window\.)?dataLayer\.push\s*\(\s*arguments\s*\)\s*;?\s*\}\s*;?/g,'')
   .replace(/(?:window\.)?gtag\s*\(\s*['"]js['"]\s*,\s*new Date\s*\(\s*\)\s*\)\s*;?/g,'')
   .replace(/(?:window\.)?gtag\s*\(\s*['"]config['"]\s*,\s*['"]G-[A-Z0-9]+['"]\s*\)\s*;?/gi,'')
   .trim();
  if(!rest)return remove();
  return all;
 });
 next=next.replace(/<(iframe|noscript)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,(all,kind)=>{
  if(kind.toLowerCase()==='iframe'&&host.test(attr(all.split('>')[0],'src')))return remove();
  if(kind.toLowerCase()==='noscript'){
   const inner=all.replace(/^<noscript\b[^>]*>|<\/noscript\s*>$/gi,'').trim();
   if(/^<iframe\b[^>]*>\s*<\/iframe\s*>$/i.test(inner)&&host.test(attr(inner.split('>')[0],'src')))return remove();
  }
  return all;
 });
 next=next.replace(/<(?:link|img)\b[^>]*>/gi,all=>{
  const url=attr(all,'href')||attr(all,'src');
  return host.test(url)?remove():all;
 });
 return {next,removed};
}
function issues(html){
 const out=[];
 for(const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)){
  const src=attr(m[1],'src'),type=attr(m[1],'type');
  if(host.test(src)||(!src&&!/^(?:application\/ld\+json|application\/json)$/i.test(type)&&tracker.test(m[2])))out.push('direct or mixed analytics script');
 }
 for(const m of html.matchAll(/<(?:iframe|link|img)\b[^>]*>/gi)){
  if(host.test(attr(m[0],'src')||attr(m[0],'href')))out.push('direct analytics resource');
 }
 return out;
}
function walk(dir){
 if(!fs.existsSync(dir))return [];
 return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>{
  const p=path.join(dir,e.name);
  return e.isDirectory()?walk(p):e.isFile()&&/\.html$/i.test(e.name)?[p]:[];
 });
}
// Regression fixtures: legacy GA bootstrap, no-script GTM, mixed JS preservation.
const legacy='<script async src="https://www.googletagmanager.com/gtag/js?id=G-DEMO"></script><script>window.dataLayer = window.dataLayer || []; function gtag(){dataLayer.push(arguments);} gtag("js", new Date()); gtag("config", "G-DEMO");</script>';
assert.equal(stripDirect(legacy).removed,2);
assert.equal(issues(stripDirect(legacy).next).length,0);
const mixed='<script>doSomething();gtag("event","test");</script>';
assert.equal(stripDirect(mixed).next,mixed);
assert.equal(issues(mixed).length,1);
assert.equal(stripDirect('<noscript><iframe src="https://www.googletagmanager.com/ns.html?id=GTM-DEMO"></iframe></noscript>').removed,1);
assert.equal([...tag.matchAll(consentScript)].length,1);

const groups=['talleres','desguace','municipios','provincias','servicios','pages','guias'];
const files=[...fs.readdirSync(root,{withFileTypes:true}).filter(e=>e.isFile()&&/\.html$/i.test(e.name)).map(e=>path.join(root,e.name)),...groups.flatMap(g=>walk(path.join(root,g)))];
const summary={html:0,talleres:0,desguaces:0,redirects:0,covered:0,added:0,duplicatesRemoved:0,legacyResourcesRemoved:0,legacyFiles:0,changed:0,sharedScripts:0,unresolved:0};
const changes=[],problems=[],legacyExamples=[];
for(const file of files.sort()){
 const rel=path.relative(root,file).split(path.sep).join('/');
 const h=fs.readFileSync(file,'utf8');
 summary.html++;
 if(rel.startsWith('talleres/'))summary.talleres++;
 if(rel.startsWith('desguace/'))summary.desguaces++;
 let {next,removed}=stripDirect(h);
 if(removed){summary.legacyResourcesRemoved+=removed;summary.legacyFiles++;if(legacyExamples.length<20)legacyExamples.push(rel)}
 const redirect=/<meta\b[^>]*http-equiv\s*=\s*["']?refresh\b/i.test(next);
 const listing=/^(?:talleres|desguace)\//.test(rel);
 if(redirect){summary.redirects++;}
 else if(listing||[...next.matchAll(consentScript)].length){
  const count=[...next.matchAll(consentScript)].length;
  if(count){
   let first=true;
   next=next.replace(consentScript,()=>{if(first){first=false;return tag;}return '';});
   summary.duplicatesRemoved+=count-1;
  }else if(/<\/body\s*>/i.test(next)){
   next=next.replace(/<\/body\s*>/i,m=>tag+'\n'+m);summary.added++;
  }else{problems.push(rel+': missing body and consent loader');}
  if([...next.matchAll(consentScript)].length===1)summary.covered++;
  else problems.push(rel+': consent loader count invalid');
  next=next.replace(/(<script\b[^>]*\bsrc\s*=\s*["'])(?:\/|(?:\.\.\/)*)js\/reclamacion-link\.js(?:\?[^"']*)?(["'][^>]*>)/gi,'$1/js/reclamacion-link.js?v='+version+'$2');
 }
 if(/^(?:talleres|municipios|provincias|servicios)\//.test(rel)){
  next=next.replace(/,,(?=\s*\d{5}\b)/g,',').replace(/%2C%2C(?=(?:%20|\+)*\d{5}\b)/gi,'%2C');
 }
 for(const issue of issues(next))problems.push(rel+': '+issue);
 if(next!==h)changes.push({file,next});
}
const jsDir=path.join(root,'js');
function scanJS(dir){
 for(const e of fs.readdirSync(dir,{withFileTypes:true})){
  const p=path.join(dir,e.name);
  if(e.isDirectory()){scanJS(p);continue}
  if(!e.isFile()||!/\.(?:m?js|cjs)$/i.test(e.name))continue;
  summary.sharedScripts++;
  if(p===path.join(jsDir,'cookie-consent.js'))continue;
  const code=fs.readFileSync(p,'utf8');
  if(tracker.test(code))problems.push(path.relative(root,p)+': potential direct analytics in shared script');
 }
}
scanJS(jsDir);
summary.changed=changes.length;
summary.unresolved=problems.length;
console.log('ANALYTICS MASS AUDIT '+JSON.stringify({...summary,legacyExamples,problems:problems.slice(0,30)}));
if(!summary.talleres||!summary.desguaces)throw Error('Missing listing directories');
if(problems.length)throw Error('Unresolved analytics findings; refusing to publish');
if(fix)for(const {file,next} of changes)fs.writeFileSync(file,next,'utf8');
else if(changes.length)process.exitCode=1;
