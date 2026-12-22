import fs from 'node:fs';
const slugs=[];
for(const dir of fs.readdirSync('talleres')){
 const path='talleres/'+dir+'/index.html';
 if(!/^[a-z0-9-]+$/.test(dir)||!fs.existsSync(path))continue;
 const html=fs.readFileSync(path,'utf8');
 if(html.includes('id="tm-badge-copy"')&&html.includes('id="tm-badge-code"'))slugs.push(dir);
}
if(!slugs.length)throw Error('No hay insignias publicadas');
fs.writeFileSync('js/insignias-publicadas.json',JSON.stringify(slugs.sort()));
console.log('Insignias en fichas: '+slugs.length);
