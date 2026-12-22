import vm from 'node:vm';
import { createHash } from 'node:crypto';
import fs from "node:fs";
import path from "node:path";
function transform(html,file){
 const site="https://www.tallermap.es";
 const esc=s=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");
 const dec=s=>String(s).replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi,(m,k)=>{if(k[0]==="#"){let n=k[1].toLowerCase()==="x"?parseInt(k.slice(2),16):parseInt(k.slice(1),10);return n>=0&&n<=0x10ffff?String.fromCodePoint(n):m}return ({amp:"&",lt:"<",gt:">",quot:'"',apos:"'",nbsp:" "})[k.toLowerCase()]??m});
 const attr=(s,k)=>{let a=[...s.matchAll(/\s+([^\s=/>]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g)].find(a=>a[1].toLowerCase()===k);return a?dec(a[2]??a[3]??a[4]):""};
 const tag= [...html.matchAll(/<div\b[^>]*>/gi)].map(m=>m[0]).find(s=>attr(s,"id")==="lista-talleres");
 if(!tag)throw Error(file+": missing workshop list");
 const name=attr(tag,"data-municipio").trim(),code=attr(tag,"data-codigo-municipal");
 if(!name||!/^\d{5}$/.test(code)||!file.endsWith("-"+code+".html"))throw Error(file+": invalid municipality");
 const province=({"03":"Alicante","12":"Castellón","46":"Valencia"})[code.slice(0,2)];
 if(!province)throw Error(file+": invalid province");
 const cards=[...html.matchAll(/<article\b[^>]*>[\s\S]*?<\/article\s*>/gi)].map(m=>m[0]).filter(s=>attr(s.match(/^<article\b[^>]*>/i)[0],"class").split(/\s+/).includes("taller-card"));
 const items=cards.map((card,i)=>{const a=[...card.matchAll(/<a\b[^>]*>/gi)].map(m=>m[0]).find(s=>/^\/talleres\/[^/?#]+\/?$/.test(attr(s,"href")));if(!a)throw Error(file+": workshop without link");return {"@type":"ListItem",position:i+1,url:site+attr(a,"href")}});
 const count=items.length;
 if(new Set(items.map(x=>x.url)).size!==count)throw Error(file+": duplicate workshops");
 const counter=[...html.matchAll(/<span\b[^>]*>([\s\S]*?)<\/span>/gi)].find(m=>attr(m[0].match(/^<span\b[^>]*>/i)[0],"class").split(/\s+/).includes("mapa-estado"));
 if(!counter||Number(counter[1].trim().match(/^\d+/)?.[0])!==count)throw Error(file+": count mismatch");
 const canonical=site+"/municipios/"+file;
 const label=count===1?"1 taller":count+" talleres";
 const h1=count===0?"Talleres mecánicos cerca de "+name:
   (count===1?"Taller mecánico en ":"Talleres mecánicos en ")+name;
 const title=h1+" | TallerMap";
 const desc=count
   ? "¿Buscas un taller mecánico en "+name+"? Consulta "+label+" con su ubicación y los datos de contacto y horarios disponibles."
   : "Aún no hay talleres publicados en "+name+". Encuentra talleres mecánicos en municipios cercanos y consulta cómo llegar.";
 // Use only specialties declared on cards, never the global dropdown.
 const types=new Set();
 for(const card of cards){
   const tags=card.match(/<div\b[^>]*class=["'][^"']*\bespecialidades\b[^"']*["'][^>]*>([\s\S]*?)<\/div>/i)?.[1]||"";
   for(const m of tags.matchAll(/<span\b[^>]*>([^<]*)<\/span>/gi)){
     types.add(dec(m[1]).normalize("NFD").replace(/\p{M}/gu,"").trim().toLowerCase());
   }
 }
 const options=[
   ["mecanica general","mecánica general"],["mantenimiento programado","mantenimiento programado"],
   ["chapa pintura","chapa y pintura"],["neumaticos","neumáticos"],
   ["cambio aceite filtros","cambio de aceite y filtros"],["frenos","frenos"],
   ["aire acondicionado","aire acondicionado"],["multimarca","servicio multimarca"]
 ].filter(([key])=>types.has(key)).map(([,label])=>label);
 const examples=new Intl.ListFormat("es",{type:"conjunction"}).format(options.slice(0,4));
 const intro=count
   ? "¿Buscas un taller mecánico en "+esc(name)+"? "+(count===1?"Consulta la ficha del <strong>único taller publicado</strong>.":"Compara <strong>"+esc(label)+"</strong> por ubicación y servicio.")+
     (examples?" Las fichas incluyen servicios de "+examples+".":"")+" Si necesitas un taller abierto hoy, llama antes de ir para confirmar el horario y la disponibilidad."
   : "Aún no hay talleres publicados en <strong>"+esc(name)+"</strong>. Consulta los <a href=\"#municipio-enlaces-locales\">talleres de municipios cercanos</a> y comprueba la distancia antes de desplazarte.";
 const heads=[...html.matchAll(/<head\b[^>]*>[\s\S]*?<\/head\s*>/gi)];
 if(heads.length!==1)throw Error(file+": invalid head");
 const head=heads[0][0];let t=0;
 let h=head.replace(/<title\b[^>]*>[\s\S]*?<\/title\s*>/gi,()=>++t===1?`<title>${esc(title)}</title>`:"");if(!t)throw Error(file+": missing title");
 let d=0,k=0; h=h.replace(/<meta\b[^>]*>/gi,m=>{const n=attr(m,"name").toLowerCase(),p=attr(m,"property").toLowerCase();if(n==="description"){d++;return d===1?`<meta name="description" content="${esc(desc)}">`:""}if(["og:title","og:description","og:url"].includes(p))return `<meta property="${p}" content="${esc(p==="og:title"?title:p==="og:description"?desc:canonical)}">`;return m});
 if(!d)h=h.replace(/<\/head\s*>/i,`<meta name="description" content="${esc(desc)}">\n</head>`);
 h=h.replace(/<link\b[^>]*>/gi,m=>{if(!attr(m,"rel").toLowerCase().split(/\s+/).includes("canonical"))return m;k++;return k===1?`<link rel="canonical" href="${canonical}">`:""});
 if(!k)h=h.replace(/<\/head\s*>/i,`<link rel="canonical" href="${canonical}">\n</head>`);
 h=h.replace(/<script id="municipio-seo-itemlist" type="application\/ld\+json">[\s\S]*?<\/script>\r?\n?/g,"");
 h=h.replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi,m=>{const op=m.match(/^<script\b[^>]*>/i)[0];if(attr(op,"type").toLowerCase()!=="application/ld+json")return m;try{const data=JSON.parse(m.slice(op.length,m.lastIndexOf("</")));let changed=false;function visit(n){if(Array.isArray(n)){n.forEach(visit);return}if(!n||typeof n!=="object")return;if([n["@type"]].flat().some(t=>["WebPage","CollectionPage","SearchResultsPage"].includes(t))){n.name=h1;n.description=desc;n.url=canonical;changed=true}if(n["@graph"])visit(n["@graph"])}visit(data);return changed?op+"\n"+JSON.stringify(data,null,2).replace(/</g,"\\u003c")+"\n</script>":m}catch{return m}});
 if(count){const schema={"@context":"https://schema.org","@type":"ItemList","name":h1,"url":canonical,"numberOfItems":count,"itemListElement":items};h=h.replace(/<\/head\s*>/i,()=>`<script id="municipio-seo-itemlist" type="application/ld+json">\n${JSON.stringify(schema).replace(/</g,"\\u003c")}\n</script>\n</head>`)}
 let out=html.replace(head,()=>h);
 let h1s=0;out=out.replace(/(<h1\b[^>]*>)[\s\S]*?(<\/h1\s*>)/gi,(_,a,b)=>{h1s++;return a+esc(h1)+b});if(h1s!==1)throw Error(file+": invalid H1 count");
 let intros=0;out=out.replace(/<p\b[^>]*>[\s\S]*?<\/p\s*>/gi,m=>{const op=m.match(/^<p\b[^>]*>/i)[0];if(!attr(op,"class").split(/\s+/).includes("municipio-intro"))return m;intros++;return op+intro+"</p>"});if(intros!==1)throw Error(file+": invalid intro count");
 return {html:out,count,code,name,title,desc};
}
const dir=path.join(process.cwd(),"municipios");
const files=fs.readdirSync(dir).filter(f=>/^[a-z0-9-]+-\d{5}\.html$/i.test(f)).sort();
if(files.length!==542)throw Error("Expected 542 municipalities, got "+files.length);
const results=files.map(file=>({file,...transform(fs.readFileSync(path.join(dir,file),"utf8"),file)}));
if(new Set(results.map(r=>r.code)).size!==files.length)throw Error("Duplicate municipal code");
if(new Set(results.map(r=>r.title)).size!==files.length)throw Error("Duplicate municipal title");
if(!results.some(r=>r.count))throw Error("No workshops found");
for(const r of results){if(transform(r.html,r.file).html!==r.html)throw Error(r.file+": not idempotent");}

/*
Municipal centroid data: spanish-cities-info v2.4.2 (Manuel Cebreiro),
src/data/cities.json, source blob e6dd1fb57a4d0309fe289295b19dbdfa82459bfe.
Derived from Opendatasoft georef-spain-municipio / Instituto Geográfico Nacional (IGN),
CC BY 4.0: https://creativecommons.org/licenses/by/4.0/
https://public.opendatasoft.com/explore/dataset/georef-spain-municipio/
Dataset reduced to the 542 municipalities in Alicante, Castellón and Valencia;
distances are approximate straight-line distances between municipal centroids.
ISC License

Copyright (c) 2026 Manuel Cebreiro

Permission to use, copy, modify, and/or distribute this software for any
purpose with or without fee is hereby granted, provided that the above
copyright notice and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES
WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF
MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR
ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES
WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN
ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF
OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.
*/
const coords = {"12001":[40.2348,-0.1858],"12002":[39.8938,-0.3487],"12003":[40.3732,0.0171],"12004":[40.2958,0.2313],"12005":[40.0657,-0.2161],"12006":[39.9208,-0.3448],"12007":[39.8386,-0.2815],"12008":[39.9154,-0.4207],"12009":[39.9513,-0.068],"12010":[39.8723,-0.408],"12011":[39.7513,-0.2264],"12012":[39.8149,-0.5846],"12013":[40.0833,-0.4885],"12014":[40.4448,-0.1097],"12015":[40.0671,-0.341],"12016":[39.8953,-0.2465],"12017":[39.992,-0.385],"12018":[39.8507,-0.3664],"12020":[39.9989,-0.6961],"12021":[39.9213,-0.1961],"12022":[39.9009,-0.7364],"12024":[39.97,-0.6057],"12025":[40.2732,-0.1953],"12026":[40.3865,-0.1677],"12027":[40.4437,0.4026],"12028":[40.0565,0.0422],"12029":[40.2078,0.0576],"12031":[40.0506,-0.0702],"12032":[39.89,-0.0743],"12033":[40.1444,0.0938],"12034":[40.4678,0.3525],"12036":[40.5616,0.2336],"12037":[40.6698,0.0428],"12038":[40.5062,-0.1994],"12039":[39.8544,-0.4486],"12040":[39.9973,-0.043],"12041":[40.1459,-0.3671],"12042":[40.4745,0.02],"12043":[39.9871,-0.5721],"12044":[40.4434,0.2823],"12045":[40.5762,-0.2196],"12046":[40.0512,-0.4557],"12048":[40.1715,-0.5289],"12049":[40.1217,-0.1624],"12050":[40.3237,0.1184],"12051":[40.3082,-0.1235],"12052":[40.5339,0.1344],"12053":[39.7797,-0.1811],"12055":[40.2308,-0.2896],"12056":[39.8491,-0.324],"12057":[39.8869,-0.3049],"12058":[40.0208,-0.366],"12059":[40.0125,-0.3153],"12060":[40.1264,-0.2224],"12061":[40.6572,-0.2123],"12063":[40.0571,-0.6091],"12064":[40.0207,-0.4256],"12065":[39.9297,-0.4994],"12067":[39.836,-0.4656],"12068":[40.7087,-0.0148],"12069":[39.9918,-0.5085],"12070":[40.5023,0.2386],"12071":[39.8897,-0.5845],"12072":[40.1496,-0.281],"12073":[40.0956,-0.3773],"12074":[39.7672,-0.2024],"12075":[40.6115,-0.2777],"12076":[39.9437,-0.4564],"12077":[39.7988,-0.1529],"12078":[40.0293,-0.5504],"12079":[40.0694,-0.5351],"12080":[40.5979,-0.0755],"12081":[39.8814,-0.5005],"12082":[39.8528,-0.1593],"12083":[40.6415,-0.3393],"12084":[39.9797,-0.2278],"12085":[40.092,0.1231],"12087":[40.7099,-0.1902],"12088":[39.9701,-0.4817],"12089":[40.3569,0.3551],"12090":[40.0143,-0.6496],"12091":[40.5393,-0.2681],"12092":[40.1027,-0.5808],"12093":[40.6858,0.1653],"12094":[40.1035,-0.0012],"12095":[40.027,-0.2778],"12096":[40.6223,0.2246],"12097":[39.8525,-0.7345],"12098":[40.4174,0.1474],"12099":[40.5374,0.3596],"12100":[40.4659,0.1739],"12101":[40.5945,0.3393],"12102":[40.3747,0.2733],"12103":[40.3099,0.0376],"12104":[39.7878,-0.463],"12105":[40.2634,-0.0271],"12106":[39.8195,-0.3763],"12107":[39.8017,-0.4013],"12108":[39.9538,-0.3534],"12109":[39.9452,-0.3006],"12110":[39.8887,-0.6749],"12111":[40.433,0.0705],"12112":[40.6443,-0.2624],"12113":[40.0516,-0.3759],"12114":[39.9289,-0.6863],"12115":[39.9608,-0.7744],"12116":[39.9949,-0.4492],"12117":[40.2098,0.2015],"12118":[40.0491,-0.4041],"12119":[40.3204,-0.0803],"12120":[40.2682,0.0727],"12121":[40.5491,0.3182],"12122":[40.1783,-0.1338],"12123":[40.037,-0.3338],"12124":[40.1821,-0.0293],"12125":[39.8979,-0.4582],"12126":[39.8136,-0.235],"12127":[40.608,0.0886],"12128":[40.1218,-0.071],"12129":[40.4315,-0.2636],"12130":[40.2057,-0.423],"12131":[39.9589,-0.4069],"12132":[40.2394,0.0903],"12133":[40.0578,-0.6385],"12134":[40.3541,-0.0632],"12135":[39.9331,-0.1288],"12136":[39.8638,-0.1924],"12137":[40.6794,-0.2094],"12138":[40.5103,0.4352],"12139":[40.3064,-0.2976],"12140":[39.9322,-0.6301],"12141":[40.7417,-0.1648],"12142":[40.1316,-0.4472],"12901":[39.8895,-0.1298],"12902":[40.0688,-0.127],"46001":[40.0696,-1.2291],"46002":[38.9237,-0.2417],"46003":[38.8321,-0.4868],"46004":[38.8348,-0.5581],"46005":[39.4515,-0.4708],"46006":[38.8483,-0.5246],"46007":[39.3927,-0.4175],"46008":[39.2202,-0.3739],"46009":[39.55,-0.3509],"46010":[39.6769,-0.3575],"46011":[39.1183,-0.5372],"46012":[39.3776,-0.7554],"46013":[39.5004,-0.3371],"46014":[39.543,-0.3178],"46015":[39.3811,-0.4472],"46016":[39.0658,-0.5579],"46017":[39.137,-0.4508],"46018":[39.8038,-0.6787],"46019":[39.1928,-0.524],"46020":[38.9715,-0.6047],"46021":[39.4599,-0.4884],"46022":[39.403,-0.3616],"46023":[38.93,-0.2464],"46024":[39.7712,-0.3468],"46025":[39.539,-0.381],"46026":[39.2826,-0.5231],"46027":[38.9064,-0.5024],"46028":[39.7858,-0.3639],"46029":[39.2138,-0.4292],"46030":[39.7447,-0.3932],"46031":[39.2599,-0.4639],"46032":[39.5142,-0.3504],"46033":[38.9258,-0.2868],"46034":[38.9453,-0.1798],"46035":[39.297,-0.4115],"46036":[39.9075,-1.0274],"46037":[38.9341,-0.1534],"46038":[39.8125,-0.8022],"46039":[39.0149,-0.6555],"46040":[39.0969,-0.6012],"46041":[39.9288,-1.1481],"46042":[38.8841,-0.6068],"46043":[38.8786,-0.3425],"46044":[39.0189,-1.0743],"46045":[39.013,-0.422],"46046":[39.0113,-0.3134],"46047":[38.8642,-0.4636],"46048":[38.9531,-0.1525],"46049":[38.9459,-0.4979],"46050":[39.7228,-1.1246],"46051":[39.5941,-0.6166],"46052":[39.7342,-0.2368],"46053":[39.0705,-0.5488],"46054":[39.4222,-0.3979],"46055":[38.9344,-0.1915],"46056":[38.8513,-0.423],"46057":[38.9193,-0.3311],"46058":[39.7243,-0.2757],"46059":[39.0625,-0.302],"46060":[39.2848,-0.4448],"46061":[38.9268,-0.1901],"46062":[38.9547,-0.4458],"46063":[39.1961,-0.5505],"46064":[39.1383,-0.4941],"46065":[39.3829,-0.4143],"46066":[38.9617,-0.1955],"46067":[39.6157,-0.5723],"46068":[38.8264,-0.5321],"46069":[38.9084,-0.4814],"46070":[39.5998,-0.4631],"46071":[39.1132,-0.8485],"46072":[38.7421,-0.6089],"46073":[39.0502,-0.746],"46074":[39.5193,-0.3673],"46075":[38.867,-0.504],"46076":[39.6165,-0.771],"46077":[39.4291,-0.8485],"46078":[39.5081,-0.4112],"46079":[39.7408,-0.9503],"46080":[39.6366,-1.3782],"46081":[38.9499,-0.5859],"46082":[39.6807,-0.2164],"46083":[39.0984,-0.4276],"46084":[39.06,-0.5721],"46085":[39.2347,-0.5362],"46086":[38.8434,-0.4732],"46087":[40.0332,-1.2498],"46088":[40.0144,-1.2611],"46089":[39.7035,-0.7435],"46090":[38.8797,-0.3863],"46091":[38.9066,-0.2641],"46092":[40.1285,-1.3358],"46093":[39.2554,-0.6085],"46094":[39.3964,-0.3947],"46095":[39.5455,-1.2914],"46096":[38.9857,-0.5959],"46097":[39.2549,-1.0806],"46098":[39.159,-0.3525],"46099":[39.2493,-0.9387],"46100":[39.0585,-0.6009],"46101":[39.7447,-0.2888],"46102":[39.4723,-0.4956],"46103":[39.7286,-0.2385],"46104":[38.9693,-0.3852],"46105":[39.1629,-0.2594],"46106":[39.7426,-1.0172],"46107":[39.0393,-0.6996],"46108":[39.5844,-0.9634],"46109":[39.5084,-0.6777],"46110":[39.4592,-0.4302],"46111":[39.4877,-0.7423],"46112":[39.6518,-0.859],"46113":[38.972,-0.1505],"46114":[39.7009,-0.9249],"46115":[39.2871,-0.7743],"46116":[39.5624,-0.5259],"46117":[39.5538,-0.3392],"46118":[38.9639,-0.8104],"46119":[39.0426,-0.4649],"46120":[39.7145,-0.3688],"46121":[39.0172,-0.6169],"46122":[39.7279,-0.2582],"46123":[39.1184,-0.2995],"46124":[38.7799,-0.7852],"46125":[39.1773,-0.3166],"46126":[39.5452,-0.3606],"46127":[38.9146,-0.1631],"46128":[38.8257,-0.8924],"46129":[39.5782,-1.3681],"46130":[39.0932,-0.5602],"46131":[38.9843,-0.2154],"46132":[38.9859,-0.4651],"46133":[39.5818,-0.8425],"46134":[39.6701,-0.3366],"46135":[39.5356,-0.4266],"46136":[39.4261,-0.6663],"46137":[38.9911,-0.5585],"46138":[38.9272,-0.494],"46139":[39.182,-0.5309],"46140":[38.9632,-0.1462],"46141":[39.7725,-0.863],"46142":[39.1962,-1.0988],"46143":[39.0368,-0.2288],"46144":[39.1489,-1.1098],"46145":[39.0027,-0.5118],"46146":[39.0132,-0.2258],"46147":[39.6905,-0.6589],"46148":[39.6319,-0.9492],"46149":[39.6985,-0.8651],"46150":[38.9458,-0.3417],"46151":[39.0101,-0.4699],"46152":[39.4206,-0.382],"46153":[38.9026,-0.2899],"46154":[38.9998,-0.5926],"46155":[39.138,-0.3236],"46156":[39.2952,-0.5924],"46157":[39.028,-0.5372],"46158":[39.3479,-0.796],"46159":[39.4981,-0.4957],"46160":[39.0544,-0.4921],"46161":[39.7239,-0.5496],"46162":[39.1539,-0.5179],"46163":[39.5546,-0.3156],"46164":[39.5743,-0.3319],"46165":[39.3972,-0.3725],"46166":[39.525,-0.335],"46167":[39.2111,-0.7931],"46168":[38.9548,-0.1356],"46169":[39.476,-0.4215],"46170":[38.8645,-0.7977],"46171":[39.5629,-0.3965],"46172":[39.3633,-0.5842],"46173":[38.8856,-0.4908],"46174":[38.9413,-0.6413],"46175":[38.8926,-0.3355],"46176":[39.3327,-0.6523],"46177":[39.5744,-0.3593],"46178":[39.637,-0.4138],"46179":[39.0925,-0.7162],"46180":[38.9784,-0.5506],"46181":[38.8967,-0.1042],"46182":[39.6882,-0.5275],"46183":[38.9146,-0.545],"46184":[38.8127,-0.6552],"46185":[38.8689,-0.4478],"46186":[39.4259,-0.4123],"46187":[38.9456,-0.2377],"46188":[38.9426,-0.1517],"46189":[38.8533,-0.4908],"46190":[39.524,-0.4676],"46191":[39.5963,-0.7274],"46192":[39.6839,-0.3114],"46193":[39.4339,-0.4362],"46194":[39.3475,-0.4861],"46195":[38.9444,-0.1279],"46196":[38.9842,-0.3269],"46197":[39.1907,-0.3723],"46198":[38.9147,-0.1903],"46199":[39.5726,-0.31],"46200":[38.9052,-0.4237],"46201":[40.0558,-1.1322],"46202":[39.6019,-0.5424],"46203":[39.0816,-0.4724],"46204":[39.599,-0.3205],"46205":[39.618,-0.3058],"46206":[39.1044,-0.7784],"46207":[39.5952,-0.348],"46208":[38.934,-0.1693],"46209":[39.0499,-0.4387],"46210":[38.8647,-0.4088],"46211":[38.9479,-0.2031],"46212":[39.3135,-0.6225],"46213":[39.4368,-1.1361],"46214":[39.5203,-0.5604],"46215":[39.1897,-0.3374],"46216":[39.5361,-0.4133],"46217":[39.0116,-0.5636],"46218":[38.9394,-0.2686],"46219":[38.8814,-0.3616],"46220":[39.6901,-0.2782],"46221":[38.8491,-0.3823],"46222":[39.0719,-0.489],"46223":[39.4239,-0.3762],"46224":[39.6783,-0.3819],"46225":[39.0334,-0.5922],"46226":[38.9185,-0.4715],"46227":[39.0647,-0.5063],"46228":[39.6846,-0.4554],"46229":[39.4844,-0.9246],"46230":[39.3566,-0.4026],"46231":[39.0419,-0.3399],"46232":[39.7458,-1.2102],"46233":[39.2813,-0.3771],"46234":[39.6101,-0.9137],"46235":[39.2401,-0.3083],"46236":[39.0863,-0.633],"46237":[39.5073,-0.3644],"46238":[39.0803,-0.2547],"46239":[39.1117,-0.9824],"46240":[38.8981,-0.3133],"46241":[39.8707,-1.1119],"46242":[40.1017,-1.2598],"46243":[38.9873,-0.5737],"46244":[39.4176,-0.5223],"46245":[39.7317,-0.3833],"46246":[39.1879,-0.6614],"46247":[39.8043,-1.1134],"46248":[39.3736,-0.6868],"46249":[39.617,-1.2227],"46250":[39.4206,-0.3584],"46251":[38.8998,-0.6887],"46252":[40.0545,-1.3549],"46253":[38.9882,-0.557],"46254":[39.4554,-1.3915],"46255":[38.8811,-0.227],"46256":[39.5602,-0.6553],"46257":[39.0734,-0.5203],"46258":[39.7075,-0.8171],"46259":[39.5319,-1.4515],"46260":[39.5343,-0.369],"46261":[39.3611,-0.8917],"46262":[39.9022,-0.9446],"46263":[39.1001,-1.1177],"46902":[39.7617,-0.5302],"46903":[39.5622,-0.496],"46904":[39.1851,-0.3875],"03002":[38.4423,-0.6417],"03003":[38.7869,-0.5119],"03004":[38.5101,-0.3633],"03014":[38.3822,-0.5376],"03005":[38.2159,-0.8919],"03006":[38.7559,-0.031],"03009":[38.6823,-0.5166],"03008":[38.6649,-0.3275],"03007":[38.7951,-0.4006],"03010":[38.7809,-0.5637],"03012":[38.0641,-0.7867],"03013":[38.3436,-1.0041],"03015":[38.0721,-0.7915],"03016":[38.7642,-0.3578],"03018":[38.6253,-0.0472],"03019":[38.3297,-0.7855],"03020":[38.7441,-0.3332],"03021":[38.7055,-0.6779],"03022":[38.6957,-0.3379],"03023":[38.7222,-0.7606],"03024":[38.0737,-0.8319],"03025":[38.1518,-0.9831],"03026":[38.8176,-0.0116],"03027":[38.696,-0.2143],"03028":[38.8256,-0.3631],"03030":[38.7923,-0.027],"03031":[38.5549,-0.1289],"03032":[38.655,-0.4117],"03033":[38.6603,-0.2413],"03029":[38.7469,-0.1158],"03034":[38.0749,-0.7409],"03035":[38.7057,-0.3957],"03036":[38.7564,-0.38],"03037":[38.6456,-0.2026],"03038":[38.7753,-0.3916],"03039":[38.7538,-0.2988],"03040":[38.8292,-0.0358],"03041":[38.6923,0.0379],"03043":[38.6445,-0.7479],"03044":[38.0602,-0.8954],"03045":[38.6849,-0.1213],"03046":[38.5009,-0.4185],"03048":[38.6534,-0.1043],"03049":[38.1341,-0.8711],"03047":[38.6526,0.0442],"03053":[38.568,-0.6706],"03054":[38.735,-0.1871],"03055":[38.1523,-0.7976],"03052":[38.6856,-0.8217],"03056":[38.7375,-0.4469],"03057":[38.6792,-0.2766],"03058":[38.1438,-0.8999],"03059":[38.2346,-0.8143],"03061":[38.1098,-0.7629],"03062":[38.1057,-0.7351],"03064":[38.1389,-0.7549],"03063":[38.8243,0.0797],"03066":[38.4749,-0.8208],"03065":[38.2472,-0.6648],"03067":[38.7316,-0.2744],"03068":[38.7306,-0.2406],"03069":[38.5742,-0.2034],"03070":[38.0942,-0.7364],"03072":[38.8159,-0.4108],"03071":[38.7681,0.0698],"03073":[38.7222,-0.3738],"03074":[38.1547,-0.8946],"03076":[38.0803,-0.6684],"03078":[38.269,-0.9322],"03079":[38.6249,-0.563],"03080":[38.0479,-0.8517],"03085":[38.7295,0.0081],"03903":[38.0247,-0.7551],"03086":[38.7404,-0.3784],"03088":[38.385,-0.695],"03089":[38.4286,-0.9125],"03091":[38.7659,-0.077],"03092":[38.7887,-0.4461],"03090":[38.4344,-0.4749],"03093":[38.3943,-0.7861],"03095":[38.827,0.0151],"03096":[38.6334,-0.661],"03097":[38.7851,-0.0662],"03099":[38.0672,-0.9094],"03098":[38.5535,-0.2798],"03100":[38.7392,-0.0739],"03101":[38.7935,0.0315],"03102":[38.8437,-0.1],"03103":[38.6582,-0.3735],"03104":[38.4922,-0.7317],"03902":[37.8999,-0.8296],"03106":[38.7923,-0.3316],"03107":[38.6208,-0.1524],"03060":[38.7166,-0.3145],"03109":[38.1062,-0.85],"03111":[38.1223,-0.9215],"03112":[38.5713,-0.3395],"03113":[38.074,-0.7184],"03115":[38.8181,-0.0668],"03116":[38.5078,-0.9105],"03118":[38.1251,-0.6927],"03904":[38.1748,-0.8422],"03120":[37.9749,-0.8031],"03117":[38.8157,-0.0289],"03119":[38.4046,-0.4285],"03122":[38.4271,-0.5344],"03121":[38.2035,-0.5773],"03123":[38.5485,-0.8133],"03124":[38.6179,-0.2788],"03125":[38.7344,0.0443],"03128":[38.7119,0.1144],"03129":[38.5215,-0.5943],"03130":[38.7627,-0.2474],"03131":[38.8038,-0.0728],"03133":[38.0004,-0.7047],"03127":[38.7072,-0.0966],"03140":[38.634,-0.9139],"03081":[38.7125,-0.0311],"03083":[38.5511,-0.4896],"03082":[38.7674,0.163],"03051":[38.7037,-0.802],"03050":[38.4621,-0.3729],"03075":[38.67,-0.1685],"03077":[38.3078,-0.8951],"03105":[38.4123,-1.0291],"03042":[38.7246,0.1486],"03110":[38.8308,-0.0509],"03138":[38.8506,-0.0048],"03901":[38.8547,0.0178],"03011":[38.5783,-0.0887],"03017":[38.7702,-0.4188],"03001":[38.859,-0.1687],"03084":[38.8497,-0.3087],"03094":[38.6011,-0.1202],"03114":[38.3552,-0.9079],"03132":[38.6048,-0.4115],"03134":[38.7883,-0.2537],"03135":[38.8005,-0.1704],"03136":[38.8296,-0.2321],"03137":[38.7751,-0.1309],"03139":[38.5212,-0.2515]};
function buildInternalLinks(results) {
  const root=process.cwd();
  const origin="https://www.tallermap.es";
  const provinces={
    "03":{name:"Alicante",url:"/provincias/alicante.html"},
    "12":{name:"Castellón",url:"/provincias/castellon.html"},
    "46":{name:"Valencia",url:"/provincias/valencia.html"}
  };
  const enc=s=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");
  const dec=s=>String(s).replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi,(m,k)=>{if(k[0]==="#"){let n=k[1].toLowerCase()==="x"?parseInt(k.slice(2),16):parseInt(k.slice(1),10);return n>=0&&n<=0x10ffff?String.fromCodePoint(n):m}return ({amp:"&",lt:"<",gt:">",quot:'"',apos:"'",nbsp:" "})[k.toLowerCase()]??m});
  const attr=(s,k)=>{let a=[...s.matchAll(/\s+([^\s=/>]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g)].find(a=>a[1].toLowerCase()===k);return a?dec(a[2]??a[3]??a[4]):""};
  const slug=s=>dec(s).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"");
  const textOnly=s=>dec(s.replace(/<[^>]*>/g,"")).trim();
  const local=(href,base)=>{try{const u=new URL(href,origin+base);return u.hostname==="www.tallermap.es"||u.hostname==="tallermap.es"?u.pathname:""}catch{return ""}};
  const anchors=(html,base)=>new Set([...html.matchAll(/<a\b[^>]*>/gi)].map(m=>local(attr(m[0],"href"),base)).filter(Boolean));
  const read=p=>fs.readFileSync(path.join(root,p.replace(/^\//,"")),"utf8");
  const physical=p=>path.join(root,p.replace(/^\//,""));
  const fileExists=p=>fs.existsSync(physical(p))&&fs.statSync(physical(p)).isFile();
  const routeOf=r=>"/municipios/"+r.file;
  const byRoute=new Map(results.map(r=>[routeOf(r),r]));
  if(byRoute.size!==542 || results.some(r=>!coords[r.code]||!coords[r.code].every(Number.isFinite)))throw Error("Missing municipality coordinate or route");
  const active=results.filter(r=>r.count>0);
  const alphabetic=(a,b)=>a.name.localeCompare(b.name,"es")||a.code.localeCompare(b.code);
  const rad=x=>x*Math.PI/180;
  const km=(a,b)=>{const [lat1,lon1]=coords[a.code].map(rad),[lat2,lon2]=coords[b.code].map(rad);const h=Math.sin((lat2-lat1)/2)**2+Math.cos(lat1)*Math.cos(lat2)*Math.sin((lon2-lon1)/2)**2;return 6371*2*Math.asin(Math.sqrt(Math.min(1,Math.max(0,h))))};
  const servicePaths=[...read("/servicios/sitemap.xml").matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>local(m[1],"/servicios/")).filter(p=>/^\/servicios\/[a-z0-9-]+\.html$/.test(p));
  if(!servicePaths.length||new Set(servicePaths).size!==servicePaths.length||servicePaths.some(p=>!fileExists(p)))throw Error("Invalid service sitemap");
  const services=new Map(servicePaths.map(p=>[p.split("/").pop().slice(0,-5),{url:p,label:"",towns:[]}]));
  const validRoutes=new Set([...byRoute.keys(),...servicePaths,...Object.values(provinces).map(p=>p.url),"/municipios/","/servicios/"]);
  for(const p of [...Object.values(provinces).map(p=>p.url),"/municipios/index.html","/servicios/index.html"])if(!fileExists(p))throw Error("Missing linked page "+p);
  const linked=new Map(), serviceLinks=new Map(), cardOwners=new Map();
  for(const r of results){
    const cards=[...r.html.matchAll(/<article\b[^>]*>[\s\S]*?<\/article\s*>/gi)].map(m=>m[0]).filter(c=>attr(c.match(/^<article\b[^>]*>/i)[0],"class").split(/\s+/).includes("taller-card"));
    if(cards.length!==r.count)throw Error(r.file+": card count changed");
    const counts=new Map();
    for(const card of cards){
      const tags=[...card.matchAll(/<a\b[^>]*>/gi)].map(m=>m[0]);
      const workshop=tags.map(a=>local(attr(a,"href"),routeOf(r))).find(u=>/^\/talleres\/[a-z0-9-]+\/?$/.test(u));
      if(workshop){const key=workshop.replace(/\/$/,"");if(!cardOwners.has(key))cardOwners.set(key,new Set());cardOwners.get(key).add(r);}
      const specialty=[...card.matchAll(/<div\b[^>]*>[\s\S]*?<\/div\s*>/gi)].map(m=>m[0]);
      // Match the dedicated specialty container, not descriptions or global filter options.
      const tagsBlock=card.match(/<div\b[^>]*\bclass=["'][^"']*\bespecialidades\b[^"']*["'][^>]*>([\s\S]*?)<\/div\s*>/i)?.[1]||"";
      const available=new Set([...tagsBlock.matchAll(/<span\b[^>]*>([\s\S]*?)<\/span>/gi)].map(m=>slug(textOnly(m[1]))).filter(s=>services.has(s)));
      for(const s of available)counts.set(s,(counts.get(s)||0)+1);
    }
    const select=r.html.match(/<select\b[^>]*\bid=["']servicio["'][^>]*>([\s\S]*?)<\/select>/i)?.[1]||"";
    for(const m of select.matchAll(/<option\b[^>]*>([\s\S]*?)<\/option>/gi)){let key=attr(m[0].match(/^<option\b[^>]*>/i)[0],"value");if(services.has(key)&&!services.get(key).label)services.get(key).label=textOnly(m[1]);}
    serviceLinks.set(r,counts);
    for(const [key,n] of counts)services.get(key).towns.push({r,n});
  }
  for(const [key,s] of services)if(!s.label)s.label=key.replace(/-/g," ");
  let municipalCross=0,municipalService=0,provinceAdded=0,serviceBack=0,workshopAlready=0,workshopAdded=0,workshopSkipped=0,workshopAmbiguous=0,navLinks=0;
  const generated=new Map();
  const block=(html,id,body,file)=>{
    const start="<!-- "+id+":start -->",end="<!-- "+id+":end -->";
    const regex=new RegExp(start+"[\\s\\S]*?"+end+"\\r?\\n?","g");
    const clean=html.replace(regex,"");
    if((clean.match(/<\/main\s*>/gi)||[]).length!==1)throw Error(file+": invalid main");
    const replacement=body?start+"\n"+body+"\n"+end+"\n":"";
    const out=clean.replace(/<\/main\s*>/i,m=>replacement+m);
    if(body&&(!out.includes(start)||!out.includes(end)))throw Error(file+": block missing");
    return out;
  };
  const checkBlock=(body,base)=>{for(const p of anchors(body,base))if(!validRoutes.has(p))throw Error("Generated link target not validated: "+base+" -> "+p)};
  const put=(url,html)=>{if(generated.has(url))throw Error("Duplicate generated file "+url);generated.set(url,html);};
  const li=(r,extra)=>'<li><a href="'+routeOf(r)+'"><strong>'+enc(r.name)+'</strong><span>'+enc(extra)+'</span></a></li>';
  const list=items=>'<ul class="lista-municipios">'+items.join("")+'</ul>';
  const countLabel=n=>n===1?"1 taller":n+" talleres";
  for(const r of results){
    const url=routeOf(r),prov=provinces[r.code.slice(0,2)];
    const nearest=active.filter(x=>x!==r).map(x=>({r:x,d:km(r,x)})).sort((a,b)=>a.d-b.d||alphabetic(a.r,b.r)).slice(0,6);
    if(nearest.length!==6||nearest.some(x=>x.r===r||!x.r.count))throw Error(r.file+": invalid nearby municipalities");
    linked.set(r,nearest.map(x=>x.r));municipalCross+=nearest.length;
    const top=[...serviceLinks.get(r)].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).slice(0,8);
    municipalService+=top.length;
    const nearby=list(nearest.map(({r:x,d})=>li(x,countLabel(x.count)+" · "+(Math.round(d)<1?"<1":Math.round(d))+" km")));
    const serviceBody=top.length?'<h3>Servicios de los talleres de '+enc(r.name)+'</h3><p>Consulta las guías regionales de los servicios que figuran en las fichas de este municipio. Para buscar solo en '+enc(r.name)+', utiliza el filtro de la parte superior.</p>'+list(top.map(([key,n])=>'<li><a href="'+services.get(key).url+'"><strong>'+enc(services.get(key).label)+'</strong><span>'+enc(countLabel(n))+'</span></a></li>')):"";
    let body='<section class="seccion" id="municipio-enlaces-locales" aria-labelledby="municipio-enlaces-titulo"><div class="contenedor"><div class="titulo-seccion alineado-izquierda"><h2 id="municipio-enlaces-titulo">Talleres cercanos a '+enc(r.name)+'</h2><p>'+(!r.count?'Todavía no hay talleres publicados en '+enc(r.name)+'. Puedes consultar estas alternativas de la Comunidad Valenciana.':'Amplía tu búsqueda desde '+enc(r.name)+' a otros municipios de la Comunidad Valenciana.')+'</p></div>'+nearby+'<p><small>Distancias aproximadas en línea recta entre centroides municipales (IGN / Opendatasoft); no son distancias por carretera.</small></p>'+serviceBody+'<p><a href="'+prov.url+'">Todos los municipios de '+enc(prov.name)+'</a> · <a href="/municipios/">Directorio de municipios</a> · <a href="/servicios/">Todos los servicios</a></p></div></section>';
    navLinks+=3;
    checkBlock(body,url);
    const out=block(r.html,"tallermap-municipio-enlaces",body,url);
    if(block(out,"tallermap-municipio-enlaces",body,url)!==out)throw Error(url+": non-idempotent links");
    put(url,out);
  }
  // Existing provincial lists contain active towns. Supplement without duplicating
  // existing links; empty towns are explicitly separated from workshop results.
  for(const [prefix,prov] of Object.entries(provinces)){
    const all=results.filter(r=>r.code.startsWith(prefix)).sort(alphabetic);
    const html=read(prov.url);
    const clean=block(html,"tallermap-provincia-enlaces","",prov.url);
    const existing=anchors(clean,prov.url);
    const missing=all.filter(r=>!existing.has(routeOf(r)));
    const filled=missing.filter(r=>r.count),empty=missing.filter(r=>!r.count);
    let body="";
    if(missing.length){body='<section class="seccion" id="provincia-otros-municipios"><div class="contenedor"><div class="titulo-seccion"><h2>Otros municipios de '+enc(prov.name)+'</h2></div>'+ (filled.length?'<h3>Municipios con talleres publicados</h3>'+list(filled.map(r=>li(r,countLabel(r.count)))):"")+(empty.length?'<details><summary>'+empty.length+' municipios aún sin talleres publicados</summary><p>Estas poblaciones forman parte del directorio. Sus páginas incluyen alternativas próximas y el acceso al registro de nuevos negocios.</p>'+list(empty.map(r=>li(r,"Sin talleres")))+'</details>':"")+'</div></section>';}
    checkBlock(body,prov.url);provinceAdded+=missing.length;
    const out=block(clean,"tallermap-provincia-enlaces",body,prov.url);
    if(all.some(r=>!anchors(out,prov.url).has(routeOf(r))))throw Error(prov.url+": missing town link");
    put(prov.url,out);
  }
  // Service pages link back to each municipality where the service is actually
  // listed in workshop cards. First eight per province visible; rest expandable.
  for(const [key,s] of services){
    const html=read(s.url);
    const clean=block(html,"tallermap-servicio-enlaces","",s.url);
    const existing=anchors(clean,s.url);
    let groups="";
    for(const [prefix,p] of Object.entries(provinces)){
      const towns=s.towns.filter(x=>x.r.code.startsWith(prefix)&&!existing.has(routeOf(x.r))).sort((a,b)=>b.n-a.n||alphabetic(a.r,b.r));
      if(!towns.length)continue;
      serviceBack+=towns.length;
      const first=towns.slice(0,8),rest=towns.slice(8);
      groups+='<h3>'+enc(p.name)+'</h3>'+list(first.map(x=>li(x.r,countLabel(x.n))))+(rest.length?'<details><summary>Ver otros '+rest.length+' municipios de '+enc(p.name)+'</summary>'+list(rest.sort((a,b)=>alphabetic(a.r,b.r)).map(x=>li(x.r,countLabel(x.n))))+'</details>':"");
    }
    const body=groups?'<section class="seccion" id="servicio-municipios"><div class="contenedor"><div class="titulo-seccion alineado-izquierda"><h2>Municipios con talleres que ofrecen este servicio</h2><p>Selecciona una población para consultar sus fichas. El número indica talleres que publican '+enc(s.label.toLowerCase())+'; usa el filtro de servicios del municipio para encontrarlos.</p></div>'+groups+'</div></section>':"";
    checkBlock(body,s.url);put(s.url,block(clean,"tallermap-servicio-enlaces",body,s.url));
  }
  // Add a contextual return link only for real static workshop files lacking one.
  // Never guess a municipality for ambiguous workshop links or touch redirects.
  const redirects=new Set((JSON.parse(read("/vercel.json")).redirects||[]).map(x=>x.source.replace(/\/$/,"")));
  for(const [route,owners] of cardOwners){
    if(owners.size!==1){workshopAmbiguous++;continue;}
    const r=[...owners][0],target=routeOf(r);
    const file=[route+"/index.html",route+".html"].find(p=>fileExists(p));
    if(!file||redirects.has(route)){workshopSkipped++;continue;}
    let html=read(file);
    const clean=block(html,"tallermap-ficha-municipio","",file);
    if(anchors(clean,route).has(target)){workshopAlready++;continue;}
    const canonical=[...html.matchAll(/<link\b[^>]*>/gi)].map(m=>m[0]).find(s=>attr(s,"rel").toLowerCase().split(/\s+/).includes("canonical"));
    if(!canonical||local(attr(canonical,"href"),route).replace(/\/$/,"")!==route){workshopSkipped++;continue;}
    const body='<section class="ficha-relacionados" aria-label="Directorio municipal"><h2>Más talleres en '+enc(r.name)+'</h2><p><a href="'+target+'">Consultar todos los talleres de '+enc(r.name)+' en TallerMap</a></p></section>';
    checkBlock(body,route);put(file,block(clean,"tallermap-ficha-municipio",body,file));workshopAdded++;
  }
  // Credit the geographic data once in the municipal directory.
  const directory="/municipios/index.html",dirHtml=read(directory);
  const attribution='<section aria-label="Información geográfica"><div class="contenedor"><p><small>Enlaces a municipios próximos calculados con centroides municipales de <a href="https://github.com/ManuelCebreiro/spanish-cities-info">spanish-cities-info</a>, derivados de <a href="https://public.opendatasoft.com/explore/dataset/georef-spain-municipio/">Opendatasoft / IGN</a> (licencia <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>). Datos reducidos a los municipios de la Comunidad Valenciana. Distancias en línea recta, no por carretera.</small></p></div></section>';
  put(directory,block(dirHtml,"tallermap-geografia-fuente",attribution,directory));
  if(municipalCross!==542*6||linked.size!==542)throw Error("Incomplete local linking");
  if(!process.argv.includes("--dry-run"))for(const [file,html] of generated)fs.writeFileSync(physical(file),html,"utf8");
  console.log("Internal links validated: "+results.length+" municipal pages; "+municipalCross+" nearby links; "+municipalService+" municipal-to-service links; "+serviceBack+" service-to-municipal links; "+provinceAdded+" new provincial directory links; "+navLinks+" municipal navigation links; "+workshopAlready+" workshop backlinks already present; "+workshopAdded+" workshop backlinks added; "+workshopSkipped+" workshop routes skipped; "+workshopAmbiguous+" ambiguous workshop routes; "+generated.size+" static files prepared.");
}

buildInternalLinks(results);
console.log("Municipal SEO validated: "+results.length+" pages, "+results.reduce((a,r)=>a+r.count,0)+" workshop cards, "+results.filter(r=>!r.count).length+" empty municipalities.");


function normalizeWorkshopStructuredData(){
 const root=process.cwd(),origin="https://www.tallermap.es";
 const sitemap=fs.readFileSync(path.join(root,"sitemap-talleres.xml"),"utf8");
 const urls=[...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1]);
 const stats={},examples={},pending=[];
 const inc=(k,detail)=>{stats[k]=(stats[k]||0)+1;if(detail&&(examples[k]||=[]).length<8)examples[k].push(detail)};
 const attr=(s,k)=>{let a=[...s.matchAll(/\s+([^\s=/>]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g)].find(a=>a[1].toLowerCase()===k);return a?(a[2]??a[3]??a[4]):""};
 const norm=s=>String(s??"").replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi,(m,k)=>{if(k[0]==="#"){let n=k[1].toLowerCase()==="x"?parseInt(k.slice(2),16):parseInt(k.slice(1),10);return n>=0&&n<=0x10ffff?String.fromCodePoint(n):m}return ({amp:"&",lt:"<",gt:">",quot:'"',apos:"'",nbsp:" "})[k.toLowerCase()]??m}).replace(/\s+/g," ").trim();
 const strip=s=>norm(String(s??"").replace(/<[^>]*>/g,""));
 const fold=s=>norm(s).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
 const phone=s=>{let p=norm(s).replace(/^tel:/i,"").replace(/[\s().-]/g,"");if(/^00\d{8,15}$/.test(p))p="+"+p.slice(2);if(/^[6789]\d{8}$/.test(p))p="+34"+p;else if(/^34[6789]\d{8}$/.test(p))p="+"+p;return /^\+[1-9]\d{7,14}$/.test(p)?p:"";};
 const time=/^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/;
 const days=["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];
 const schemaBlocks=html=>[...html.matchAll(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi)].map(m=>({block:m[0],opening:m[0].match(/^<script\b[^>]*>/i)[0]})).filter(x=>attr(x.opening,"type").toLowerCase()==="application/ld+json");
 const type=(n,t)=>[n?.["@type"]].flat().includes(t);
 const parse=x=>JSON.parse(x.block.slice(x.opening.length,x.block.lastIndexOf("</")));
 const pack=(opening,n)=>opening+JSON.stringify(n).replace(/</g,"\\u003c")+"</script>";
 function fix(html,url,record){
  const bump=(k,detail)=>{if(record)inc(k,detail)};
  const route=new URL(url).pathname;
  const blocks=schemaBlocks(html);
  if(blocks.length!==2)throw Error(route+": expected two JSON-LD blocks");
  const parsed=blocks.map(x=>({...x,data:parse(x)}));
  const biz=parsed.find(x=>type(x.data,"AutoRepair")||type(x.data,"AutomotiveBusiness")||type(x.data,"AutoDealer")||type(x.data,"AutoPartsStore")||type(x.data,"AutoBodyShop")||type(x.data,"LocalBusiness")||type(x.data,"Store"));
  const crumb=parsed.find(x=>type(x.data,"BreadcrumbList"));
  if(!biz||!crumb)throw Error(route+": missing business or breadcrumb");
  const b=biz.data,c=crumb.data;
  if(!norm(b.name)||!b.address||!norm(b.address.addressLocality))throw Error(route+": missing essential business identity");
  const canonical=[...html.matchAll(/<link\b[^>]*>/gi)].map(m=>m[0]).find(s=>attr(s,"rel").toLowerCase().split(/\s+/).includes("canonical"));
  if(!canonical||attr(canonical,"href")!==url)throw Error(route+": canonical mismatch; no automatic change");
  if(b.url!==url){b.url=url;bump("businessURLFixed");}
  if(b["@id"]!==url+"#negocio"){b["@id"]=url+"#negocio";bump("businessIDFixed");}
  if(!norm(b.address.streetAddress))bump("streetNotPublished",route);
  if(!/^(03|12|46)\d{3}$/.test(String(b.address.postalCode)))bump("postalNeedsReview",route);
  if(b.address.addressCountry!=="ES"||b.address["@type"]!=="PostalAddress")throw Error(route+": address type/country mismatch");
  const tels=[...html.matchAll(/<a\b[^>]*>/gi)].map(m=>attr(m[0],"href")).filter(s=>/^tel:/i.test(s)).map(s=>phone(s)).filter(Boolean);
  const old=phone(b.telephone);
  const visible=[...new Set(tels)];
  if(old&&visible.includes(old)){
   if(b.telephone!==old){b.telephone=old;bump("phoneNormalized");}
  }else if(!b.telephone&&visible.length===1){b.telephone=visible[0];bump("phoneRecovered");}
  else if(b.telephone){bump("phoneNeedsReview",{route,schema:b.telephone,visible:visible.slice(0,3)});}
  else bump("phoneNotPublished",route);
  const serviceBlock=html.match(/<div\b[^>]*\bid=["']taller-servicios["'][^>]*>([\s\S]*?)<\/div\s*>/i)?.[1]||"";
  const actual=[...new Map([...serviceBlock.matchAll(/<span\b[^>]*>([\s\S]*?)<\/span>/gi)].map(m=>strip(m[1])).filter(Boolean).map(s=>[fold(s),s])).values()];
  if(b.serviceType!==undefined){delete b.serviceType;bump("wrongServiceTypeRemoved");}
  if(actual.length){
   const catalog={"@type":"OfferCatalog",name:"Servicios del taller",itemListElement:actual.map(s=>({"@type":"Offer",itemOffered:{"@type":"Service",name:s,serviceType:s}}))};
   if(JSON.stringify(b.hasOfferCatalog)!==JSON.stringify(catalog)){b.hasOfferCatalog=catalog;bump("catalogRebuilt");}
  }else if(b.hasOfferCatalog!==undefined){delete b.hasOfferCatalog;bump("unpublishedCatalogRemoved",route);}
  else bump("noVisibleServices",route);
  // Only change the business type if the published catalog is exclusively sales,
  // not when the business also lists repair or maintenance services.
  const salesOnly=actual.length>0&&actual.every(s=>/^(venta (de )?vehiculos (nuevos|ocasion|de ocasion)|tasacion (de )?vehiculos)$/.test(fold(s)));
  if(salesOnly&&actual.some(s=>fold(s).startsWith("venta "))&&b["@type"]==="AutoRepair"){b["@type"]="AutoDealer";bump("salesTypeCorrected",route);}
  if(Array.isArray(b.openingHoursSpecification)){
   const seen=new Set(),fixed=[];
   for(const orig of b.openingHoursSpecification){
    const x={...orig};
    if(x.closes==="24:00"||x.closes==="24:00:00"){x.closes="00:00";bump("midnightNormalized",route);}
    const day=[x.dayOfWeek].flat().map(x=>String(x).replace(/^https?:\/\/schema\.org\//,""));
    if(x["@type"]!=="OpeningHoursSpecification"||!day.length||day.some(d=>!days.includes(d))||!time.test(x.opens)||!time.test(x.closes)){
     bump("invalidHoursOmitted",{route,entry:orig});continue;
    }
    const key=JSON.stringify(x);if(seen.has(key)){bump("duplicateHoursRemoved");continue;}seen.add(key);fixed.push(x);
   }
   if(fixed.length)b.openingHoursSpecification=fixed;else delete b.openingHoursSpecification;
  }else if(b.openingHoursSpecification!==undefined){bump("hoursNeedsReview",route);}

  // Compare structured hours with the visible weekly table when it can be
  // parsed unambiguously. Never invent hours or interpret free-form schedules.
  const dayMap={"lunes":"Monday","martes":"Tuesday","miercoles":"Wednesday","jueves":"Thursday","viernes":"Friday","sabado":"Saturday","domingo":"Sunday"};
  const schedule=[...html.matchAll(/<dl\b[^>]*>[\s\S]*?<\/dl\s*>/gi)].map(m=>m[0]).find(s=>attr(s.match(/^<dl\b[^>]*>/i)[0],"class").split(/\s+/).includes("taller-horario-visible"));
  if(schedule){
   let complete=true;const entries=[],present=new Set();
   for(const m of schedule.matchAll(/<dt\b[^>]*>([\s\S]*?)<\/dt>\s*<dd\b[^>]*>([\s\S]*?)<\/dd>/gi)){
    const day=dayMap[fold(strip(m[1]))],value=strip(m[2]);
    if(!day||present.has(day)){complete=false;continue;}present.add(day);
    if(/^cerrado$/i.test(value))continue;
    const intervals=value.split(/\s+y\s+/i);
    for(const interval of intervals){const pair=interval.match(/^(\d{2}:\d{2})\s*[–—-]\s*(\d{2}:\d{2})$/);if(!pair){complete=false;continue;}let opens=pair[1],closes=pair[2]==="24:00"?"00:00":pair[2];if(!time.test(opens)||!time.test(closes)){complete=false;continue;}entries.push({"@type":"OpeningHoursSpecification",dayOfWeek:day,opens,closes});}
   }
   if(complete&&present.size===7){
    const normalized=x=>[x.dayOfWeek].flat().map(d=>[String(d).replace(/^https?:\/\/schema\.org\//,""),x.opens,x.closes].join("|"));
    const existing=(b.openingHoursSpecification||[]).flatMap(normalized).sort();
    const expected=entries.flatMap(normalized).sort();
    if(JSON.stringify(existing)!==JSON.stringify(expected)){
      if(entries.length)b.openingHoursSpecification=entries;else delete b.openingHoursSpecification;
      bump("hoursAlignedToVisible",route);
    }else bump("visibleHoursConfirmed");
   }else bump("visibleHoursNeedsReview",route);
  }else if(b.openingHoursSpecification)bump("schemaHoursWithoutWeeklyTable",route);

  if(!b.openingHoursSpecification)bump("hoursNotPublished",route);
  if(!Array.isArray(c.itemListElement)||c.itemListElement.length<2||c.itemListElement.some((x,i)=>x["@type"]!=="ListItem"||x.position!==i+1||!norm(x.name)||typeof x.item!=="string"))throw Error(route+": invalid breadcrumbs");
  if(c.itemListElement.at(-1).item!==url){c.itemListElement.at(-1).item=url;bump("breadcrumbURLFixed");}
  // Keep the actual business name even if the H1 includes a location suffix.
  const h1=strip(html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1]);
  if(fold(h1)!==fold(b.name)){if(fold(h1).startsWith(fold(b.name)+" "))bump("headingWithLocation");else bump("nameNeedsReview",{route,h1,name:b.name});}
  if(fold(c.itemListElement.at(-1).name)!==fold(b.name))bump("breadcrumbNameNeedsReview",route);
  for(const x of c.itemListElement){const u=new URL(x.item);if(u.origin!==origin)throw Error(route+": noncanonical breadcrumb origin");if(u.pathname!=="/"&&u.pathname!==route&&!fs.existsSync(path.join(root,u.pathname.slice(1)))&&!fs.existsSync(path.join(root,u.pathname.slice(1),"index.html")))throw Error(route+": missing breadcrumb destination "+u.pathname);}
  if(b.serviceType!==undefined)throw Error(route+": invalid serviceType property");
  const out=html.replace(biz.block,()=>pack(biz.opening,b)).replace(crumb.block,()=>pack(crumb.opening,c));
  for(const x of schemaBlocks(out))parse(x);
  return out;
 }
 if(new Set(urls).size!==urls.length||!urls.length)throw Error("Invalid workshop sitemap");
 const staticFiles=fs.readdirSync(path.join(root,"talleres"),{withFileTypes:true}).filter(x=>x.isDirectory()&&fs.existsSync(path.join(root,"talleres",x.name,"index.html")));
 if(staticFiles.length!==urls.length)throw Error("Workshop sitemap and static directory counts differ: "+urls.length+" / "+staticFiles.length);
 for(const url of urls){
  const u=new URL(url);if(u.origin!==origin||!/^\/talleres\/[a-z0-9-]+$/.test(u.pathname))throw Error("Invalid sitemap route "+url);
  const file=path.join(root,u.pathname.slice(1),"index.html");
  const html=fs.readFileSync(file,"utf8");
  const out=fix(html,url,true);
  if(fix(out,url,false)!==out)throw Error(u.pathname+": schema transformation not idempotent");
  if(out!==html){pending.push({file,html:out});inc("changedPages");}else inc("unchangedPages");
 }
 if(!process.argv.includes("--dry-run"))for(const p of pending)fs.writeFileSync(p.file,p.html,"utf8");
 console.log("SCHEMA VALIDATION SUMMARY "+JSON.stringify({audited:urls.length,staticFiles:staticFiles.length,stats,examples}));
}
normalizeWorkshopStructuredData();


function improveWorkshopPage(html){
  const hasHours=/<dl\b[^>]*\btaller-horario-visible\b[^>]*>(?:(?!<\/dl>)[\s\S])*?\d{1,2}:\d{2}/i.test(html);
  const label=hasHours?"Ver horario de atención":"Horario sin confirmar";
  const fallback=hasHours?'<a href="#taller-foto" style="color:inherit">'+label+'</a>':label;
  const locate=(id)=>{
    const re=new RegExp("<div\\b[^>]*\\bid\\s*=\\s*[\"']"+id+"[\"'][^>]*>","gi");
    const matches=[...html.matchAll(re)];
    if(matches.length!==1)return null;
    const start=matches[0].index;
    const tags=/<\/?div\b[^>]*>/gi;
    tags.lastIndex=start;
    let depth=0,m;
    while((m=tags.exec(html))){
      depth+=m[0][1]==="/"?-1:1;
      if(depth===0)return {start,end:tags.lastIndex,block:html.slice(start,tags.lastIndex)};
    }
    return null;
  };
  if(html.includes('id="tm-horario-estado"')){
    const next=html.replace(/(<p\b[^>]*id="tm-horario-estado"[^>]*>)Horario sin confirmar(<\/p>)/i,"$1"+fallback+"$2").replace(/(\/js\/tm-horario-estado\.js)\?v=[^"']*/g,"$1?v=20261217-3");
    return {html:next,kind:next===html?"existing":"updated"};
  }
  const photo=locate("taller-foto"),actions=locate("taller-acciones");
  if(!photo||!actions||!/<\/body\s*>/i.test(html)||!/<article\b[^>]*\bid\s*=\s*["']ficha-taller["']/i.test(html))return {html,kind:"unsupported"};
  const badge='<p id="tm-horario-estado" role="status" style="display:inline-block;margin:8px 0 2px;padding:7px 12px;border-radius:20px;font-size:0.9rem;font-weight:650;background:#edf0f3;color:#344054">'+fallback+'</p>\n';
  let out=html;
  if(actions.start>photo.start){
    out=html.slice(0,photo.start)+badge+actions.block+"\n"+html.slice(photo.start,actions.start)+html.slice(actions.end);
  }else{
    out=html.slice(0,actions.start)+badge+html.slice(actions.start);
  }
  out=out.replace(/<\/body\s*>/i,'<script defer src="/js/tm-horario-estado.js?v=20261217-3"></script>\n</body>');
  return {html:out,kind:"updated"};
}
function workshopStatus(){
  "use strict";
  const badge=document.getElementById("tm-horario-estado");
  if(!badge)return;
  const dayNames=["domingo","lunes","martes","miercoles","jueves","viernes","sabado"];
  const fold=s=>s.trim().normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
  const schedule=new Map();
  const time=(h,m)=>Number(h)*60+Number(m);
  const rows=document.querySelectorAll("#ficha-taller dl.taller-horario-visible dt");
  let valid=rows.length===7;
  for(const dt of rows){
    const day=dayNames.indexOf(fold(dt.textContent));
    const dd=dt.nextElementSibling;
    if(day<0||schedule.has(day)||!dd||dd.tagName!=="DD"){valid=false;break;}
    const value=fold(dd.textContent),intervals=[];
    if(value!=="cerrado"){
      for(const item of value.split(/\s+y\s+/)){
        const pair=item.match(/^([01]\d|2[0-3]):([0-5]\d)\s*[-–—]\s*([01]\d|2[0-4]):([0-5]\d)$/);
        if(!pair||(pair[3]==="24"&&pair[4]!=="00")){valid=false;break;}
        const a=time(pair[1],pair[2]),b=time(pair[3],pair[4]);
        if(a===b){valid=false;break;}
        intervals.push([a,b]);
      }
    }
    schedule.set(day,intervals);
  }
  if(!valid||schedule.size!==7)return;
  // Fiestas laborales comunes a toda la Comunitat Valenciana (no incluye fiestas locales).
  // Navidad de 2026: BOE-A-2025-21667. Calendario 2027: BOE-A-2026-21254.
  const holidays=new Set([
    "2026-12-25",
    "2027-01-01","2027-01-06","2027-03-19","2027-03-26","2027-03-29","2027-05-01",
    "2027-10-09","2027-10-12","2027-11-01","2027-12-06","2027-12-08","2027-12-25"
  ]);
  const formatter=new Intl.DateTimeFormat("en-GB",{timeZone:"Europe/Madrid",year:"numeric",month:"2-digit",day:"2-digit",weekday:"short",hour:"2-digit",minute:"2-digit",hourCycle:"h23"});
  const days=["domingo","lunes","martes","miércoles","jueves","viernes","sábado"];
  const dayLength=1440,week=7*dayLength;
  const labels=new Map(Array.from(rows,dt=>[dayNames.indexOf(fold(dt.textContent)),dt]));
  const style=document.createElement("style");
  style.textContent=`
    #ficha-taller .taller-horario-visible .tm-dia-actual {
      background:rgba(0,0,0,.19); border-radius:6px; box-shadow:0 0 0 3px rgba(0,0,0,.12)
    }
    #ficha-taller .taller-horario-visible dt[aria-current="date"]::after {
      content:"Hoy"; display:inline-block; margin-inline-start:.45em; background:#fff;
      color:#06542e; padding:1px 6px; font-size:.78em; border-radius:5px; line-height:1.35
    }
    #tm-horario-estado {max-width:100%;box-sizing:border-box;white-space:normal;line-height:1.45}
  `;
  document.head.append(style);
  // Repeat the week on both sides to join overnight and adjacent shifts.
  const ranges=[];
  for(const [d,shifts] of schedule){
    for(const [a,b] of shifts){
      for(const delta of [-week,0,week]){
        const base=delta+d*dayLength;
        ranges.push([base+a,base+b+(b<a?dayLength:0)]);
      }
    }
  }
  const merged=[];
  for(const [a,b] of ranges.sort((x,y)=>x[0]-y[0])){
    const last=merged[merged.length-1];
    if(last&&a<=last[1])last[1]=Math.max(last[1],b);
    else merged.push([a,b]);
  }
  const pad=n=>String(n).padStart(2,"0");
  const clock=t=>pad(Math.floor(t%dayLength/60))+":"+pad(t%60);
  const localParts=date=>Object.fromEntries(formatter.formatToParts(date).map(x=>[x.type,x.value]));
  const minuteFromParts=p=>["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].indexOf(p.weekday)*dayLength+time(p.hour,p.minute);
  const localMinute=date=>minuteFromParts(localParts(date));
  let highlighted=-1;
  function update(){
    const date=new Date(),parts=localParts(date),now=minuteFromParts(parts),day=Math.floor(now/dayLength);
    if(day<0)return;
    if(highlighted!==day){
      for(const [d,dt] of labels){
        if(dt.parentElement.tagName==="DIV")dt.parentElement.classList.toggle("tm-dia-actual",d===day);
        if(d===day)dt.setAttribute("aria-current","date");
        else dt.removeAttribute("aria-current");
      }
      highlighted=day;
    }
    const when=t=>{
      const target=Math.floor(t/dayLength);
      const word=target===day?"hoy":target===day+1?"mañana":"el "+days[target%7];
      return word+" a las "+clock(t);
    };
    // Sum calendar days to the Madrid date, not 24-hour intervals to the clock instant.
    const holidayAt=t=>{
      const offset=Math.floor(t/dayLength)-day;
      const key=new Date(Date.UTC(+parts.year,+parts.month-1,+parts.day+offset)).toISOString().slice(0,10);
      return holidays.has(key);
    };
    const active=merged.find(([a,b])=>a<=now&&now<b);
    const next=active?null:merged.find(([a])=>a>now);
    let text,bg="#fee2e2",color="#991b1b";
    if(holidayAt(now)){
      text="Festivo · Confirma el horario con el taller";
      bg="#ffedd5";color="#9a3412";
    }else if(next&&holidayAt(next[0])){
      const nextDay=Math.floor(next[0]/dayLength);
      const label=nextDay===day+1?"Mañana es festivo":"El "+days[nextDay%7]+" es festivo";
      text="Cerrado ahora · "+label+". Confirma la próxima apertura";
    }else if(active){
      const end=active[1];
      let left=end-now;
      // On a Madrid clock change, use elapsed minutes for the countdown.
      if(day===0&&now<240&&localMinute(new Date(date.getTime()+1800000))!==now+30){
        left=Infinity;
        for(let i=1;i<=30;i++){
          const minute=localMinute(new Date(date.getTime()+i*60000));
          if(!merged.some(([a,b])=>a<=minute&&minute<b)){left=i;break;}
        }
      }
      if(left<=30){
        text="Cierra pronto · "+(left===1?"Queda 1 minuto":"Quedan "+left+" minutos");
        bg="#ffedd5";color="#9a3412";
      }else{
        const close=Math.floor(end/dayLength)===day?"a las "+clock(end):when(end);
        text=end-now>=week?"Abierto las 24 horas":holidayAt(end)?
          "Abierto ahora · Confirma el horario del festivo":"Abierto · Cierra "+close;
        bg="#dcfce7";color="#166534";
      }
    }else{
      const pause=next&&next[0]<(day+1)*dayLength&&merged.some(([,b])=>b>day*dayLength&&b<=now);
      text=!next?"Cerrado · Sin apertura semanal indicada":pause?
        "Cerrado · Vuelve a abrir a las "+clock(next[0]):"Cerrado · Abre "+when(next[0]);
    }
    text="● "+text;
    if(badge.textContent!==text)badge.textContent=text;
    badge.style.background=bg;
    badge.style.color=color;
    badge.title="Según el horario semanal publicado. Puede variar en festivos.";
  }
  update();
  setInterval(update,30000);
  document.addEventListener("visibilitychange",()=>{if(!document.hidden)update();});
}
function buildWorkshopExperience(){
 const root=process.cwd();
 const urls=[...fs.readFileSync(path.join(root,"sitemap-talleres.xml"),"utf8").matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1]);
 const stats={updated:0,existing:0,unsupported:0,withTime:0},pending=[],unsupported=[];
 for(const url of urls){
  const file=path.join(root,new URL(url).pathname.slice(1),"index.html");
  const html=fs.readFileSync(file,"utf8"),result=improveWorkshopPage(html);
  stats[result.kind]++;
  if(result.html.includes("Ver horario de atención"))stats.withTime++;
  if(result.kind==="unsupported"){if(unsupported.length<10)unsupported.push(url);continue;}
  if(improveWorkshopPage(result.html).html!==result.html)throw Error("Non-idempotent workshop experience "+url);
  if(result.html!==html)pending.push({file,html:result.html});
 }
 if(!process.argv.includes("--dry-run")){
  fs.writeFileSync(path.join(root,"js","tm-horario-estado.js"),"("+workshopStatus.toString()+")();\n","utf8");
  for(const p of pending)fs.writeFileSync(p.file,p.html,"utf8");
 }
 console.log("WORKSHOP EXPERIENCE SUMMARY "+JSON.stringify({audited:urls.length,...stats,unsupportedExamples:unsupported}));
}
buildWorkshopExperience();

// Targeted CTR optimization, GSC 2026-09-15 to 2026-12-14.
const localSearchDetails={
  "https://www.tallermap.es/talleres/aurgi-alicante-alicante-8efce4f1": [
    "Aurgi Alicante | Teléfono y cómo llegar · Av. Novelda",
    "Localiza Aurgi Alicante en la avenida de Novelda, 167. Consulta el teléfono y abre la ruta en el mapa para llegar al taller.",
    "Novelda"
  ],
  "https://www.tallermap.es/talleres/norauto-sagunto-sagunt-5da9b345": [
    "Norauto Sagunto en Vidanova Parc | Horario y teléfono",
    "Consulta el horario de Norauto Sagunto en el parque comercial Vidanova Parc. Llama al taller o abre la ruta hasta la avenida de les Moreres.",
    "Vidanova"
  ],
  "https://www.tallermap.es/talleres/norauto-aldaia-aldaia-8af1ca0e": [
    "Norauto Bonaire en Aldaia | Horario y teléfono",
    "Encuentra Norauto en el centro comercial Bonaire de Aldaia, junto a la A-3, salida 245. Consulta el horario, llama al taller o abre la ruta.",
    "Bonaire"
  ],
  "https://www.tallermap.es/talleres/norauto-castellon-vinaros-vinaros-8646ff72": [
    "Norauto Vinaroz (Vinaròs) | Horario y teléfono",
    "Consulta el horario y el teléfono de Norauto Vinaròs en el parque comercial Portal Mediterráneo. Cómo llegar por la N-340, km 1049.",
    "Portal Mediterráneo"
  ],
  "https://www.tallermap.es/talleres/norauto-la-pobla-de-vallbona-la-pobla-de-vallbona-89a0785e": [
    "Norauto La Pobla de Vallbona | Horario y teléfono",
    "Encuentra Norauto La Pobla de Vallbona en el centro comercial El Osito. Consulta el horario, llama o abre la ruta por la carretera de Ademuz, salida 17A.",
    "El Osito"
  ]
};
function improveTargetedSnippet(html,url){
 const esc=s=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");
 const dec=s=>String(s??"").replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi,(m,k)=>{if(k[0]==="#"){let n=k[1].toLowerCase()==="x"?parseInt(k.slice(2),16):parseInt(k.slice(1),10);return n>=0&&n<=0x10ffff?String.fromCodePoint(n):m}return ({amp:"&",lt:"<",gt:">",quot:'"',apos:"'",nbsp:" "})[k.toLowerCase()]??m});
 const clean=s=>dec(String(s??"").replace(/<[^>]*>/g," ")).replace(/\s+/g," ").trim();
 const attr=(s,k)=>{const a=[...s.matchAll(/\s+([^\s=/>]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g)].find(a=>a[1].toLowerCase()===k);return a?dec(a[2]??a[3]??a[4]):""};
 const fold=s=>String(s).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
 const head=html.match(/<head\b[^>]*>[\s\S]*?<\/head\s*>/i)?.[0];if(!head)throw Error("Missing head");
 const canon=[...head.matchAll(/<link\b[^>]*>/gi)].map(m=>m[0]).filter(t=>attr(t,"rel").toLowerCase().split(/\s+/).includes("canonical"));if(canon.length!==1||attr(canon[0],"href").replace(/\/$/,"")!==url.replace(/\/$/,""))throw Error("Canonical mismatch");
 const robots=[...head.matchAll(/<meta\b[^>]*>/gi)].map(m=>m[0]).find(t=>attr(t,"name").toLowerCase()==="robots");if(robots&&/\bnoindex\b/i.test(attr(robots,"content")))throw Error("Noindex");
 const schemas=[...head.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)].filter(m=>attr(m[1],"type")==="application/ld+json").flatMap(m=>{try{let n=JSON.parse(m[2]);return Array.isArray(n)?n:n["@graph"]??[n]}catch{return []}});
 let title,desc;
 if(url.includes("/municipios/")){
  const list=[...html.matchAll(/<div\b[^>]*>/gi)].map(m=>m[0]).find(t=>attr(t,"id")==="lista-talleres");
  const town=list&&attr(list,"data-municipio");if(!town)throw Error("Municipality unavailable");
  const cards=[...html.matchAll(/<article\b[^>]*>/gi)].map(m=>m[0]).filter(t=>attr(t,"class").split(/\s+/).includes("taller-card")).length;
  if(!cards)throw Error("No workshops in municipality");
  const qty=cards===1?"1 taller":cards+" talleres";
  title=[`Talleres mecánicos en ${town}: ${cards} opciones | TallerMap`,`${qty} mecánicos en ${town} | TallerMap`,`Talleres mecánicos en ${town} | TallerMap`].find(t=>t.length<=68)??`Talleres en ${town} | TallerMap`;
  if(cards===1)title=`Taller mecánico en ${town} | TallerMap`;
  desc=`Encuentra ${qty} en ${town}. Filtra por servicio, consulta teléfonos, horarios y direcciones disponibles y elige tu taller en TallerMap.`;
  if(desc.length>160)desc=`${qty} en ${town}. Filtra por servicio y consulta los datos de contacto y horarios disponibles en TallerMap.`;
 }else{
  const business=schemas.find(s=>s&&s.name&&s.address?.addressLocality&&s.url?.replace(/\/$/,"")===url.replace(/\/$/,""));
  if(!business)throw Error("Business schema unavailable");
  const name=clean(business.name),town=clean(business.address.addressLocality);
  if(!name||!town)throw Error("Missing business identity");
  const shortName=name.replace(/,?\s+S\.?\s*L\.?\s*(?:U\.?)?$/i,"").trim();
  const identity=fold(shortName).includes(fold(town))?shortName:`${shortName} en ${town}`;
  const phone=Boolean(business.telephone)&&/\bhref\s*=\s*["']tel:/i.test(html);
  const hours=Boolean(business.openingHoursSpecification?.length||business.openingHours?.length||/<ul\b[^>]*class=["'][^"']*\bhorario\b[^"']*["'][^>]*>/i.test(html));
  let services=(business.hasOfferCatalog?.itemListElement??[]).map(x=>clean(x.itemOffered?.name??x.name)).filter(Boolean);
  if(url.includes("/desguace/")){
   const block=html.match(/<div\b[^>]*class=["'][^"']*\bdg-services\b[^"']*["'][^>]*>([\s\S]*?)<\/div>/i)?.[1]??"";
   services=[...block.matchAll(/<span\b[^>]*>([\s\S]*?)<\/span>/gi)].map(m=>clean(m[1])).filter(Boolean);
  }
  services=[...new Set(services)].filter(s=>s.length<=42&&!/^(otros|varios|servicios)$/i.test(s));
  const preferred=services.filter(s=>!/^(mec[aá]nica general|mantenimiento general)$/i.test(s));
  const top=(preferred.length?preferred:services).slice(0,2).map(s=>s[0].toLowerCase()+s.slice(1));
  const info=hours&&phone?"Horario y teléfono":phone?"Teléfono y ubicación":hours?"Horario y ubicación":"Servicios y ubicación";
  title=[`${identity} | ${info} | TallerMap`,`${identity} | ${info}`,`${identity} | TallerMap`,`${name} | TallerMap`].find(s=>s.length<=68)??`${identity} | TallerMap`;
  const contact=hours&&phone?"Consulta horario, teléfono y cómo llegar.":phone?"Consulta teléfono, dirección y cómo llegar.":hours?"Consulta horario, dirección y cómo llegar.":"Consulta servicios, dirección y cómo llegar.";
  desc=[`${identity}. ${top.length?top.join(" y ").replace(/^./,c=>c.toUpperCase())+". ":""}${contact} Ficha en TallerMap.`,`${identity}. ${contact} TallerMap.`,`${name} en ${town}. ${contact}`].find(s=>s.length<=160)??`${identity}. ${contact}`;
 }
 const local=localSearchDetails[url];
 if(local&&html.includes(local[2])&&html.includes("tel:")&&(!local[0].includes("Horario")||html.includes("taller-horario-visible"))){
  [title,desc]=local;
 }
 if(!title||!desc||desc.length>180)throw Error("Invalid snippet length");
 let titles=0,descs=0;
 let next=head.replace(/<title\b[^>]*>[\s\S]*?<\/title\s*>/gi,()=>{titles++;return `<title>${esc(title)}</title>`});
 if(titles!==1)throw Error("Unexpected title count "+titles);
 next=next.replace(/<meta\b[^>]*>/gi,m=>{
  const n=attr(m,"name").toLowerCase(),p=attr(m,"property").toLowerCase();
  if(n==="description"){descs++;return `<meta name="description" content="${esc(desc)}">`}
  if(p==="og:title"||p==="og:description"||n==="twitter:title"||n==="twitter:description"){
   const val=(p||n).endsWith("title")?title:desc;
   return m.replace(/(\bcontent\s*=\s*)(?:"[^"]*"|'[^']*'|[^\s>]+)/i,(_,a)=>a+`"${esc(val)}"`);
  }return m;
 });
 if(descs!==1)throw Error("Unexpected description count "+descs);
 return {html:html.replace(head,()=>next),title,desc};
}
const CTR_TARGETS_20261216 = [
  "https://www.tallermap.es/municipios/valencia-46250.html",
  "https://www.tallermap.es/talleres/norauto-aldaia-aldaia-8af1ca0e",
  "https://www.tallermap.es/talleres/norauto-sagunto-sagunt-5da9b345",
  "https://www.tallermap.es/talleres/norauto-la-pobla-de-vallbona-la-pobla-de-vallbona-89a0785e",
  "https://www.tallermap.es/municipios/castello-de-la-plana-castellon-de-la-plana-12040.html",
  "https://www.tallermap.es/talleres/aurgi-alicante-alicante-8efce4f1",
  "https://www.tallermap.es/desguace/desguace-alegre-s-l-naquera",
  "https://www.tallermap.es/talleres/norauto-castellon-vinaros-vinaros-8646ff72",
  "https://www.tallermap.es/municipios/benidorm-03031.html",
  "https://www.tallermap.es/talleres/feu-vert-san-vicente-del-raspeig-san-vicente-del-raspeig-68b1a755",
  "https://www.tallermap.es/municipios/alacant-alicante-03014.html",
  "https://www.tallermap.es/talleres/talleres-torrellano-elche-d380f834",
  "https://www.tallermap.es/talleres/visauto-trucks-mercedes-benz-el-real-de-gandia-01077b3f",
  "https://www.tallermap.es/desguace/recuperacion-y-transformacion-de-vehiculos-s-l-agullent",
  "https://www.tallermap.es/talleres/concesionario-seat-elda-petrer-hugo-motor-petrer-ed70f023",
  "https://www.tallermap.es/talleres/auto-ingenieria-reprogramacion-de-centralitas-san-vicente-del-raspeig-58521681",
  "https://www.tallermap.es/talleres/aurgi-finestrat-finestrat-a173eeeb",
  "https://www.tallermap.es/desguace/desguace-sotoca-santa-pola",
  "https://www.tallermap.es/talleres/confortauto-mecanica-neumaticos-soledad-benidorm-benidorm-8205e7f5",
  "https://www.tallermap.es/municipios/elx-elche-03065.html",
  "https://www.tallermap.es/talleres/renault-talleres-alberto-guardamar-del-segura-3296e846",
  "https://www.tallermap.es/talleres/feu-vert-petrer-petrer-95a14689",
  "https://www.tallermap.es/talleres/taller-2-hermanos-aldaia-702c0426",
  "https://www.tallermap.es/municipios/gandia-46131.html",
  "https://www.tallermap.es/talleres/luansa-ondara-s-l-ondara-e63f24c3",
  "https://www.tallermap.es/talleres/centro-de-enganche-mislata-428562ed",
  "https://www.tallermap.es/talleres/talleres-noulas-s-l-nules-a45d403f",
  "https://www.tallermap.es/talleres/auto-esteller-s-l-vinaros-fc0fc0cf",
  "https://www.tallermap.es/talleres/romaypa-s-l-l-alcudia-19d5111c",
  "https://www.tallermap.es/talleres/talleres-pami-s-l-servicio-peugeot-borriana-71d7600b",
  "https://www.tallermap.es/talleres/talleres-de-chapa-y-pintura-el-puente-s-l-borriana-1fc5acce",
  "https://www.tallermap.es/talleres/autos-gersan-s-l-san-fulgencio-aa8e5ecd",
  "https://www.tallermap.es/desguace/autocat-monovar-s-l-monovar",
  "https://www.tallermap.es/talleres/confortauto-neumaticos-soledad-gandia-acacdf0e",
  "https://www.tallermap.es/talleres/aurgi-la-vall-d-uixo-la-vall-d-uixo-217a176e",
  "https://www.tallermap.es/talleres/talleres-burguera-palmera-8aebb1be",
  "https://www.tallermap.es/talleres/euromaster-gandia-neumaticos-gandia-2-gandia-2419321d",
  "https://www.tallermap.es/talleres/mj-cars-foios-b40b3b1e",
  "https://www.tallermap.es/talleres/confortauto-neumaticos-soledad-puerto-de-sagunto-puerto-de-sagunto-e797e4ee",
  "https://www.tallermap.es/talleres/neumaticos-dani-alcoi-alcoi-4c586a5e",
  "https://www.tallermap.es/talleres/feu-vert-xirivella-xirivella-f9c29d18",
  "https://www.tallermap.es/talleres/talleres-hilario-suller-paterna-55236acf",
  "https://www.tallermap.es/talleres/automecanica-pau-catarroja-304a152d",
  "https://www.tallermap.es/desguace/desguasax-s-l-sax",
  "https://www.tallermap.es/talleres/aurgi-denia-denia-b6d9c4ad",
  "https://www.tallermap.es/talleres/confortauto-neumaticos-soledad-onda-onda-d8a1534d",
  "https://www.tallermap.es/talleres/northgate-talleres-silla-silla-4ff876e0",
  "https://www.tallermap.es/talleres/skoda-plauto-paterna-paterna-2cdf994a",
  "https://www.tallermap.es/talleres/talleres-vela-chapa-y-pintura-elche-7ac9a6aa",
  "https://www.tallermap.es/talleres/taller-oficial-toyota-xativa-xativa-a829ae34",
  "https://www.tallermap.es/talleres/villenauto-compraventa-y-taller-villena-b5482ca2",
  "https://www.tallermap.es/talleres/aurgi-xativa-xativa-934d1f75",
  "https://www.tallermap.es/talleres/m-automocion-seat-castellon-castello-de-la-plana-e3032f21",
  "https://www.tallermap.es/talleres/bosch-car-service-talleres-manuel-andreu-torrevieja-88854e3d",
  "https://www.tallermap.es/talleres/talleres-els-poalets-la-vall-d-uixo-8f0333f1",
  "https://www.tallermap.es/talleres/motorcasim-s-l-benicassim-d2a96bf5",
  "https://www.tallermap.es/talleres/norauto-alicante-fortuny-alicante-25137b61",
  "https://www.tallermap.es/talleres/nissan-germans-gelida-vinaros-vinaros-6042ebef",
  "https://www.tallermap.es/talleres/b-b-garage-benicarlo-a6c11af0",
  "https://www.tallermap.es/talleres/hm-motorsport-albatera-albatera-526a0a4b",
  "https://www.tallermap.es/talleres/auto-reparacion-morales-s-l-benicassim-101de919",
  "https://www.tallermap.es/municipios/meliana-46166.html",
  "https://www.tallermap.es/talleres/cullerneu-s-l-cullera-1fc92773",
  "https://www.tallermap.es/talleres/bosch-car-service-motorkuas-alaquas-7c86e6c1",
  "https://www.tallermap.es/talleres/bosch-car-service-joaquin-crespo-gandia-6df420bf",
  "https://www.tallermap.es/talleres/chapa-y-pintura-san-isidro-alcoi-134e78f4",
  "https://www.tallermap.es/talleres/talleres-juan-agullo-eurotaller-elche-e34dfce6",
  "https://www.tallermap.es/talleres/neumaticos-levante-s-l-alicante-960e52f5",
  "https://www.tallermap.es/talleres/kia-orihuela-marcos-automocion-orihuela-d798d223"
];

// Second cohort: GSC 2026-09-15 to 2026-12-14; CTR below 0.5%, excluding the first 69 URLs.
const CTR_TARGETS_20261216_B2 = [
  "https://www.tallermap.es/talleres/talleres-ck-motor-manises-7b93fdf3",
  "https://www.tallermap.es/municipios/leliana-46116.html",
  "https://www.tallermap.es/talleres/serramovil-audi-elche-elche-2d1946cf",
  "https://www.tallermap.es/talleres/car-center-elche-elche-c5c6aa3a",
  "https://www.tallermap.es/talleres/neumaticos-capella-s-l-sueca-cd5defa9",
  "https://www.tallermap.es/talleres/talleres-perolo-valencia-15146fa8",
  "https://www.tallermap.es/talleres/confortauto-la-boutique-del-neumatico-alicante-920f8480",
  "https://www.tallermap.es/talleres/valeriauto-s-l-finestrat-d60e12de",
  "https://www.tallermap.es/talleres/repromaster-performance-la-pobla-de-vallbona-1518a011",
  "https://www.tallermap.es/talleres/taller-salvador-vercher-tavernes-de-la-valldigna-e8663b04",
  "https://www.tallermap.es/talleres/talleres-serpival-s-l-l-quart-de-poblet-b7f8a22f",
  "https://www.tallermap.es/talleres/talleres-gomez-e-hijos-valencia-9c5ee521",
  "https://www.tallermap.es/talleres/taller-oficial-toyota-sakurauto-valencia-907c85e1",
  "https://www.tallermap.es/talleres/chapa-y-pintura-juan-luis-minana-fuster-s-l-bellreguard-868a5024",
  "https://www.tallermap.es/talleres/carter-cash-alicante-alicante-91e6e6ea",
  "https://www.tallermap.es/talleres/talleres-fersiu-valencia-d4560401",
  "https://www.tallermap.es/talleres/talleres-jovi-navarro-s-l-massanassa-37ff223c",
  "https://www.tallermap.es/municipios/silla-46230.html",
  "https://www.tallermap.es/talleres/electromecanica-torregrosa-s-l-san-vicente-del-raspeig-01b0db08",
  "https://www.tallermap.es/talleres/tecnirodes-burjassot-84679606",
  "https://www.tallermap.es/talleres/electric-doctor-valencia-valencia-fdd17b51",
  "https://www.tallermap.es/talleres/iturbi-valencia-2e5c6539",
  "https://www.tallermap.es/talleres/autocenter-sanviroda-san-vicente-del-raspeig-4638fc33",
  "https://www.tallermap.es/talleres/hermanos-terres-urios-s-l-benifaio-be58d70e",
  "https://www.tallermap.es/desguace/desguaces-penichet-s-l-finestrat",
  "https://www.tallermap.es/talleres/talleres-ilicitana-de-camiones-ford-trucks-alicante-elche-d28e4eac",
  "https://www.tallermap.es/talleres/talleres-martos-valencia-a81e7206",
  "https://www.tallermap.es/talleres/taller-mecanico-vimarauto-s-l-lliria-ef422d8a",
  "https://www.tallermap.es/talleres/talleres-lm-de-la-rosa-s-l-la-vall-d-uixo-fca7ba7a",
  "https://www.tallermap.es/talleres/midas-maestro-rodrigo-valencia-8fe28d11",
  "https://www.tallermap.es/talleres/neumaticos-oltrauto-xativa-6251d1eb",
  "https://www.tallermap.es/talleres/electro-auto-cano-elche-07dae5ac",
  "https://www.tallermap.es/talleres/talleres-juvibal-s-l-segorbe-e6447465",
  "https://www.tallermap.es/talleres/ondara-tyres-ondara-285aea51",
  "https://www.tallermap.es/talleres/j-j-canet-gandia-bc10d95b",
  "https://www.tallermap.es/talleres/autolunes-mjm-aldaia-160448b2",
  "https://www.tallermap.es/talleres/motor-work-benissa-448e6e60",
  "https://www.tallermap.es/talleres/talleres-llusofe-s-l-benicarlo-1e632dcb",
  "https://www.tallermap.es/municipios/ondara-03095.html",
  "https://www.tallermap.es/talleres/talleres-mariano-martinez-s-l-valencia-36d77153",
  "https://www.tallermap.es/talleres/feu-vert-alicante-alicante-7ffc606b",
  "https://www.tallermap.es/talleres/talleres-seron-s-l-sedavi-33333e5d",
  "https://www.tallermap.es/talleres/eurotaller-setabenses-xativa-e7c9c52d",
  "https://www.tallermap.es/talleres/talleres-barrachina-segorbe-c05d0c9b",
  "https://www.tallermap.es/desguace/centro-descontaminacion-sueca-s-l-sueca",
  "https://www.tallermap.es/talleres/imperauto-land-rover-gandia-gandia-5e29e87b",
  "https://www.tallermap.es/talleres/mg-marcos-automocion-pista-de-silla-massanassa-32992b45",
  "https://www.tallermap.es/talleres/econauto-automocion-valencia-1fd0fa66",
  "https://www.tallermap.es/talleres/cobelsa-toyota-castellon-castello-de-la-plana-7b48ecc8",
  "https://www.tallermap.es/talleres/coscollar-automocion-aldaia-45b14252"
];

// Third cohort: GSC 2026-09-15 to 2026-12-14; CTR below 0.5%, excluding the first 119 URLs.
const CTR_TARGETS_20261216_B3 = [
  "https://www.tallermap.es/talleres/talleres-capivara-motrio-elche-4a8b994b",
  "https://www.tallermap.es/talleres/ecotaller-algemesi-algemesi-9c4078d6",
  "https://www.tallermap.es/desguace/desguace-rufete-san-vicente-del-raspeig",
  "https://www.tallermap.es/talleres/elite-auto-agullo-alcoy-alcoy-4a59aa11",
  "https://www.tallermap.es/talleres/marcelino-gato-martin-e-hijos-benissa-a3238e88",
  "https://www.tallermap.es/talleres/taller-man-automocion-ribersa-s-l-cox-1135d9fc",
  "https://www.tallermap.es/talleres/talleres-felix-alfafar-s-l-alfafar-0ec63dc7",
  "https://www.tallermap.es/talleres/reparaciones-domincar-s-l-catarroja-58c97f3e",
  "https://www.tallermap.es/talleres/talleres-sayma-vistalacant-alicante-628bc06c",
  "https://www.tallermap.es/talleres/confortauto-auto-rex-beniparrell-beniparrell-54fe56e4",
  "https://www.tallermap.es/talleres/taller-america-altea-cars-altea-874d229c",
  "https://www.tallermap.es/municipios/san-isidro-03904.html",
  "https://www.tallermap.es/talleres/carroceria-autotecnica-paiporta-fc82111c",
  "https://www.tallermap.es/talleres/andres-zamora-e-hijos-puerto-de-sagunto-f157b86d",
  "https://www.tallermap.es/talleres/denikey-electronica-del-automovil-ondara-e60b5985",
  "https://www.tallermap.es/talleres/taller-pardo-morales-elda-5c24256e",
  "https://www.tallermap.es/talleres/talleres-ricar-camino-mar-alboraia-f00cbe13",
  "https://www.tallermap.es/talleres/talleres-apv-1948-s-l-sedavi-04cf9bf6",
  "https://www.tallermap.es/talleres/selcus-wheels-rafelbunyol-3aca040a",
  "https://www.tallermap.es/talleres/taller-iron-service-f-c-quart-de-poblet-4484d1c5",
  "https://www.tallermap.es/talleres/chapalcoy-reparaciones-alcoi-7ac1054e",
  "https://www.tallermap.es/talleres/citroen-at-saiss-motor-s-l-ontinyent-a01dab75",
  "https://www.tallermap.es/talleres/norauto-castellon-la-salera-castello-de-la-plana-5201da41",
  "https://www.tallermap.es/desguace/delfincar-villena",
  "https://www.tallermap.es/talleres/taller-marhuenda-elche-86992d7e",
  "https://www.tallermap.es/talleres/taller-mecanico-mascarell-la-nucia-066ccd6a",
  "https://www.tallermap.es/talleres/automecanica-del-pilar-vinaros-0e0a997f",
  "https://www.tallermap.es/talleres/plancha-y-pintura-marquina-s-l-la-pobla-de-vallbona-fa676126",
  "https://www.tallermap.es/talleres/talleres-avian-s-l-valencia-202001fe",
  "https://www.tallermap.es/talleres/confortauto-neumaticos-soledad-carrus-elche-5a163e9b",
  "https://www.tallermap.es/talleres/norauto-burjassot-burjassot-ce6679ec",
  "https://www.tallermap.es/talleres/salva-denia-denia-bba79160",
  "https://www.tallermap.es/talleres/xvenir-carrera-s-l-u-silla-78c814f7",
  "https://www.tallermap.es/desguace/monserrate-cortes-hernandez-bigastro",
  "https://www.tallermap.es/talleres/albalauto-albal-e331d159",
  "https://www.tallermap.es/talleres/norauto-elche-elche-5de13a6c",
  "https://www.tallermap.es/talleres/talleres-motorworks-san-miguel-de-salinas-aa89aca5",
  "https://www.tallermap.es/talleres/talleres-aparisi-betera-80eca9b5",
  "https://www.tallermap.es/talleres/talleres-candido-martinez-albal-ab3bad21",
  "https://www.tallermap.es/municipios/montserrat-46172.html",
  "https://www.tallermap.es/talleres/feu-vert-xativa-xativa-2ef7037d",
  "https://www.tallermap.es/talleres/talleres-rautto-valencia-d0b59f4b",
  "https://www.tallermap.es/talleres/chapa-y-pintura-vegauto-sax-0b07741b",
  "https://www.tallermap.es/talleres/trans-grua-bocha-s-l-el-real-de-gandia-edca343b",
  "https://www.tallermap.es/talleres/neumaticos-benicarlo-benicarlo-015995b9",
  "https://www.tallermap.es/talleres/talleres-rubens-alicante-12b43d83",
  "https://www.tallermap.es/talleres/efren-mecanica-y-neumaticos-torrevieja-fe87facb",
  "https://www.tallermap.es/talleres/taller-oficial-kia-marcos-automocion-valencia-abff8a31",
  "https://www.tallermap.es/municipios/alginet-46031.html",
  "https://www.tallermap.es/talleres/talleres-almussafes-s-l-almussafes-17a7623b"
];

// Fourth cohort: GSC 2026-09-15 to 2026-12-14; CTR below 0.5%, excluding the first 169 URLs.
const CTR_TARGETS_20261216_B4 = [
  "https://www.tallermap.es/talleres/galaxia-tyres-auto-centre-teulada-e1118501",
  "https://www.tallermap.es/talleres/auto-raesa-benetusser-eeb10af7",
  "https://www.tallermap.es/talleres/bosch-car-service-feralvi-automocion-alcoy-c5aabc8f",
  "https://www.tallermap.es/talleres/talleres-los-camochos-s-l-bigastro-f0bd7737",
  "https://www.tallermap.es/talleres/xapa-i-pintura-andres-sabater-oliva-e08bdeb4",
  "https://www.tallermap.es/talleres/talleres-san-lucas-xixona-f03c4d8f",
  "https://www.tallermap.es/talleres/top-vinilo-beniparrell-f908a351",
  "https://www.tallermap.es/municipios/albaida-46006.html",
  "https://www.tallermap.es/talleres/auto3-talleres-fernandez-zapata-s-l-cullera-92d5ff25",
  "https://www.tallermap.es/talleres/talleres-sermec-muria-rebollida-la-pobla-tornesa-8870a48e",
  "https://www.tallermap.es/talleres/neumaticos-silvestre-hermanos-moncofa-b0e3c96c",
  "https://www.tallermap.es/talleres/talleres-gracia-valencia-9ca4ffa5",
  "https://www.tallermap.es/talleres/uxo-motor-la-vall-d-uixo-cdbafc9d",
  "https://www.tallermap.es/talleres/rs-automocion-benetusser-dc49f8eb",
  "https://www.tallermap.es/talleres/spazio-motor-santa-pola-ccbfebe2",
  "https://www.tallermap.es/talleres/talleres-beniarjo-s-l-beniarjo-fc1184dd",
  "https://www.tallermap.es/talleres/neumaticos-y-electromecanica-scapecar-la-pobla-de-vallbona-cab7eae6",
  "https://www.tallermap.es/talleres/talleres-beltran-y-beltran-valencia-afcb6728",
  "https://www.tallermap.es/desguace/desguaces-la-magdalena-s-l-castello",
  "https://www.tallermap.es/talleres/juan-agullo-citroen-elche-elche-7f764cdd",
  "https://www.tallermap.es/talleres/talleres-femenia-lliria-6393f785",
  "https://www.tallermap.es/talleres/chapa-autos-2000-alicante-7313dc2b",
  "https://www.tallermap.es/talleres/autoboutique-service-diesel-puerto-de-sagunto-613fd634",
  "https://www.tallermap.es/talleres/bryan-neumaticos-yerai-elche-24ed118c",
  "https://www.tallermap.es/talleres/jx-works-bocairent-1ac25544",
  "https://www.tallermap.es/talleres/tallers-xeraco-motors-xeraco-f017ae01",
  "https://www.tallermap.es/talleres/rayal-motor-sport-c-b-manises-d685db02",
  "https://www.tallermap.es/talleres/talleres-mendoza-s-l-carlet-30f8b9bc",
  "https://www.tallermap.es/talleres/talleres-josa-vinaros-e6403b59",
  "https://www.tallermap.es/desguace/desguace-gandia-s-l-almoines",
  "https://www.tallermap.es/talleres/autotalleres-toni-s-l-benetusser-1bf58ec9",
  "https://www.tallermap.es/talleres/framon-motor-bigastro-717b418a",
  "https://www.tallermap.es/talleres/neumaticos-marcos-orihuela-orihuela-b43ef192",
  "https://www.tallermap.es/talleres/automocion-ralo-alboraia-7d2d16b8",
  "https://www.tallermap.es/talleres/talleres-autochapa-2000-s-l-pilar-de-la-horadada-532e61a8",
  "https://www.tallermap.es/talleres/alcala-electromecanica-alicante-74f99433",
  "https://www.tallermap.es/talleres/euro-taller-valencia-8d84988d",
  "https://www.tallermap.es/talleres/puchau-talleres-benaguasil-f2c43554",
  "https://www.tallermap.es/talleres/talleres-leypa-moncada-b85dd9c8",
  "https://www.tallermap.es/municipios/almenara-12011.html",
  "https://www.tallermap.es/talleres/automed-alicante-6767779d",
  "https://www.tallermap.es/talleres/automocion-reactor-torrevieja-4551e99d",
  "https://www.tallermap.es/talleres/norauto-finestrat-finestrat-928a2ee1",
  "https://www.tallermap.es/talleres/roscos-dos-benifaio-49175410",
  "https://www.tallermap.es/desguace/recambios-nora-san-vicente-del-raspeig",
  "https://www.tallermap.es/talleres/confortauto-neumaticos-soledad-torrellano-elche-fde97c66",
  "https://www.tallermap.es/talleres/megachapa-monforte-del-cid-96bf0157",
  "https://www.tallermap.es/talleres/motorgama-xabia-8989fa98",
  "https://www.tallermap.es/talleres/talleres-cruzauto-s-c-v-valencia-0d6fc3ce",
  "https://www.tallermap.es/talleres/talleres-orchill-valencia-c0884625"
];

// Fifth cohort: GSC 2026-09-15 to 2026-12-14; CTR below 0.5%, excluding the first 219 URLs.
const CTR_TARGETS_20261216_B5 = [
  "https://www.tallermap.es/talleres/talleres-queral-s-l-almassora-c3eed451",
  "https://www.tallermap.es/talleres/tallers-pinorro-s-l-u-guadassuar-5bb26ad2",
  "https://www.tallermap.es/talleres/taller-l-c-tuning-torrevieja-c8f6c2c8",
  "https://www.tallermap.es/talleres/autosuspension-eduardo-s-l-elche-1aa76b78",
  "https://www.tallermap.es/talleres/domingo-aparisi-s-l-valencia-e89c191e",
  "https://www.tallermap.es/talleres/automocion-gimeno-guardamar-del-segura-2164148b",
  "https://www.tallermap.es/talleres/automoviles-moncar-moncada-363b67c8",
  "https://www.tallermap.es/talleres/servi-auto-diesel-oliva-gandia-13a12898",
  "https://www.tallermap.es/talleres/vivo-automocion-benidorm-fd6943f2",
  "https://www.tallermap.es/talleres/guti-garage-s-l-manises-572e4a68",
  "https://www.tallermap.es/talleres/motormap-performance-aldaia-d4770166",
  "https://www.tallermap.es/talleres/tamo-motors-aldaia-470c94df",
  "https://www.tallermap.es/talleres/talleres-rocauto-valencia-f780203a",
  "https://www.tallermap.es/desguace/desguace-elostion-onil",
  "https://www.tallermap.es/desguace/recuperaciones-y-desguaces-braceli-s-l-u-alicante",
  "https://www.tallermap.es/talleres/neumaticos-zr-denia-f40776ff",
  "https://www.tallermap.es/talleres/talleres-el-peke-benejuzar-4b1362f5",
  "https://www.tallermap.es/talleres/talleres-iniesta-paiporta-paiporta-f51514b6",
  "https://www.tallermap.es/talleres/neumaticos-david-s-l-la-pobla-de-vallbona-1f5d83a3",
  "https://www.tallermap.es/talleres/coseplauto-s-l-l-meliana-27224132",
  "https://www.tallermap.es/talleres/automarfe-s-l-la-pobla-de-farnals-d005d6b4",
  "https://www.tallermap.es/talleres/autotrac-vinaros-vinaros-1fa25475",
  "https://www.tallermap.es/talleres/talleres-thiviers-xabia-5f87e146",
  "https://www.tallermap.es/talleres/talleres-velazquez-elda-elda-d6126b3e",
  "https://www.tallermap.es/talleres/electrosonido-oscar-alejandro-puerto-de-sagunto-c23052f1",
  "https://www.tallermap.es/talleres/feu-vert-cocentaina-cocentaina-c4045df9",
  "https://www.tallermap.es/talleres/renault-trucks-olgan-oliva-0f9422ce",
  "https://www.tallermap.es/talleres/taller-oficial-kgm-ssangval-automocion-valencia-2e048a0f",
  "https://www.tallermap.es/talleres/fernando-of-benitatxell-el-poble-nou-de-benitatxell-65a09b03",
  "https://www.tallermap.es/talleres/automoviles-jamar-s-l-paiporta-7909fd89",
  "https://www.tallermap.es/talleres/costa-motor-el-campello-95674c6a",
  "https://www.tallermap.es/talleres/midas-benicarlo-benicarlo-07916ba7",
  "https://www.tallermap.es/talleres/taller-autoalex-paterna-811ae49c",
  "https://www.tallermap.es/talleres/alfa-neumaticos-mecanica-alicante-c2019fc9",
  "https://www.tallermap.es/talleres/automecanica-jj-benicassim-benicassim-8baa6814",
  "https://www.tallermap.es/talleres/talleres-berenguer-escriva-s-l-orba-dc0e668f",
  "https://www.tallermap.es/talleres/tecnixapa-alcoi-alcoi-f77de684",
  "https://www.tallermap.es/talleres/autotaller-ruiz-s-l-torrellano-bcf43737",
  "https://www.tallermap.es/talleres/autocober-sagunto-0689e452",
  "https://www.tallermap.es/talleres/neumaticos-valdivieso-s-l-ibi-3263db6e",
  "https://www.tallermap.es/talleres/vicente-y-alfredo-molina-guerrero-elche-5c117312",
  "https://www.tallermap.es/talleres/auto-eduardo-y-ramon-peniscola-2d119d2c",
  "https://www.tallermap.es/talleres/coevi-aldaia-9e9766a9",
  "https://www.tallermap.es/talleres/diesel-jaiper-santa-pola-1e69c894",
  "https://www.tallermap.es/talleres/talleres-javier-montolio-segorbe-c54fce9e",
  "https://www.tallermap.es/talleres/talleres-torcas-valencia-e9171624",
  "https://www.tallermap.es/talleres/gtr-automocion-valencia-8c3a8471",
  "https://www.tallermap.es/talleres/talleres-bucli-s-l-alboraya-6940cdc6",
  "https://www.tallermap.es/talleres/autobox-burriana-2013-s-l-borriana-ed56fa02",
  "https://www.tallermap.es/talleres/euromaster-valencia-peris-y-valero-valencia-884e383e"
];

// Final cohort: GSC 2026-09-15 to 2026-12-14; CTR below 0.5%, excluding the first 269 URLs.
const CTR_TARGETS_20261216_B6 = [
  "https://www.tallermap.es/talleres/jorro-import-skoda-gandia-gandia-eae455ab",
  "https://www.tallermap.es/talleres/reparacio-i-mecanica-ismael-vinaros-10640aab",
  "https://www.tallermap.es/talleres/talleres-azzati-puerto-de-sagunto-144d4fe7",
  "https://www.tallermap.es/talleres/autoya-doctor-oloriz-valencia-398b76fd",
  "https://www.tallermap.es/talleres/autolavado-san-cristobal-ondara-7917fe21",
  "https://www.tallermap.es/talleres/euromaster-neumaticos-el-ventorrillo-sagunto-ed382263",
  "https://www.tallermap.es/talleres/talleres-j-duran-alaquas-646c3f74",
  "https://www.tallermap.es/talleres/talleres-ribarroja-s-l-riba-roja-de-turia-c53dbea9",
  "https://www.tallermap.es/talleres/talleres-lucas-s-l-moncada-b2dfb173",
  "https://www.tallermap.es/talleres/talleres-salvador-esteve-torrevieja-cc6ce6a7",
  "https://www.tallermap.es/talleres/apuntomovil-rocafort-2657c453",
  "https://www.tallermap.es/talleres/autoimpulse-la-nucia-d412aa86",
  "https://www.tallermap.es/talleres/carrocerias-polo-s-l-la-pobla-de-farnals-31f2034c",
  "https://www.tallermap.es/talleres/toniauto-automocion-s-l-denia-066c72b5",
  "https://www.tallermap.es/talleres/taller-piqueras-banyeres-banyeres-de-mariola-dc11d368",
  "https://www.tallermap.es/talleres/autodicar-s-l-castello-de-la-plana-58127548",
  "https://www.tallermap.es/talleres/automocion-bastida-s-l-aldaia-d522f749",
  "https://www.tallermap.es/talleres/taller-san-vicente-san-vicente-del-raspeig-78eb0447",
  "https://www.tallermap.es/talleres/martos-motorsport-elche-e7a0f9f7",
  "https://www.tallermap.es/talleres/rodrimotor-chilches-xilxes-b179a251",
  "https://www.tallermap.es/talleres/servidiesel-castellon-vehiculos-industriales-castello-de-la-plana-37e73fbd",
  "https://www.tallermap.es/talleres/castello-del-toro-alfara-del-patriarca-87c60734",
  "https://www.tallermap.es/talleres/neumaticos-bartolo-alicante-2e61a0dd",
  "https://www.tallermap.es/talleres/neumaticos-soledad-crevillent-crevillent-1e92c9b5",
  "https://www.tallermap.es/talleres/talleres-ronymar-valencia-77cde59d",
  "https://www.tallermap.es/municipios/algemesi-46029.html",
  "https://www.tallermap.es/talleres/autotaller-miguel-angel-garcia-alboraya-b63cc037",
  "https://www.tallermap.es/desguace/despiece-safor-s-l-l-rotova",
  "https://www.tallermap.es/desguace/francisco-costa-ramis-ondara",
  "https://www.tallermap.es/municipios/el-pinos-pinoso-03105.html",
  "https://www.tallermap.es/talleres/neumaticos-jj-rico-elda-b80ddcd8",
  "https://www.tallermap.es/talleres/perez-pascual-benidorm-20cbf91e",
  "https://www.tallermap.es/talleres/talleres-dismar-s-l-sollana-cdebea26",
  "https://www.tallermap.es/talleres/tecnodiesel-alcoi-alcoi-487e7640",
  "https://www.tallermap.es/talleres/autoprestanda-torrevieja-5b8f62f4",
  "https://www.tallermap.es/talleres/neumaticos-garpeny-museros-a454d1f7",
  "https://www.tallermap.es/talleres/talleres-f-r-gandia-cde8d62c",
  "https://www.tallermap.es/talleres/talleres-soria-sagunt-s-l-sagunto-023da9e5",
  "https://www.tallermap.es/talleres/motor-sport-naquera-s-l-naquera-e04ab712",
  "https://www.tallermap.es/talleres/goncarauto-castalla-3e3bdd01",
  "https://www.tallermap.es/talleres/cadensa-mecanica-s-l-callosa-d-en-sarria-6d1f3887",
  "https://www.tallermap.es/talleres/tallers-ibiza-ramirez-pego-b2036e77",
  "https://www.tallermap.es/municipios/segorbe-12104.html",
  "https://www.tallermap.es/talleres/talleres-solca-s-l-valencia-d3cb781c",
  "https://www.tallermap.es/desguace/desgonztruck-s-l-industriales-l-alcudia-de-crespins",
  "https://www.tallermap.es/talleres/talleres-r-silva-automocion-aldaia-c437c4ec",
  "https://www.tallermap.es/talleres/bricocars-c-b-el-verger-9d087165",
  "https://www.tallermap.es/talleres/top-recambios-xirivella-xirivella-fa09fe6a",
  "https://www.tallermap.es/talleres/visauto-mercedes-benz-gandia-gandia-84501a1d",
  "https://www.tallermap.es/desguace/bakkar-motors-sl-alcasser",
  "https://www.tallermap.es/talleres/auto-talleres-baeza-puerto-de-sagunto-001eb505",
  "https://www.tallermap.es/talleres/aznar-frio-s-l-aldaia-b68c905b",
  "https://www.tallermap.es/talleres/confortauto-neumaticos-soledad-casinos-casinos-2352bcc3",
  "https://www.tallermap.es/talleres/david-manzanera-izquierdo-valencia-0837f970",
  "https://www.tallermap.es/talleres/swan-autos-la-marina-san-fulgencio-b9d69dd5",
  "https://www.tallermap.es/talleres/talleres-manuel-garcia-campos-s-l-la-pobla-de-vallbona-2a008c71",
  "https://www.tallermap.es/desguace/desguace-cortes-s-l-benaguasil",
  "https://www.tallermap.es/desguace/desguaces-montserrat-s-l-montserrat",
  "https://www.tallermap.es/talleres/feu-vert-alfafar-alfafar-07487c45",
  "https://www.tallermap.es/talleres/kia-autopista-sur-paterna-paterna-4a137abd",
  "https://www.tallermap.es/talleres/don-gearbox-lliria-6999aeb4",
  "https://www.tallermap.es/talleres/talleres-callejon-duran-valencia-21fd1a15",
  "https://www.tallermap.es/talleres/talleres-ferrer-valencia-b0f64e28",
  "https://www.tallermap.es/talleres/talleres-mediterraneo-petrer-petrer-3eab34a6",
  "https://www.tallermap.es/talleres/tallers-roimar-aielo-de-malferit-e5cc5e9c",
  "https://www.tallermap.es/talleres/automar-gandia-gandia-61dc957e",
  "https://www.tallermap.es/talleres/talleres-elios-sanchez-s-l-onda-8aed7cd7",
  "https://www.tallermap.es/talleres/auto-requena-s-l-requena-d00054b4",
  "https://www.tallermap.es/talleres/eurorepar-talleres-el-salt-s-l-sant-joan-d-alacant-1a64dd73",
  "https://www.tallermap.es/talleres/neumaticos-jimenez-xirivella-xirivella-e2392a0e",
  "https://www.tallermap.es/talleres/sedamovil-automocion-sedavi-ef9efc8e",
  "https://www.tallermap.es/talleres/talleres-rufino-s-l-orpesa-oropesa-del-mar-113c2ff7",
  "https://www.tallermap.es/talleres/autodiesel-valencia-2005-s-l-alaquas-3166236f",
  "https://www.tallermap.es/talleres/talleres-alzimovil-alzira-b1374ead",
  "https://www.tallermap.es/municipios/cullera-46105.html",
  "https://www.tallermap.es/talleres/vall-d-alba-motor-vall-d-alba-105e7b12",
  "https://www.tallermap.es/talleres/elmovil-petrer-volkswagen-petrer-00743d3f",
  "https://www.tallermap.es/talleres/manolo-gea-orihuela-d1cd91f6",
  "https://www.tallermap.es/talleres/talleres-tatay-valencia-bf7df8a9",
  "https://www.tallermap.es/talleres/talleres-alfredo-rodriguez-s-l-orihuela-1afa368a",
  "https://www.tallermap.es/municipios/paiporta-46186.html",
  "https://www.tallermap.es/talleres/talleres-cerda-e-hijos-s-l-castalla-4e5f32a8",
  "https://www.tallermap.es/talleres/norauto-cullera-cullera-e9bb54cb",
  "https://www.tallermap.es/talleres/talleres-gomez-enguera-0a381912",
  "https://www.tallermap.es/talleres/automotorplus-elche-492baa6a",
  "https://www.tallermap.es/talleres/euromaster-neumaticos-machancoses-ferrer-alcasser-b85b7f37",
  "https://www.tallermap.es/talleres/talleres-agaso-burjassot-db00110b",
  "https://www.tallermap.es/talleres/talleres-mestre-alberic-5c92006e",
  "https://www.tallermap.es/talleres/clinica-del-automovil-lorenzo-y-luciano-alicante-8048e4c3",
  "https://www.tallermap.es/talleres/confortauto-neumaticos-soledad-ribarroja-riba-roja-de-turia-3eb11b96",
  "https://www.tallermap.es/talleres/fialcar-villena-a0eb0dbf",
  "https://www.tallermap.es/talleres/autos-febomar-valencia-bb542fa3",
  "https://www.tallermap.es/talleres/bosch-car-service-talleres-rufino-oropesa-del-mar-bb6ebc39",
  "https://www.tallermap.es/talleres/chapa-y-pintura-alzamora-alcoy-dc5a1308",
  "https://www.tallermap.es/talleres/racar-electromecanica-y-neumaticos-vila-real-6ce087d6",
  "https://www.tallermap.es/talleres/talleres-cuenca-cb-alaquas-7118aae0",
  "https://www.tallermap.es/talleres/talleres-vilamarxant-vilamarxant-b5d9294b",
  "https://www.tallermap.es/municipios/monover-monovar-03089.html",
  "https://www.tallermap.es/talleres/benissot-automocio-c-b-burjassot-dc5ee1d6",
  "https://www.tallermap.es/talleres/rage-benissa-fe044f76",
  "https://www.tallermap.es/talleres/j-todossantos-taller-alzira-7f304273",
  "https://www.tallermap.es/talleres/talleres-tilauto-s-l-vilamarxant-894713c2",
  "https://www.tallermap.es/talleres/electromecanica-domingo-crevillent-4deceef7",
  "https://www.tallermap.es/talleres/automecanica-borriol-s-l-borriol-6179889e",
  "https://www.tallermap.es/talleres/haro-autoelectronica-puerto-de-sagunto-5767101b",
  "https://www.tallermap.es/talleres/josep-barbera-taller-llavaner-alginet-f3b3bfb8",
  "https://www.tallermap.es/talleres/sewen-elda-s-l-petrer-45727424",
  "https://www.tallermap.es/talleres/tres-cruces-valencia-bec436ab",
  "https://www.tallermap.es/talleres/taller-delta-paterna-8d22ef07",
  "https://www.tallermap.es/desguace/jaime-mackintosh-gimeno-naquera",
  "https://www.tallermap.es/talleres/remabapi-s-l-onda-e2ff2e5d",
  "https://www.tallermap.es/talleres/adsuar-hermanos-el-campello-ea672eb6",
  "https://www.tallermap.es/talleres/alejandro-rico-alicante-a8684cf5",
  "https://www.tallermap.es/talleres/alme-box-almenara-cebafea3",
  "https://www.tallermap.es/talleres/talleres-gresalba-valencia-valencia-5db3ef36",
  "https://www.tallermap.es/desguace/desguace-eco-piezas-s-l-onda",
  "https://www.tallermap.es/talleres/baysa-sanmartin-quart-de-poblet-462d2fd6",
  "https://www.tallermap.es/talleres/jesus-ramon-canuto-gonzalez-almassera-2047b8bb",
  "https://www.tallermap.es/municipios/sant-joan-dalacant-03119.html",
  "https://www.tallermap.es/talleres/taller-de-mecanica-luciano-onda-fe004843",
  "https://www.tallermap.es/talleres/talleres-parodi-villena-c3c4d755",
  "https://www.tallermap.es/talleres/tecnomovil-levante-s-l-valencia-6a27f2f3",
  "https://www.tallermap.es/talleres/talleres-chamorro-elche-148021b1",
  "https://www.tallermap.es/talleres/mac-euroservice-alicante-d4e38692",
  "https://www.tallermap.es/talleres/electricidad-ferreres-soler-castello-de-la-plana-a2191d76",
  "https://www.tallermap.es/talleres/neumaticos-paiporta-paiporta-54895c85",
  "https://www.tallermap.es/talleres/torrent-wagen-cooperativa-torrent-c5d0aeac",
  "https://www.tallermap.es/talleres/pascual-blaya-requena-canals-68fb1fb5",
  "https://www.tallermap.es/talleres/taller-savoy-oliva-1a270dbb",
  "https://www.tallermap.es/talleres/mecanica-joans-calp-0a49de64",
  "https://www.tallermap.es/talleres/talleres-beltran-torreblanca-caceff15",
  "https://www.tallermap.es/talleres/talleres-gual-sirvent-s-l-torreblanca-6ca4876b",
  "https://www.tallermap.es/talleres/talleres-leon-valencia-4fb0e923",
  "https://www.tallermap.es/municipios/novelda-03093.html",
  "https://www.tallermap.es/talleres/electromecanica-martisa-s-l-san-vicente-del-raspeig-899499a6",
  "https://www.tallermap.es/talleres/taller-fonollosa-vinaros-7675fcde",
  "https://www.tallermap.es/talleres/taller-sanchez-ibanez-lliria-3a81be35",
  "https://www.tallermap.es/talleres/truck-oliva-talleres-oliva-c2b6a2eb",
  "https://www.tallermap.es/talleres/automocio-peinado-la-pobla-de-vallbona-0019f4da",
  "https://www.tallermap.es/talleres/talleres-benicalap-valencia-825fd7a6",
  "https://www.tallermap.es/talleres/flash-motor-s-massanassa-ff89efe6",
  "https://www.tallermap.es/talleres/renault-ginestar-gandia-gandia-7a6271a6",
  "https://www.tallermap.es/talleres/talleres-sirlop-san-vicente-del-raspeig-1f40dd7f",
  "https://www.tallermap.es/talleres/talleres-boix-s-l-albocasser-acf2f366",
  "https://www.tallermap.es/municipios/chilches-xilxes-12053.html",
  "https://www.tallermap.es/municipios/vilallonga-villalonga-46255.html",
  "https://www.tallermap.es/talleres/confortauto-neumaticos-soledad-benejuzar-benejuzar-8bdd0b57",
  "https://www.tallermap.es/municipios/sagunt-sagunto-46220.html",
  "https://www.tallermap.es/talleres/autoloriguilla-eurorepar-loriguilla-e3747f19",
  "https://www.tallermap.es/talleres/edu-motor-massanassa-massanassa-3461fc3b",
  "https://www.tallermap.es/talleres/ferrer-motor-gata-de-gorgos-719c2ff2",
  "https://www.tallermap.es/talleres/taller-vicasa-gandia-390ba849",
  "https://www.tallermap.es/talleres/talleres-kilu-auto-s-l-finestrat-ee416ddb",
  "https://www.tallermap.es/talleres/totnet-benetusser-549936fa",
  "https://www.tallermap.es/talleres/talleres-vidautos-elche-6965ffd9"
];

function buildTargetedCtr(){
 const updates=[],skipped=[],seen=new Set();
 for(const url of [...CTR_TARGETS_20261216,...CTR_TARGETS_20261216_B2,...CTR_TARGETS_20261216_B3,...CTR_TARGETS_20261216_B4,...CTR_TARGETS_20261216_B5,...CTR_TARGETS_20261216_B6]){
  const route=new URL(url).pathname.slice(1);
  const file=path.join(process.cwd(),route.endsWith(".html")?route:route+"/index.html");
  try{
   const html=fs.readFileSync(file,"utf8"),result=improveTargetedSnippet(html,url);
   if(seen.has(result.title))throw Error("Duplicate title");
   if(improveTargetedSnippet(result.html,url).html!==result.html)throw Error("Non-idempotent");
   seen.add(result.title);updates.push({file,...result,changed:result.html!==html});
  }catch(e){skipped.push({url,reason:String(e.message??e)});}
 }
 if(!process.argv.includes("--dry-run"))for(const p of updates)if(p.changed)fs.writeFileSync(p.file,p.html,"utf8");
 console.log("TARGETED CTR SUMMARY "+JSON.stringify({targets:CTR_TARGETS_20261216.length+CTR_TARGETS_20261216_B2.length+CTR_TARGETS_20261216_B3.length+CTR_TARGETS_20261216_B4.length+CTR_TARGETS_20261216_B5.length+CTR_TARGETS_20261216_B6.length,validated:updates.length,changed:updates.filter(x=>x.changed).length,cohort2:{targets:CTR_TARGETS_20261216_B2.length,validated:updates.filter(x=>CTR_TARGETS_20261216_B2.some(u=>x.file.endsWith(new URL(u).pathname+(u.endsWith('.html')?'':'/index.html')))).length},cohort3:{targets:CTR_TARGETS_20261216_B3.length,validated:updates.filter(x=>CTR_TARGETS_20261216_B3.some(u=>x.file.endsWith(new URL(u).pathname+(u.endsWith('.html')?'':'/index.html')))).length},cohort4:{targets:CTR_TARGETS_20261216_B4.length,validated:updates.filter(x=>CTR_TARGETS_20261216_B4.some(u=>x.file.endsWith(new URL(u).pathname+(u.endsWith('.html')?'':'/index.html')))).length},cohort5:{targets:CTR_TARGETS_20261216_B5.length,validated:updates.filter(x=>CTR_TARGETS_20261216_B5.some(u=>x.file.endsWith(new URL(u).pathname+(u.endsWith('.html')?'':'/index.html')))).length},cohort6:{targets:CTR_TARGETS_20261216_B6.length,validated:updates.filter(x=>CTR_TARGETS_20261216_B6.some(u=>x.file.endsWith(new URL(u).pathname+(u.endsWith('.html')?'':'/index.html')))).length},skipped}));
}
buildTargetedCtr();

// Ranking cohort: real GSC page position >20, impressions >=150, 2026-09-15 to 2026-12-14.
const RANK_TARGETS_20261216 = [
  "https://www.tallermap.es/municipios/valencia-46250.html",
  "https://www.tallermap.es/municipios/castello-de-la-plana-castellon-de-la-plana-12040.html",
  "https://www.tallermap.es/municipios/benidorm-03031.html",
  "https://www.tallermap.es/municipios/alacant-alicante-03014.html",
  "https://www.tallermap.es/talleres/auto-ingenieria-reprogramacion-de-centralitas-san-vicente-del-raspeig-58521681",
  "https://www.tallermap.es/provincias/valencia.html",
  "https://www.tallermap.es/provincias/alicante.html",
  "https://www.tallermap.es/municipios/gandia-46131.html",
  "https://www.tallermap.es/talleres/confortauto-neumaticos-soledad-gandia-acacdf0e",
  "https://www.tallermap.es/talleres/euromaster-gandia-neumaticos-gandia-2-gandia-2419321d",
  "https://www.tallermap.es/talleres/mj-cars-foios-b40b3b1e",
  "https://www.tallermap.es/talleres/b-b-garage-benicarlo-a6c11af0",
  "https://www.tallermap.es/servicios/cambio-aceite-filtros.html",
  "https://www.tallermap.es/talleres/taller-salvador-vercher-tavernes-de-la-valldigna-e8663b04",
  "https://www.tallermap.es/talleres/taller-oficial-toyota-sakurauto-valencia-907c85e1",
  "https://www.tallermap.es/provincias/castellon.html",
  "https://www.tallermap.es/talleres/mecanica-rapida-valencia-84f8d267",
  "https://www.tallermap.es/desguace/desguace-rufete-san-vicente-del-raspeig",
  "https://www.tallermap.es/talleres/elite-auto-agullo-alcoy-alcoy-4a59aa11",
  "https://www.tallermap.es/talleres/talleres-felix-alfafar-s-l-alfafar-0ec63dc7",
  "https://www.tallermap.es/municipios/san-isidro-03904.html",
  "https://www.tallermap.es/talleres/carroceria-autotecnica-paiporta-fc82111c",
  "https://www.tallermap.es/talleres/chapalcoy-reparaciones-alcoi-7ac1054e",
  "https://www.tallermap.es/talleres/paint-car-s-l-castello-de-la-plana-9356286d",
  "https://www.tallermap.es/servicios/turbo.html",
  "https://www.tallermap.es/desguace/desguaces-la-magdalena-s-l-castello",
  "https://www.tallermap.es/talleres/talleres-josa-vinaros-e6403b59",
  "https://www.tallermap.es/talleres/autotalleres-toni-s-l-benetusser-1bf58ec9",
  "https://www.tallermap.es/talleres/neumaticos-marcos-orihuela-orihuela-b43ef192",
  "https://www.tallermap.es/talleres/automoviles-andra-callosa-de-segura-96b1dbf3",
  "https://www.tallermap.es/desguaces.html",
  "https://www.tallermap.es/desguace/recambios-nora-san-vicente-del-raspeig",
  "https://www.tallermap.es/servicios/diagnosis-electronica.html",
  "https://www.tallermap.es/servicios/filtro-particulas-dpf-fap.html",
  "https://www.tallermap.es/talleres/tecnixapa-alcoi-alcoi-f77de684",
  "https://www.tallermap.es/talleres/vcv-automocion-valencia-c7ee336a",
  "https://www.tallermap.es/talleres/talleres-ribarroja-s-l-riba-roja-de-turia-c53dbea9",
  "https://www.tallermap.es/talleres/talleres-gagomovil-quart-de-poblet-ca16bb84",
  "https://www.tallermap.es/talleres/taller-san-vicente-san-vicente-del-raspeig-78eb0447",
  "https://www.tallermap.es/talleres/rv-automocion-banyeres-de-mariola-6057b43f",
  "https://www.tallermap.es/talleres/taller-santos-betera-514b9be9",
  "https://www.tallermap.es/talleres/feu-vert-alfafar-alfafar-07487c45",
  "https://www.tallermap.es/talleres/rbmotor-ibi-garage-s-l-ibi-aad2ac83",
  "https://www.tallermap.es/talleres/talleres-enma-godelleta-c25a9004",
  "https://www.tallermap.es/talleres/sedamovil-automocion-sedavi-ef9efc8e",
  "https://www.tallermap.es/talleres/talleres-alfredo-rodriguez-s-l-orihuela-1afa368a",
  "https://www.tallermap.es/municipios/paiporta-46186.html",
  "https://www.tallermap.es/talleres/chapa-y-pintura-la-pedrera-benissa-b7629af1",
  "https://www.tallermap.es/talleres/chapa-y-pintura-alzamora-alcoy-dc5a1308",
  "https://www.tallermap.es/talleres/racar-electromecanica-y-neumaticos-vila-real-6ce087d6",
  "https://www.tallermap.es/talleres/automoviles-l-horta-sud-s-l-paiporta-61529316",
  "https://www.tallermap.es/desguace/autodesguace-otoniel-alicante",
  "https://www.tallermap.es/talleres/autochapa-banyeres-s-l-banyeres-de-mariola-f18deb04",
  "https://www.tallermap.es/talleres/talleres-monzon-delgado-cheste-f27b5a50",
  "https://www.tallermap.es/talleres/grupo-i-tek-alcoi-alcoi-20588dcc",
  "https://www.tallermap.es/talleres/totnet-benetusser-549936fa"
];

// Near-top-10 cohort: GSC average position >10 and <=20, >=150 impressions; seven trailing-slash aliases normalized to their verified canonical routes.
const RANK_NEAR_TOP10_20261216 = [
  "https://www.tallermap.es/talleres/norauto-aldaia-aldaia-8af1ca0e",
  "https://www.tallermap.es/talleres/norauto-sagunto-sagunt-5da9b345",
  "https://www.tallermap.es/talleres/norauto-castellon-vinaros-vinaros-8646ff72",
  "https://www.tallermap.es/talleres/feu-vert-san-vicente-del-raspeig-san-vicente-del-raspeig-68b1a755",
  "https://www.tallermap.es/municipios/requena-46213.html",
  "https://www.tallermap.es/talleres/aurgi-finestrat-finestrat-a173eeeb",
  "https://www.tallermap.es/talleres/confortauto-mecanica-neumaticos-soledad-benidorm-benidorm-8205e7f5",
  "https://www.tallermap.es/municipios/elx-elche-03065.html",
  "https://www.tallermap.es/talleres/feu-vert-petrer-petrer-95a14689",
  "https://www.tallermap.es/talleres/centro-de-enganche-mislata-428562ed",
  "https://www.tallermap.es/talleres/auto-esteller-s-l-vinaros-fc0fc0cf",
  "https://www.tallermap.es/talleres/autos-gersan-s-l-san-fulgencio-aa8e5ecd",
  "https://www.tallermap.es/talleres/confortauto-neumaticos-soledad-puerto-de-sagunto-puerto-de-sagunto-e797e4ee",
  "https://www.tallermap.es/talleres/feu-vert-xirivella-xirivella-f9c29d18",
  "https://www.tallermap.es/talleres/confortauto-neumaticos-soledad-onda-onda-d8a1534d",
  "https://www.tallermap.es/talleres/villenauto-compraventa-y-taller-villena-b5482ca2",
  "https://www.tallermap.es/talleres/aurgi-xativa-xativa-934d1f75",
  "https://www.tallermap.es/talleres/m-automocion-seat-castellon-castello-de-la-plana-e3032f21",
  "https://www.tallermap.es/talleres/norauto-alicante-fortuny-alicante-25137b61",
  "https://www.tallermap.es/talleres/chapa-y-pintura-san-isidro-alcoi-134e78f4",
  "https://www.tallermap.es/talleres/talleres-juan-agullo-eurotaller-elche-e34dfce6",
  "https://www.tallermap.es/talleres/kia-orihuela-marcos-automocion-orihuela-d798d223",
  "https://www.tallermap.es/talleres/serramovil-audi-elche-elche-2d1946cf",
  "https://www.tallermap.es/talleres/car-center-elche-elche-c5c6aa3a",
  "https://www.tallermap.es/talleres/confortauto-la-boutique-del-neumatico-alicante-920f8480",
  "https://www.tallermap.es/talleres/valeriauto-s-l-finestrat-d60e12de",
  "https://www.tallermap.es/talleres/repromaster-performance-la-pobla-de-vallbona-1518a011",
  "https://www.tallermap.es/talleres/talleres-gomez-e-hijos-valencia-9c5ee521",
  "https://www.tallermap.es/municipios/silla-46230.html",
  "https://www.tallermap.es/talleres/jamie-s-garage-taller-calp-e418d3bf",
  "https://www.tallermap.es/talleres/autocenter-sanviroda-san-vicente-del-raspeig-4638fc33",
  "https://www.tallermap.es/talleres/talleres-rauto-mecanica-y-electricidad-aldaia-92b7029f",
  "https://www.tallermap.es/talleres/automoviles-pua-s-l-sueca-a809a234",
  "https://www.tallermap.es/municipios/paterna-46190.html",
  "https://www.tallermap.es/talleres/talleres-mariano-martinez-s-l-valencia-36d77153",
  "https://www.tallermap.es/talleres/talleres-seron-s-l-sedavi-33333e5d",
  "https://www.tallermap.es/talleres/man-truck-bus-service-jordi-motors-tavernes-de-la-valldigna-9f8e1e48",
  "https://www.tallermap.es/desguace/centro-descontaminacion-sueca-s-l-sueca",
  "https://www.tallermap.es/talleres/imperauto-land-rover-gandia-gandia-5e29e87b",
  "https://www.tallermap.es/talleres/coscollar-automocion-aldaia-45b14252",
  "https://www.tallermap.es/municipios/alcoi-alcoy-03009.html",
  "https://www.tallermap.es/talleres/reparaciones-domincar-s-l-catarroja-58c97f3e",
  "https://www.tallermap.es/talleres/talleres-ricar-camino-mar-alboraia-f00cbe13",
  "https://www.tallermap.es/talleres/talleres-apv-1948-s-l-sedavi-04cf9bf6",
  "https://www.tallermap.es/talleres/taller-iron-service-f-c-quart-de-poblet-4484d1c5",
  "https://www.tallermap.es/desguace/delfincar-villena",
  "https://www.tallermap.es/talleres/automecanica-del-pilar-vinaros-0e0a997f",
  "https://www.tallermap.es/talleres/salva-denia-denia-bba79160",
  "https://www.tallermap.es/talleres/xvenir-carrera-s-l-u-silla-78c814f7",
  "https://www.tallermap.es/talleres/albalauto-albal-e331d159",
  "https://www.tallermap.es/talleres/talleres-motorworks-san-miguel-de-salinas-aa89aca5",
  "https://www.tallermap.es/talleres/talleres-aparisi-betera-80eca9b5",
  "https://www.tallermap.es/talleres/alicar-alicante-8a26b913",
  "https://www.tallermap.es/talleres/talleres-candido-martinez-albal-ab3bad21",
  "https://www.tallermap.es/talleres/talleres-miquel-finestrat-23faf744",
  "https://www.tallermap.es/talleres/tecnomovil-cheste-poligono-cheste-20f1ba71",
  "https://www.tallermap.es/talleres/taller-oficial-kia-marcos-automocion-valencia-abff8a31",
  "https://www.tallermap.es/talleres/talleres-almussafes-s-l-almussafes-17a7623b",
  "https://www.tallermap.es/talleres/auto-raesa-benetusser-eeb10af7",
  "https://www.tallermap.es/talleres/bosch-car-service-feralvi-automocion-alcoy-c5aabc8f",
  "https://www.tallermap.es/talleres/uxo-motor-la-vall-d-uixo-cdbafc9d",
  "https://www.tallermap.es/talleres/rs-automocion-benetusser-dc49f8eb",
  "https://www.tallermap.es/municipios/torrent-46244.html",
  "https://www.tallermap.es/talleres/talleres-beltran-y-beltran-valencia-afcb6728",
  "https://www.tallermap.es/talleres/juan-agullo-citroen-elche-elche-7f764cdd",
  "https://www.tallermap.es/talleres/ezauto-xirivella-b04698b1",
  "https://www.tallermap.es/desguace/desguace-gandia-s-l-almoines",
  "https://www.tallermap.es/talleres/morales-air-cooled-benicassim-8adb159b",
  "https://www.tallermap.es/desguace/desguaces-hurtado-s-l-elche",
  "https://www.tallermap.es/talleres/alcala-electromecanica-alicante-74f99433",
  "https://www.tallermap.es/municipios/cox-03058.html",
  "https://www.tallermap.es/talleres/talleres-queral-s-l-almassora-c3eed451",
  "https://www.tallermap.es/talleres/automoviles-moncar-moncada-363b67c8",
  "https://www.tallermap.es/talleres/servi-auto-diesel-oliva-gandia-13a12898",
  "https://www.tallermap.es/talleres/guti-garage-s-l-manises-572e4a68",
  "https://www.tallermap.es/talleres/auto-mario-s-l-almenara-5c4b46ac",
  "https://www.tallermap.es/desguace/recuperaciones-y-desguaces-braceli-s-l-u-alicante",
  "https://www.tallermap.es/talleres/glassdrive-onteniente-ontinyent-56b89e2f",
  "https://www.tallermap.es/talleres/talleres-iniesta-paiporta-paiporta-f51514b6",
  "https://www.tallermap.es/talleres/autotrac-vinaros-vinaros-1fa25475",
  "https://www.tallermap.es/talleres/feu-vert-cocentaina-cocentaina-c4045df9",
  "https://www.tallermap.es/talleres/taller-oficial-kgm-ssangval-automocion-valencia-2e048a0f",
  "https://www.tallermap.es/talleres/talleres-m-porcar-valencia-e5803507",
  "https://www.tallermap.es/talleres/bosch-car-service-auto-tec-valencia-valencia-a725c05c",
  "https://www.tallermap.es/talleres/autotaller-ruiz-s-l-torrellano-bcf43737",
  "https://www.tallermap.es/talleres/gtr-automocion-valencia-8c3a8471",
  "https://www.tallermap.es/talleres/reparacio-i-mecanica-ismael-vinaros-10640aab",
  "https://www.tallermap.es/talleres/autoya-doctor-oloriz-valencia-398b76fd",
  "https://www.tallermap.es/talleres/euromaster-neumaticos-el-ventorrillo-sagunto-ed382263",
  "https://www.tallermap.es/talleres/talleres-lucas-s-l-moncada-b2dfb173",
  "https://www.tallermap.es/talleres/taller-1052-ruedas-vinaros-ee0d783c",
  "https://www.tallermap.es/talleres/toniauto-automocion-s-l-denia-066c72b5",
  "https://www.tallermap.es/talleres/taller-piqueras-banyeres-banyeres-de-mariola-dc11d368",
  "https://www.tallermap.es/talleres/servidiesel-castellon-vehiculos-industriales-castello-de-la-plana-37e73fbd",
  "https://www.tallermap.es/talleres/neumaticos-bartolo-alicante-2e61a0dd",
  "https://www.tallermap.es/talleres/neumaticos-soledad-crevillent-crevillent-1e92c9b5",
  "https://www.tallermap.es/talleres/talleres-ronymar-valencia-77cde59d",
  "https://www.tallermap.es/desguace/francisco-costa-ramis-ondara",
  "https://www.tallermap.es/talleres/talleres-dismar-s-l-sollana-cdebea26",
  "https://www.tallermap.es/talleres/talleres-f-r-gandia-cde8d62c",
  "https://www.tallermap.es/talleres/ontinyent-cars-ontinyent-c4f8f0bd",
  "https://www.tallermap.es/talleres/cadensa-mecanica-s-l-callosa-d-en-sarria-6d1f3887",
  "https://www.tallermap.es/talleres/glassdrive-altea-altea-349b5a9f",
  "https://www.tallermap.es/talleres/talleres-solca-s-l-valencia-d3cb781c",
  "https://www.tallermap.es/talleres/bricocars-c-b-el-verger-9d087165",
  "https://www.tallermap.es/desguace/bakkar-motors-sl-alcasser",
  "https://www.tallermap.es/talleres/confortauto-neumaticos-soledad-casinos-casinos-2352bcc3",
  "https://www.tallermap.es/talleres/tallers-serrano-xativa-xativa-cd17500a",
  "https://www.tallermap.es/desguace/desguace-europa-2000-s-l-museros",
  "https://www.tallermap.es/talleres/talleres-mora-vila-real-vila-real-378cd4cd",
  "https://www.tallermap.es/desguace/desguace-cortes-s-l-benaguasil",
  "https://www.tallermap.es/desguace/desguaces-montserrat-s-l-montserrat",
  "https://www.tallermap.es/talleres/kia-autopista-sur-paterna-paterna-4a137abd",
  "https://www.tallermap.es/talleres/talleres-toni-valencia-868f9e53",
  "https://www.tallermap.es/talleres/talleres-ferrer-valencia-b0f64e28",
  "https://www.tallermap.es/talleres/autos-esteval-s-l-catarroja-97341e5e",
  "https://www.tallermap.es/talleres/automar-gandia-gandia-61dc957e",
  "https://www.tallermap.es/talleres/talleres-elios-sanchez-s-l-onda-8aed7cd7",
  "https://www.tallermap.es/talleres/auto-requena-s-l-requena-d00054b4",
  "https://www.tallermap.es/talleres/naycar-automocion-albaida-ae23c84e",
  "https://www.tallermap.es/talleres/neumaticos-jimenez-xirivella-xirivella-e2392a0e",
  "https://www.tallermap.es/talleres/talleres-ferauto-alzira-alzira-a98e9cc2",
  "https://www.tallermap.es/talleres/talleres-rufino-s-l-orpesa-oropesa-del-mar-113c2ff7",
  "https://www.tallermap.es/talleres/talleres-alzimovil-alzira-b1374ead",
  "https://www.tallermap.es/municipios/cullera-46105.html",
  "https://www.tallermap.es/talleres/nissan-germans-gelida-vinaros-vinaros-6042ebef",
  "https://www.tallermap.es/talleres/manolo-gea-orihuela-d1cd91f6",
  "https://www.tallermap.es/talleres/talleres-tatay-valencia-bf7df8a9",
  "https://www.tallermap.es/talleres/talleres-cerda-e-hijos-s-l-castalla-4e5f32a8",
  "https://www.tallermap.es/talleres/norauto-cullera-cullera-e9bb54cb",
  "https://www.tallermap.es/talleres/automotorplus-elche-492baa6a",
  "https://www.tallermap.es/talleres/talleres-mestre-alberic-5c92006e",
  "https://www.tallermap.es/talleres/euromaster-alicante-carretera-ocana-alicante-5e2d16fa",
  "https://www.tallermap.es/talleres/taller-angel-valencia-6de40968",
  "https://www.tallermap.es/talleres/talleres-joyfer-ontinyent-82a08732",
  "https://www.tallermap.es/talleres/fialcar-villena-a0eb0dbf",
  "https://www.tallermap.es/talleres/bosch-car-service-talleres-rufino-oropesa-del-mar-bb6ebc39",
  "https://www.tallermap.es/talleres/talleres-ricar-alboraya-alboraya-f2d429dd",
  "https://www.tallermap.es/talleres/autocenter-san-vicente-san-vicente-del-raspeig-318de8be",
  "https://www.tallermap.es/talleres/taller-romeu-cocentaina-11830a89",
  "https://www.tallermap.es/municipios/sant-vicent-del-raspeig-san-vicente-del-raspeig-03122.html",
  "https://www.tallermap.es/talleres/bosch-car-service-turbo-inyeccion-castalia-castello-de-la-plana-08a50ac2",
  "https://www.tallermap.es/talleres/mecauto-premium-sociedad-limitada-valencia-3dc092d3",
  "https://www.tallermap.es/desguace/autodesguaces-gomez-s-l-catral",
  "https://www.tallermap.es/talleres/talleres-conrado-puerto-de-sagunto-205145e2",
  "https://www.tallermap.es/talleres/vara-de-quart-valencia-230914ae",
  "https://www.tallermap.es/talleres/tres-cruces-valencia-bec436ab",
  "https://www.tallermap.es/talleres/neumaticos-sureste-alicante-f981d0d8",
  "https://www.tallermap.es/talleres/taller-delta-paterna-8d22ef07",
  "https://www.tallermap.es/desguace/jaime-mackintosh-gimeno-naquera",
  "https://www.tallermap.es/talleres/auto-taller-benicarlo-sl-benicarlo-e2f7913a",
  "https://www.tallermap.es/talleres/adsuar-hermanos-el-campello-ea672eb6",
  "https://www.tallermap.es/talleres/alme-box-almenara-cebafea3",
  "https://www.tallermap.es/talleres/talleres-mc-claus-silla-7f436f08",
  "https://www.tallermap.es/talleres/taller-de-mantenimiento-y-reparacion-del-automovil-valencia-1a6b55e8",
  "https://www.tallermap.es/talleres/neumaticos-paiporta-paiporta-54895c85",
  "https://www.tallermap.es/talleres/neumaticos-santa-s-l-petrer-93a252bd",
  "https://www.tallermap.es/talleres/auto-salica-plancha-y-pintura-s-l-catarroja-5a46d3ec",
  "https://www.tallermap.es/talleres/talleres-gual-sirvent-s-l-torreblanca-6ca4876b",
  "https://www.tallermap.es/talleres/talleres-master-autovalencia-valencia-f3471e22",
  "https://www.tallermap.es/talleres/confortauto-vulcanizados-miguel-pueyo-torreblanca-7095732c",
  "https://www.tallermap.es/talleres/taller-fonollosa-vinaros-7675fcde",
  "https://www.tallermap.es/talleres/taller-sanchez-ibanez-lliria-3a81be35",
  "https://www.tallermap.es/talleres/truck-oliva-talleres-oliva-c2b6a2eb",
  "https://www.tallermap.es/talleres/talleres-perolet-s-l-la-pobla-de-vallbona-eb980f40",
  "https://www.tallermap.es/talleres/flash-motor-s-massanassa-ff89efe6",
  "https://www.tallermap.es/talleres/talleres-sirlop-san-vicente-del-raspeig-1f40dd7f",
  "https://www.tallermap.es/talleres/edu-motor-massanassa-massanassa-3461fc3b",
  "https://www.tallermap.es/talleres/talleres-reparauto-cevasa-s-l-xilxes-cea94ad5",
  "https://www.tallermap.es/talleres/talleres-vidautos-elche-6965ffd9"
];
// GSC queries at position 4–10: map to strongest canonical page by impressions. Only intent categories, not raw search strings, are stored.
const TOP3_QUERY_TARGETS_20261216 = {"https://www.tallermap.es/desguace/autoreciclajes-jf-sl-el-campello":{"n":4,"services":[],"contact":true},"https://www.tallermap.es/desguace/bakkar-motors-sl-alcasser":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/desguace/centro-descontaminacion-sueca-s-l-sueca":{"n":3,"services":[],"contact":true},"https://www.tallermap.es/desguace/delfincar-villena":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/desguace/desguace-alegre-s-l-naquera":{"n":5,"services":[],"contact":false},"https://www.tallermap.es/desguace/desguace-elostion-onil":{"n":2,"services":[],"contact":false},"https://www.tallermap.es/desguace/desguace-fenollet-s-l-llocnou-d-en-fenollet":{"n":3,"services":[],"contact":false},"https://www.tallermap.es/desguace/desguace-jose-gimenez-perez-chilches-xilxes":{"n":3,"services":[],"contact":false},"https://www.tallermap.es/desguace/desguace-sotoca-santa-pola":{"n":2,"services":[],"contact":false},"https://www.tallermap.es/desguace/desguaces-montserrat-s-l-montserrat":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/desguace/desguaces-penichet-s-l-finestrat":{"n":1,"services":[],"contact":true},"https://www.tallermap.es/desguace/gruas-primitivo-s-l-crevillente":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/desguace/monserrate-cortes-hernandez-bigastro":{"n":2,"services":[],"contact":false},"https://www.tallermap.es/desguace/recambios-nora-san-vicente-del-raspeig":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/desguace/recuperacion-y-transformacion-de-vehiculos-s-l-agullent":{"n":6,"services":[],"contact":false},"https://www.tallermap.es/municipios/lalfas-del-pi-03011.html":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/municipios/requena-46213.html":{"n":2,"services":[],"contact":false},"https://www.tallermap.es/municipios/silla-46230.html":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/municipios/valencia-46250.html":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/provincias/valencia.html":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/agm-cars-l-alcudia-89bd192f":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/aiken-taller-mecanico-alicante-c1e22db9":{"n":1,"services":["mecanica-general"],"contact":false},"https://www.tallermap.es/talleres/albalauto-albal-e331d159":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/alicar-alicante-8a26b913":{"n":2,"services":[],"contact":false},"https://www.tallermap.es/talleres/amo-motorsport-aldaia-de653639":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/andres-zamora-e-hijos-puerto-de-sagunto-f157b86d":{"n":2,"services":[],"contact":false},"https://www.tallermap.es/talleres/antonio-gil-gil-vilamarxant-25f82a4e":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/apuntomovil-rocafort-2657c453":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/aurgi-alicante-alicante-8efce4f1":{"n":2,"services":[],"contact":false},"https://www.tallermap.es/talleres/aurgi-denia-denia-b6d9c4ad":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/aurgi-finestrat-finestrat-a173eeeb":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/aurgi-la-vall-d-uixo-la-vall-d-uixo-217a176e":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/aurgi-xativa-xativa-934d1f75":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/auto-amir-r-h-s-l-crevillent-59fe40f5":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/auto-car-coche-s-l-pedreguer-210bd0c7":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/auto-clariano-ontinyent-6aacd6c6":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/auto-ingenieria-reprogramacion-de-centralitas-san-vicente-del-raspeig-58521681":{"n":5,"services":["diagnosis-electronica","reprogramacion-centralita"],"contact":false},"https://www.tallermap.es/talleres/auto-juste-s-l-el-port-de-sagunt-63b0e8bc":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/auto-raesa-benetusser-eeb10af7":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/auto-reparacion-morales-s-l-benicassim-101de919":{"n":2,"services":[],"contact":false},"https://www.tallermap.es/talleres/auto-requena-s-l-requena-d00054b4":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/auto-salica-plancha-y-pintura-s-l-catarroja-5a46d3ec":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/auto-talleres-baeza-puerto-de-sagunto-001eb505":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/autobelmon-valencia-a2fd51ef":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/autoboutique-service-diesel-puerto-de-sagunto-613fd634":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/autocenter-san-vicente-san-vicente-del-raspeig-318de8be":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/autocentro-hermanos-tauste-elche-1dbfb70d":{"n":2,"services":[],"contact":false},"https://www.tallermap.es/talleres/autocsa-castello-de-la-plana-efdad603":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/autodicar-s-l-castello-de-la-plana-58127548":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/autoelectrico-es-formentera-del-segura-f4fac880":{"n":1,"services":["electricidad-automovil"],"contact":false},"https://www.tallermap.es/talleres/autoimpulse-la-nucia-d412aa86":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/autokimar-elche-f0046518":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/autolavado-san-cristobal-ondara-7917fe21":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/autolunes-mjm-aldaia-160448b2":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/automarfe-s-l-la-pobla-de-farnals-d005d6b4":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/automecanica-borriol-s-l-borriol-6179889e":{"n":1,"services":["mecanica-general"],"contact":false},"https://www.tallermap.es/talleres/automecanica-del-pilar-vinaros-0e0a997f":{"n":1,"services":["mecanica-general"],"contact":false},"https://www.tallermap.es/talleres/automecanica-jj-benicassim-benicassim-8baa6814":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/automecanica-pau-catarroja-304a152d":{"n":5,"services":["mecanica-general"],"contact":false},"https://www.tallermap.es/talleres/automed-alicante-6767779d":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/automocion-car-clinic-paiporta-dff12745":{"n":4,"services":[],"contact":false},"https://www.tallermap.es/talleres/automocion-gimeno-guardamar-del-segura-2164148b":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/automocion-ralo-alboraia-7d2d16b8":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/automocion-reactor-torrevieja-4551e99d":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/automoviles-andra-callosa-de-segura-96b1dbf3":{"n":2,"services":[],"contact":false},"https://www.tallermap.es/talleres/automoviles-pua-s-l-sueca-a809a234":{"n":2,"services":[],"contact":false},"https://www.tallermap.es/talleres/autoprestanda-torrevieja-5b8f62f4":{"n":2,"services":[],"contact":false},"https://www.tallermap.es/talleres/autos-elda-movil-elda-122c1df9":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/autos-gersan-s-l-san-fulgencio-aa8e5ecd":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/autos-pocisa-oropesa-del-mar-a3bb10ad":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/autos-xalo-s-l-xalo-6be36f85":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/autosuspension-eduardo-s-l-elche-1aa76b78":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/autotaller-ziz-crevillent-4bd960ee":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/autotalleres-colorauto-el-port-de-sagunt-9a4f199a":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/autotalleres-costa-s-l-puerto-de-sagunto-02ff52dc":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/autotrac-vinaros-vinaros-1fa25475":{"n":2,"services":[],"contact":false},"https://www.tallermap.es/talleres/azulauto-s-l-onda-74bd818a":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/b-b-garage-benicarlo-a6c11af0":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/ballestas-claramonte-s-l-castello-de-la-plana-a4e7b114":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/baysa-sanmartin-quart-de-poblet-462d2fd6":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/bernauto-servicios-multimarca-vehiculos-elche-1019c3ba":{"n":4,"services":[],"contact":false},"https://www.tallermap.es/talleres/bmw-quality-auto-torrevieja-0b9bd53d":{"n":3,"services":[],"contact":false},"https://www.tallermap.es/talleres/bnb-garage-benaguasil-b958e647":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/bosch-car-service-auto-tec-valencia-valencia-a725c05c":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/bosch-car-service-autos-lopez-taller-los-montesinos-7920c2be":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/bosch-car-service-electromecanica-e-inyeccion-cortijo-sanchez-orihuela-4c46839e":{"n":1,"services":["electricidad-automovil","mecanica-general"],"contact":false},"https://www.tallermap.es/talleres/bosch-car-service-feralvi-automocion-alcoy-c5aabc8f":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/bosch-car-service-joaquin-crespo-gandia-6df420bf":{"n":2,"services":[],"contact":false},"https://www.tallermap.es/talleres/bosch-car-service-motorkuas-alaquas-7c86e6c1":{"n":2,"services":[],"contact":false},"https://www.tallermap.es/talleres/bosch-car-service-talleres-manuel-andreu-torrevieja-88854e3d":{"n":2,"services":[],"contact":false},"https://www.tallermap.es/talleres/car-center-elche-elche-c5c6aa3a":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/carglass-denia-madrigueres-denia-1f746ce0":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/carglass-torrent-mineta-torrent-88605bf4":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/carroceria-autotecnica-paiporta-fc82111c":{"n":1,"services":["chapa-pintura"],"contact":false},"https://www.tallermap.es/talleres/carrocerias-polo-s-l-la-pobla-de-farnals-31f2034c":{"n":1,"services":["chapa-pintura"],"contact":false},"https://www.tallermap.es/talleres/castellon-ballestas-2016-castello-de-la-plana-0f23c9da":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/centro-de-enganche-mislata-428562ed":{"n":4,"services":[],"contact":false},"https://www.tallermap.es/talleres/chapa-autos-2000-alicante-7313dc2b":{"n":2,"services":["chapa-pintura"],"contact":false},"https://www.tallermap.es/talleres/chapa-y-pintura-juan-luis-minana-fuster-s-l-bellreguard-868a5024":{"n":2,"services":[],"contact":false},"https://www.tallermap.es/talleres/chapa-y-pintura-luycar-onda-d0aebf79":{"n":2,"services":[],"contact":false},"https://www.tallermap.es/talleres/chapa-y-pintura-vegauto-sax-0b07741b":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/chapalcoy-reparaciones-alcoi-7ac1054e":{"n":1,"services":["chapa-pintura"],"contact":false},"https://www.tallermap.es/talleres/christian-motorsport-alaquas-01adbc6b":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/citroen-at-saiss-motor-s-l-ontinyent-a01dab75":{"n":2,"services":[],"contact":false},"https://www.tallermap.es/talleres/citroen-calpe-motor-ifach-calp-10d9f406":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/citroen-ontinyent-motor-ontinyent-465f2cf9":{"n":3,"services":[],"contact":false},"https://www.tallermap.es/talleres/civerlliria-lliria-950a1d4f":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/class-service-taller-mecanico-elche-27475078":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/clinica-del-automovil-lorenzo-y-luciano-alicante-8048e4c3":{"n":2,"services":[],"contact":false},"https://www.tallermap.es/talleres/colors-automocio-xabia-cbf3d8f5":{"n":2,"services":[],"contact":false},"https://www.tallermap.es/talleres/concesionario-seat-elda-petrer-hugo-motor-petrer-ed70f023":{"n":3,"services":[],"contact":false},"https://www.tallermap.es/talleres/confortauto-auto-rex-beniparrell-beniparrell-54fe56e4":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/confortauto-la-boutique-del-neumatico-alicante-920f8480":{"n":1,"services":["neumaticos"],"contact":false},"https://www.tallermap.es/talleres/confortauto-neumaticos-soledad-onda-onda-d8a1534d":{"n":2,"services":["mecanica-general","neumaticos"],"contact":false},"https://www.tallermap.es/talleres/confortauto-neumaticos-soledad-puerto-de-sagunto-puerto-de-sagunto-e797e4ee":{"n":3,"services":["neumaticos"],"contact":false},"https://www.tallermap.es/talleres/confortauto-neumaticos-soledad-torrellano-elche-fde97c66":{"n":1,"services":["mecanica-general","neumaticos"],"contact":false},"https://www.tallermap.es/talleres/coseplauto-s-l-l-meliana-27224132":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/costa-motor-el-campello-95674c6a":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/crt-motos-cabiro-catral-f1899875":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/cullerneu-s-l-cullera-1fc92773":{"n":2,"services":[],"contact":false},"https://www.tallermap.es/talleres/david-manzanera-izquierdo-valencia-0837f970":{"n":2,"services":[],"contact":false},"https://www.tallermap.es/talleres/david-romero-romero-talleres-alfaz-l-alfas-del-pi-f0b47407":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/denikey-electronica-del-automovil-ondara-e60b5985":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/diesel-jaiper-santa-pola-1e69c894":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/diesel-ondara-s-l-ondara-b7fb35ac":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/din-bil-espana-los-montesinos-26ca7af9":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/drg-motors-polinya-de-xuquer-be6dfbee":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/duramas-alicante-alicante-326888f7":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/econauto-automocion-valencia-1fd0fa66":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/ecotaller-algemesi-algemesi-9c4078d6":{"n":2,"services":[],"contact":false},"https://www.tallermap.es/talleres/edu-motor-massanassa-massanassa-3461fc3b":{"n":2,"services":[],"contact":false},"https://www.tallermap.es/talleres/efren-mecanica-y-neumaticos-torrevieja-fe87facb":{"n":1,"services":["neumaticos"],"contact":false},"https://www.tallermap.es/talleres/electric-doctor-valencia-valencia-fdd17b51":{"n":2,"services":["electricidad-automovil"],"contact":false},"https://www.tallermap.es/talleres/electro-auto-cano-elche-07dae5ac":{"n":2,"services":[],"contact":false},"https://www.tallermap.es/talleres/electro-coher-silla-8941a013":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/electromecanica-car-ros-alcoi-9a3b21d9":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/electromecanica-domingo-crevillent-4deceef7":{"n":1,"services":["electricidad-automovil","mecanica-general"],"contact":false},"https://www.tallermap.es/talleres/electromecanica-el-pinos-pinoso-bc622576":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/electromecanica-peinado-la-pobla-de-vallbona-4652e1c8":{"n":1,"services":["electricidad-automovil","mecanica-general"],"contact":false},"https://www.tallermap.es/talleres/electromecanica-torregrosa-s-l-san-vicente-del-raspeig-01b0db08":{"n":1,"services":["electricidad-automovil","mecanica-general"],"contact":false},"https://www.tallermap.es/talleres/electronic-diesel-center-castello-de-la-plana-bcba5d33":{"n":1,"services":["diagnosis-electronica"],"contact":false},"https://www.tallermap.es/talleres/electronica-autoson-s-l-elda-f523dbca":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/electrosonido-oscar-alejandro-puerto-de-sagunto-c23052f1":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/elite-auto-agullo-alcoy-alcoy-4a59aa11":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/erjoma-s-l-castello-de-la-plana-17a38a1a":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/euro-taller-valencia-8d84988d":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/eurochapa-mediterraneo-torrevieja-f8809711":{"n":1,"services":["chapa-pintura"],"contact":false},"https://www.tallermap.es/talleres/euromaster-alicante-carretera-ocana-alicante-5e2d16fa":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/euromaster-gomauto-2006-requena-89199046":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/euromaster-neumaticos-andres-vila-1-vila-real-2e85b91e":{"n":1,"services":["neumaticos"],"contact":false},"https://www.tallermap.es/talleres/eurorepar-automoviles-dura-s-l-benaguasil-cca38b5d":{"n":2,"services":[],"contact":false},"https://www.tallermap.es/talleres/eurorepar-talleres-el-salt-s-l-sant-joan-d-alacant-1a64dd73":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/eurotaller-setabenses-xativa-e7c9c52d":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/ezauto-xirivella-b04698b1":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/fernando-of-benitatxell-el-poble-nou-de-benitatxell-65a09b03":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/ferrer-motor-gata-de-gorgos-719c2ff2":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/feu-vert-alicante-alicante-7ffc606b":{"n":2,"services":[],"contact":false},"https://www.tallermap.es/talleres/feu-vert-san-vicente-del-raspeig-san-vicente-del-raspeig-68b1a755":{"n":1,"services":[],"contact":true},"https://www.tallermap.es/talleres/fialcar-villena-a0eb0dbf":{"n":2,"services":[],"contact":false},"https://www.tallermap.es/talleres/ford-altea-taller-botella-altea-b3c10435":{"n":2,"services":[],"contact":false},"https://www.tallermap.es/talleres/framon-motor-bigastro-717b418a":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/galaxia-tyres-auto-centre-teulada-e1118501":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/glassdrive-altea-altea-349b5a9f":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/glassdrive-onteniente-ontinyent-56b89e2f":{"n":3,"services":[],"contact":false},"https://www.tallermap.es/talleres/goncarauto-castalla-3e3bdd01":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/gruas-sedi-s-l-benicarlo-4d7298d6":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/gruas-y-talleres-luan-bunol-0b4aeb6b":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/gt-urbano-alicante-e7b9a07a":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/gtr-automocion-valencia-8c3a8471":{"n":2,"services":[],"contact":false},"https://www.tallermap.es/talleres/gus-garage-s-l-foios-f1dc1b6c":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/hermanos-terres-urios-s-l-benifaio-be58d70e":{"n":2,"services":[],"contact":false},"https://www.tallermap.es/talleres/hita-picazo-torrent-64d19afe":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/hm-motorsport-albatera-albatera-526a0a4b":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/ibarra-jaen-a-elche-bd52536e":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/imola-motor-castellon-castello-de-la-plana-38da98fc":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/imperauto-land-rover-gandia-gandia-5e29e87b":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/iturbi-valencia-2e5c6539":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/j-j-canet-gandia-bc10d95b":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/jamie-s-garage-taller-calp-e418d3bf":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/jc-motor-elx-s-c-elche-865a8bb9":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/jose-grimaldos-automoviles-puerto-de-sagunto-b9b4f00d":{"n":3,"services":[],"contact":false},"https://www.tallermap.es/talleres/josep-barbera-taller-llavaner-alginet-f3b3bfb8":{"n":2,"services":[],"contact":false},"https://www.tallermap.es/talleres/juan-sempere-blanes-e-hijos-s-l-renault-banyeres-de-mariola-a527b95e":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/jx-works-bocairent-1ac25544":{"n":2,"services":[],"contact":false},"https://www.tallermap.es/talleres/kia-cocentaina-marcos-automocion-cocentaina-121d8c72":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/kia-orihuela-marcos-automocion-orihuela-d798d223":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/kinesia-motors-torrevieja-c8f73fe6":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/la-cotxera-classic-garage-torrent-67e47b7b":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/la-fiebre-del-auto-almussafes-6974d170":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/la-mezquida-xabia-s-l-javea-e4782e20":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/lavito-sueca-023c7b55":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/luansa-ondara-s-l-ondara-e63f24c3":{"n":3,"services":[],"contact":false},"https://www.tallermap.es/talleres/luis-pellin-ruiz-torrevieja-3bcec923":{"n":2,"services":[],"contact":false},"https://www.tallermap.es/talleres/luisich-tm-segorbe-5b7ec0f1":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/m-automocion-seat-castellon-castello-de-la-plana-e3032f21":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/man-truck-bus-service-jordi-motors-tavernes-de-la-valldigna-9f8e1e48":{"n":2,"services":[],"contact":false},"https://www.tallermap.es/talleres/marcelino-gato-martin-e-hijos-benissa-a3238e88":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/martos-motorsport-elche-e7a0f9f7":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/mecamotion-mislata-bc2e41f6":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/mecapro-valencia-la-pobla-de-vallbona-f73a7afe":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/mecauto-premium-sociedad-limitada-valencia-3dc092d3":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/megachapa-monforte-del-cid-96bf0157":{"n":1,"services":["chapa-pintura"],"contact":false},"https://www.tallermap.es/talleres/mg-marcos-automocion-pista-de-silla-massanassa-32992b45":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/midas-benicarlo-benicarlo-07916ba7":{"n":2,"services":[],"contact":false},"https://www.tallermap.es/talleres/midas-maestro-rodrigo-valencia-8fe28d11":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/miguel-barbera-saez-real-f6bf28f9":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/minana-motors-s-l-gandia-821169b0":{"n":2,"services":[],"contact":false},"https://www.tallermap.es/talleres/mj-cars-foios-b40b3b1e":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/morales-air-cooled-benicassim-8adb159b":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/motomania-elda-elda-fe49491a":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/motor-sport-naquera-s-l-naquera-e04ab712":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/motor-work-benissa-448e6e60":{"n":2,"services":[],"contact":false},"https://www.tallermap.es/talleres/motorcasim-s-l-benicassim-d2a96bf5":{"n":2,"services":[],"contact":false},"https://www.tallermap.es/talleres/motorgama-xabia-8989fa98":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/motormap-performance-aldaia-d4770166":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/movil-center-sueca-sueca-e1ee16e6":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/mulsanne-garage-dolores-1ca98f41":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/naquerauto-naquera-c671105f":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/navarro-sport-utiel-62fed93e":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/naycar-automocion-albaida-ae23c84e":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/neumaticos-benicarlo-benicarlo-015995b9":{"n":2,"services":["neumaticos"],"contact":false},"https://www.tallermap.es/talleres/neumaticos-capella-s-l-sueca-cd5defa9":{"n":1,"services":["neumaticos"],"contact":false},"https://www.tallermap.es/talleres/neumaticos-civera-s-l-port-de-sagunt-b19592a1":{"n":1,"services":["neumaticos"],"contact":false},"https://www.tallermap.es/talleres/neumaticos-dani-alcoi-alcoi-4c586a5e":{"n":2,"services":["neumaticos"],"contact":false},"https://www.tallermap.es/talleres/neumaticos-david-s-l-la-pobla-de-vallbona-1f5d83a3":{"n":1,"services":["neumaticos"],"contact":false},"https://www.tallermap.es/talleres/neumaticos-el-altet-el-altet-d039b88b":{"n":2,"services":["neumaticos"],"contact":false},"https://www.tallermap.es/talleres/neumaticos-galindo-s-l-torrevieja-2d07149f":{"n":1,"services":["neumaticos"],"contact":false},"https://www.tallermap.es/talleres/neumaticos-jimenez-xirivella-xirivella-e2392a0e":{"n":2,"services":["neumaticos"],"contact":false},"https://www.tallermap.es/talleres/neumaticos-jj-rico-elda-b80ddcd8":{"n":1,"services":["neumaticos"],"contact":false},"https://www.tallermap.es/talleres/neumaticos-levante-beniparrell-d7951eb8":{"n":1,"services":["neumaticos"],"contact":false},"https://www.tallermap.es/talleres/neumaticos-levante-s-l-alicante-960e52f5":{"n":2,"services":["neumaticos"],"contact":false},"https://www.tallermap.es/talleres/neumaticos-oltrauto-xativa-6251d1eb":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/neumaticos-soledad-crevillent-crevillent-1e92c9b5":{"n":1,"services":["neumaticos"],"contact":false},"https://www.tallermap.es/talleres/neumaticos-y-electromecanica-scapecar-la-pobla-de-vallbona-cab7eae6":{"n":2,"services":["electricidad-automovil","mecanica-general","neumaticos"],"contact":false},"https://www.tallermap.es/talleres/neumaticos-zr-denia-f40776ff":{"n":2,"services":[],"contact":false},"https://www.tallermap.es/talleres/nissan-germans-gelida-vinaros-vinaros-6042ebef":{"n":3,"services":[],"contact":false},"https://www.tallermap.es/talleres/norauto-aldaia-aldaia-8af1ca0e":{"n":3,"services":[],"contact":true},"https://www.tallermap.es/talleres/norauto-castellon-vinaros-vinaros-8646ff72":{"n":2,"services":[],"contact":false},"https://www.tallermap.es/talleres/norauto-la-pobla-de-vallbona-la-pobla-de-vallbona-89a0785e":{"n":7,"services":[],"contact":false},"https://www.tallermap.es/talleres/norauto-sagunto-sagunt-5da9b345":{"n":5,"services":[],"contact":true},"https://www.tallermap.es/talleres/northgate-talleres-silla-silla-4ff876e0":{"n":2,"services":[],"contact":false},"https://www.tallermap.es/talleres/ondara-tyres-ondara-285aea51":{"n":1,"services":["neumaticos"],"contact":false},"https://www.tallermap.es/talleres/ontinyent-cars-ontinyent-c4f8f0bd":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/pla-del-arc-automocio-lliria-3eac3439":{"n":2,"services":[],"contact":false},"https://www.tallermap.es/talleres/plancha-y-pintura-marquina-s-l-la-pobla-de-vallbona-fa676126":{"n":2,"services":[],"contact":false},"https://www.tallermap.es/talleres/premorac-denia-afd3606a":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/puchau-talleres-benaguasil-f2c43554":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/quesada-auto-repairs-ciudad-quesada-6e6034ec":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/racing-colors-benaguasil-7e137ac2":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/radiadores-pitarch-gandia-90c694ca":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/rage-benissa-fe044f76":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/rayal-motor-sport-c-b-manises-d685db02":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/rcl-repro-centro-levante-aspe-612f406c":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/rda-garage-castello-de-la-plana-c1e90e69":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/remabapi-s-l-onda-e2ff2e5d":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/renault-talleres-alberto-guardamar-del-segura-3296e846":{"n":4,"services":[],"contact":false},"https://www.tallermap.es/talleres/richard-lister-car-clinic-s-a-pedreguer-c8ec1801":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/rodrimotor-chilches-xilxes-b179a251":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/romaypa-s-l-l-alcudia-19d5111c":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/roscos-dos-benifaio-49175410":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/rs-automocion-benetusser-dc49f8eb":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/sagasa-l-alcudia-de-crespins-8b82e7ad":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/salva-denia-denia-bba79160":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/scavalencia-gandia-gandia-5f424a3f":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/sean-s-garage-polop-a34c9a28":{"n":2,"services":[],"contact":false},"https://www.tallermap.es/talleres/sebriauto-2000-s-l-l-riba-roja-de-turia-e77338ea":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/sedamovil-automocion-sedavi-ef9efc8e":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/serramovil-audi-elche-elche-2d1946cf":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/servicio-nissan-calp-calp-e2478cf0":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/servicios-automocion-castalla-36561fba":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/servidiesel-castellon-vehiculos-industriales-castello-de-la-plana-37e73fbd":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/sewen-elda-s-l-petrer-45727424":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/skoda-plauto-paterna-paterna-2cdf994a":{"n":4,"services":[],"contact":false},"https://www.tallermap.es/talleres/srv-garage-manises-b36a9763":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/swan-autos-la-marina-san-fulgencio-b9d69dd5":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/taller-2-hermanos-aldaia-702c0426":{"n":6,"services":[],"contact":false},"https://www.tallermap.es/talleres/taller-america-altea-cars-altea-874d229c":{"n":2,"services":[],"contact":false},"https://www.tallermap.es/talleres/taller-angel-valencia-6de40968":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/taller-autoalex-paterna-811ae49c":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/taller-autos-martin-massamagrell-c94d2078":{"n":2,"services":[],"contact":false},"https://www.tallermap.es/talleres/taller-de-mecanica-luciano-onda-fe004843":{"n":1,"services":["mecanica-general"],"contact":false},"https://www.tallermap.es/talleres/taller-electromecanico-mj-cars-vila-real-fef37696":{"n":1,"services":["mecanica-general"],"contact":false},"https://www.tallermap.es/talleres/taller-f1-denia-denia-e466df27":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/taller-klinauto-oliva-1f97be13":{"n":3,"services":[],"contact":false},"https://www.tallermap.es/talleres/taller-man-automocion-ribersa-s-l-cox-1135d9fc":{"n":2,"services":[],"contact":false},"https://www.tallermap.es/talleres/taller-marhuenda-elche-86992d7e":{"n":2,"services":[],"contact":false},"https://www.tallermap.es/talleres/taller-mecanico-mascarell-la-nucia-066ccd6a":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/taller-mecanico-vimarauto-s-l-lliria-ef422d8a":{"n":1,"services":["mecanica-general"],"contact":false},"https://www.tallermap.es/talleres/taller-morata-villena-a8b41954":{"n":2,"services":[],"contact":false},"https://www.tallermap.es/talleres/taller-motor-stage-elche-47a12314":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/taller-motrio-ksv-san-vicente-del-raspeig-2b73a07a":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/taller-oficial-kia-marcos-automocion-valencia-abff8a31":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/taller-oficial-toyota-sakurauto-valencia-907c85e1":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/taller-oficial-toyota-xativa-xativa-a829ae34":{"n":2,"services":[],"contact":false},"https://www.tallermap.es/talleres/taller-pardo-morales-elda-5c24256e":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/taller-procars-rs-finestrat-a8c1bc08":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/taller-royfran-alicante-0c3c4740":{"n":2,"services":[],"contact":false},"https://www.tallermap.es/talleres/taller-salvador-vercher-tavernes-de-la-valldigna-e8663b04":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/taller-santi-autosport-utiel-ee943e21":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/taller-urdaneta-aaa-castello-de-la-plana-0b6e0d24":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/taller-vicasa-gandia-390ba849":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-2-tereva-elche-ca114226":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-almi-valencia-68f98234":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-almussafes-s-l-almussafes-17a7623b":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-alzimovil-alzira-b1374ead":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-apv-1948-s-l-sedavi-04cf9bf6":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-autochapa-2000-s-l-pilar-de-la-horadada-532e61a8":{"n":1,"services":["chapa-pintura"],"contact":false},"https://www.tallermap.es/talleres/talleres-avian-s-l-valencia-202001fe":{"n":2,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-azzati-puerto-de-sagunto-144d4fe7":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-barrachina-segorbe-c05d0c9b":{"n":2,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-beltran-y-beltran-valencia-afcb6728":{"n":2,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-beniarjo-s-l-beniarjo-fc1184dd":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-beses-valencia-4062ce2e":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-boix-s-l-albocasser-acf2f366":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-botella-petrer-ca61ca2d":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-bucli-s-l-alboraya-6940cdc6":{"n":2,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-burguera-palmera-8aebb1be":{"n":3,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-candido-martinez-albal-ab3bad21":{"n":2,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-cano-vila-real-d1fb37a2":{"n":2,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-capivara-motrio-elche-4a8b994b":{"n":2,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-cemi-quart-de-poblet-9a762fdf":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-chamorro-elche-148021b1":{"n":3,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-ck-motor-manises-7b93fdf3":{"n":3,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-cruzauto-s-c-v-valencia-0d6fc3ce":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-cuenca-cb-alaquas-7118aae0":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-de-chapa-y-pintura-el-puente-s-l-borriana-1fc5acce":{"n":2,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-demesa-castello-de-la-plana-68f81736":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-diego-chapa-y-pintura-s-l-crevillent-f9d646ec":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-dismar-s-l-sollana-cdebea26":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-el-peke-benejuzar-4b1362f5":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-els-poalets-la-vall-d-uixo-8f0333f1":{"n":4,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-emilio-canedo-alicante-fb027b50":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-f-r-gandia-cde8d62c":{"n":2,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-felix-alfafar-s-l-alfafar-0ec63dc7":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-ferauto-alzira-alzira-a98e9cc2":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-fersiu-valencia-d4560401":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-galindo-tavernes-blanques-31683662":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-gomez-e-hijos-valencia-9c5ee521":{"n":3,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-gracia-valencia-9ca4ffa5":{"n":2,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-gresalba-valencia-valencia-5db3ef36":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-hermanos-blazquez-elda-a96f6ea5":{"n":2,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-hermanos-diaz-elche-9e107d32":{"n":2,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-hilario-suller-paterna-55236acf":{"n":5,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-ilicitana-de-camiones-ford-trucks-alicante-elche-d28e4eac":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-iniesta-paiporta-paiporta-f51514b6":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-jovi-navarro-s-l-massanassa-37ff223c":{"n":2,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-joyfer-ontinyent-82a08732":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-juan-agullo-eurotaller-elche-e34dfce6":{"n":3,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-juan-sancho-s-l-valencia-a612318b":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-juvibal-s-l-segorbe-e6447465":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-kilu-auto-s-l-finestrat-ee416ddb":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-la-cala-2013-finestrat-858bc289":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-la-huerta-eurorepar-vila-real-662fd47d":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-leon-valencia-4fb0e923":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-leypa-moncada-b85dd9c8":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-llusofe-s-l-benicarlo-1e632dcb":{"n":2,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-lm-de-la-rosa-s-l-la-vall-d-uixo-fca7ba7a":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-lucas-s-l-moncada-b2dfb173":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-manresauto-elche-5698e38d":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-mariano-martinez-s-l-valencia-36d77153":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-martos-valencia-a81e7206":{"n":2,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-mector-ontinyent-45cfbdc7":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-mellado-s-l-san-miguel-de-salinas-2d7d0138":{"n":4,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-mendoza-s-l-carlet-30f8b9bc":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-mestre-alberic-5c92006e":{"n":2,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-milan-segorbe-93109c6c":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-miquel-finestrat-23faf744":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-mora-vila-real-vila-real-378cd4cd":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-motorworks-san-miguel-de-salinas-aa89aca5":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-noulas-s-l-nules-a45d403f":{"n":4,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-nuevo-s-l-u-alicante-00192c8c":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-orchill-valencia-c0884625":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-pami-s-l-servicio-peugeot-borriana-71d7600b":{"n":4,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-parodi-villena-c3c4d755":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-perolo-valencia-15146fa8":{"n":2,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-porcar-s-l-vilafranca-2289bc2a":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-portauto-puerto-de-sagunto-e67c5091":{"n":2,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-quimur-almoradi-1c7676d2":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-r-silva-automocion-aldaia-c437c4ec":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-rauto-mecanica-y-electricidad-aldaia-92b7029f":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-rautto-valencia-d0b59f4b":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-ricar-camino-mar-alboraia-f00cbe13":{"n":2,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-rocauto-valencia-f780203a":{"n":3,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-ronymar-valencia-77cde59d":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-rubens-alicante-12b43d83":{"n":2,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-salva-godella-df42d003":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-salvador-esteve-torrevieja-cc6ce6a7":{"n":2,"services":["chapa-pintura"],"contact":false},"https://www.tallermap.es/talleres/talleres-san-lucas-xixona-f03c4d8f":{"n":3,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-san-pascual-valencia-8f422196":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-sayma-vistalacant-alicante-628bc06c":{"n":2,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-sermec-muria-rebollida-la-pobla-tornesa-8870a48e":{"n":2,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-seron-s-l-sedavi-33333e5d":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-serpival-s-l-l-quart-de-poblet-b7f8a22f":{"n":2,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-solca-s-l-valencia-d3cb781c":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-t-pedron-requena-1fccde34":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-tapia-montserrat-b2712740":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-tecno-auto-s-l-valencia-df3f7539":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-terol-elche-3b221895":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-thiviers-xabia-5f87e146":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-tilauto-s-l-vilamarxant-894713c2":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-torrellano-elche-d380f834":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-torri-chelva-bb707db0":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-vela-chapa-y-pintura-elche-7ac9a6aa":{"n":3,"services":["chapa-pintura"],"contact":false},"https://www.tallermap.es/talleres/talleres-velazquez-elda-elda-d6126b3e":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-vidautos-elche-6965ffd9":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/talleres-vilamarxant-bosch-car-service-vilamarxant-bd40c0d6":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/tallers-damart-beniparrell-2ed78a5d":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/tallers-ladida-marines-5320c31e":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/tallers-pinorro-s-l-u-guadassuar-5bb26ad2":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/tallers-roimar-aielo-de-malferit-e5cc5e9c":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/tallers-serrano-xativa-xativa-cd17500a":{"n":2,"services":[],"contact":false},"https://www.tallermap.es/talleres/tallers-xeraco-motors-xeraco-f017ae01":{"n":2,"services":[],"contact":false},"https://www.tallermap.es/talleres/tallerxxi-talleres-pemauto-villena-b51d96e9":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/tamo-motors-aldaia-470c94df":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/tecnicar-workshop-cullera-10508780":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/tecnirodes-burjassot-84679606":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/tecnixapa-alcoi-alcoi-f77de684":{"n":1,"services":["chapa-pintura"],"contact":false},"https://www.tallermap.es/talleres/tecnodiesel-alcoi-alcoi-487e7640":{"n":2,"services":[],"contact":false},"https://www.tallermap.es/talleres/tecnomovil-cheste-poligono-cheste-20f1ba71":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/tecnomovil-levante-s-l-valencia-6a27f2f3":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/the-b-trucks-l-alcora-ad9ccc7e":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/toniauto-automocion-s-l-denia-066c72b5":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/top-vinilo-beniparrell-f908a351":{"n":2,"services":[],"contact":false},"https://www.tallermap.es/talleres/torrent-wagen-cooperativa-torrent-c5d0aeac":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/tot-rodes-ibi-e7ce2e8e":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/tot-tapisseria-beniparrell-a897b560":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/tres-cruces-valencia-bec436ab":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/truck-deal-alicante-21f92210":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/urban-trucks-s-l-quart-de-poblet-83b57c2a":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/vall-d-alba-motor-vall-d-alba-105e7b12":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/valles-automocion-l-alcora-490308a3":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/vallor-equipamientos-alicante-a07f8a63":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/vibrance-garage-sagunto-4417667e":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/vicente-salvador-peris-zaragoza-ondara-518234b2":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/vilauto-benissa-2d8cbec5":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/vilavella-motors-s-l-la-vilavella-6d750a3a":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/villenauto-compraventa-y-taller-villena-b5482ca2":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/visauto-trucks-mercedes-benz-el-real-de-gandia-01077b3f":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/vivo-automocion-benidorm-fd6943f2":{"n":2,"services":[],"contact":false},"https://www.tallermap.es/talleres/vxr-motors-castello-de-la-plana-a433b7ce":{"n":1,"services":[],"contact":false},"https://www.tallermap.es/talleres/wagen-center-s-c-elche-728e8d5a":{"n":2,"services":[],"contact":false},"https://www.tallermap.es/talleres/xvenir-carrera-s-l-u-silla-78c814f7":{"n":1,"services":[],"contact":false}};
const PISTONIFY_TARGETS_20261216 = {"https://www.tallermap.es/talleres/byd-quadis-dream-alicante-alacant-alicante-f1a93772":{"services":[],"contact":true},"https://www.tallermap.es/talleres/carter-cash-alicante-alicante-91e6e6ea":{"services":["neumaticos","alineacion-direccion","cambio-aceite-filtros"],"contact":true},"https://www.tallermap.es/talleres/carter-cash-elche-elx-elche-f172598a":{"services":["neumaticos","alineacion-direccion","cambio-aceite-filtros"],"contact":true},"https://www.tallermap.es/talleres/don-gearbox-lliria-6999aeb4":{"services":["caja-cambios","caja-cambios-automatica-dsg"],"contact":true},"https://www.tallermap.es/talleres/feu-vert-alzira-alzira-aa0baae3":{"services":["neumaticos","alineacion-direccion","cambio-aceite-filtros"],"contact":true},"https://www.tallermap.es/talleres/feu-vert-elche-elche-af0c3282":{"services":["neumaticos","alineacion-direccion","cambio-aceite-filtros"],"contact":true},"https://www.tallermap.es/talleres/feu-vert-torrevieja-torrevieja-a0f5251b":{"services":["neumaticos","alineacion-direccion","cambio-aceite-filtros"],"contact":true},"https://www.tallermap.es/talleres/norauto-alfafar-alfafar-b2e3f100":{"services":["neumaticos","alineacion-direccion","cambio-aceite-filtros"],"contact":true},"https://www.tallermap.es/talleres/norauto-burjassot-burjassot-ce6679ec":{"services":["neumaticos","alineacion-direccion","cambio-aceite-filtros"],"contact":true},"https://www.tallermap.es/talleres/norauto-gandia-gandia-d0428d35":{"services":["neumaticos","alineacion-direccion","cambio-aceite-filtros"],"contact":true},"https://www.tallermap.es/talleres/talleres-rafa-molina-la-vall-d-uixo-387ab3e4":{"services":["grua-asistencia","mecanica-general"],"contact":true},"https://www.tallermap.es/talleres/talleres-torcas-valencia-e9171624":{"services":[],"contact":true},"https://www.tallermap.es/talleres/tren-21-almassora-5f49540c":{"services":["neumaticos","alineacion-direccion","cambio-aceite-filtros"],"contact":true}};
const RANK_RECOVERY_20261216 = {"https://www.tallermap.es/talleres/confortauto-neumaticos-ferjosa-s-l-borriana-0f15fa6e":{"services":["neumaticos","alineacion-direccion","equilibrado-ruedas"],"contact":true,"title":"Ferjosa Confortauto en Burriana | Neumáticos | TallerMap","description":"Confortauto Neumáticos Ferjosa en Burriana. Neumáticos, alineación y equilibrado. Consulta teléfono y ubicación en TallerMap."},"https://www.tallermap.es/talleres/auto-talleres-multival-valencia-f580c6f5":{"services":["mecanica-general","mantenimiento-programado","chapa-pintura"],"contact":true,"title":"Auto Talleres Multival en Valencia | TallerMap","description":"Auto Talleres Multival en Valencia. Mecánica general, mantenimiento y chapa y pintura. Consulta horario, teléfono y ubicación en TallerMap."},"https://www.tallermap.es/talleres/autotusser-benetusser-616bd1cc":{"services":["mecanica-general","mantenimiento-programado"],"contact":true,"title":"Autotusser | Taller mecánico en Benetússer | TallerMap","description":"Autotusser en Benetússer. Mecánica general y mantenimiento programado. Consulta horario, teléfono y cómo llegar en TallerMap."},"https://www.tallermap.es/talleres/garcia-diaz-f-castello-de-la-plana-381b6884":{"services":["chapa-pintura","carroceria"],"contact":true,"title":"García Díaz F | Chapa y pintura en Castellón | TallerMap","description":"García Díaz F en Castellón de la Plana. Chapa, pintura y reparación de carrocería. Consulta horario, teléfono y ubicación en TallerMap."},"https://www.tallermap.es/talleres/mas-coche-taller-mecanico-catarroja-830f8b19":{"services":["mecanica-general","mantenimiento-programado","diagnosis-electronica"],"contact":true,"title":"Mas Coche Taller Mecánico en Catarroja | TallerMap","description":"Mas Coche Taller Mecánico en Catarroja. Mecánica general, mantenimiento y diagnosis electrónica. Consulta horario y contacto en TallerMap."},"https://www.tallermap.es/talleres/talleres-femenia-lliria-6393f785":{"services":["mecanica-general","caja-cambios","diagnosis-electronica"],"contact":true,"title":"Talleres Femenia en Llíria | TallerMap","description":"Talleres Femenia en Llíria. Mecánica general, caja de cambios y diagnosis electrónica. Consulta horario, teléfono y cómo llegar en TallerMap."}};
const RANK_ALL_TARGETS_20261216 = [...new Set([...RANK_TARGETS_20261216,...RANK_NEAR_TOP10_20261216,...Object.keys(TOP3_QUERY_TARGETS_20261216),...Object.keys(PISTONIFY_TARGETS_20261216),...Object.keys(RANK_RECOVERY_20261216)])];

function buildTargetedRanking(){
 const root=process.cwd(),origin="https://www.tallermap.es";
 const esc=s=>String(s??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");
 const dec=s=>String(s??"").replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi,(m,k)=>{if(k[0]==="#"){let n=k[1].toLowerCase()==="x"?parseInt(k.slice(2),16):parseInt(k.slice(1),10);return n>=0&&n<=0x10ffff?String.fromCodePoint(n):m}return ({amp:"&",lt:"<",gt:">",quot:'"',apos:"'",nbsp:" "})[k.toLowerCase()]??m});
 const clean=s=>dec(String(s??"").replace(/<[^>]*>/g," ")).replace(/\s+/g," ").trim();
 const attr=(s,k)=>{const a=[...s.matchAll(/\s+([^\s=/>]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g)].find(a=>a[1].toLowerCase()===k);return a?dec(a[2]??a[3]??a[4]):""};
 const slug=s=>clean(s).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"");
 const local=(u,base="/")=>{try{const x=new URL(u,origin+base);return [new URL(origin).hostname,"tallermap.es"].includes(x.hostname)?x.pathname.replace(/\/$/,""):""}catch{return ""}};
 const file=p=>path.join(root,p.replace(/^\//,"")+(p.endsWith(".html")?"":"/index.html"));
 const exists=p=>fs.existsSync(file(p))&&fs.statSync(file(p)).isFile();
 const read=p=>fs.readFileSync(file(p),"utf8");
 const provinces={"03":{label:"Alicante",url:"/provincias/alicante.html"},"12":{label:"Castellón",url:"/provincias/castellon.html"},"46":{label:"Valencia",url:"/provincias/valencia.html"}};
 const routes=new Map(),serviceLabels=new Map(),cardsByTown=new Map(),owners=new Map();
 const servicePaths=[...fs.readFileSync(path.join(root,"servicios","sitemap.xml"),"utf8").matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>local(m[1])).filter(p=>/^\/servicios\/[a-z0-9-]+\.html$/.test(p)&&exists(p));
 const services=new Set(servicePaths.map(p=>p.split("/").pop().slice(0,-5)));
 const urlFor=k=>"/servicios/"+k+".html";
 for(const r of results){
  const route="/municipios/"+r.file;routes.set(route,r);
  const select=r.html.match(/<select\b[^>]*\bid=["']servicio["'][^>]*>([\s\S]*?)<\/select>/i)?.[1]??"";
  for(const m of select.matchAll(/<option\b[^>]*>([\s\S]*?)<\/option>/gi)){const key=attr(m[0].match(/^<option\b[^>]*>/i)[0],"value");if(services.has(key)&&!serviceLabels.has(key))serviceLabels.set(key,clean(m[1]));}
  const cards=[];
  for(const m of r.html.matchAll(/<article\b[^>]*>[\s\S]*?<\/article\s*>/gi)){
   const h=m[0],op=h.match(/^<article\b[^>]*>/i)[0];if(!attr(op,"class").split(/\s+/).includes("taller-card"))continue;
   const a=h.match(/<h3\b[^>]*>\s*(<a\b[^>]*>)([\s\S]*?)<\/a\s*>/i);
   const p=a?local(attr(a[1],"href"),route):"";
   if(!/^\/talleres\/[^/]+$/.test(p)||!exists(p))continue;
   const tags=h.match(/<div\b[^>]*class=["'][^"']*\bespecialidades\b[^"']*["'][^>]*>([\s\S]*?)<\/div\s*>/i)?.[1]??"";
   const keys=[...new Set([...tags.matchAll(/<span\b[^>]*>([\s\S]*?)<\/span>/gi)].map(x=>slug(x[1])).filter(k=>services.has(k)))];
   const card={p,name:clean(a[2]),keys,r,route,phone:/\bhref\s*=\s*["']tel:/i.test(h)};if(!card.name)continue;
   cards.push(card);if(!owners.has(p))owners.set(p,[]);owners.get(p).push(card);
  }
  cardsByTown.set(route,cards);
 }
 const label=k=>serviceLabels.get(k)??k.replace(/-/g," ");
 const link=(p,t)=>{if(!exists(p))throw Error("Missing link "+p);return '<a href="'+esc(p)+'">'+esc(t)+'</a>'};
 const list=items=>'<ul style="padding-left:1.4rem;line-height:1.8">'+items.map(s=>'<li>'+s+'</li>').join("")+'</ul>';
 const number=(n,one,many)=>n+" "+(n===1?one:many);
 const freq=cards=>{const counts=new Map();for(const c of cards)for(const k of c.keys)counts.set(k,(counts.get(k)??0)+1);return [...counts].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));};
 const topServices=cards=>freq(cards).slice(0,6);
 const townLink=r=>link("/municipios/"+r.file,"Talleres en "+r.name);
 const heading=(t)=>'<h2 id="tm-rank-context-title">'+esc(t)+'</h2>';
 const section=(inner,kind)=>'<section id="tm-rank-context" aria-labelledby="tm-rank-context-title" class="'+(kind==="desguace"?"dg-card":kind==="talleres"?"ficha-contexto":"seccion")+'" style="margin-top:24px"><div class="contenedor">'+inner+'</div></section>';
 const strip=h=>h.replace(/<!-- tm-rank-context:start -->[\s\S]*?<!-- tm-rank-context:end -->\r?\n?/g,"");
 const insert=(html,body)=>{const h=strip(html);if((h.match(/<\/main\s*>/gi)||[]).length!==1)throw Error("Expected one main");return h.replace(/<\/main\s*>/i,m=>"<!-- tm-rank-context:start -->\n"+body+"\n<!-- tm-rank-context:end -->\n"+m)};
 const schema=h=>[...h.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)].filter(m=>attr(m[1],"type")==="application/ld+json").flatMap(m=>{try{const x=JSON.parse(m[2]);return Array.isArray(x)?x:x["@graph"]??[x]}catch{return []}});
 const canonical=(h,p)=>{const tags=[...h.matchAll(/<link\b[^>]*>/gi)].filter(m=>attr(m[0],"rel").toLowerCase().split(/\s+/).includes("canonical"));return tags.length===1&&local(attr(tags[0][0],"href"))===p&&!([...h.matchAll(/<meta\b[^>]*>/gi)].some(m=>attr(m[0],"name").toLowerCase()==="robots"&&/\bnoindex\b/i.test(attr(m[0],"content"))))};
 const catalog=(h,b,p)=>{
  const raw=[...(Array.isArray(b.serviceType)?b.serviceType:b.serviceType?[b.serviceType]:[]),...(b.hasOfferCatalog?.itemListElement??[]).map(x=>x.itemOffered?.name??x.name)];
  const tag=p.startsWith("/desguace/")?"dg-services":"especialidades-destacadas";
  const blocks=[...h.matchAll(/<div\b[^>]*class=["']([^"']*)["'][^>]*>([\s\S]*?)<\/div\s*>/gi)].filter(m=>m[1].split(/\s+/).includes(tag));
  // Dedicated visible workshop services container is authoritative when available.
  const visible=h.match(/<div\b[^>]*id=["']taller-servicios["'][^>]*>([\s\S]*?)<\/div\s*>/i)?.[1]??h.match(/<div\b[^>]*class=["'][^"']*\bdg-services\b[^"']*["'][^>]*>([\s\S]*?)<\/div\s*>/i)?.[1]??"";
  const names=[...visible.matchAll(/<span\b[^>]*>([\s\S]*?)<\/span>/gi)].map(m=>clean(m[1])).filter(Boolean);
  return [...new Map((names.length?names:raw.map(clean)).filter(s=>s&&s.length<=100).map(s=>[slug(s),s])).values()];
 };
 const advice={
 "cambio-aceite-filtros":["Aceite y filtros","Antes de pedir presupuesto, indica marca, modelo, motor, kilometraje y el tipo de aceite recomendado por el fabricante. Pregunta si se incluyen el filtro de aceite, la mano de obra y la gestión del aceite usado; los demás filtros dependen del plan de mantenimiento."],
 "turbo":["Reparación de turbo","Indica el motor, los síntomas y si existen avisos de avería. Solicita presupuesto tras el diagnóstico y confirma si incluye desmontaje, montaje y comprobación de la causa del fallo."],
 "diagnosis-electronica":["Diagnosis electrónica","Describe cuándo aparece el testigo o fallo, si es intermitente y qué reparaciones se han hecho. Pregunta si el presupuesto incluye lectura de códigos, pruebas y explicación del diagnóstico antes de autorizar una reparación."],
 "filtro-particulas-dpf-fap":["Filtro de partículas DPF/FAP","Indica el motor, el kilometraje y los avisos del cuadro. Pide que se compruebe el origen del problema y que se detalle qué intervención legal y adecuada al vehículo se propone y qué incluye el presupuesto."]
 };
 const updates=[],skipped=[],stats={};let links=0;
 for(const u of RANK_ALL_TARGETS_20261216){
  const p=local(u),kind=p.split("/")[1].replace(".html","");let inner="";
  try{
   if(!exists(p))throw Error("Missing file");
   const html=read(p);if(!canonical(html,p))throw Error("Canonical or indexability");
   if(kind==="municipios"){
    const r=routes.get(p),cards=cardsByTown.get(p);if(!r||!cards?.length)throw Error("No local cards");
    const prov=provinces[r.code.slice(0,2)],top=topServices(cards);
    const phone=cards.filter(c=>c.phone).length;
    inner=heading("Servicios de mecánica y mantenimiento en "+r.name)+'<p>Este listado reúne '+esc(number(cards.length,"ficha de taller","fichas de talleres"))+' de '+esc(r.name)+'. '+esc(number(phone,"ficha tiene","fichas tienen"))+' teléfono publicado. Selecciona la especialidad en el buscador municipal para comparar talleres de coches según el trabajo que necesitas.</p>';
    if(top.length)inner+='<h3>Especialidades con más fichas en el municipio</h3>'+list(top.map(([k,n])=>esc(label(k))+" — "+esc(number(n,"taller","talleres"))+" · "+link(urlFor(k),"Guía de "+label(k).toLowerCase())));
    inner+='<p>Los datos corresponden a las fichas del municipio; confirma el presupuesto y la disponibilidad con cada negocio. Para ampliar la búsqueda fuera de '+esc(r.name)+', consulta '+link(prov.url,"los talleres de la provincia de "+prov.label)+'.</p>';
   }else if(kind==="provincias"){
    const code=Object.keys(provinces).find(k=>provinces[k].url===p);if(!code)throw Error("Unknown province");
    const prov=provinces[code],towns=results.filter(r=>r.code.startsWith(code)&&cardsByTown.get("/municipios/"+r.file)?.length).sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name,"es"));
    const cards=[...new Map(towns.flatMap(r=>cardsByTown.get("/municipios/"+r.file)).map(c=>[c.p,c])).values()];
    inner=heading("Talleres de coches por localidad en la provincia de "+prov.label)+'<p>Consulta '+esc(number(cards.length,"taller publicado","talleres publicados"))+' en '+esc(number(towns.length,"municipio con fichas","municipios con fichas"))+'. Esta página abarca toda la provincia, no solo su capital.</p><h3>Municipios con más talleres publicados</h3>'+list(towns.slice(0,8).map(r=>townLink(r)+" — "+esc(number(cardsByTown.get("/municipios/"+r.file).length,"taller","talleres"))));
    inner+='<h3>Servicios disponibles en el directorio provincial</h3>'+list(topServices(cards).map(([k,n])=>link(urlFor(k),label(k))+" — "+esc(number(n,"ficha","fichas"))+" en la provincia"))+'<p>Elige primero el municipio y después el servicio para consultar la ficha, los datos de contacto y la ubicación.</p>';
   }else if(kind==="servicios"){
    const key=p.split("/").pop().slice(0,-5),a=advice[key];if(!a||!services.has(key))throw Error("Unknown service");
    inner=heading("Dónde encontrar talleres de "+a[0].toLowerCase()+" por provincia")+'<p>'+esc(a[1])+'</p>';
    for(const [code,prov] of Object.entries(provinces)){
     const towns=results.filter(r=>r.code.startsWith(code)).map(r=>({r,cards:cardsByTown.get("/municipios/"+r.file).filter(c=>c.keys.includes(key))})).filter(x=>x.cards.length).sort((a,b)=>b.cards.length-a.cards.length||a.r.name.localeCompare(b.r.name,"es"));
     if(!towns.length)continue;
     const count=new Set(towns.flatMap(x=>x.cards.map(c=>c.p))).size;
     inner+='<h3>'+esc(a[0]+" en "+prov.label)+'</h3><p>'+esc(number(count,"ficha publica","fichas publican"))+' este servicio en la provincia. Ejemplos por localidad:</p>'+list(towns.slice(0,3).map(x=>townLink(x.r)+" — "+esc(number(x.cards.length,"taller","talleres"))+": "+x.cards.slice(0,2).map(c=>link(c.p,c.name)).join(" · ")));
    }
    inner+='<p>La información procede de las especialidades publicadas en las fichas; no implica disponibilidad inmediata ni un precio confirmado.</p>';
   }else if(kind==="talleres"||kind==="desguace"){
    const b=schema(html).find(x=>x?.name&&x.address?.addressLocality&&local(x.url??"")===p);
    if(!b)throw Error("No matching business schema");
    const name=clean(b.name),town=clean(b.address.addressLocality),address=[clean(b.address.streetAddress),[clean(b.address.postalCode),town].filter(Boolean).join(" ")].filter(Boolean).join(", ");
    let names=catalog(html,b,p);
    const intent=TOP3_QUERY_TARGETS_20261216[u]??PISTONIFY_TARGETS_20261216[u]??RANK_RECOVERY_20261216[u];
    const labelKeys=new Map([...serviceLabels].map(([key,value])=>[slug(value),key]));
    const serviceKey=s=>services.has(slug(s))?slug(s):labelKeys.get(slug(s));
    if(intent)names=names.map((s,i)=>({s,i,priority:intent.services.includes(serviceKey(s))?1:0})).sort((a,b)=>b.priority-a.priority||a.i-b.i).map(x=>x.s);
    const mapped=names.filter(s=>services.has(slug(s)));
    const owner=owners.get(p)??[];
    inner=heading((kind==="desguace"?"Servicios y contacto de ":"Mecánica y servicios de ")+name+(slug(name).includes(slug(town))?"":" en "+town));
    if(address)inner+='<p>Ubicación publicada: '+esc(address)+'.</p>';
    if(intent){
     const phone=String(b.telephone??"").replace(/\D/g,""),digits=s=>String(s).replace(/\D/g,"").replace(/^34(?=\d{9}$)/,"");
     const anchors=[...html.matchAll(/<a\b[^>]*>/gi)].map(m=>attr(m[0],"href"));
     const tel=phone&&anchors.find(h=>/^tel:\+?[\d ()-]+$/i.test(h)&&digits(h)===digits(phone));
     const mapHref=anchors.find(h=>/^https:\/\/www\.google\.com\/maps\/(?:dir|search)\/\?/i.test(h));
     const actions=[];
     if(tel)actions.push('<a href="'+esc(tel)+'">Llamar a '+esc(name)+'</a>');
     if(mapHref)actions.push('<a href="'+esc(mapHref)+'" target="_blank" rel="noopener noreferrer">Cómo llegar a '+esc(name)+'</a>');
     if(actions.length)inner+='<p>'+actions.join(" · ")+'</p>';
    }
    if(names.length)inner+='<h3>Servicios indicados en la ficha</h3>'+list(names.map(s=>{const key=intent?serviceKey(s):slug(s);return kind==="talleres"&&services.has(key)?(intent?link(urlFor(key),s):esc(s)+" — "+link(urlFor(key),"Consultar guía del servicio")):esc(s)}));
    if(kind==="talleres"){
     inner+='<p>Para consultar una reparación, indica el vehículo, el kilometraje y el trabajo o síntoma concreto. Confirma con '+esc(name)+' si realiza esa intervención, qué incluye el presupuesto y cuándo puede atenderte.</p>';
     if(owner.length===1)inner+='<p>Consulta también el directorio municipal: '+townLink(owner[0].r)+'.</p>';
    }else{
     inner+='<p>Si necesitas un recambio, indica marca, modelo, año y referencia de la pieza si la conoces. Consulta directamente al centro su disponibilidad, compatibilidad y condiciones.</p><p>'+link("/desguaces.html","Consultar otros desguaces de la Comunidad Valenciana")+'</p>';
    }
   }else if(p==="/desguaces.html"){
    const cards=[...html.matchAll(/<article\b[^>]*class=["'][^"']*\bdesguace-card\b[^"']*["'][^>]*>[\s\S]*?<\/article\s*>/gi)];
    const entries=cards.map(m=>{const a=m[0].match(/<h3\b[^>]*>\s*(<a\b[^>]*>)([\s\S]*?)<\/a\s*>/i);return a?{p:local(attr(a[1],"href"),"/desguaces.html"),name:clean(a[2])}:null}).filter(x=>x&&/^\/desguace\/[^/]+$/.test(x.p)&&exists(x.p));
    const selected=entries.filter(x=>RANK_TARGETS_20261216.includes(origin+x.p));
    inner=heading("Cómo buscar recambios usados y contactar con un desguace")+'<p>El directorio incluye '+esc(number(new Set(entries.map(x=>x.p)).size,"ficha de desguace","fichas de desguaces"))+'. Selecciona provincia, consulta el servicio indicado y confirma directamente si disponen de la pieza. Para solicitar un recambio, prepara la marca, el modelo, el año, el motor y la referencia o una foto de la pieza.</p>';
    if(selected.length)inner+='<h3>Fichas de desguaces para consultar</h3>'+list(selected.map(x=>link(x.p,x.name)));
   }else throw Error("Unexpected route "+p);
   const top3=TOP3_QUERY_TARGETS_20261216[u];
   if(top3&&(kind==="municipios"||kind==="provincias")){
    const localTowns=kind==="municipios"?[routes.get(p)]:results.filter(r=>provinces[r.code.slice(0,2)]?.url===p);
    const available=localTowns.filter(Boolean).flatMap(r=>cardsByTown.get("/municipios/"+r.file)??[]);
    const relevant=top3.services.filter(k=>services.has(k)&&available.some(c=>c.keys.includes(k)));
    if(relevant.length)inner+='<h3>Buscar por servicio y localidad</h3>'+list(relevant.slice(0,4).map(k=>{const matches=available.filter(c=>c.keys.includes(k));return link(urlFor(k),label(k))+" — "+esc(number(matches.length,"ficha","fichas"))+": "+matches.slice(0,3).map(c=>link(c.p,c.name+(kind==="provincias"?" · "+c.r.name:""))).join(" · ")}));
    else if(kind==="municipios"&&/\bid=["']talleres["']/.test(html))inner+='<p><a href="#talleres">Ver las fichas de talleres de esta localidad</a></p>';
   }
   const body=section(inner,kind),out=insert(html,body);
   if(out===html||insert(out,body)!==out||!canonical(out,p))throw Error("Transformation check failed");
   // Preserve the full existing head, title, schema and all prior page contents.
   if(strip(out)!==strip(html))throw Error("Unexpected change outside context section");
   updates.push({p,out,kind});stats[kind]=(stats[kind]??0)+1;links+=(body.match(/<a\b/g)||[]).length;
  }catch(e){skipped.push({url:u,reason:String(e.message??e)});}
 }
 if(updates.length!==RANK_ALL_TARGETS_20261216.length)throw Error("RANK VALIDATION FAILED "+JSON.stringify({validated:updates.length,skipped}));
 if(!process.argv.includes("--dry-run"))for(const x of updates)fs.writeFileSync(file(x.p),x.out,"utf8");
 console.log("TARGETED RANK SUMMARY "+JSON.stringify({targets:RANK_ALL_TARGETS_20261216.length,validated:updates.length,nearTop10:{targets:RANK_NEAR_TOP10_20261216.length,validated:updates.filter(x=>RANK_NEAR_TOP10_20261216.includes(origin+x.p)).length},top3:{targets:Object.keys(TOP3_QUERY_TARGETS_20261216).length,validated:updates.filter(x=>Object.hasOwn(TOP3_QUERY_TARGETS_20261216,origin+x.p)).length,queries:Object.values(TOP3_QUERY_TARGETS_20261216).reduce((n,x)=>n+x.n,0)},types:stats,contextualLinks:links,skipped}));
}
buildTargetedRanking();


/* Search Console query/page overlap, 2026-09-15 to 2026-12-14.
 * Separate city/province intent; use real published cards for local service searches.
 * Never consolidate distinct businesses or invent a specialty. */
function resolveSearchIntentOverlap(){
 const root=process.cwd(),origin="https://www.tallermap.es";
 const esc=s=>String(s??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");
 const dec=s=>String(s??"").replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi,(m,k)=>{if(k[0]==="#"){const n=k[1].toLowerCase()==="x"?parseInt(k.slice(2),16):parseInt(k.slice(1),10);return n>=0&&n<=0x10ffff?String.fromCodePoint(n):m}return ({amp:"&",lt:"<",gt:">",quot:'"',apos:"'",nbsp:" "})[k.toLowerCase()]??m});
 const plain=s=>dec(String(s??"").replace(/<[^>]*>/g," ")).replace(/\s+/g," ").trim();
 const norm=s=>plain(s).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
 const attr=(s,k)=>{const a=[...s.matchAll(/\s+([^\s=/>]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g)].find(m=>m[1].toLowerCase()===k);return a?dec(a[2]??a[3]??a[4]):""};
 const file=p=>path.join(root,p.slice(1)+(p.endsWith(".html")?"":"/index.html"));
 const exists=p=>fs.existsSync(file(p))&&fs.statSync(file(p)).isFile();
 const read=p=>fs.readFileSync(file(p),"utf8");
 const linked=(p,t)=>{if(!exists(p))throw Error("Missing destination "+p);return '<a href="'+esc(p)+'">'+esc(t)+'</a>'};
 const li=a=>'<ul style="padding-left:1.4rem;line-height:1.7">'+a.map(x=>'<li>'+x+'</li>').join("")+'</ul>';
 const cities=[
 ["valencia-46250.html","Valencia capital","Valencia","valencia"],
 ["alacant-alicante-03014.html","Alicante capital","Alicante","alicante"],
 ["castello-de-la-plana-castellon-de-la-plana-12040.html","Castellón de la Plana","Castellón","castellon"]
 ];
 // Queries explicitly observed in GSC; group local variants instead of creating doorway pages.
 const focus=[
 ["alcoi-alcoy-03009.html","Chapa y pintura",/^(chapa(?: y)? pintura|carroceria)$/],
 ["elx-elche-03065.html","Talleres en Torrellano",null,/(\btorrellano\b)/],
 ["benetusser-46054.html","Mecánica general",/^mecanica general$/],
 ["vinaros-12138.html","Mecánica general",/^mecanica general$/],
 ["monover-monovar-03089.html","Mecánica general",/^mecanica general$/],
 ["gandia-46131.html","Equilibrado de ruedas",/^equilibrado(?: de)? ruedas$/],
 ["cheste-46109.html","Chapa y pintura",/^(chapa(?: y)? pintura|carroceria)$/],
 ["banyeres-de-mariola-03021.html","Descarbonización del motor",/^descarbonizacion(?: de)? motor$/],
 ["banyeres-de-mariola-03021.html","Talleres de motos",/^(motos|motocicletas|reparacion(?: de)? motos|mecanica(?: de)? motos)$/],
 ["betera-46070.html","Mantenimiento programado",/^(revision y )?mantenimiento programado$/],
 ["sedavi-46223.html","Mecánica general",/^mecanica general$/],
 ["sax-03123.html","Mecánica general",/^mecanica general$/],
 ["benidorm-03031.html","Cambio de aceite y filtros",/^cambio(?: de)? aceite(?: y)? filtros$/],
 ["castello-de-la-plana-castellon-de-la-plana-12040.html","Chapa y pintura",/^(chapa(?: y)? pintura|carroceria)$/],
 ["castello-de-la-plana-castellon-de-la-plana-12040.html","Mecánica general",/^mecanica general$/],
 ["alacant-alicante-03014.html","Mecánica general",/^mecanica general$/],
 ["valencia-46250.html","Mecánica general",/^mecanica general$/]
 ];
 const markStart="<!-- tm-intent-scope:start -->",markEnd="<!-- tm-intent-scope:end -->";
 const strip=h=>h.replace(/<!-- tm-intent-scope:start -->[\s\S]*?<!-- tm-intent-scope:end -->\r?\n?/g,"");
 const insert=(h,body)=>{h=strip(h);if((h.match(/<\/main\s*>/gi)||[]).length!==1)throw Error("Expected one main");return h.replace(/<\/main\s*>/i,m=>markStart+'\n<section class="seccion" id="tm-intent-scope" aria-labelledby="tm-intent-scope-title"><div class="contenedor">'+body+'</div></section>\n'+markEnd+'\n'+m)};
 const safe=(h,p)=>{const tags=[...h.matchAll(/<link\b[^>]*>/gi)].map(m=>m[0]).filter(t=>attr(t,"rel").toLowerCase().split(/\s+/).includes("canonical"));return tags.length===1&&attr(tags[0],"href")===origin+p&&!([...h.matchAll(/<meta\b[^>]*>/gi)].some(m=>attr(m[0],"name").toLowerCase()==="robots"&&/\bnoindex\b/i.test(attr(m[0],"content"))))};
 const metadata=(h,title,desc,h1)=>{
  if((h.match(/<title\b[^>]*>[\s\S]*?<\/title\s*>/gi)||[]).length!==1||(h.match(/<h1\b[^>]*>[\s\S]*?<\/h1\s*>/gi)||[]).length!==1)throw Error("Unexpected heading or title count");
  h=h.replace(/<title\b[^>]*>[\s\S]*?<\/title\s*>/i,"<title>"+esc(title)+"</title>").replace(/(<h1\b[^>]*>)[\s\S]*?(<\/h1\s*>)/i,(_,a,b)=>a+esc(h1)+b);
  let d=0;
  h=h.replace(/<meta\b[^>]*>/gi,m=>{const n=attr(m,"name").toLowerCase(),p=attr(m,"property").toLowerCase();if(n==="description"){d++;return '<meta name="description" content="'+esc(desc)+'">'}if(["og:title","og:description"].includes(p))return '<meta property="'+p+'" content="'+esc(p==="og:title"?title:desc)+'">';if(["twitter:title","twitter:description"].includes(n))return '<meta name="'+n+'" content="'+esc(n==="twitter:title"?title:desc)+'">';return m});if(d!==1)throw Error("Unexpected description count");
  h=h.replace(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi,(m,a,b)=>{if(attr(a,"type")!=="application/ld+json")return m;try{const data=JSON.parse(b);let changed=false;function visit(n){if(Array.isArray(n)){n.forEach(visit);return}if(!n||typeof n!=="object")return;if([n["@type"]].flat().some(t=>["WebPage","CollectionPage","SearchResultsPage"].includes(t))){n.name=h1;n.description=desc;changed=true}if(n["@graph"])visit(n["@graph"])}visit(data);return changed?"<script"+a+">\n"+JSON.stringify(data).replace(/</g,"\\u003c")+"\n</script>":m}catch{return m}});
  return h;
 };
 const getCards=h=>{
  const out=[];
  for(const m of h.matchAll(/<article\b[^>]*class=["'][^"']*\btaller-card\b[^"']*["'][^>]*>[\s\S]*?<\/article\s*>/gi)){
   const a=m[0].match(/<h3\b[^>]*>\s*(<a\b[^>]*>)([\s\S]*?)<\/a\s*>/i);
   if(!a)continue;const p=attr(a[1],"href").replace(/\/$/,"");if(!/^\/talleres\/[a-z0-9-]+$/.test(p)||!exists(p))continue;
   const addr=plain(m[0].match(/<p\b[^>]*class=["'][^"']*\bubicacion\b[^"']*["'][^>]*>([\s\S]*?)<\/p>/i)?.[1]??"");
   const tags=m[0].match(/<div\b[^>]*class=["'][^"']*\bespecialidades\b[^"']*["'][^>]*>([\s\S]*?)<\/div\s*>/i)?.[1]??"";
   const keys=[...tags.matchAll(/<span\b[^>]*>([\s\S]*?)<\/span>/gi)].map(x=>norm(x[1]));
   out.push({p,name:plain(a[2]),addr,keys});
  }
  return [...new Map(out.map(x=>[x.p,x])).values()];
 };
 const group=new Map();for(const f of focus){if(!group.has(f[0]))group.set(f[0],[]);group.get(f[0]).push(f)}
 for(const c of cities)if(!group.has(c[0]))group.set(c[0],[]);
 const updates=[],unsupported=[],detail=[];let links=0;
 for(const [f,topics] of group){
  const p="/municipios/"+f,r=results.find(x=>x.file===f);if(!r||!exists(p))throw Error("Missing municipality "+f);
  let h=read(p);if(!safe(h,p))throw Error("Invalid canonical "+p);
  const city=cities.find(c=>c[0]===f),cards=getCards(h);if(!cards.length)throw Error("No workshop cards "+p);
  const name=city?city[1]:r.name;
  let inner='<h2 id="tm-intent-scope-title">'+esc(city?"Buscar talleres por servicio en "+name:"Localiza talleres por especialidad en "+name)+'</h2>';
  if(city){const [,cityLabel,province,slug]=city;
   const h1="Talleres mecánicos en "+cityLabel,title=h1+" | TallerMap";
   const desc="¿Buscas un taller mecánico en "+cityLabel+"? Compara "+cards.length+" talleres por servicio y ubicación. Consulta teléfonos y horarios disponibles.";
   h=metadata(h,title,desc,h1);
   const intro='<strong>'+esc(cards.length+" talleres en "+cityLabel)+'</strong>. Filtra por servicio para encontrar un taller mecánico en la ciudad y consulta cómo llegar. Si buscas en otros municipios, consulta '+linked("/provincias/"+slug+".html","el directorio de toda la provincia de "+province)+'.';
   let seen=0;h=h.replace(/<p\b[^>]*>[\s\S]*?<\/p\s*>/gi,m=>{const op=m.match(/^<p\b[^>]*>/i)[0];if(!attr(op,"class").split(/\s+/).includes("municipio-intro"))return m;seen++;return op+intro+"</p>"});if(seen!==1)throw Error("Missing municipality intro");
   inner+='<p>Este listado corresponde a '+esc(cityLabel)+', no a toda la provincia. Para comparar localidades diferentes utiliza '+linked("/provincias/"+slug+".html","el listado provincial de "+province)+'.</p>';
  }
  let sections=0;
  for(const [,label,re,locality] of topics){
   const matched=cards.filter(c=>(!locality||locality.test(norm(c.addr)))&&(!re||c.keys.some(k=>re.test(k))));
   if(!matched.length){unsupported.push({municipality:f,topic:label});continue}
   sections++;
   inner+='<h3>'+esc(locality?label:label+" en "+name)+'</h3><p>'+esc(matched.length+" fichas "+(locality?"con dirección publicada en Torrellano":"con esta especialidad publicada"))+'. Consulta los datos de cada negocio y confirma la disponibilidad.</p>'+li(matched.slice(0,8).map(c=>linked(c.p,c.name)+(c.addr?" — "+esc(c.addr):"")));
  }
  if(!city&&!sections)continue;
  if(/\bid=["']talleres["']/.test(h))inner+='<p><a href="#talleres">Ver todos los talleres de '+esc(name)+'</a></p>';
  const out=insert(h,inner);if(insert(out,inner)!==out||!safe(out,p))throw Error("Failed checks "+p);
  updates.push({p,out});links+=(inner.match(/<a\b/g)||[]).length;detail.push({p,sections});
 }
 for(const [f,city,province,slug] of cities){
  const p="/provincias/"+slug+".html",cityPath="/municipios/"+f;
  let h=read(p);if(!safe(h,p))throw Error("Invalid provincial canonical "+p);
  const h1="Talleres por municipios de la provincia de "+province,title=h1+" | TallerMap",desc="Directorio provincial de talleres en "+province+". Elige un municipio para consultar sus establecimientos y servicios. Incluye la capital y otras localidades.";
  h=metadata(h,title,desc,h1);
  const lead='<p id="tm-province-scope">Esta página abarca toda la provincia de '+esc(province)+'. Si buscas únicamente en la ciudad, consulta '+linked(cityPath,"talleres mecánicos en "+city)+'. Para otras localidades, elige el municipio en el listado inferior.</p>';
  h=h.replace(/<p id="tm-province-scope">[\s\S]*?<\/p>\r?\n?/g,"");
  h=h.replace(/<\/h1\s*>/i,m=>m+"\n"+lead+"\n");
  if(!safe(h,p))throw Error("Provincial validation failed "+p);
  updates.push({p,out:h});links++;detail.push({p,sections:1});
 }
 if(!process.argv.includes("--dry-run"))for(const x of updates)fs.writeFileSync(file(x.p),x.out,"utf8");
 console.log("SEARCH INTENT OVERLAP SUMMARY "+JSON.stringify({validated:updates.length,capitalProvince:6,contextualLinks:links,detail,unsupported}));
}
resolveSearchIntentOverlap();


function applyCompetitorOpportunitySnippets(){
 const updates=[];
 for(const url of Object.keys(PISTONIFY_TARGETS_20261216)){
  const p=path.join(process.cwd(),new URL(url).pathname.slice(1),"index.html");
  const h=fs.readFileSync(p,"utf8"),r=improveTargetedSnippet(h,url);
  if(improveTargetedSnippet(r.html,url).html!==r.html)throw Error("Non-idempotent competitor snippet "+url);
  if(!r.html.includes('id="tm-rank-context"'))throw Error("Missing contextual section "+url);
  updates.push({p,html:r.html,changed:r.html!==h,url});
 }
 if(!process.argv.includes("--dry-run"))for(const x of updates)if(x.changed)fs.writeFileSync(x.p,x.html,"utf8");
 console.log("PISTONIFY OPPORTUNITY SUMMARY "+JSON.stringify({validated:updates.length,metadataChanged:updates.filter(x=>x.changed).length,urls:updates.map(x=>x.url)}));
}
applyCompetitorOpportunitySnippets();


/* Voluntary, accessible badge; external embed is plain HTML, no JS, tracking or forced followed links. */
function installVoluntaryBadge(){
 const root=process.cwd(), origin="https://www.tallermap.es";
 const esc=s=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");
 const attr=(s,k)=>{const a=[...s.matchAll(/\s+([^\s=/>]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g)].find(a=>a[1].toLowerCase()===k);return a?(a[2]??a[3]??a[4]):""};
 const urls=[...new Set([...fs.readFileSync(path.join(root,"sitemap-talleres.xml"),"utf8").matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1].trim()))];
 const style="display:inline-flex;align-items:center;gap:8px;max-width:100%;box-sizing:border-box;padding:12px 16px;border:1px solid #166534;border-radius:10px;background:#f0fdf4;color:#14532d;font:600 15px/1.35 system-ui,sans-serif;text-decoration:none";
 const label='<span aria-hidden="true" style="font-size:20px;line-height:1">⌖</span><span>Encuéntranos en <strong>TallerMap</strong></span>';
 const copyScript='<script>(function(){var b=document.getElementById("tm-badge-copy"),t=document.getElementById("tm-badge-code"),s=document.getElementById("tm-badge-status");if(!b||!t||!s)return;b.hidden=false;b.addEventListener("click",async function(){try{if(navigator.clipboard&&navigator.clipboard.writeText){await navigator.clipboard.writeText(t.value);s.textContent="Código copiado.";return}}catch(e){}t.focus();t.select();try{t.setSelectionRange(0,t.value.length);if(document.execCommand("copy")){s.textContent="Código copiado.";return}}catch(e){}s.textContent="Selecciona y copia el código manualmente.";});})();</script>';
 const strip=h=>h.replace(/<!-- tm-voluntary-badge:start -->[\s\S]*?<!-- tm-voluntary-badge:end -->\r?\n?/g,"");
 function transformBadge(html,url){
  const h=strip(html);
  const links=[...h.matchAll(/<link\b[^>]*>/gi)].map(m=>m[0]).filter(t=>attr(t,"rel").toLowerCase().split(/\s+/).includes("canonical"));
  if(links.length!==1||attr(links[0],"href").replace(/\/$/,"")!==url)throw Error("Canonical mismatch");
  if([...h.matchAll(/<meta\b[^>]*>/gi)].some(m=>attr(m[0],"name").toLowerCase()==="robots"&&/\bnoindex\b/i.test(attr(m[0],"content"))))throw Error("Noindex");
  if((h.match(/<\/main\s*>/gi)||[]).length!==1)throw Error("Expected one main");
  const snippet='<a href="'+esc(url)+'" rel="nofollow" style="'+style+'">'+label+'</a>';
  const plain='<a href="'+esc(url)+'">Nuestra ficha en TallerMap</a>';
  const details='<section id="tm-voluntary-badge" class="ficha-contexto" aria-labelledby="tm-badge-title" style="margin-top:24px;min-width:0"><details><summary id="tm-badge-title" style="cursor:pointer;font-weight:600">¿Eres el propietario? Comparte tu ficha en tu web</summary><div style="padding-top:14px;min-width:0"><p>Si quieres, añade esta insignia gratuita a la web de tu taller. Enlaza directamente con esta ficha de TallerMap. Es totalmente voluntaria y no afecta a tu inclusión ni a tu posición en el directorio. No representa una certificación ni una recomendación comercial.</p><p><span style="'+style+'">'+label+'</span></p><label for="tm-badge-code"><strong>Código HTML de la insignia</strong></label><textarea id="tm-badge-code" readonly rows="5" spellcheck="false" style="display:block;width:100%;max-width:100%;box-sizing:border-box;margin:8px 0;padding:10px;font:13px/1.5 monospace;resize:vertical">'+esc(snippet)+'</textarea><button type="button" class="boton" id="tm-badge-copy" hidden>Copiar código HTML</button><p id="tm-badge-status" role="status" aria-live="polite"></p><p>Pega el código en un bloque HTML de tu web. También puedes compartir la dirección de tu ficha directamente con un enlace de texto, si lo prefieres.</p><label for="tm-badge-plain">Enlace de texto opcional</label><textarea id="tm-badge-plain" readonly rows="2" spellcheck="false" style="display:block;width:100%;max-width:100%;box-sizing:border-box;margin-top:8px;padding:8px;font:13px/1.5 monospace;resize:vertical">'+esc(plain)+'</textarea><p>No necesitas instalar scripts ni crear una cuenta. Puedes retirar el enlace cuando quieras.</p></div></details>'+copyScript+'</section>';
  return h.replace(/<\/main\s*>/i,m=>"<!-- tm-voluntary-badge:start -->\n"+details+"\n<!-- tm-voluntary-badge:end -->\n"+m);
 }
 const updates=[],skipped=[];
 for(const raw of urls){
  try{
   const u=new URL(raw);
   if(u.origin!==origin||!/^\/talleres\/[a-z0-9-]+\/?$/.test(u.pathname)||u.search||u.hash)throw Error("Unexpected workshop URL");
   const url=origin+u.pathname.replace(/\/$/,"");
   const file=path.join(root,u.pathname.replace(/^\/|\/$/g,""),"index.html");
   const html=fs.readFileSync(file,"utf8"),next=transformBadge(html,url);
   if(transformBadge(next,url)!==next||strip(next)!==strip(html))throw Error("Idempotency or preservation check failed");
   updates.push({file,next,changed:next!==html});
  }catch(e){skipped.push({url:raw,reason:String(e.message??e)});}
 }
 if(!process.argv.includes("--dry-run"))for(const p of updates)if(p.changed)fs.writeFileSync(p.file,p.next,"utf8");
 console.log("VOLUNTARY BADGE SUMMARY "+JSON.stringify({targets:urls.length,validated:updates.length,changed:updates.filter(x=>x.changed).length,skipped}));
}
installVoluntaryBadge();

const OPENSEO_THIN_20261216 = ["https://www.tallermap.es/desguace/angel-manuel-penalva-mora-monforte-del-cid","https://www.tallermap.es/desguace/aprovechamientos-y-reciclajes-del-automovil-almoradi","https://www.tallermap.es/desguace/autocat-monovar-s-l-monovar","https://www.tallermap.es/desguace/autodes-burriana-borriana","https://www.tallermap.es/desguace/autodesguace-luque-s-l-alicante","https://www.tallermap.es/desguace/autodesguace-pedro-s-l-alcasser","https://www.tallermap.es/desguace/autodesguaces-alicante-sl-alicante","https://www.tallermap.es/desguace/autodesguace-tres-hermanas-s-l-aspe","https://www.tallermap.es/desguace/autodesguace-valencia-s-l-valencia","https://www.tallermap.es/desguace/cap-amunt-desguaces-s-l-almoradi","https://www.tallermap.es/desguace/desgonztruck-s-l-industriales-l-alcudia-de-crespins","https://www.tallermap.es/desguace/desguace-bonaire-s-l-quart-de-poblet","https://www.tallermap.es/desguace/desguace-callosa-y-taller-fausto-s-l-u-callosa-d-en-sarria","https://www.tallermap.es/desguace/desguace-eco-piezas-s-l-onda","https://www.tallermap.es/desguace/desguace-hermanos-pellicer-s-l-quartell","https://www.tallermap.es/desguace/desguace-lorente-s-l-los-montesinos","https://www.tallermap.es/desguace/desguace-malvarrosa-s-l-riba-roja-de-turia","https://www.tallermap.es/desguace/desguace-mm-quart-s-l-quart-de-poblet","https://www.tallermap.es/desguace/desguace-reciclauto-s-l-massamagrell","https://www.tallermap.es/desguace/desguace-sanchez-4x4-s-l-rojales","https://www.tallermap.es/desguace/desguaces-candela-2020-sl-crevillente","https://www.tallermap.es/desguace/desguaces-el-aleman-s-l-alzira","https://www.tallermap.es/desguace/desguaces-masena-s-l-almussafes","https://www.tallermap.es/desguace/desguaces-mora-s-l-benejuzar","https://www.tallermap.es/desguace/desguaces-raul-sala-c-b-callosa-de-segura","https://www.tallermap.es/desguace/desguaces-redovan-s-l-redovan","https://www.tallermap.es/desguace/desguaces-vinaros-vinaros","https://www.tallermap.es/desguace/desguasax-s-l-sax","https://www.tallermap.es/desguace/despiece-safor-s-l-l-rotova","https://www.tallermap.es/desguace/don-ocasion-v-o-s-l-u-massalaves","https://www.tallermap.es/desguace/eco-recuperaciones-recor-s-l-san-vicente-del-raspeig","https://www.tallermap.es/desguace/gamar-gestion-de-gruas-y-cat-s-l-cullera","https://www.tallermap.es/desguace/gestion-integral-de-vehiculos-cordobes-s-l-carcaixent","https://www.tallermap.es/desguace/gestion-integral-de-vehiculos-cordobes-s-l-sant-joanet","https://www.tallermap.es/desguace/gruas-y-desguaces-el-campeon-s-l-orihuela","https://www.tallermap.es/desguace/gruas-y-desguaces-lopez-s-l-chiva","https://www.tallermap.es/desguace/gruas-y-desguaces-munoz-segorbe","https://www.tallermap.es/desguace/hervisa-castello","https://www.tallermap.es/desguace/jaime-mackintosh-gimeno-s-l-silla","https://www.tallermap.es/desguace/jose-insa-rodriguez-orihuela","https://www.tallermap.es/desguace/marbun-s-l-lliria","https://www.tallermap.es/desguace/motores-eurolara-s-l-quart-de-poblet","https://www.tallermap.es/desguace/n-iii-card-s-l-vilamarxant","https://www.tallermap.es/desguace/perez-y-torrado-s-l-valencia","https://www.tallermap.es/desguace/reciclajes-ayariz-s-l-alicante","https://www.tallermap.es/desguace/reciclajes-naldo-s-l-u-lliria","https://www.tallermap.es/desguace/reciclatge-tarin-s-l-torrent","https://www.tallermap.es/desguace/reciclyng-gandia-s-l-real-de-gandia","https://www.tallermap.es/desguace/servicios-del-automovil-el-serranet-s-l-torrent","https://www.tallermap.es/desguace/talleres-auto-agost-s-l-agost","https://www.tallermap.es/desguace/valero-y-llopis-s-l-valencia","https://www.tallermap.es/desguace/victory-carlife-s-l-corbera","https://www.tallermap.es/desguace/vito-10-s-l-torrent","https://www.tallermap.es/provincias/","https://www.tallermap.es/talleres/auto-arguelles-fontanars-dels-alforins-f1c7b81b","https://www.tallermap.es/talleres/auto-palazon-alfafara-a1511a91","https://www.tallermap.es/talleres/eliteauto-favara-2fe72cf3","https://www.tallermap.es/talleres/gc-automocion-macastre-ac0ce05d"];
const OPENSEO_DUPLICATE_META_20261216 = ["https://www.tallermap.es/talleres/autotaller-manolo-motor-castello-de-la-plana-a8c46aa5","https://www.tallermap.es/talleres/diego-manuel-canete-ruiz-algemesi-97188c6f","https://www.tallermap.es/talleres/juan-francisco-avellaneda-palau-alginet-5e4b2841","https://www.tallermap.es/talleres/repris-talleres-alcossebre-b7c774f3","https://www.tallermap.es/talleres/reta-cargo-s-l-albal-9cc0f27d","https://www.tallermap.es/talleres/servicio-taller-valencia-s-l-aldaia-30afa053","https://www.tallermap.es/talleres/taller-davide-albal-78c4a378","https://www.tallermap.es/talleres/talleres-alegre-s-l-valencia-5f220ab9","https://www.tallermap.es/talleres/talleres-turell-alberic-2426b8db","https://www.tallermap.es/talleres/taller-la-ribera-algemesi-5d2c510c","https://www.tallermap.es/talleres/tallers-fixbocar-alginet-25f053ef"];

function resolveOpenSeoWarnings(){
 const root=process.cwd(),origin="https://www.tallermap.es";
 const esc=s=>String(s??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");
 const dec=s=>String(s??"").replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi,(m,k)=>{if(k[0]==="#"){const n=k[1].toLowerCase()==="x"?parseInt(k.slice(2),16):parseInt(k.slice(1),10);return n>=0&&n<=0x10ffff?String.fromCodePoint(n):m}return ({amp:"&",lt:"<",gt:">",quot:'"',apos:"'",nbsp:" "})[k.toLowerCase()]??m});
 const clean=s=>dec(String(s??"").replace(/<[^>]*>/g," ")).replace(/\s+/g," ").trim();
 const norm=s=>clean(s).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
 const attr=(s,k)=>{const a=[...s.matchAll(/\s+([^\s=/>]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g)].find(a=>a[1].toLowerCase()===k);return a?dec(a[2]??a[3]??a[4]):""};
 const route=u=>{const x=new URL(u,origin);if(x.origin!==origin||x.search||x.hash||!/^\/[a-z0-9/-]+(?:\.html)?\/?$/i.test(x.pathname))throw Error("Invalid local URL "+u);return x.pathname;};
 const file=u=>{const p=route(u);return path.join(root,p.slice(1).replace(/\/$/,"")+(p.endsWith(".html")?"":"/index.html"));};
 const exists=u=>{try{return fs.existsSync(file(u))&&fs.statSync(file(u)).isFile()}catch{return false}};
 const link=(u,t)=>{if(!exists(u))throw Error("Invalid internal destination "+u);return '<a href="'+esc(route(u))+'">'+esc(t)+'</a>'};
 const read=u=>fs.readFileSync(file(u),"utf8");
 const schema=h=>[...h.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)].filter(m=>attr(m[1],"type")==="application/ld+json").flatMap(m=>{try{const v=JSON.parse(m[2]);return Array.isArray(v)?v:v["@graph"]??[v]}catch{return []}});
 const valid=(h,u)=>{const canon=[...h.matchAll(/<link\b[^>]*>/gi)].map(m=>m[0]).filter(t=>attr(t,"rel").toLowerCase().split(/\s+/).includes("canonical"));if(canon.length!==1||attr(canon[0],"href").replace(/\/$/,"")!==u.replace(/\/$/,""))throw Error("Canonical mismatch");if([...h.matchAll(/<meta\b[^>]*>/gi)].some(m=>attr(m[0],"name").toLowerCase()==="robots"&&/\bnoindex\b/i.test(attr(m[0],"content"))))throw Error("Noindex");};
 const biz=(h,u)=>{const b=schema(h).find(b=>b?.name&&b.address?.addressLocality&&b.url?.replace(/\/$/,"")===u.replace(/\/$/,""));if(!b)throw Error("Missing matching business data");return b};
 const directory=[...new Set([...fs.readFileSync(path.join(root,"sitemap-desguaces.xml"),"utf8").matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1].trim()))].flatMap(u=>{try{const h=read(u);valid(h,u);const b=biz(h,u);return [{u,name:clean(b.name),town:clean(b.address.addressLocality),region:clean(b.address.addressRegion)}]}catch{return []}});
 const strip=h=>h.replace(/<!-- tm-audit-content:start -->[\s\S]*?<!-- tm-audit-content:end -->\r?\n?/g,"");
 const p=t=>'<p>'+t+'</p>';
 const list=items=>'<ul style="padding-left:1.4rem;line-height:1.7">'+items.map(t=>'<li>'+t+'</li>').join("")+'</ul>';
 const section=(name,body,kind)=>'<section id="tm-audit-content" class="'+(kind==="desguace"?"dg-card":kind==="talleres"?"ficha-contexto":"contenedor")+'" aria-labelledby="tm-audit-content-title" style="margin-top:24px"><h2 id="tm-audit-content-title">'+esc(name)+'</h2>'+body+'</section>';
 function enhanceContent(html,u){
  const h=strip(html);valid(h,u);if((h.match(/<\/main\s*>/gi)||[]).length!==1)throw Error("Invalid main");
  const kind=new URL(u).pathname.split("/")[1];let block="";
  if(kind==="desguace"){
   const b=biz(h,u),name=clean(b.name),town=clean(b.address.addressLocality),region=clean(b.address.addressRegion);
   const services=[...new Set([...(h.match(/<div\b[^>]*class=["'][^"']*\bdg-services\b[^"']*["'][^>]*>([\s\S]*?)<\/div\s*>/i)?.[1]??"").matchAll(/<span\b[^>]*>([\s\S]*?)<\/span>/gi)].map(m=>clean(m[1])).filter(Boolean))];
   const serviceText=norm(services.join(" "));
   const actions=[...h.matchAll(/<a\b[^>]*>/gi)].map(m=>attr(m[0],"href"));
   const hasPhone=Boolean(b.telephone)&&actions.some(href=>href.startsWith("tel:")&&href.replace(/\D/g,"").replace(/^34(?=\d{9}$)/,"")===String(b.telephone).replace(/\D/g,"").replace(/^34(?=\d{9}$)/,""));
   const hasHours=/<ul\b[^>]*class=["'][^"']*\bhorario\b[^"']*["'][^>]*>/i.test(h);
   const request=actions.find(x=>x==="/solicitar-pieza.html?desguace="+route(u).split("/").filter(Boolean).at(-1));
   let body=p("Antes de desplazarte a "+esc(name)+" en "+esc(town)+", "+(hasPhone?"utiliza el teléfono publicado en la ficha para confirmar":"consulta los datos de contacto disponibles para confirmar")+" qué gestiones pueden atenderte"+(hasHours?" y si el horario publicado se mantiene.":" y cuál es su horario de atención.")+" La ficha no permite conocer las existencias de piezas en tiempo real.");
   const tips=[];
   if(/recambio|piezas|componentes/.test(serviceText))tips.push("<strong>Recambios:</strong> indica marca, modelo, año, motorización y referencia de la pieza. Si puedes, aporta una foto de la pieza antigua y consulta compatibilidad, estado, precio y condiciones de devolución antes de comprar.");
   if(/baja definitiva|certificado de destruccion/.test(serviceText))tips.push("<strong>Retirada y baja del vehículo:</strong> pregunta qué documentación debes presentar, si debe acudir el titular y cómo recibirás el justificante de la gestión. Confirma los requisitos con el centro antes de entregar el vehículo.");
   if(/grua|recogida|retirada/.test(serviceText))tips.push("<strong>Recogida:</strong> comunica el municipio donde está el vehículo, si puede desplazarse y las condiciones de acceso. Pide confirmación del coste y del plazo de recogida.");
   if(/envio/.test(serviceText))tips.push("<strong>Envío de piezas:</strong> consulta el coste del transporte, la protección de la pieza, el plazo previsto y el procedimiento si el recambio no resulta compatible.");
   if(/tasacion|compra/.test(serviceText))tips.push("<strong>Valoración del vehículo:</strong> describe su estado y si conserva los componentes principales; solicita una valoración y confirma sus condiciones antes de aceptar.");
   if(/descontaminacion|reciclaje/.test(serviceText))tips.push("<strong>Tratamiento del vehículo:</strong> consulta qué tipo de vehículos admite el centro, cómo debes entregarlo y qué documentación recibirás.");
   if(!tips.length)tips.push("<strong>Antes de la visita:</strong> explica si buscas una pieza o necesitas gestionar un vehículo, solicita confirmación de los servicios disponibles y acuerda el momento de atención con el establecimiento.");
   body+='<h3>Qué conviene consultar según los servicios publicados</h3>'+list(tips);
   if(request&&exists("/solicitar-pieza.html"))body+=p('Para buscar un recambio puedes usar <a href="'+esc(request)+'" rel="nofollow">el formulario de solicitud de pieza de este desguace</a> e indicar los datos del vehículo. El establecimiento debe confirmar la disponibilidad y el precio.');
   const same=directory.filter(d=>d.u!==u&&norm(d.region)===norm(region)&&norm(d.town)===norm(town));
   const other=directory.filter(d=>d.u!==u&&norm(d.region)===norm(region)&&norm(d.town)!==norm(town)).sort((a,b)=>a.town.localeCompare(b.town,"es")||a.name.localeCompare(b.name,"es"));
   const choices=(same.length?same:other).slice(0,3);
   if(choices.length)body+='<h3>'+esc(same.length?"Otros centros publicados en "+town:"Otros centros de la provincia de "+region)+'</h3>'+list(choices.map(d=>link(d.u,d.name)+" — "+esc(d.town)));
   body+=p(link("/desguaces.html","Consultar el directorio de desguaces de la Comunidad Valenciana"));
   block=section("Información para consultar con "+name,body,kind);
  }else if(kind==="talleres"){
   const b=biz(h,u),name=clean(b.name),town=clean(b.address.addressLocality);
   const visible=h.match(/<div\b[^>]*id=["']taller-servicios["'][^>]*>([\s\S]*?)<\/div\s*>/i)?.[1]??"";
   const services=[...new Set([...visible.matchAll(/<span\b[^>]*>([\s\S]*?)<\/span>/gi)].map(m=>clean(m[1])).filter(Boolean))];
   const phone=Boolean(b.telephone)&&[...h.matchAll(/<a\b[^>]*>/gi)].some(m=>attr(m[0],"href").startsWith("tel:"));
   const hours=Boolean(b.openingHoursSpecification?.length||b.openingHours?.length||/<dl\b[^>]*class=["'][^"']*\btaller-horario-visible\b[^"']*["'][^>]*>/i.test(h));
   let body=p(esc(name)+" figura en el directorio de "+esc(town)+(services.length?" con estas especialidades publicadas: "+esc(services.join(", ")):"")+". "+(phone?"Puedes consultar directamente por teléfono si atiende tu vehículo.":"Consulta los datos de contacto de la ficha.")+" "+(hours?"Confirma el horario y la disponibilidad de cita antes de desplazarte.":"No hay un horario confirmado en los datos publicados; consulta cuándo pueden atenderte antes de desplazarte."));
   const tips=[];
   if(services.some(s=>/mecanica general/i.test(norm(s))))tips.push("Para una consulta de mecánica, facilita marca, modelo, motor, kilometraje y una descripción del fallo. Indica si aparece un testigo, si el ruido se produce en frío o en marcha y si se ha realizado alguna reparación reciente.");
   if(services.some(s=>/neumaticos/i.test(norm(s))))tips.push("Para neumáticos, facilita las medidas que figuran en el flanco o en la documentación del vehículo y pregunta por el precio completo, incluido el montaje y el equilibrado si procede.");
   tips.push("Solicita el presupuesto antes de autorizar los trabajos y pregunta qué piezas y mano de obra incluye. Confirma con el taller la reparación concreta y el plazo estimado.");
   body+='<h3>Cómo preparar tu consulta</h3>'+list(tips.map(esc));
   const crumbs=schema(h).find(x=>x["@type"]==="BreadcrumbList")?.itemListElement??[];
   const local=crumbs.find(x=>typeof x.item==="string"&&x.item.startsWith(origin+"/municipios/")&&exists(x.item));
   const guides=[];
   if(services.some(s=>/mecanica general/i.test(norm(s)))&&exists("/servicios/mecanica-general.html"))guides.push(link("/servicios/mecanica-general.html","Guía de mecánica general"));
   if(services.some(s=>/neumaticos/i.test(norm(s)))&&exists("/servicios/neumaticos.html"))guides.push(link("/servicios/neumaticos.html","Guía de neumáticos"));
   if(local)guides.push(link(local.item,"Directorio de talleres en "+town));
   if(guides.length)body+=p(guides.join(" · "));
   block=section("Antes de acudir a "+name,body,kind);
  }else if(u===origin+"/provincias/"){
   let body=p("Elige la provincia donde necesitas reparar tu vehículo. Los siguientes recuentos se calculan a partir de las fichas y los municipios publicados en el directorio, no de un censo de todos los negocios de la región.");
   const provinces=[["03","Alicante","alicante"],["12","Castellón","castellon"],["46","Valencia","valencia"]];
   body+=list(provinces.map(([code,label,slug])=>{const towns=results.filter(r=>r.code.startsWith(code)&&r.count>0).sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name,"es"));return link("/provincias/"+slug+".html",label)+" — "+esc(towns.length+" municipios con talleres publicados. Localidades con más fichas: ")+towns.slice(0,3).map(r=>link("/municipios/"+r.file,r.name)+" ("+r.count+")").join(", ")}));
   body+=p("Si buscas una reparación concreta, empieza por una especialidad y después selecciona tu localidad. Puedes comparar las fichas y consultar el teléfono y la dirección antes de pedir cita.");
   body+=p(["mecanica-general","neumaticos","cambio-aceite-filtros","pre-itv","chapa-pintura","diagnosis-electronica"].filter(k=>exists("/servicios/"+k+".html")).map(k=>link("/servicios/"+k+".html",({"mecanica-general":"Mecánica general","neumaticos":"Neumáticos","cambio-aceite-filtros":"Cambio de aceite y filtros","pre-itv":"Pre-ITV","chapa-pintura":"Chapa y pintura","diagnosis-electronica":"Diagnosis electrónica"})[k])).join(" · "));
   block=section("Comparar talleres por provincia y especialidad",body,kind);
  }else throw Error("Unexpected content target");
  return h.replace(/<\/main\s*>/i,m=>"<!-- tm-audit-content:start -->\n"+block+"\n<!-- tm-audit-content:end -->\n"+m);
 }
 const updates=[],skipped=[],seen=new Set();let links=0,descChanged=0;
 for(const u of OPENSEO_THIN_20261216){
  try{const h=read(u),next=enhanceContent(h,u);if(strip(next)!==strip(h)||enhanceContent(next,u)!==next)throw Error("Content preservation or idempotency");const added=next.match(/<!-- tm-audit-content:start -->([\s\S]*?)<!-- tm-audit-content:end -->/)?.[1]??"";if(!added.includes('id="tm-audit-content"'))throw Error("Missing useful section");links+=(added.match(/<a\b/g)||[]).length;updates.push({u,next,type:"thin-content",changed:next!==h})}catch(e){skipped.push({u,type:"thin-content",reason:String(e.message??e)})}
 }
 function replaceDescription(h,u){
  valid(h,u);
  const info=improveTargetedSnippet(h,u),desc=info.desc;
  if(!desc||desc.length>160)throw Error("Description length");
  let count=0;const head=h.match(/<head\b[^>]*>[\s\S]*?<\/head\s*>/i)?.[0];if(!head)throw Error("Missing head");
  const newHead=head.replace(/<meta\b[^>]*>/gi,m=>{const n=attr(m,"name").toLowerCase(),prop=attr(m,"property").toLowerCase();if(n==="description"){count++;return '<meta name="description" content="'+esc(desc)+'">'}if(prop==="og:description"||n==="twitter:description")return m.replace(/(\bcontent\s*=\s*)(?:"[^"]*"|'[^']*'|[^\s>]+)/i,(_,prefix)=>prefix+'"'+esc(desc)+'"');return m});
  if(count!==1)throw Error("Invalid description count");
  return {next:h.replace(head,()=>newHead),desc};
 }
 for(const u of OPENSEO_DUPLICATE_META_20261216){
  try{const h=read(u),r=replaceDescription(h,u);if(seen.has(r.desc)||replaceDescription(r.next,u).next!==r.next)throw Error("Duplicate or unstable description");seen.add(r.desc);descChanged+=Number(h!==r.next);updates.push({u,next:r.next,type:"duplicate-meta-description",changed:h!==r.next})}catch(e){skipped.push({u,type:"duplicate-meta-description",reason:String(e.message??e)})}
 }
 if(!process.argv.includes("--dry-run"))for(const x of updates)if(x.changed)fs.writeFileSync(file(x.u),x.next,"utf8");
 console.log("OPENSEO WARNING SUMMARY "+JSON.stringify({targets:OPENSEO_THIN_20261216.length+OPENSEO_DUPLICATE_META_20261216.length,validated:updates.length,thinContent:updates.filter(x=>x.type==="thin-content").length,uniqueDescriptions:seen.size,descriptionsChanged:descChanged,contextualLinks:links,changed:updates.filter(x=>x.changed).length,skipped}));
}
resolveOpenSeoWarnings();

const OPENSEO_NOTICES_20261216 = {"canonicalized-page":["https://www.tallermap.es/index.html","https://www.tallermap.es/servicios/index.html"],"deep-page":["https://www.tallermap.es/municipios/hondon-de-los-frailes-03078.html","https://www.tallermap.es/talleres/autoespezial-c-b-alfafar-aec2886c","https://www.tallermap.es/talleres/automocion-hondon-hondon-de-los-frailes-ebfe6589","https://www.tallermap.es/talleres/automocion-ifach-calp-27aded98","https://www.tallermap.es/talleres/automoviles-loren-benetusser-c96de0af","https://www.tallermap.es/talleres/automoviles-sagunto-s-a-canet-d-en-berenguer-86cecac2","https://www.tallermap.es/talleres/automoviles-tovar-novelda-a60e9c90","https://www.tallermap.es/talleres/autonil-antonio-raso-onil-4e464471","https://www.tallermap.es/talleres/autoreparaciones-manas-hondon-de-las-nieves-563acf85","https://www.tallermap.es/talleres/autos-la-font-la-font-de-la-figuera-0239b34a","https://www.tallermap.es/talleres/autos-marcos-calpe-calpe-ff2cafed","https://www.tallermap.es/talleres/autos-massalfassar-s-l-massalfassar-11e7ab5a","https://www.tallermap.es/talleres/autos-san-roque-novelda-74122aa3","https://www.tallermap.es/talleres/autotaller-domenech-novelda-f4dc7289","https://www.tallermap.es/talleres/autotalleres-guardiola-s-l-la-romana-469e27e3","https://www.tallermap.es/talleres/autotalleres-la-romana-la-romana-c10aa185","https://www.tallermap.es/talleres/autotalleres-toni-s-l-benetusser-1bf58ec9","https://www.tallermap.es/talleres/autotaller-miguel-angel-garcia-alboraya-b63cc037","https://www.tallermap.es/talleres/autovall-s-l-la-vall-d-uixo-cde4dd3a","https://www.tallermap.es/talleres/autovito-motors-benicarlo-38eaa4be","https://www.tallermap.es/talleres/aznar-frio-s-l-aldaia-b68c905b","https://www.tallermap.es/talleres/basilio-bosch-rosa-alginet-46272125","https://www.tallermap.es/talleres/benjamin-marco-orenga-la-vall-d-uixo-16e77d56","https://www.tallermap.es/talleres/beta-catarroja-catarroja-d9654749","https://www.tallermap.es/talleres/bmw-bertolin-carroceria-y-pintura-massalfassar-c630ad73","https://www.tallermap.es/talleres/bosch-car-service-novelda-novelda-61ff8932","https://www.tallermap.es/talleres/box-44-motor-monforte-del-cid-e999e24a","https://www.tallermap.es/talleres/bria-automoviles-guadassuar-ff1d8ecc","https://www.tallermap.es/talleres/calpe-talleres-calp-6dc0d418","https://www.tallermap.es/talleres/car-fit-novelda-novelda-063662d4","https://www.tallermap.es/talleres/carrocerias-beniparrell-s-l-beniparrell-6809ede1","https://www.tallermap.es/talleres/carter-cash-alicante-alicante-91e6e6ea","https://www.tallermap.es/talleres/casanova-motors-guadassuar-c9598ffc","https://www.tallermap.es/talleres/castrol-service-taller-automecanica-cap-blanc-altea-e5a30b57","https://www.tallermap.es/talleres/cele-projet-novelda-1ad323ec","https://www.tallermap.es/talleres/citroen-calpe-motor-ifach-calp-10d9f406","https://www.tallermap.es/talleres/citroen-par-motor-benijofar-benijofar-ca124f7e","https://www.tallermap.es/talleres/confortauto-neumaticos-sebastian-novelda-dd316675","https://www.tallermap.es/talleres/crispem-alginet-f9560a41","https://www.tallermap.es/talleres/cristalbox-almazora-almassora-15aa40d0","https://www.tallermap.es/talleres/custom-painting-s-l-benaguasil-0c403e54","https://www.tallermap.es/talleres/dcal-projects-alicante-26f7a677","https://www.tallermap.es/talleres/dnotrade-work-group-s-l-carcaixent-97a37c96","https://www.tallermap.es/talleres/dsp-varilleros-alginet-9a3ff233","https://www.tallermap.es/talleres/eagle-motors-l-olleria-l-olleria-e5c02cc7","https://www.tallermap.es/talleres/el-carmen-cox-7062800a","https://www.tallermap.es/talleres/electromecanica-mateo-novelda-ac9e9a12","https://www.tallermap.es/talleres/electromecanica-solis-s-l-alzira-ca0ed6c9","https://www.tallermap.es/talleres/elenovel-novelda-8b3bdf87","https://www.tallermap.es/talleres/el-ruso-neumaticos-y-accesorios-monforte-del-cid-08376a83","https://www.tallermap.es/talleres/equipauto-la-vall-d-uixo-3786d99c","https://www.tallermap.es/talleres/estecar-taller-neumaticos-y-alineacion-cocentaina-fc95a062","https://www.tallermap.es/talleres/euroauto-monforte-s-c-monforte-del-cid-c9dae35d","https://www.tallermap.es/talleres/euromovil-cox-cox-25e172fd","https://www.tallermap.es/talleres/eurorepar-benimotors-s-l-beniganim-e73d53f3","https://www.tallermap.es/talleres/express-car-crevillent-crevillent-f852a8ae","https://www.tallermap.es/talleres/f1-automocion-la-vall-d-uixo-31a000c7","https://www.tallermap.es/talleres/feu-vert-massalfassar-massalfassar-a4d68bfd","https://www.tallermap.es/talleres/francisco-javier-terol-casanova-l-olleria-ae89bead","https://www.tallermap.es/talleres/garage-66-taller-florentino-denia-0a5b74c2","https://www.tallermap.es/talleres/garaje-europa-autia-calp-bd65600f","https://www.tallermap.es/talleres/giner-automocion-l-olleria-c6654224","https://www.tallermap.es/talleres/ginestar-denia-denia-e4aff007","https://www.tallermap.es/talleres/glassdrive-vall-de-uxo-la-vall-d-uixo-3f35c095","https://www.tallermap.es/talleres/glass-talleres-parabrisas-novelda-novelda-0418aa57","https://www.tallermap.es/talleres/gonzalo-juan-masia-alginet-2a11e931","https://www.tallermap.es/talleres/grupo-asistencia-san-cristobal-monforte-del-cid-0a251e0b","https://www.tallermap.es/talleres/hermanos-belmonte-s-l-cox-6374f871","https://www.tallermap.es/talleres/hermanos-gomez-mondria-s-l-l-olleria-a99e4584","https://www.tallermap.es/talleres/hermanos-perea-c-b-hondon-de-las-nieves-2ec30b13","https://www.tallermap.es/talleres/hervas-automocion-catarroja-b6f5c9a5","https://www.tallermap.es/talleres/hijos-de-brun-s-l-la-vall-d-uixo-cdbe6414","https://www.tallermap.es/talleres/hm-motorsport-albatera-albatera-526a0a4b","https://www.tallermap.es/talleres/inyecmoble-hondon-de-las-nieves-4127f5b6","https://www.tallermap.es/talleres/jamie-s-garage-taller-calp-e418d3bf","https://www.tallermap.es/talleres/jj-dbs-car-audio-multimedia-benidorm-be42830c","https://www.tallermap.es/talleres/jomafer-taller-movil-s-l-monforte-del-cid-c77305fd","https://www.tallermap.es/talleres/jorge-lagares-morillo-burjassot-86e4184e","https://www.tallermap.es/talleres/jose-luis-carrasco-salas-monforte-del-cid-5b41b23c","https://www.tallermap.es/talleres/jose-manuel-climent-electromecanica-cocentaina-e52f06e8","https://www.tallermap.es/talleres/josep-barbera-taller-llavaner-alginet-f3b3bfb8","https://www.tallermap.es/talleres/jose-vicente-ribes-barbera-castello-de-rugat-99400add","https://www.tallermap.es/talleres/j-p-motors-c-b-benaguasil-adb37197","https://www.tallermap.es/talleres/j-trivino-burjassot-4c4d22c2","https://www.tallermap.es/talleres/juan-francisco-avellaneda-palau-alginet-5e4b2841","https://www.tallermap.es/talleres/juan-garcia-legaz-novelda-93f906bf","https://www.tallermap.es/talleres/la-cosa-calp-e03439ec","https://www.tallermap.es/talleres/levante-trucks-monforte-monforte-del-cid-f690217e","https://www.tallermap.es/talleres/manuel-debon-e-hijos-s-l-la-vall-d-uixo-693f823a","https://www.tallermap.es/talleres/mari-santonja-mecanica-del-automovil-alcoi-5fd87961","https://www.tallermap.es/talleres/martinez-anon-s-l-alginet-79f8fbfe","https://www.tallermap.es/talleres/mecanica-joans-calp-0a49de64","https://www.tallermap.es/talleres/mecasonik-taller-novelda-10e13f9a","https://www.tallermap.es/talleres/megachapa-monforte-del-cid-96bf0157","https://www.tallermap.es/talleres/mega-neumaticos-catarroja-7eb3e439","https://www.tallermap.es/talleres/miguel-angel-morant-marimon-canet-d-en-berenguer-76c9b2af","https://www.tallermap.es/talleres/motorbox-calp-2a0088e5","https://www.tallermap.es/talleres/movil-amoros-renault-novelda-b5cb4f5a","https://www.tallermap.es/talleres/neumaticos-asensio-catarroja-8afa8613","https://www.tallermap.es/talleres/neumaticos-bartolo-alicante-2e61a0dd","https://www.tallermap.es/talleres/neumaticos-benicarlo-benicarlo-015995b9","https://www.tallermap.es/talleres/neumaticos-byb-beniparrell-ecd0fd3e","https://www.tallermap.es/talleres/neumaticos-chulia-la-vall-d-uixo-16a223d3","https://www.tallermap.es/talleres/neumaticos-cox-s-l-cox-e6466ed6","https://www.tallermap.es/talleres/neumaticos-diago-segarra-s-l-driver-center-soneja-48dc88b8","https://www.tallermap.es/talleres/neumaticos-gema-llama-la-vall-d-uixo-1200a948","https://www.tallermap.es/talleres/neumaticos-hermanos-arroyo-s-l-onil-91fe7397","https://www.tallermap.es/talleres/neumaticos-levante-beniparrell-d7951eb8","https://www.tallermap.es/talleres/neumaticos-sanchez-la-vall-d-uixo-ea8d1326","https://www.tallermap.es/talleres/neumaticos-sebastian-novelda-6446e187","https://www.tallermap.es/talleres/neumaticos-silvestre-hermanos-moncofa-b0e3c96c","https://www.tallermap.es/talleres/nival-auto-talleres-l-olleria-f877d0d5","https://www.tallermap.es/talleres/noespal-s-l-alaquas-38656e22","https://www.tallermap.es/talleres/novamoto-c3p-la-vall-d-uixo-687a2515","https://www.tallermap.es/talleres/nove-hub-alicante-9d696dc5","https://www.tallermap.es/talleres/nuevo-auto-alcoy-s-l-alcoi-f12f1aff","https://www.tallermap.es/talleres/pinauto-marina-denia-4bfc73cf","https://www.tallermap.es/talleres/planchista-el-guerra-s-l-burjassot-c338b5b6","https://www.tallermap.es/talleres/planxa-i-pintura-david-lopez-s-l-guadassuar-4b04f514","https://www.tallermap.es/talleres/pro-lux-autos-altea-bb1c95bf","https://www.tallermap.es/talleres/radiadores-la-vega-alicante-aa212c3f","https://www.tallermap.es/talleres/rafael-pulgarin-moruno-burjassot-6631941f","https://www.tallermap.es/talleres/ramon-martinez-faura-alginet-6601d343","https://www.tallermap.es/talleres/rapid-car-platinium-la-vall-d-uixo-a1ef5126","https://www.tallermap.es/talleres/rcl-repro-centro-levante-aspe-612f406c","https://www.tallermap.es/talleres/remolques-silvestre-la-vall-d-uixo-683aeb81","https://www.tallermap.es/talleres/reparaciones-de-automoviles-toni-c-b-albal-e5c86b91","https://www.tallermap.es/talleres/reparaciones-estilo-camper-la-vall-d-uixo-b3c5abcd","https://www.tallermap.es/talleres/repuestos-feimon-s-l-la-vall-d-uixo-797966c7","https://www.tallermap.es/talleres/restacar-guadassuar-9b539237","https://www.tallermap.es/talleres/rodrimotor-chilches-xilxes-b179a251","https://www.tallermap.es/talleres/salva-denia-denia-bba79160","https://www.tallermap.es/talleres/sarpa-automocion-alaquas-04f98ef3","https://www.tallermap.es/talleres/sc-truck-s-l-benifaio-0e85c068","https://www.tallermap.es/talleres/sermop-monforte-del-cid-29777515","https://www.tallermap.es/talleres/servicio-nissan-calp-calp-e2478cf0","https://www.tallermap.es/talleres/servidauto-altea-altea-e549e01c","https://www.tallermap.es/talleres/servimotors-onil-onil-ae34232a","https://www.tallermap.es/talleres/silver-auto-pego-d1a0f870","https://www.tallermap.es/talleres/sola-quesada-a-hondon-de-los-frailes-df5feb0d","https://www.tallermap.es/talleres/solucionescabrio-alginet-16fda0e4","https://www.tallermap.es/talleres/taller-a-j-els-vidals-la-font-de-la-figuera-31b5a80d","https://www.tallermap.es/talleres/taller-alicante-novelda-46f62162","https://www.tallermap.es/talleres/taller-altavi-calp-275b58d8","https://www.tallermap.es/talleres/taller-antonio-mira-novelda-e47e4dcf","https://www.tallermap.es/talleres/taller-auto-femenia-els-poblets-5eb27894","https://www.tallermap.es/talleres/taller-automocion-alonso-gimenez-la-vall-d-uixo-26cc6298","https://www.tallermap.es/talleres/taller-chapa-y-pintura-hispania-beniparrell-9569ca60","https://www.tallermap.es/talleres/taller-conforauto-benidorm-a668e4e3","https://www.tallermap.es/talleres/taller-de-rodes-catarroja-cfd7579b","https://www.tallermap.es/talleres/taller-de-xavi-alginet-d7fce938","https://www.tallermap.es/talleres/talleres-agudo-calp-calp-5410346e","https://www.tallermap.es/talleres/talleres-albaladejo-ferrandez-almoradi-2e9a17e8","https://www.tallermap.es/talleres/talleres-alvarado-santiago-c-b-onil-22758e68","https://www.tallermap.es/talleres/talleres-arcos-martinez-s-l-alginet-b750d65a","https://www.tallermap.es/talleres/talleres-astur-abdon-salvador-e-hijos-alicante-274a0679","https://www.tallermap.es/talleres/talleres-autocalp-s-l-calp-0dc95ee7","https://www.tallermap.es/talleres/talleres-autonovel-peugeot-talbot-novelda-795cdf6d","https://www.tallermap.es/talleres/talleres-autos-hibridos-y-electricos-leo-novelda-ed88f735","https://www.tallermap.es/talleres/talleres-avenida-pego-8315a224","https://www.tallermap.es/talleres/talleres-benaisa-benissano-2f8650d5","https://www.tallermap.es/talleres/talleres-borras-oviedo-s-l-l-olleria-be94467b","https://www.tallermap.es/talleres/talleres-buitron-benissano-755eff2d","https://www.tallermap.es/talleres/talleres-diaz-motor-hondon-de-las-nieves-414c814d","https://www.tallermap.es/talleres/talleres-dinelsa-novelda-eefb5d4e","https://www.tallermap.es/talleres/talleres-els-poalets-la-vall-d-uixo-8f0333f1","https://www.tallermap.es/talleres/talleres-espla-novelda-45b9284f","https://www.tallermap.es/talleres/talleres-esteve-s-l-alginet-c4891115","https://www.tallermap.es/talleres/talleres-garpa-l-olleria-s-l-l-olleria-ea7ebd67","https://www.tallermap.es/talleres/talleres-ginestar-s-l-alzira-alzira-98a4c832","https://www.tallermap.es/talleres/talleres-gruas-a-verdu-monforte-del-cid-c667969d","https://www.tallermap.es/talleres/talleres-g-y-g-cornel-calin-moldovan-calp-159af785","https://www.tallermap.es/talleres/talleres-hector-novelda-177ec083","https://www.tallermap.es/talleres/talleres-hercules-alicante-7a2038f6","https://www.tallermap.es/talleres/talleres-ibanez-novelda-5ae3e8e7","https://www.tallermap.es/talleres/talleres-ibanez-novelda-novelda-efbe8e5e","https://www.tallermap.es/talleres/talleres-juan-lahuerta-onil-567736ed","https://www.tallermap.es/talleres/talleres-julia-novelda-2bd96f96","https://www.tallermap.es/talleres/talleres-lm-de-la-rosa-s-l-la-vall-d-uixo-fca7ba7a","https://www.tallermap.es/talleres/talleres-loybe-s-l-aspe-38ae0a0d","https://www.tallermap.es/talleres/talleres-mafer-castello-de-la-plana-5abb013c","https://www.tallermap.es/talleres/talleres-martinez-monforte-monforte-del-cid-242fcbaa","https://www.tallermap.es/talleres/talleres-mecanicos-algemesi-s-l-algemesi-4ff90d17","https://www.tallermap.es/talleres/talleres-mestre-monforte-del-cid-9edb0b2c","https://www.tallermap.es/talleres/talleres-milan-onil-onil-cd678c10","https://www.tallermap.es/talleres/talleres-novelda-motor-novelda-b803f626","https://www.tallermap.es/talleres/talleres-novelda-novelda-837b1c30","https://www.tallermap.es/talleres/talleres-omar-s-l-alaquas-942d1f6b","https://www.tallermap.es/talleres/talleres-pardo-alginet-5a037b8c","https://www.tallermap.es/talleres/talleres-pizarro-novelda-eb80751c","https://www.tallermap.es/talleres/talleres-rafa-molina-la-vall-d-uixo-387ab3e4","https://www.tallermap.es/talleres/talleres-record-movil-moncofa-483240c6","https://www.tallermap.es/talleres/talleres-reig-pego-dc0db70b","https://www.tallermap.es/talleres/talleres-reparauto-cevasa-s-l-xilxes-cea94ad5","https://www.tallermap.es/talleres/talleres-ribelles-algemesi-9bc9ae75","https://www.tallermap.es/talleres/talleres-rubio-onil-onil-f40faeda","https://www.tallermap.es/talleres/talleres-rubio-y-gomez-s-l-aldaia-7b69cd2a","https://www.tallermap.es/talleres/talleres-simar-monforte-del-cid-6bac7841","https://www.tallermap.es/talleres/talleres-sirvent-c-b-monforte-del-cid-d0de3651","https://www.tallermap.es/talleres/talleres-tecni-mark-s-l-beniparrell-0a28d8fe","https://www.tallermap.es/talleres/talleres-tortosa-soriano-s-l-l-olleria-cf51a63d","https://www.tallermap.es/talleres/talleres-trullas-s-l-alginet-ca3f6978","https://www.tallermap.es/talleres/talleres-viesta-s-l-alginet-8b485c83","https://www.tallermap.es/talleres/taller-francisco-martinez-onil-8137919b","https://www.tallermap.es/talleres/taller-gas-do-s-l-pego-d0399167","https://www.tallermap.es/talleres/taller-j-benito-alberola-monforte-del-cid-599ce693","https://www.tallermap.es/talleres/taller-l-aqueducte-la-vall-d-uixo-cd5b2aca","https://www.tallermap.es/talleres/taller-mateu-guadassuar-eae1a955","https://www.tallermap.es/talleres/taller-mecanico-isan-novelda-b74479bc","https://www.tallermap.es/talleres/taller-mecanico-masia-casinos-moncofa-d62d5271","https://www.tallermap.es/talleres/taller-mondauto-moncofa-b50d2080","https://www.tallermap.es/talleres/taller-paco-lorja-alzira-427da71f","https://www.tallermap.es/talleres/taller-romeu-cocentaina-11830a89","https://www.tallermap.es/talleres/taller-serra-pego-35b09bb4","https://www.tallermap.es/talleres/tallers-ibiza-ramirez-pego-b2036e77","https://www.tallermap.es/talleres/taller-silver-car-pego-b084d4ee","https://www.tallermap.es/talleres/taller-sorribes-la-vall-d-uixo-f17403e0","https://www.tallermap.es/talleres/tallers-peris-i-serra-pego-0f895835","https://www.tallermap.es/talleres/tallers-pinorro-s-l-u-guadassuar-5bb26ad2","https://www.tallermap.es/talleres/taller-y-s-o-calpemovil-calpe-1d11c6d7","https://www.tallermap.es/talleres/talleuropa-s-l-cullera-a1d7d95e","https://www.tallermap.es/talleres/tandriw-car-moncofa-db5a1940","https://www.tallermap.es/talleres/tecnoauto-c-b-castello-de-rugat-bfabfb59","https://www.tallermap.es/talleres/toretto-garage-alaquas-7dccea18","https://www.tallermap.es/talleres/tormo-beniganim-2d96b3c9","https://www.tallermap.es/talleres/toyota-benidorm-medimotors-premium-benidorm-a22b5b2e","https://www.tallermap.es/talleres/trs-neumaticos-y-accesorios-novelda-a00d9323","https://www.tallermap.es/talleres/truckhouse-novelda-7a8e1012","https://www.tallermap.es/talleres/turbo-gaspar-taller-la-vall-d-uixo-3eebd643","https://www.tallermap.es/talleres/turboxsafor-almoines-6018c165","https://www.tallermap.es/talleres/uxo-motor-la-vall-d-uixo-cdbafc9d","https://www.tallermap.es/talleres/vallor-equipamientos-alicante-a07f8a63","https://www.tallermap.es/talleres/vega-trucks-beniparrell-0f37d1b1","https://www.tallermap.es/talleres/victor-taller-mecanic-l-olleria-fa9f4d18","https://www.tallermap.es/talleres/xijo-sl-betera-327a96ab","https://www.tallermap.es/talleres/xuso-automoviles-novelda-bf98e1a6"],"meta-description-too-long":["https://www.tallermap.es/recambios-oficiales.html","https://www.tallermap.es/talleres/adaptaciones-castellon-castello-de-la-plana-07a72c70","https://www.tallermap.es/talleres/a-donato-lahiguera-requena-a78b6454","https://www.tallermap.es/talleres/adrian-valls-ruiz-moncofa-b4690231","https://www.tallermap.es/talleres/agromotor-benicarlo-benicarlo-443cd55c","https://www.tallermap.es/talleres/agustin-serrano-monsonis-s-l-vinaros-06ed7096","https://www.tallermap.es/talleres/alcar-paterna-3777221a","https://www.tallermap.es/talleres/alcomocion-taller-mecanico-elche-ec449fb1","https://www.tallermap.es/talleres/algeauto-algemesi-8fa28534","https://www.tallermap.es/talleres/alzira-import-alzira-d8145477","https://www.tallermap.es/talleres/amc-mecanica-castellon-castello-de-la-plana-4b3741ef","https://www.tallermap.es/talleres/autama-serveis-d-automocio-i-reparacions-ama-alicante-b900b7af","https://www.tallermap.es/talleres/auto-almela-pego-40c8c03a","https://www.tallermap.es/talleres/autobelmon-valencia-a2fd51ef","https://www.tallermap.es/talleres/auto-betxi-s-l-betxi-46e49d41","https://www.tallermap.es/talleres/auto-bot-elda-15767110","https://www.tallermap.es/talleres/autobren-xeraco-000df8e2","https://www.tallermap.es/talleres/auto-chapa-castellon-castello-de-la-plana-05d1c672","https://www.tallermap.es/talleres/auto-clariano-ontinyent-6aacd6c6","https://www.tallermap.es/talleres/auto-fayos-xativa-xativa-aa950fbb","https://www.tallermap.es/talleres/autolopa-s-l-sedavi-7d8e30ae","https://www.tallermap.es/talleres/automecanica-j-a-rodrigo-la-salzadella-9497cd61","https://www.tallermap.es/talleres/automecanica-luibal-s-l-sueca-77338de1","https://www.tallermap.es/talleres/automocio-mobil-vall-s-l-tavernes-de-la-valldigna-a34291c1","https://www.tallermap.es/talleres/automocion-hermanos-suarez-requena-requena-a5721e1a","https://www.tallermap.es/talleres/automocion-utiel-s-l-utiel-45ada907","https://www.tallermap.es/talleres/automoviles-carmelo-ontinyent-5dfc3100","https://www.tallermap.es/talleres/automoviles-crespo-ford-elche-elche-f23bab32","https://www.tallermap.es/talleres/automoviles-la-vall-ford-ontinyent-ontinyent-884e7f11","https://www.tallermap.es/talleres/automoviles-nemesio-valencia-4c27d7cb","https://www.tallermap.es/talleres/automoviles-sagunto-s-a-canet-d-en-berenguer-86cecac2","https://www.tallermap.es/talleres/auto-perucho-s-l-canals-4dea4de2","https://www.tallermap.es/talleres/autopista-sur-s-l-kia-alginet-1b572508","https://www.tallermap.es/talleres/auto-reparaciones-benifaio-benifaio-6f70ede2","https://www.tallermap.es/talleres/autoreparaciones-denis-chapa-y-pintura-granja-de-rocamora-54d9ff6c","https://www.tallermap.es/talleres/auto-reparacion-gandia-s-l-gandia-d0ab6b17","https://www.tallermap.es/talleres/autos-escandinavia-altea-28118fe3","https://www.tallermap.es/talleres/auto-styl-ontinyent-s-l-ontinyent-b0299ccd","https://www.tallermap.es/talleres/auto-sweden-gandia-gandia-3eaa8af0","https://www.tallermap.es/talleres/autos-xalo-s-l-xalo-6be36f85","https://www.tallermap.es/talleres/auto-taller-almassora-almassora-ca6eec1a","https://www.tallermap.es/talleres/auto-tallers-climent-s-l-rotgla-i-corbera-1abcdedb","https://www.tallermap.es/talleres/auto-team-r-n-s-l-valencia-f0b90fae","https://www.tallermap.es/talleres/belda-automoviles-quart-de-poblet-e970e825","https://www.tallermap.es/talleres/bmw-benigar-benidorm-finestrat-finestrat-f3e5905a","https://www.tallermap.es/talleres/bmw-bertolin-carroceria-y-pintura-massalfassar-c630ad73","https://www.tallermap.es/talleres/bosch-car-service-automocion-autal-acn-alzira-f3ff959c","https://www.tallermap.es/talleres/bosch-car-service-electro-diesel-fisant-vinaros-30727505","https://www.tallermap.es/talleres/bosch-car-service-servi-diesel-navarro-picanya-b7945e91","https://www.tallermap.es/talleres/bosch-car-service-taller-lino-cuadros-almassera-dad1cc59","https://www.tallermap.es/talleres/carlaso-motor-benidorm-e3439a6d","https://www.tallermap.es/talleres/carrocerias-arenal-s-l-castello-de-la-plana-25d92b91","https://www.tallermap.es/talleres/carrosseries-ontinyent-s-l-ontinyent-fa4e983d","https://www.tallermap.es/talleres/carslook-automocion-elche-b59d420e","https://www.tallermap.es/talleres/car-trucks-massanassa-350b87bc","https://www.tallermap.es/talleres/carvajal-automocion-s-l-u-alberic-74803daf","https://www.tallermap.es/talleres/centertorrent-volkswagen-torrent-bc0a8e95","https://www.tallermap.es/talleres/centroauto-alcoy-alcoy-d8b49273","https://www.tallermap.es/talleres/centro-porsche-valencia-quart-de-poblet-702b652a","https://www.tallermap.es/talleres/cerda-motors-concesionario-castalla-aa9291f7","https://www.tallermap.es/talleres/citroen-benissa-benissa-a3d5b8e4","https://www.tallermap.es/talleres/citroen-ontinyent-motor-ontinyent-465f2cf9","https://www.tallermap.es/talleres/concesionario-quadis-marza-audi-castello-de-la-plana-c825fa1f","https://www.tallermap.es/talleres/concesionario-skoda-marza-import-castello-de-la-plana-3bf56837","https://www.tallermap.es/talleres/confortauto-doctor-jimenez-diaz-alicante-9e7a6f8b","https://www.tallermap.es/talleres/consorcio-de-mecanicos-sagunto-s-l-puerto-de-sagunto-2318d215","https://www.tallermap.es/talleres/dany-talleres-2010-s-l-almassora-a3c09465","https://www.tallermap.es/talleres/df-varilleros-castello-de-la-plana-4c73daf7","https://www.tallermap.es/talleres/dmotor-torrent-8ab2b0c6","https://www.tallermap.es/talleres/electromecanica-autofenix-benidorm-2fa84793","https://www.tallermap.es/talleres/eurodenia-volkswagen-y-koda-denia-50828d30","https://www.tallermap.es/talleres/euromaster-castellon-ciudad-del-transporte-castello-de-la-plana-bd9910eb","https://www.tallermap.es/talleres/euromaster-castellon-ronda-sur-castello-de-la-plana-a28c2c69","https://www.tallermap.es/talleres/euromaster-riba-roja-riba-roja-de-turia-bd96d77c","https://www.tallermap.es/talleres/eurorepar-requena-automotive-requena-3cb1152f","https://www.tallermap.es/talleres/eurorepar-talleres-hertoar-s-l-benetusser-e51fb727","https://www.tallermap.es/talleres/federico-ibanez-ibanez-s-l-castello-de-la-plana-17a73308","https://www.tallermap.es/talleres/federico-montins-pons-llucena-lucena-del-cid-5ac70971","https://www.tallermap.es/talleres/fiat-autodem-s-a-lliria-17880542","https://www.tallermap.es/talleres/fustauto-s-l-culla-c74f9308","https://www.tallermap.es/talleres/gp-automocion-xativa-xativa-b2a3f23b","https://www.tallermap.es/talleres/hyundai-koryo-car-alzira-marcos-automocion-alzira-242849d5","https://www.tallermap.es/talleres/jaguar-britanica-de-automoviles-castello-de-la-plana-3fa13118","https://www.tallermap.es/talleres/jf-motors-onda-onda-1e98d236","https://www.tallermap.es/talleres/jose-alpuente-soriano-pucol-d21c21f0","https://www.tallermap.es/talleres/jose-esquer-cases-alicante-7346db8c","https://www.tallermap.es/talleres/jra-valencia-0e034f7f","https://www.tallermap.es/talleres/kia-automocion-cano-castellon-castello-de-la-plana-6733fd9f","https://www.tallermap.es/talleres/kia-automocion-cano-vinaros-vinaros-0009ba89","https://www.tallermap.es/talleres/kia-cocentaina-marcos-automocion-cocentaina-121d8c72","https://www.tallermap.es/talleres/l-alcudia-motors-s-l-l-alcudia-8fb34b28","https://www.tallermap.es/talleres/la-talladora-mecanica-alicante-071795c1","https://www.tallermap.es/talleres/levante-motor-sagunto-sagunt-30b54a8c","https://www.tallermap.es/talleres/lexus-castellon-castello-de-la-plana-67ed6908","https://www.tallermap.es/talleres/lliriaben-s-l-lliria-9985771f","https://www.tallermap.es/talleres/man-truck-bus-service-jordi-motors-tavernes-de-la-valldigna-9f8e1e48","https://www.tallermap.es/talleres/martinez-rayos-antonio-alicante-5c6282af","https://www.tallermap.es/talleres/m-automocion-mazda-castellon-castello-de-la-plana-eff0502d","https://www.tallermap.es/talleres/mazda-taller-valencia-valencia-f633bf1f","https://www.tallermap.es/talleres/mecanxpert-massanassa-5a98bf1b","https://www.tallermap.es/talleres/medimotors-premium-denia-denia-ad29e910","https://www.tallermap.es/talleres/mercedes-benz-valencia-massanassa-massanassa-02bc984e","https://www.tallermap.es/talleres/mil-automoviles-ligier-benetusser-63c7fdd5","https://www.tallermap.es/talleres/mobikorea-quadis-hyundai-castellon-castello-de-la-plana-8227083e","https://www.tallermap.es/talleres/modesto-ballester-s-l-alzira-e240a00d","https://www.tallermap.es/talleres/motorlambda-alcoi-dd372f44","https://www.tallermap.es/talleres/motor-pacifico-gandia-gandia-914d63bb","https://www.tallermap.es/talleres/motortown-elche-elche-d6d6d9f5","https://www.tallermap.es/talleres/motorwerke-s-l-castello-de-la-plana-e4fdcb4b","https://www.tallermap.es/talleres/movilsa-sant-joan-d-alacant-5c916e72","https://www.tallermap.es/talleres/neumajet-jyd-motor-2-castello-de-la-plana-ba998c70","https://www.tallermap.es/talleres/neumaticos-diago-segarra-s-l-driver-center-soneja-48dc88b8","https://www.tallermap.es/talleres/neumaticos-gema-llama-la-vall-d-uixo-1200a948","https://www.tallermap.es/talleres/nissan-almenar-castellon-castello-de-la-plana-9a3de5b0","https://www.tallermap.es/talleres/nissan-elda-marcos-automocion-elda-1058eceb","https://www.tallermap.es/talleres/nissan-valencia-almenar-valencia-4a64008c","https://www.tallermap.es/talleres/norauto-valencia-sedavi-sedavi-c3a7882d","https://www.tallermap.es/talleres/opel-marcos-automocion-elche-elche-d9c33b42","https://www.tallermap.es/talleres/paddock-garage-oropesa-orpesa-oropesa-del-mar-6766abb1","https://www.tallermap.es/talleres/plancha-y-pintura-bon-car-s-l-bonrepos-i-mirambell-b7eea92a","https://www.tallermap.es/talleres/polar-cube-carlet-carlet-e633cef6","https://www.tallermap.es/talleres/quadis-leonauto-peugeot-castellon-castello-de-la-plana-6318b58a","https://www.tallermap.es/talleres/quadis-marza-volkswagen-castellon-castello-de-la-plana-b6da7b80","https://www.tallermap.es/talleres/radiadores-hermanos-morant-xativa-851a45c5","https://www.tallermap.es/talleres/renault-talleres-quart-s-l-quart-de-poblet-5949ad36","https://www.tallermap.es/talleres/scavalencia-gandia-gandia-5f424a3f","https://www.tallermap.es/talleres/seare-requena-44faf618","https://www.tallermap.es/talleres/serramovil-torrevieja-volkswagen-torrevieja-e99e2f2f","https://www.tallermap.es/talleres/serrauto-elche-elche-13787e19","https://www.tallermap.es/talleres/servicio-nissan-calp-calp-e2478cf0","https://www.tallermap.es/talleres/skei-automoviles-elche-caee41c3","https://www.tallermap.es/talleres/smartech-alicante-sant-vicent-del-raspeig-48069c84","https://www.tallermap.es/talleres/soloembrague-com-catarroja-17be0fd6","https://www.tallermap.es/talleres/taller-de-chapa-y-pintura-el-frances-simat-de-la-valldigna-ca9bf95c","https://www.tallermap.es/talleres/talleres-600-s-l-ciudad-quesada-00a2cff0","https://www.tallermap.es/talleres/talleres-agullo-s-l-burjassot-86d2b9c9","https://www.tallermap.es/talleres/talleres-ailu-montcada-moncada-3ff5bdd9","https://www.tallermap.es/talleres/talleres-aldebaran-alicante-e365dfe9","https://www.tallermap.es/talleres/talleres-andres-perez-manises-43cbe670","https://www.tallermap.es/talleres/talleres-avenida-e-hijos-s-l-betxi-ba7b377f","https://www.tallermap.es/talleres/talleres-cano-vila-real-d1fb37a2","https://www.tallermap.es/talleres/talleres-carbonell-porter-s-l-alboraya-52676c03","https://www.tallermap.es/talleres/talleres-castellon-coches-y-motos-castello-de-la-plana-6ba49d22","https://www.tallermap.es/talleres/talleres-cimotor-crevillent-f8b30b90","https://www.tallermap.es/talleres/talleres-dinelsa-novelda-eefb5d4e","https://www.tallermap.es/talleres/talleres-ginestar-s-l-alzira-alzira-98a4c832","https://www.tallermap.es/talleres/talleres-ginestar-s-l-xativa-781bbcea","https://www.tallermap.es/talleres/talleres-gorreta-s-l-sax-acd3321f","https://www.tallermap.es/talleres/talleres-guillem-s-l-sagunt-237df77f","https://www.tallermap.es/talleres/talleres-hermanos-km-castello-de-la-plana-c3132e20","https://www.tallermap.es/talleres/talleres-jose-puig-albocasser-1b377b2c","https://www.tallermap.es/talleres/talleres-joyfer-ontinyent-ontinyent-71fbdffb","https://www.tallermap.es/talleres/talleres-jurocars-betera-b06d553c","https://www.tallermap.es/talleres/talleres-just-valencia-02a5fc3b","https://www.tallermap.es/talleres/talleres-la-baronia-ontinyent-d8c88fed","https://www.tallermap.es/talleres/talleres-mafer-castello-de-la-plana-5abb013c","https://www.tallermap.es/talleres/talleres-martinez-xabia-xabia-6fe5bc99","https://www.tallermap.es/talleres/talleres-mector-ontinyent-45cfbdc7","https://www.tallermap.es/talleres/talleres-micalluch-s-l-xirivella-c9eebaf2","https://www.tallermap.es/talleres/talleres-monaco-castello-de-la-plana-c0b90b35","https://www.tallermap.es/talleres/talleres-nadal-xativa-xativa-ae2311bc","https://www.tallermap.es/talleres/talleres-nebot-cabanes-a785f920","https://www.tallermap.es/talleres/talleres-raju-valencia-8213785e","https://www.tallermap.es/talleres/talleres-saleo-krane-s-l-san-isidro-6c0ced80","https://www.tallermap.es/talleres/talleres-salvador-sagunt-583a822d","https://www.tallermap.es/talleres/talleres-sese-lliria-a81e117b","https://www.tallermap.es/talleres/talleres-solmar-hermanos-soliva-castello-de-la-plana-049d2881","https://www.tallermap.es/talleres/talleres-t-pedron-requena-1fccde34","https://www.tallermap.es/talleres/talleres-tuauto-s-l-quart-de-poblet-0ba854e1","https://www.tallermap.es/talleres/talleres-zara-valencia-de5042d1","https://www.tallermap.es/talleres/taller-jesus-felguera-meliana-47a95ca8","https://www.tallermap.es/talleres/taller-miquel-benifaio-cb8ad7b8","https://www.tallermap.es/talleres/taller-murcia-especialistas-en-limpieza-de-filtros-de-particulas-orihuela-1fc8fa44","https://www.tallermap.es/talleres/taller-oficial-kgm-aquamotor-valencia-e55c856d","https://www.tallermap.es/talleres/taller-oficial-maxus-savher-quart-de-poblet-09470a8d","https://www.tallermap.es/talleres/taller-oficial-toyota-alzira-alzira-523bd6b6","https://www.tallermap.es/talleres/taller-oficial-toyota-pista-de-silla-valencia-db2cbeed","https://www.tallermap.es/talleres/taller-penarrubia-valencia-6b2ae5d9","https://www.tallermap.es/talleres/taller-reparacion-automoviles-bersan-gandia-195b323e","https://www.tallermap.es/talleres/tallers-auta-tavernes-de-la-valldigna-36549bd9","https://www.tallermap.es/talleres/tallers-midauto-ontinyent-6ea417b7","https://www.tallermap.es/talleres/taller-vifran-car-repair-valencia-a4434508","https://www.tallermap.es/talleres/taller-y-s-o-calpemovil-calpe-1d11c6d7","https://www.tallermap.es/talleres/tecnics-mecanics-mogauto-s-l-ontinyent-b7989cd9","https://www.tallermap.es/talleres/tecnomotor-oropesa-s-l-orpesa-oropesa-del-mar-ffe95b7d","https://www.tallermap.es/talleres/the-zone-car-s-l-denia-8c5ef176","https://www.tallermap.es/talleres/todo-servicios-manolo-ruiz-e-hijos-s-l-u-los-montesinos-04b9fb7e","https://www.tallermap.es/talleres/toptruck-talleres-la-pista-massanassa-00462da7","https://www.tallermap.es/talleres/toyota-benidorm-medimotors-premium-benidorm-a22b5b2e","https://www.tallermap.es/talleres/turia-auto-garage-pucol-c97bef26","https://www.tallermap.es/talleres/ulsan-motor-gandia-gandia-025a73bd","https://www.tallermap.es/talleres/valcon-carroceria-s-l-alicante-75ff5d37","https://www.tallermap.es/talleres/valdimotor-mercedes-benz-sagunto-sagunt-30545fd2","https://www.tallermap.es/talleres/vazauto-eliana-l-eliana-76888f4c","https://www.tallermap.es/talleres/vedat-mediterraneo-ford-castellon-castello-de-la-plana-cd57438c","https://www.tallermap.es/talleres/vera-mecanica-car-audio-sagunt-6285463a","https://www.tallermap.es/talleres/vicente-ferrairo-s-l-el-real-de-gandia-c7dfa79d","https://www.tallermap.es/talleres/visauto-mercedes-benz-cocentaina-cocentaina-8bd9cf40","https://www.tallermap.es/talleres/volvo-vedat-castellon-castello-de-la-plana-0abefcf9","https://www.tallermap.es/talleres/xa-vi-alcoy-alcoy-0e2dd7f6"],"meta-description-too-short":["https://www.tallermap.es/pages/accesibilidad.html","https://www.tallermap.es/pages/aviso-legal.html","https://www.tallermap.es/pages/condiciones-fotografias.html","https://www.tallermap.es/solicitar-pieza.html?desguace=angel-manuel-penalva-mora-monforte-del-cid","https://www.tallermap.es/solicitar-pieza.html?desguace=aprovechamientos-y-reciclajes-del-automovil-almoradi","https://www.tallermap.es/solicitar-pieza.html?desguace=autocat-monovar-s-l-monovar","https://www.tallermap.es/solicitar-pieza.html?desguace=autodes-burriana-borriana","https://www.tallermap.es/solicitar-pieza.html?desguace=autodesguace-luque-s-l-alicante","https://www.tallermap.es/solicitar-pieza.html?desguace=autodesguace-otoniel-alicante","https://www.tallermap.es/solicitar-pieza.html?desguace=autodesguace-pedro-s-l-alcasser","https://www.tallermap.es/solicitar-pieza.html?desguace=autodesguaces-alicante-sl-alicante","https://www.tallermap.es/solicitar-pieza.html?desguace=autodesguaces-gomez-s-l-catral","https://www.tallermap.es/solicitar-pieza.html?desguace=autodesguace-tres-hermanas-s-l-aspe","https://www.tallermap.es/solicitar-pieza.html?desguace=autodesguace-valencia-s-l-valencia","https://www.tallermap.es/solicitar-pieza.html?desguace=autoreciclajes-jf-sl-el-campello","https://www.tallermap.es/solicitar-pieza.html?desguace=bakkar-motors-sl-alcasser","https://www.tallermap.es/solicitar-pieza.html?desguace=cap-amunt-desguaces-s-l-almoradi","https://www.tallermap.es/solicitar-pieza.html?desguace=centro-descontaminacion-sueca-s-l-sueca","https://www.tallermap.es/solicitar-pieza.html?desguace=delfincar-villena","https://www.tallermap.es/solicitar-pieza.html?desguace=desgonztruck-s-l-industriales-l-alcudia-de-crespins","https://www.tallermap.es/solicitar-pieza.html?desguace=desguace-alegre-s-l-naquera","https://www.tallermap.es/solicitar-pieza.html?desguace=desguace-bonaire-s-l-quart-de-poblet","https://www.tallermap.es/solicitar-pieza.html?desguace=desguace-callosa-y-taller-fausto-s-l-u-callosa-d-en-sarria","https://www.tallermap.es/solicitar-pieza.html?desguace=desguace-cortes-s-l-benaguasil","https://www.tallermap.es/solicitar-pieza.html?desguace=desguace-eco-piezas-s-l-onda","https://www.tallermap.es/solicitar-pieza.html?desguace=desguace-elostion-onil","https://www.tallermap.es/solicitar-pieza.html?desguace=desguace-europa-2000-s-l-museros","https://www.tallermap.es/solicitar-pieza.html?desguace=desguace-fenollet-s-l-llocnou-d-en-fenollet","https://www.tallermap.es/solicitar-pieza.html?desguace=desguace-gandia-s-l-almoines","https://www.tallermap.es/solicitar-pieza.html?desguace=desguace-hermanos-pellicer-s-l-quartell","https://www.tallermap.es/solicitar-pieza.html?desguace=desguace-jose-gimenez-perez-chilches-xilxes","https://www.tallermap.es/solicitar-pieza.html?desguace=desguace-lorente-s-l-los-montesinos","https://www.tallermap.es/solicitar-pieza.html?desguace=desguace-malvarrosa-s-l-riba-roja-de-turia","https://www.tallermap.es/solicitar-pieza.html?desguace=desguace-mm-quart-s-l-quart-de-poblet","https://www.tallermap.es/solicitar-pieza.html?desguace=desguace-reciclauto-s-l-massamagrell","https://www.tallermap.es/solicitar-pieza.html?desguace=desguace-rufete-san-vicente-del-raspeig","https://www.tallermap.es/solicitar-pieza.html?desguace=desguace-sanchez-4x4-s-l-rojales","https://www.tallermap.es/solicitar-pieza.html?desguace=desguaces-candela-2020-sl-crevillente","https://www.tallermap.es/solicitar-pieza.html?desguace=desguaces-el-aleman-s-l-alzira","https://www.tallermap.es/solicitar-pieza.html?desguace=desguaces-hurtado-s-l-elche","https://www.tallermap.es/solicitar-pieza.html?desguace=desguaces-la-magdalena-s-l-castello","https://www.tallermap.es/solicitar-pieza.html?desguace=desguaces-masena-s-l-almussafes","https://www.tallermap.es/solicitar-pieza.html?desguace=desguaces-montserrat-s-l-montserrat","https://www.tallermap.es/solicitar-pieza.html?desguace=desguaces-mora-s-l-benejuzar","https://www.tallermap.es/solicitar-pieza.html?desguace=desguace-sotoca-santa-pola","https://www.tallermap.es/solicitar-pieza.html?desguace=desguaces-penichet-s-l-finestrat","https://www.tallermap.es/solicitar-pieza.html?desguace=desguaces-raul-sala-c-b-callosa-de-segura","https://www.tallermap.es/solicitar-pieza.html?desguace=desguaces-redovan-s-l-redovan","https://www.tallermap.es/solicitar-pieza.html?desguace=desguaces-vinaros-vinaros","https://www.tallermap.es/solicitar-pieza.html?desguace=desguasax-s-l-sax","https://www.tallermap.es/solicitar-pieza.html?desguace=despiece-safor-s-l-l-rotova","https://www.tallermap.es/solicitar-pieza.html?desguace=don-ocasion-v-o-s-l-u-massalaves","https://www.tallermap.es/solicitar-pieza.html?desguace=eco-recuperaciones-recor-s-l-san-vicente-del-raspeig","https://www.tallermap.es/solicitar-pieza.html?desguace=francisco-costa-ramis-ondara","https://www.tallermap.es/solicitar-pieza.html?desguace=gamar-gestion-de-gruas-y-cat-s-l-cullera","https://www.tallermap.es/solicitar-pieza.html?desguace=gestion-integral-de-vehiculos-cordobes-s-l-carcaixent","https://www.tallermap.es/solicitar-pieza.html?desguace=gestion-integral-de-vehiculos-cordobes-s-l-sant-joanet","https://www.tallermap.es/solicitar-pieza.html?desguace=gruas-primitivo-s-l-crevillente","https://www.tallermap.es/solicitar-pieza.html?desguace=gruas-y-desguaces-el-campeon-s-l-orihuela","https://www.tallermap.es/solicitar-pieza.html?desguace=gruas-y-desguaces-lopez-s-l-chiva","https://www.tallermap.es/solicitar-pieza.html?desguace=gruas-y-desguaces-munoz-segorbe","https://www.tallermap.es/solicitar-pieza.html?desguace=hervisa-castello","https://www.tallermap.es/solicitar-pieza.html?desguace=jaime-mackintosh-gimeno-naquera","https://www.tallermap.es/solicitar-pieza.html?desguace=jaime-mackintosh-gimeno-s-l-silla","https://www.tallermap.es/solicitar-pieza.html?desguace=jose-insa-rodriguez-orihuela","https://www.tallermap.es/solicitar-pieza.html?desguace=marbun-s-l-lliria","https://www.tallermap.es/solicitar-pieza.html?desguace=monserrate-cortes-hernandez-bigastro","https://www.tallermap.es/solicitar-pieza.html?desguace=motores-eurolara-s-l-quart-de-poblet","https://www.tallermap.es/solicitar-pieza.html?desguace=n-iii-card-s-l-vilamarxant","https://www.tallermap.es/solicitar-pieza.html?desguace=perez-y-torrado-s-l-valencia","https://www.tallermap.es/solicitar-pieza.html?desguace=recambios-nora-san-vicente-del-raspeig","https://www.tallermap.es/solicitar-pieza.html?desguace=reciclajes-ayariz-s-l-alicante","https://www.tallermap.es/solicitar-pieza.html?desguace=reciclajes-naldo-s-l-u-lliria","https://www.tallermap.es/solicitar-pieza.html?desguace=reciclatge-tarin-s-l-torrent","https://www.tallermap.es/solicitar-pieza.html?desguace=reciclyng-gandia-s-l-real-de-gandia","https://www.tallermap.es/solicitar-pieza.html?desguace=recuperaciones-y-desguaces-braceli-s-l-u-alicante","https://www.tallermap.es/solicitar-pieza.html?desguace=recuperacion-y-transformacion-de-vehiculos-s-l-agullent","https://www.tallermap.es/solicitar-pieza.html?desguace=servicios-del-automovil-el-serranet-s-l-torrent","https://www.tallermap.es/solicitar-pieza.html?desguace=talleres-auto-agost-s-l-agost","https://www.tallermap.es/solicitar-pieza.html?desguace=valero-y-llopis-s-l-valencia","https://www.tallermap.es/solicitar-pieza.html?desguace=victory-carlife-s-l-corbera","https://www.tallermap.es/solicitar-pieza.html?desguace=vito-10-s-l-torrent","https://www.tallermap.es/talleres/aureba-auto-s-l-oliva-ae9b3623","https://www.tallermap.es/talleres/autoagro-alfarb-3232ac29","https://www.tallermap.es/talleres/auto-palazon-alfafara-a1511a91","https://www.tallermap.es/talleres/autos-aumi-s-l-aldaia-aa600971","https://www.tallermap.es/talleres/autotaller-manolo-motor-castello-de-la-plana-a8c46aa5","https://www.tallermap.es/talleres/bosch-car-service-electrodiesel-castellon-almassora-982a3c44","https://www.tallermap.es/talleres/crispem-alginet-f9560a41","https://www.tallermap.es/talleres/diego-manuel-canete-ruiz-algemesi-97188c6f","https://www.tallermap.es/talleres/electroinyeccion-garbi-s-l-altura-57b46724","https://www.tallermap.es/talleres/el-taller-de-migue-benifla-86917bb0","https://www.tallermap.es/talleres/grillo-s-motor-famili-vall-de-almonacid-c224bc81","https://www.tallermap.es/talleres/hijos-de-tomas-hernandez-s-l-alcasser-440ce0cd","https://www.tallermap.es/talleres/juan-francisco-avellaneda-palau-alginet-5e4b2841","https://www.tallermap.es/talleres-oficiales.html","https://www.tallermap.es/talleres/rafa-s-garage-benijofar-c2ea9540","https://www.tallermap.es/talleres/repris-talleres-alcossebre-b7c774f3","https://www.tallermap.es/talleres/reta-cargo-s-l-albal-9cc0f27d","https://www.tallermap.es/talleres/rodes-albal-s-l-albal-34a57c4d","https://www.tallermap.es/talleres/servicio-taller-valencia-s-l-aldaia-30afa053","https://www.tallermap.es/talleres/taller-davide-albal-78c4a378","https://www.tallermap.es/talleres/talleres-alegre-s-l-valencia-5f220ab9","https://www.tallermap.es/talleres/talleres-alemany-plancha-y-pintura-s-l-alcasser-1fdbba9d","https://www.tallermap.es/talleres/talleres-aram-llocnou-de-la-corona-3730ac79","https://www.tallermap.es/talleres/talleres-turell-alberic-2426b8db","https://www.tallermap.es/talleres/taller-la-ribera-algemesi-5d2c510c","https://www.tallermap.es/talleres/tallers-fixbocar-alginet-25f053ef"],"noindex-page":["https://www.tallermap.es/solicitar-pieza.html?desguace=angel-manuel-penalva-mora-monforte-del-cid","https://www.tallermap.es/solicitar-pieza.html?desguace=aprovechamientos-y-reciclajes-del-automovil-almoradi","https://www.tallermap.es/solicitar-pieza.html?desguace=autocat-monovar-s-l-monovar","https://www.tallermap.es/solicitar-pieza.html?desguace=autodes-burriana-borriana","https://www.tallermap.es/solicitar-pieza.html?desguace=autodesguace-luque-s-l-alicante","https://www.tallermap.es/solicitar-pieza.html?desguace=autodesguace-otoniel-alicante","https://www.tallermap.es/solicitar-pieza.html?desguace=autodesguace-pedro-s-l-alcasser","https://www.tallermap.es/solicitar-pieza.html?desguace=autodesguaces-alicante-sl-alicante","https://www.tallermap.es/solicitar-pieza.html?desguace=autodesguaces-gomez-s-l-catral","https://www.tallermap.es/solicitar-pieza.html?desguace=autodesguace-tres-hermanas-s-l-aspe","https://www.tallermap.es/solicitar-pieza.html?desguace=autodesguace-valencia-s-l-valencia","https://www.tallermap.es/solicitar-pieza.html?desguace=autoreciclajes-jf-sl-el-campello","https://www.tallermap.es/solicitar-pieza.html?desguace=bakkar-motors-sl-alcasser","https://www.tallermap.es/solicitar-pieza.html?desguace=cap-amunt-desguaces-s-l-almoradi","https://www.tallermap.es/solicitar-pieza.html?desguace=centro-descontaminacion-sueca-s-l-sueca","https://www.tallermap.es/solicitar-pieza.html?desguace=delfincar-villena","https://www.tallermap.es/solicitar-pieza.html?desguace=desgonztruck-s-l-industriales-l-alcudia-de-crespins","https://www.tallermap.es/solicitar-pieza.html?desguace=desguace-alegre-s-l-naquera","https://www.tallermap.es/solicitar-pieza.html?desguace=desguace-bonaire-s-l-quart-de-poblet","https://www.tallermap.es/solicitar-pieza.html?desguace=desguace-callosa-y-taller-fausto-s-l-u-callosa-d-en-sarria","https://www.tallermap.es/solicitar-pieza.html?desguace=desguace-cortes-s-l-benaguasil","https://www.tallermap.es/solicitar-pieza.html?desguace=desguace-eco-piezas-s-l-onda","https://www.tallermap.es/solicitar-pieza.html?desguace=desguace-elostion-onil","https://www.tallermap.es/solicitar-pieza.html?desguace=desguace-europa-2000-s-l-museros","https://www.tallermap.es/solicitar-pieza.html?desguace=desguace-fenollet-s-l-llocnou-d-en-fenollet","https://www.tallermap.es/solicitar-pieza.html?desguace=desguace-gandia-s-l-almoines","https://www.tallermap.es/solicitar-pieza.html?desguace=desguace-hermanos-pellicer-s-l-quartell","https://www.tallermap.es/solicitar-pieza.html?desguace=desguace-jose-gimenez-perez-chilches-xilxes","https://www.tallermap.es/solicitar-pieza.html?desguace=desguace-lorente-s-l-los-montesinos","https://www.tallermap.es/solicitar-pieza.html?desguace=desguace-malvarrosa-s-l-riba-roja-de-turia","https://www.tallermap.es/solicitar-pieza.html?desguace=desguace-mm-quart-s-l-quart-de-poblet","https://www.tallermap.es/solicitar-pieza.html?desguace=desguace-reciclauto-s-l-massamagrell","https://www.tallermap.es/solicitar-pieza.html?desguace=desguace-rufete-san-vicente-del-raspeig","https://www.tallermap.es/solicitar-pieza.html?desguace=desguace-sanchez-4x4-s-l-rojales","https://www.tallermap.es/solicitar-pieza.html?desguace=desguaces-candela-2020-sl-crevillente","https://www.tallermap.es/solicitar-pieza.html?desguace=desguaces-el-aleman-s-l-alzira","https://www.tallermap.es/solicitar-pieza.html?desguace=desguaces-hurtado-s-l-elche","https://www.tallermap.es/solicitar-pieza.html?desguace=desguaces-la-magdalena-s-l-castello","https://www.tallermap.es/solicitar-pieza.html?desguace=desguaces-masena-s-l-almussafes","https://www.tallermap.es/solicitar-pieza.html?desguace=desguaces-montserrat-s-l-montserrat","https://www.tallermap.es/solicitar-pieza.html?desguace=desguaces-mora-s-l-benejuzar","https://www.tallermap.es/solicitar-pieza.html?desguace=desguace-sotoca-santa-pola","https://www.tallermap.es/solicitar-pieza.html?desguace=desguaces-penichet-s-l-finestrat","https://www.tallermap.es/solicitar-pieza.html?desguace=desguaces-raul-sala-c-b-callosa-de-segura","https://www.tallermap.es/solicitar-pieza.html?desguace=desguaces-redovan-s-l-redovan","https://www.tallermap.es/solicitar-pieza.html?desguace=desguaces-vinaros-vinaros","https://www.tallermap.es/solicitar-pieza.html?desguace=desguasax-s-l-sax","https://www.tallermap.es/solicitar-pieza.html?desguace=despiece-safor-s-l-l-rotova","https://www.tallermap.es/solicitar-pieza.html?desguace=don-ocasion-v-o-s-l-u-massalaves","https://www.tallermap.es/solicitar-pieza.html?desguace=eco-recuperaciones-recor-s-l-san-vicente-del-raspeig","https://www.tallermap.es/solicitar-pieza.html?desguace=francisco-costa-ramis-ondara","https://www.tallermap.es/solicitar-pieza.html?desguace=gamar-gestion-de-gruas-y-cat-s-l-cullera","https://www.tallermap.es/solicitar-pieza.html?desguace=gestion-integral-de-vehiculos-cordobes-s-l-carcaixent","https://www.tallermap.es/solicitar-pieza.html?desguace=gestion-integral-de-vehiculos-cordobes-s-l-sant-joanet","https://www.tallermap.es/solicitar-pieza.html?desguace=gruas-primitivo-s-l-crevillente","https://www.tallermap.es/solicitar-pieza.html?desguace=gruas-y-desguaces-el-campeon-s-l-orihuela","https://www.tallermap.es/solicitar-pieza.html?desguace=gruas-y-desguaces-lopez-s-l-chiva","https://www.tallermap.es/solicitar-pieza.html?desguace=gruas-y-desguaces-munoz-segorbe","https://www.tallermap.es/solicitar-pieza.html?desguace=hervisa-castello","https://www.tallermap.es/solicitar-pieza.html?desguace=jaime-mackintosh-gimeno-naquera","https://www.tallermap.es/solicitar-pieza.html?desguace=jaime-mackintosh-gimeno-s-l-silla","https://www.tallermap.es/solicitar-pieza.html?desguace=jose-insa-rodriguez-orihuela","https://www.tallermap.es/solicitar-pieza.html?desguace=marbun-s-l-lliria","https://www.tallermap.es/solicitar-pieza.html?desguace=monserrate-cortes-hernandez-bigastro","https://www.tallermap.es/solicitar-pieza.html?desguace=motores-eurolara-s-l-quart-de-poblet","https://www.tallermap.es/solicitar-pieza.html?desguace=n-iii-card-s-l-vilamarxant","https://www.tallermap.es/solicitar-pieza.html?desguace=perez-y-torrado-s-l-valencia","https://www.tallermap.es/solicitar-pieza.html?desguace=recambios-nora-san-vicente-del-raspeig","https://www.tallermap.es/solicitar-pieza.html?desguace=reciclajes-ayariz-s-l-alicante","https://www.tallermap.es/solicitar-pieza.html?desguace=reciclajes-naldo-s-l-u-lliria","https://www.tallermap.es/solicitar-pieza.html?desguace=reciclatge-tarin-s-l-torrent","https://www.tallermap.es/solicitar-pieza.html?desguace=reciclyng-gandia-s-l-real-de-gandia","https://www.tallermap.es/solicitar-pieza.html?desguace=recuperaciones-y-desguaces-braceli-s-l-u-alicante","https://www.tallermap.es/solicitar-pieza.html?desguace=recuperacion-y-transformacion-de-vehiculos-s-l-agullent","https://www.tallermap.es/solicitar-pieza.html?desguace=servicios-del-automovil-el-serranet-s-l-torrent","https://www.tallermap.es/solicitar-pieza.html?desguace=talleres-auto-agost-s-l-agost","https://www.tallermap.es/solicitar-pieza.html?desguace=valero-y-llopis-s-l-valencia","https://www.tallermap.es/solicitar-pieza.html?desguace=victory-carlife-s-l-corbera","https://www.tallermap.es/solicitar-pieza.html?desguace=vito-10-s-l-torrent"],"title-too-long":["https://www.tallermap.es/desguace/angel-manuel-penalva-mora-monforte-del-cid","https://www.tallermap.es/desguace/aprovechamientos-y-reciclajes-del-automovil-almoradi","https://www.tallermap.es/desguace/centro-descontaminacion-sueca-s-l-sueca","https://www.tallermap.es/desguace/desguace-callosa-y-taller-fausto-s-l-u-callosa-d-en-sarria","https://www.tallermap.es/desguace/desguace-cortes-s-l-benaguasil","https://www.tallermap.es/desguace/desguace-rufete-san-vicente-del-raspeig","https://www.tallermap.es/desguace/desguaces-la-magdalena-s-l-castello","https://www.tallermap.es/desguace/desguace-sotoca-santa-pola","https://www.tallermap.es/desguace/desguaces-penichet-s-l-finestrat","https://www.tallermap.es/desguace/despiece-safor-s-l-l-rotova","https://www.tallermap.es/desguace/eco-recuperaciones-recor-s-l-san-vicente-del-raspeig","https://www.tallermap.es/desguace/francisco-costa-ramis-ondara","https://www.tallermap.es/desguace/gamar-gestion-de-gruas-y-cat-s-l-cullera","https://www.tallermap.es/desguace/gestion-integral-de-vehiculos-cordobes-s-l-carcaixent","https://www.tallermap.es/desguace/gestion-integral-de-vehiculos-cordobes-s-l-sant-joanet","https://www.tallermap.es/desguace/gruas-y-desguaces-el-campeon-s-l-orihuela","https://www.tallermap.es/desguace/jaime-mackintosh-gimeno-naquera","https://www.tallermap.es/desguace/motores-eurolara-s-l-quart-de-poblet","https://www.tallermap.es/desguace/recambios-nora-san-vicente-del-raspeig","https://www.tallermap.es/desguace/recuperaciones-y-desguaces-braceli-s-l-u-alicante","https://www.tallermap.es/desguace/recuperacion-y-transformacion-de-vehiculos-s-l-agullent","https://www.tallermap.es/desguace/servicios-del-automovil-el-serranet-s-l-torrent","https://www.tallermap.es/matriculas.html","https://www.tallermap.es/municipios/les-alqueries-alquerias-del-nino-perdido-12901.html","https://www.tallermap.es/municipios/sant-joan-dalacant-03119.html","https://www.tallermap.es/provincias/alicante.html","https://www.tallermap.es/provincias/castellon.html","https://www.tallermap.es/provincias/valencia.html","https://www.tallermap.es/talleres/1001neumaticos-es-gremis-automocion-s-l-teulada-110775e8","https://www.tallermap.es/talleres/adsuar-hermanos-el-campello-ea672eb6","https://www.tallermap.es/talleres/agost-mir-s-l-castello-de-la-plana-44fe0760","https://www.tallermap.es/talleres/agustin-serrano-monsonis-s-l-vinaros-06ed7096","https://www.tallermap.es/talleres/aixam-castellon-castello-de-la-plana-da7efe5f","https://www.tallermap.es/talleres/alcala-electromecanica-alicante-74f99433","https://www.tallermap.es/talleres/andres-zamora-e-hijos-puerto-de-sagunto-f157b86d","https://www.tallermap.es/talleres/angel-jose-colomar-vercher-tavernes-de-la-valldigna-ff24792f","https://www.tallermap.es/talleres/antonio-ramon-alzamora-berenguer-monforte-del-cid-6d142ad3","https://www.tallermap.es/talleres/auto3-talleres-fernandez-zapata-s-l-cullera-92d5ff25","https://www.tallermap.es/talleres/auto-arguelles-fontanars-dels-alforins-f1c7b81b","https://www.tallermap.es/talleres/autocasa-taller-villajoyosa-9740f2a8","https://www.tallermap.es/talleres/autocenter-sanviroda-san-vicente-del-raspeig-4638fc33","https://www.tallermap.es/talleres/autocevi-sociedad-limitada-caudete-de-las-fuentes-f22d60d6","https://www.tallermap.es/talleres/autodicar-s-l-castello-de-la-plana-58127548","https://www.tallermap.es/talleres/autodiesel-valencia-2005-s-l-alaquas-3166236f","https://www.tallermap.es/talleres/autodinamic-s-l-castello-de-la-plana-f6a7b9e3","https://www.tallermap.es/talleres/auto-eduardo-y-ramon-peniscola-2d119d2c","https://www.tallermap.es/talleres/auto-electricidad-hermanos-miravet-s-l-l-alcora-f81e1879","https://www.tallermap.es/talleres/auto-esteller-s-l-vinaros-fc0fc0cf","https://www.tallermap.es/talleres/auto-grau-s-l-castello-de-la-plana-c5639c43","https://www.tallermap.es/talleres/autohispania-eurorepar-miguel-alvarez-cabedo-oliva-41e56085","https://www.tallermap.es/talleres/autolavado-mecanica-xirivella-2a9af5d7","https://www.tallermap.es/talleres/autolavado-san-cristobal-ondara-7917fe21","https://www.tallermap.es/talleres/automarfe-s-l-la-pobla-de-farnals-d005d6b4","https://www.tallermap.es/talleres/automecanica-adpamogi-s-l-atzeneta-del-maestrat-0d3979a4","https://www.tallermap.es/talleres/automecanica-del-pilar-vinaros-0e0a997f","https://www.tallermap.es/talleres/automecanica-j-a-rodrigo-la-salzadella-9497cd61","https://www.tallermap.es/talleres/automecanica-pau-catarroja-304a152d","https://www.tallermap.es/talleres/automobils-puig-taller-y-neumaticos-alzira-alzira-d927234b","https://www.tallermap.es/talleres/automocio-mobil-vall-s-l-tavernes-de-la-valldigna-a34291c1","https://www.tallermap.es/talleres/automocion-bastida-s-l-aldaia-d522f749","https://www.tallermap.es/talleres/automocion-el-pepiton-c-b-pilar-de-la-horadada-8369a2f0","https://www.tallermap.es/talleres/automocion-eugen-castello-de-la-plana-eda40f77","https://www.tallermap.es/talleres/automocion-gimeno-guardamar-del-segura-2164148b","https://www.tallermap.es/talleres/automocion-hondon-hondon-de-los-frailes-ebfe6589","https://www.tallermap.es/talleres/automocion-mayser-castello-de-la-plana-03e3bb1a","https://www.tallermap.es/talleres/automocion-reactor-torrevieja-4551e99d","https://www.tallermap.es/talleres/automocio-peinado-la-pobla-de-vallbona-0019f4da","https://www.tallermap.es/talleres/automocio-quatrecamins-s-l-tecniauto-muro-de-alcoy-2de54eb4","https://www.tallermap.es/talleres/automoviles-crespo-ford-orihuela-orihuela-4735224f","https://www.tallermap.es/talleres/automoviles-jamar-s-l-paiporta-7909fd89","https://www.tallermap.es/talleres/automoviles-moncar-moncada-363b67c8","https://www.tallermap.es/talleres/auto-plan-taller-emilio-gilly-sant-joan-d-alacant-1b16dc01","https://www.tallermap.es/talleres/autos-gersan-s-l-san-fulgencio-aa8e5ecd","https://www.tallermap.es/talleres/auto-sirvent-alzira-04da1778","https://www.tallermap.es/talleres/autosuspension-eduardo-s-l-elche-1aa76b78","https://www.tallermap.es/talleres/auto-talleres-baeza-puerto-de-sagunto-001eb505","https://www.tallermap.es/talleres/autotalleres-toni-s-l-benetusser-1bf58ec9","https://www.tallermap.es/talleres/autotaller-miguel-angel-garcia-alboraya-b63cc037","https://www.tallermap.es/talleres/autotaller-ruiz-s-l-torrellano-bcf43737","https://www.tallermap.es/talleres/auto-taller-taco-castello-de-la-plana-4acce4a0","https://www.tallermap.es/talleres/autoya-doctor-oloriz-valencia-398b76fd","https://www.tallermap.es/talleres/baltic-car-service-repair-altea-6ebd7ddb","https://www.tallermap.es/talleres/baysa-sanmartin-quart-de-poblet-462d2fd6","https://www.tallermap.es/talleres/b-b-soluciones-de-principio-a-fin-s-l-manises-c5cc951e","https://www.tallermap.es/talleres/bmw-benigar-benidorm-finestrat-finestrat-f3e5905a","https://www.tallermap.es/talleres/bosch-car-service-automocion-autal-acn-alzira-f3ff959c","https://www.tallermap.es/talleres/bosch-car-service-automocion-nou-campanar-valencia-6b5b6732","https://www.tallermap.es/talleres/bosch-car-service-autos-lopez-taller-los-montesinos-7920c2be","https://www.tallermap.es/talleres/bosch-car-service-electrodiesel-castellon-almassora-982a3c44","https://www.tallermap.es/talleres/bosch-car-service-electro-diesel-fisant-vinaros-30727505","https://www.tallermap.es/talleres/bosch-car-service-electromovil-sport-s-l-valencia-e2e404ca","https://www.tallermap.es/talleres/bosch-car-service-feralvi-automocion-alcoy-c5aabc8f","https://www.tallermap.es/talleres/bosch-car-service-joaquin-crespo-gandia-6df420bf","https://www.tallermap.es/talleres/bosch-car-service-jumicar-rapid-riba-roja-de-turia-691d35c7","https://www.tallermap.es/talleres/bosch-car-service-ontinyent-ramon-y-cajal-ontinyent-7e417393","https://www.tallermap.es/talleres/bosch-car-service-talleres-manuel-andreu-torrevieja-88854e3d","https://www.tallermap.es/talleres/bosch-car-service-talleres-rufino-oropesa-del-mar-bb6ebc39","https://www.tallermap.es/talleres/bosch-car-service-taller-lino-cuadros-almassera-dad1cc59","https://www.tallermap.es/talleres/bruno-taller-servicio-rapido-san-miguel-de-salinas-3296f2b8","https://www.tallermap.es/talleres/bryan-neumaticos-yerai-elche-24ed118c","https://www.tallermap.es/talleres/burnout-garage-sant-vicent-del-raspeig-san-vicente-del-raspeig-d1768989","https://www.tallermap.es/talleres/c2p-bike-con-dos-pistones-castello-de-la-plana-5d5efccb","https://www.tallermap.es/talleres/carglass-castellon-pi-gros-castello-de-la-plana-6c7693a2","https://www.tallermap.es/talleres/carroceria-autotecnica-paiporta-fc82111c","https://www.tallermap.es/talleres/carrosseries-ontinyent-s-l-ontinyent-fa4e983d","https://www.tallermap.es/talleres/castrol-service-taller-automecanica-cap-blanc-altea-e5a30b57","https://www.tallermap.es/talleres/castrol-service-talleres-jh-portilla-s-l-burjassot-fc065164","https://www.tallermap.es/talleres/centro-de-enganche-mislata-428562ed","https://www.tallermap.es/talleres/centro-porsche-valencia-quart-de-poblet-702b652a","https://www.tallermap.es/talleres/chapa-autos-2000-alicante-7313dc2b","https://www.tallermap.es/talleres/chapa-pintura-francisco-manuel-elx-elche-3feda5ec","https://www.tallermap.es/talleres/chapa-y-pintura-alzamora-alcoy-dc5a1308","https://www.tallermap.es/talleres/chapa-y-pintura-jesus-gonzalez-callosa-d-en-sarria-d6d93011","https://www.tallermap.es/talleres/chapa-y-pintura-juan-luis-minana-fuster-s-l-bellreguard-868a5024","https://www.tallermap.es/talleres/chapa-y-pintura-moya-callosa-de-segura-0e72af3e","https://www.tallermap.es/talleres/chapa-y-pintura-torres-villena-d1be1a67","https://www.tallermap.es/talleres/chapa-y-pintura-vegauto-sax-0b07741b","https://www.tallermap.es/talleres/cinco-fuentes-taller-de-reparacion-s-l-valencia-48b874d3","https://www.tallermap.es/talleres/citroen-at-saiss-motor-s-l-ontinyent-a01dab75","https://www.tallermap.es/talleres/citroen-ontinyent-motor-ontinyent-465f2cf9","https://www.tallermap.es/talleres/clinica-del-automovil-lorenzo-y-luciano-alicante-8048e4c3","https://www.tallermap.es/talleres/cobelsa-toyota-castellon-castello-de-la-plana-7b48ecc8","https://www.tallermap.es/talleres/concesionario-quadis-marza-audi-castello-de-la-plana-c825fa1f","https://www.tallermap.es/talleres/concesionario-seat-elda-petrer-hugo-motor-petrer-ed70f023","https://www.tallermap.es/talleres/concesionario-skoda-marza-import-castello-de-la-plana-3bf56837","https://www.tallermap.es/talleres/confortauto-aupla-castello-de-la-plana-3c87fd70","https://www.tallermap.es/talleres/confortauto-auto-rex-beniparrell-beniparrell-54fe56e4","https://www.tallermap.es/talleres/confortauto-doctor-jimenez-diaz-alicante-9e7a6f8b","https://www.tallermap.es/talleres/confortauto-hermanos-ibanez-autos-s-l-l-alcora-8f951477","https://www.tallermap.es/talleres/confortauto-la-boutique-del-neumatico-alicante-920f8480","https://www.tallermap.es/talleres/confortauto-mecanica-neumaticos-soledad-benidorm-benidorm-8205e7f5","https://www.tallermap.es/talleres/confortauto-mecanica-neumaticos-soledad-mallorca-elche-9713b01a","https://www.tallermap.es/talleres/confortauto-neumaticos-ontinyent-s-l-ontinyent-270f11ba","https://www.tallermap.es/talleres/confortauto-neumaticos-soledad-benejuzar-benejuzar-8bdd0b57","https://www.tallermap.es/talleres/confortauto-neumaticos-soledad-carrus-elche-5a163e9b","https://www.tallermap.es/talleres/confortauto-neumaticos-soledad-gandia-acacdf0e","https://www.tallermap.es/talleres/confortauto-neumaticos-soledad-onda-onda-d8a1534d","https://www.tallermap.es/talleres/confortauto-neumaticos-soledad-poeta-miguel-hernandez-elche-4c7cf2a6","https://www.tallermap.es/talleres/confortauto-neumaticos-soledad-torrellano-elche-fde97c66","https://www.tallermap.es/talleres/confortauto-serviauto-callosa-callosa-de-segura-ae2ca08c","https://www.tallermap.es/talleres/confortauto-talleres-oliva-s-l-banyeres-de-mariola-0a8e403a","https://www.tallermap.es/talleres/confortauto-vulcanizados-miguel-pueyo-torreblanca-7095732c","https://www.tallermap.es/talleres/consorcio-de-mecanicos-sagunto-s-l-puerto-de-sagunto-2318d215","https://www.tallermap.es/talleres/coscollar-automocion-aldaia-45b14252","https://www.tallermap.es/talleres/coseplauto-s-l-l-meliana-27224132","https://www.tallermap.es/talleres/david-romero-romero-talleres-alfaz-l-alfas-del-pi-f0b47407","https://www.tallermap.es/talleres/deniauto-import-denia-453f1e92","https://www.tallermap.es/talleres/denikey-electronica-del-automovil-ondara-e60b5985","https://www.tallermap.es/talleres/detailing-center-benidorm-ceramic-pro-finestrat-035011e5","https://www.tallermap.es/talleres/diesel-jaiper-santa-pola-1e69c894","https://www.tallermap.es/talleres/domingo-mecanica-automovil-aldaia-381a5025","https://www.tallermap.es/talleres/eci-reparaciones-san-miguel-de-salinas-67948451","https://www.tallermap.es/talleres/econauto-automocion-valencia-1fd0fa66","https://www.tallermap.es/talleres/efren-mecanica-y-neumaticos-torrevieja-fe87facb","https://www.tallermap.es/talleres/elat-electronica-del-automovil-alacant-alicante-c9d03f56","https://www.tallermap.es/talleres/electricidad-de-automovil-helike-elx-elche-fa4bf1eb","https://www.tallermap.es/talleres/electricidad-ferreres-soler-castello-de-la-plana-a2191d76","https://www.tallermap.es/talleres/electromecanica-martisa-s-l-san-vicente-del-raspeig-899499a6","https://www.tallermap.es/talleres/electromecanica-torregrosa-s-l-san-vicente-del-raspeig-01b0db08","https://www.tallermap.es/talleres/electrosonido-oscar-alejandro-puerto-de-sagunto-c23052f1","https://www.tallermap.es/talleres/electrotaller-alberola-tavernes-de-la-valldigna-0384d9e2","https://www.tallermap.es/talleres/el-ruso-neumaticos-y-accesorios-monforte-del-cid-08376a83","https://www.tallermap.es/talleres/embragues-tabares-sant-vicent-del-raspeig-san-vicente-del-raspeig-d9e66b7b","https://www.tallermap.es/talleres/esar-automocion-castello-de-la-plana-059f3d1b","https://www.tallermap.es/talleres/estecar-taller-neumaticos-y-alineacion-cocentaina-fc95a062","https://www.tallermap.es/talleres/euromaster-betxi-neumaticos-andres-catalan-betxi-4db5627c","https://www.tallermap.es/talleres/euromaster-neumaticos-el-ventorrillo-sagunto-ed382263","https://www.tallermap.es/talleres/euromaster-neumaticos-machancoses-ferrer-alcasser-b85b7f37","https://www.tallermap.es/talleres/euromaster-puerto-de-sagunto-neumaticos-miguel-e-hijos-puerto-de-sagunto-7097308c","https://www.tallermap.es/talleres/euromaster-redovan-neumaticos-el-candiles-redovan-26c4ad0a","https://www.tallermap.es/talleres/euromaster-valencia-peris-y-valero-valencia-884e383e","https://www.tallermap.es/talleres/eurorepar-mauricio-paton-tarrega-enguera-4734bcba","https://www.tallermap.es/talleres/eurorepar-talleres-el-salt-s-l-sant-joan-d-alacant-1a64dd73","https://www.tallermap.es/talleres/eurotaller-setabenses-xativa-e7c9c52d","https://www.tallermap.es/talleres/eurotaller-talleres-claupa-loriguilla-7c6020c8","https://www.tallermap.es/talleres/federico-ibanez-ibanez-s-l-castello-de-la-plana-17a73308","https://www.tallermap.es/talleres/ferrer-motor-gata-de-gorgos-719c2ff2","https://www.tallermap.es/talleres/feu-vert-la-pobla-de-vallbona-la-pobla-de-vallbona-961454d0","https://www.tallermap.es/talleres/feu-vert-san-vicente-del-raspeig-san-vicente-del-raspeig-68b1a755","https://www.tallermap.es/talleres/francisco-javier-molina-garcia-villar-del-arzobispo-fb817ce2","https://www.tallermap.es/talleres/ftf-motorcycles-castello-de-la-plana-046196ae","https://www.tallermap.es/talleres/fusauto-massanassa-88f3d83f","https://www.tallermap.es/talleres/gandi-rec-rectificado-de-motores-el-real-de-gandia-8d14ede5","https://www.tallermap.es/talleres/gavila-motors-l-alqueria-de-la-comtessa-0986bad7","https://www.tallermap.es/talleres/gimeno-automocion-castello-de-la-plana-139561cd","https://www.tallermap.es/talleres/glassdrive-castellon-poligono-castello-de-la-plana-38228a20","https://www.tallermap.es/talleres/glassdrive-vall-de-uxo-la-vall-d-uixo-3f35c095","https://www.tallermap.es/talleres/glass-talleres-cristal-auto-de-la-vega-albatera-0bfee680","https://www.tallermap.es/talleres/gomez-piquer-y-otro-cdad-el-puig-de-santa-maria-245c1430","https://www.tallermap.es/talleres/grillo-s-motor-famili-vall-de-almonacid-c224bc81","https://www.tallermap.es/talleres/grupo-asistencia-san-cristobal-monforte-del-cid-0a251e0b","https://www.tallermap.es/talleres/guzman-albiol-l-castello-de-la-plana-0987eaac","https://www.tallermap.es/talleres/haro-autoelectronica-puerto-de-sagunto-5767101b","https://www.tallermap.es/talleres/hermanos-gonzaclim-s-l-la-pobla-del-duc-9a143184","https://www.tallermap.es/talleres/hermanos-terres-urios-s-l-benifaio-be58d70e","https://www.tallermap.es/talleres/hijos-de-tomas-hernandez-s-l-alcasser-440ce0cd","https://www.tallermap.es/talleres/hyundai-koryo-car-alzira-marcos-automocion-alzira-242849d5","https://www.tallermap.es/talleres/inducae-s-l-riba-roja-de-turia-e1ee0f9e","https://www.tallermap.es/talleres/inversiones-y-distribuciones-eyin-2021-s-l-torrent-d489d822","https://www.tallermap.es/talleres/jaguar-britanica-de-automoviles-castello-de-la-plana-3fa13118","https://www.tallermap.es/talleres/jesus-ramon-canuto-gonzalez-almassera-2047b8bb","https://www.tallermap.es/talleres/jose-calvo-garcia-castello-de-la-plana-91870ea5","https://www.tallermap.es/talleres/josep-barbera-taller-llavaner-alginet-f3b3bfb8","https://www.tallermap.es/talleres/jose-ramon-candela-gandia-formentera-del-segura-99d51e29","https://www.tallermap.es/talleres/j-todossantos-taller-alzira-7f304273","https://www.tallermap.es/talleres/juan-francisco-avellaneda-palau-alginet-5e4b2841","https://www.tallermap.es/talleres/kia-automocion-cano-castellon-castello-de-la-plana-6733fd9f","https://www.tallermap.es/talleres/kia-orihuela-marcos-automocion-orihuela-d798d223","https://www.tallermap.es/talleres/lexus-castellon-castello-de-la-plana-67ed6908","https://www.tallermap.es/talleres/leyzan-automocion-san-vicente-d28befbe","https://www.tallermap.es/talleres/llocnou-motors-llocnou-de-sant-jeroni-534c10e3","https://www.tallermap.es/talleres/logistica-46-truck-garage-46-benferri-ebdced11","https://www.tallermap.es/talleres/marauto-mecanica-expres-s-l-el-grau-de-castello-1b94623d","https://www.tallermap.es/talleres/marcelino-gato-martin-e-hijos-benissa-a3238e88","https://www.tallermap.es/talleres/martinez-vera-s-l-formentera-del-segura-2c458c4e","https://www.tallermap.es/talleres/m-automocion-mazda-castellon-castello-de-la-plana-eff0502d","https://www.tallermap.es/talleres/m-automocion-seat-castellon-castello-de-la-plana-e3032f21","https://www.tallermap.es/talleres/mecanica-andres-castello-de-la-plana-e979cd6f","https://www.tallermap.es/talleres/megachapa-monforte-del-cid-96bf0157","https://www.tallermap.es/talleres/mg-marcos-automocion-pista-de-silla-massanassa-32992b45","https://www.tallermap.es/talleres/midas-maestro-rodrigo-valencia-8fe28d11","https://www.tallermap.es/talleres/miguel-angel-morant-marimon-canet-d-en-berenguer-76c9b2af","https://www.tallermap.es/talleres/miguel-manuel-menorca-balaguer-callosa-d-en-sarria-220524cf","https://www.tallermap.es/talleres/mobikorea-quadis-hyundai-castellon-castello-de-la-plana-8227083e","https://www.tallermap.es/talleres/motocas-castellon-castello-de-la-plana-2d889a1b","https://www.tallermap.es/talleres/motodonia-castellon-castello-de-la-plana-1938ca93","https://www.tallermap.es/talleres/moto-motor-molina-castello-de-la-plana-6faba358","https://www.tallermap.es/talleres/motormap-performance-aldaia-d4770166","https://www.tallermap.es/talleres/motorwerke-s-l-castello-de-la-plana-e4fdcb4b","https://www.tallermap.es/talleres/movil-rodan-s-l-castello-de-la-plana-e3d2447e","https://www.tallermap.es/talleres/multimediakars-autostore-s-l-guardamar-del-segura-c42a074a","https://www.tallermap.es/talleres/multiservicio-del-automovil-el-altet-s-l-el-altet-5b7dbf01","https://www.tallermap.es/talleres/nebot-automocion-castello-de-la-plana-866571b7","https://www.tallermap.es/talleres/neumaticos-bartolo-alicante-2e61a0dd","https://www.tallermap.es/talleres/neumaticos-dani-alcoi-alcoi-4c586a5e","https://www.tallermap.es/talleres/neumaticos-david-s-l-la-pobla-de-vallbona-1f5d83a3","https://www.tallermap.es/talleres/neumaticos-garpeny-museros-a454d1f7","https://www.tallermap.es/talleres/neumaticos-jimenez-xirivella-xirivella-e2392a0e","https://www.tallermap.es/talleres/neumaticos-juan-pedro-alarcon-elx-elche-242e58b3","https://www.tallermap.es/talleres/neumaticos-levante-s-l-alicante-960e52f5","https://www.tallermap.es/talleres/neumaticos-oltrauto-xativa-6251d1eb","https://www.tallermap.es/talleres/neumaticos-sagunto-2020-s-l-u-puerto-de-sagunto-dd9b75b8","https://www.tallermap.es/talleres/neumaticos-silvestre-hermanos-moncofa-b0e3c96c","https://www.tallermap.es/talleres/neumaticos-soledad-crevillent-crevillent-1e92c9b5","https://www.tallermap.es/talleres/neumaticos-top-cox-granja-de-rocamora-1c81e614","https://www.tallermap.es/talleres/neumaticos-valdivieso-s-l-ibi-3263db6e","https://www.tallermap.es/talleres/nissan-germans-gelida-vinaros-vinaros-6042ebef","https://www.tallermap.es/talleres/norauto-castellon-la-salera-castello-de-la-plana-5201da41","https://www.tallermap.es/talleres/norauto-la-pobla-de-vallbona-la-pobla-de-vallbona-89a0785e","https://www.tallermap.es/talleres/paddock-garage-oropesa-orpesa-oropesa-del-mar-6766abb1","https://www.tallermap.es/talleres/pascual-blaya-requena-canals-68fb1fb5","https://www.tallermap.es/talleres/perez-sanchis-talleres-benimantell-j-benimantell-49add48e","https://www.tallermap.es/talleres/plancha-y-pintura-bon-car-s-l-bonrepos-i-mirambell-b7eea92a","https://www.tallermap.es/talleres/plancha-y-pintura-marquina-s-l-la-pobla-de-vallbona-fa676126","https://www.tallermap.es/talleres/premium-auto-mediterrania-s-l-el-real-de-gandia-e54fdc75","https://www.tallermap.es/talleres/puchau-talleres-benaguasil-f2c43554","https://www.tallermap.es/talleres/quadis-leonauto-peugeot-castellon-castello-de-la-plana-6318b58a","https://www.tallermap.es/talleres/quadis-marza-volkswagen-castellon-castello-de-la-plana-b6da7b80","https://www.tallermap.es/talleres/racar-electromecanica-y-neumaticos-vila-real-6ce087d6","https://www.tallermap.es/talleres/radiadores-hermanos-morant-xativa-851a45c5","https://www.tallermap.es/talleres/rayal-motor-sport-c-b-manises-d685db02","https://www.tallermap.es/talleres/rdv-restauracion-de-vehiculos-castello-de-la-plana-0bc3d52b","https://www.tallermap.es/talleres/recacor-castellon-castello-de-la-plana-74cf559c","https://www.tallermap.es/talleres/renault-automoviles-san-juan-sant-joan-d-alacant-ce81cd3d","https://www.tallermap.es/talleres/renault-dacia-japemasa-alicante-alacant-alicante-65aa6ef2","https://www.tallermap.es/talleres/renault-dacia-japemasa-san-vicente-sant-vicent-del-raspeig-san-vicente-del-raspeig-184f994a","https://www.tallermap.es/talleres/renovauto-taller-san-vicente-07155c24","https://www.tallermap.es/talleres/reparaciones-domincar-s-l-catarroja-58c97f3e","https://www.tallermap.es/talleres/repromaster-performance-la-pobla-de-vallbona-1518a011","https://www.tallermap.es/talleres/rodi-motor-services-castellon-andres-zamora-e-hijos-castello-de-la-plana-8533d81a","https://www.tallermap.es/talleres/roive-automocion-castello-de-la-plana-5d7b4a22","https://www.tallermap.es/talleres/ruedas-y-mecanica-castello-de-la-plana-0490cdab","https://www.tallermap.es/talleres/ruta-y-vida-motorcycles-san-vicente-0cae41ec","https://www.tallermap.es/talleres/sala-hermanos-import-audi-sant-joan-d-alacant-e775d350","https://www.tallermap.es/talleres/santiago-marques-talleres-y-almacenes-dos-aguas-a58afe3b","https://www.tallermap.es/talleres/sedamovil-automocion-sedavi-ef9efc8e","https://www.tallermap.es/talleres/selcus-wheels-rafelbunyol-3aca040a","https://www.tallermap.es/talleres/serrauto-seat-cupra-torrevieja-torrevieja-7f7a4fbe","https://www.tallermap.es/talleres/servi-auto-diesel-oliva-gandia-13a12898","https://www.tallermap.es/talleres/servicio-oficial-iveco-talleres-garcia-vinaros-s-l-u-vinaros-89f3e6c1","https://www.tallermap.es/talleres/servicio-rapido-tito-car-el-puig-de-santa-maria-998e0933","https://www.tallermap.es/talleres/smartech-alicante-sant-vicent-del-raspeig-48069c84","https://www.tallermap.es/talleres/spazio-motor-santa-pola-ccbfebe2","https://www.tallermap.es/talleres/speed-limit-cars-garage-taller-mecanico-orihuela-orihuela-22271506","https://www.tallermap.es/talleres/taller-alicante-mecanica-chapa-y-pintura-elostion-alicante-094534c3","https://www.tallermap.es/talleres/taller-america-altea-cars-altea-874d229c","https://www.tallermap.es/talleres/taller-auto-expert-torrevieja-torrevieja-f98b0582","https://www.tallermap.es/talleres/taller-automecanica-monreal-s-l-alcossebre-9095b5d7","https://www.tallermap.es/talleres/taller-automocion-alonso-gimenez-la-vall-d-uixo-26cc6298","https://www.tallermap.es/talleres/taller-auto-munoz-castello-de-la-plana-5dcdd436","https://www.tallermap.es/talleres/taller-chapa-y-pintura-la-rectoria-benimeli-aadb92e6","https://www.tallermap.es/talleres/taller-chapa-y-pintura-magimovil-s-l-el-campello-3d23e841","https://www.tallermap.es/talleres/taller-de-automoviles-antoniet-alcala-de-xivert-c899fdc9","https://www.tallermap.es/talleres/taller-de-chapa-y-pintura-paco-cortell-carcaixent-30401672","https://www.tallermap.es/talleres/taller-de-mecanica-luciano-onda-fe004843","https://www.tallermap.es/talleres/taller-de-neumaticos-jose-gato-senija-8695b836","https://www.tallermap.es/talleres/taller-electromecanica-alfocea-2000-l-alfas-del-pi-81e7534d","https://www.tallermap.es/talleres/taller-electromecanico-antonio-murcia-eurotalleres-benejuzar-48b59c63","https://www.tallermap.es/talleres/taller-elfina-san-vicente-f4ce086f","https://www.tallermap.es/talleres/talleres-agustin-catala-s-l-u-riba-roja-de-turia-92164bee","https://www.tallermap.es/talleres/talleres-alemany-plancha-y-pintura-s-l-alcasser-1fdbba9d","https://www.tallermap.es/talleres/talleres-alzimovil-alzira-b1374ead","https://www.tallermap.es/talleres/talleres-antonio-herrera-tavernes-de-la-valldigna-6737fe65","https://www.tallermap.es/talleres/talleres-arcros-castello-de-la-plana-af6afeb1","https://www.tallermap.es/talleres/talleres-autocenter-los-montesinos-los-montesinos-075d866a","https://www.tallermap.es/talleres/talleres-autochapa-2000-s-l-pilar-de-la-horadada-532e61a8","https://www.tallermap.es/talleres/talleres-automat-castello-de-la-plana-60773726","https://www.tallermap.es/talleres/talleres-auto-munoz-s-l-castello-de-la-plana-2f6f2bb6","https://www.tallermap.es/talleres/talleres-autos-hibridos-y-electricos-leo-novelda-ed88f735","https://www.tallermap.es/talleres/talleres-barrachina-segorbe-c05d0c9b","https://www.tallermap.es/talleres/talleres-beneyto-servicio-oficial-citroen-ibi-e1b92d14","https://www.tallermap.es/talleres/talleres-benicalap-valencia-825fd7a6","https://www.tallermap.es/talleres/talleres-berenguer-escriva-s-l-orba-dc0e668f","https://www.tallermap.es/talleres/talleres-burguera-palmera-8aebb1be","https://www.tallermap.es/talleres/talleres-callejon-duran-valencia-21fd1a15","https://www.tallermap.es/talleres/talleres-candido-martinez-albal-ab3bad21","https://www.tallermap.es/talleres/talleres-cantos-servicio-ford-callosa-de-segura-da918a46","https://www.tallermap.es/talleres/talleres-capivara-motrio-elche-4a8b994b","https://www.tallermap.es/talleres/talleres-carbonell-porter-s-l-alboraya-52676c03","https://www.tallermap.es/talleres/talleres-carrillo-e-hijos-atzeneta-del-maestrat-70615e50","https://www.tallermap.es/talleres/talleres-castalia-castello-de-la-plana-c656a4bf","https://www.tallermap.es/talleres/talleres-castellon-coches-y-motos-castello-de-la-plana-6ba49d22","https://www.tallermap.es/talleres/talleres-cerda-e-hijos-s-l-castalla-4e5f32a8","https://www.tallermap.es/talleres/talleres-ck-motor-manises-7b93fdf3","https://www.tallermap.es/talleres/talleres-cuenca-cb-alaquas-7118aae0","https://www.tallermap.es/talleres/talleres-de-chapa-y-pintura-el-puente-s-l-borriana-1fc5acce","https://www.tallermap.es/talleres/talleres-de-confianza-sagunto-puerto-de-sagunto-b1f5ef9e","https://www.tallermap.es/talleres/talleres-demesa-castello-de-la-plana-68f81736","https://www.tallermap.es/talleres/talleres-diagnosis-carroceria-y-pintura-alaquas-377667dd","https://www.tallermap.es/talleres/talleres-elios-sanchez-s-l-onda-8aed7cd7","https://www.tallermap.es/talleres/talleres-el-peke-benejuzar-4b1362f5","https://www.tallermap.es/talleres/talleres-europa-castello-de-la-plana-097e2588","https://www.tallermap.es/talleres/talleres-eusebio-castello-de-la-plana-8d482634","https://www.tallermap.es/talleres/talleres-gimenez-riba-roja-s-l-riba-roja-de-turia-3aee057f","https://www.tallermap.es/talleres/talleres-gines-gracia-s-l-pilar-de-la-horadada-5b967fce","https://www.tallermap.es/talleres/talleres-girona-y-fores-s-l-les-coves-de-vinroma-ad93f629","https://www.tallermap.es/talleres/talleres-gomez-e-hijos-valencia-9c5ee521","https://www.tallermap.es/talleres/talleres-granana-castello-de-la-plana-43d79a24","https://www.tallermap.es/talleres/talleres-gruas-a-verdu-monforte-del-cid-c667969d","https://www.tallermap.es/talleres/talleres-hilario-suller-paterna-55236acf","https://www.tallermap.es/talleres/talleres-h-navarro-castello-de-la-plana-dcc009a2","https://www.tallermap.es/talleres/talleres-hnos-sanz-de-los-santos-s-l-carcaixent-8561850e","https://www.tallermap.es/talleres/talleres-ilicitana-de-camiones-ford-trucks-alicante-elche-d28e4eac","https://www.tallermap.es/talleres/talleres-javier-montolio-segorbe-c54fce9e","https://www.tallermap.es/talleres/talleres-j-duran-alaquas-646c3f74","https://www.tallermap.es/talleres/talleres-jovi-navarro-s-l-massanassa-37ff223c","https://www.tallermap.es/talleres/talleres-juan-agullo-eurotaller-elche-e34dfce6","https://www.tallermap.es/talleres/talleres-juvisa-castello-de-la-plana-4a5c8bc0","https://www.tallermap.es/talleres/talleres-kilu-auto-s-l-finestrat-ee416ddb","https://www.tallermap.es/talleres/talleres-llusofe-s-l-benicarlo-1e632dcb","https://www.tallermap.es/talleres/talleres-lm-de-la-rosa-s-l-la-vall-d-uixo-fca7ba7a","https://www.tallermap.es/talleres/talleres-los-camochos-s-l-bigastro-f0bd7737","https://www.tallermap.es/talleres/talleres-manuel-garcia-campos-s-l-la-pobla-de-vallbona-2a008c71","https://www.tallermap.es/talleres/talleres-martinez-gutierrez-s-l-riba-roja-de-turia-29c4e35d","https://www.tallermap.es/talleres/talleres-mecanica-del-automovil-francisco-martinez-burjassot-1444308f","https://www.tallermap.es/talleres/talleres-mediterraneo-petrer-petrer-3eab34a6","https://www.tallermap.es/talleres/talleres-m-garcia-alcantera-de-xuquer-0c4c59b7","https://www.tallermap.es/talleres/talleres-monaco-castello-de-la-plana-c0b90b35","https://www.tallermap.es/talleres/talleres-motorworks-san-miguel-de-salinas-aa89aca5","https://www.tallermap.es/talleres/talleres-orchill-valencia-c0884625","https://www.tallermap.es/talleres/talleres-pablo-torres-s-l-l-alcudia-de-crespins-40d30007","https://www.tallermap.es/talleres/talleres-padilla-castello-de-la-plana-c93fb6da","https://www.tallermap.es/talleres/talleres-pami-s-l-servicio-peugeot-borriana-71d7600b","https://www.tallermap.es/talleres/talleres-queral-s-l-almassora-c3eed451","https://www.tallermap.es/talleres/talleres-ribarroja-joan-fuster-riba-roja-de-turia-bdf56e25","https://www.tallermap.es/talleres/talleres-ribarroja-s-l-riba-roja-de-turia-c53dbea9","https://www.tallermap.es/talleres/talleres-roberto-domenech-sant-vicent-del-raspeig-san-vicente-del-raspeig-30ebd77f","https://www.tallermap.es/talleres/talleres-rocauto-valencia-f780203a","https://www.tallermap.es/talleres/talleres-ronymar-valencia-77cde59d","https://www.tallermap.es/talleres/talleres-rubens-alicante-12b43d83","https://www.tallermap.es/talleres/talleres-rufino-s-l-orpesa-oropesa-del-mar-113c2ff7","https://www.tallermap.es/talleres/talleres-sanchez-tarraga-s-l-pilar-de-la-horadada-5da19432","https://www.tallermap.es/talleres/talleres-san-lucas-xixona-f03c4d8f","https://www.tallermap.es/talleres/talleres-santa-rita-pilar-de-la-horadada-d700cc44","https://www.tallermap.es/talleres/talleres-sayma-vistalacant-alicante-628bc06c","https://www.tallermap.es/talleres/talleres-sermec-muria-rebollida-la-pobla-tornesa-8870a48e","https://www.tallermap.es/talleres/talleres-serpival-s-l-l-quart-de-poblet-b7f8a22f","https://www.tallermap.es/talleres/talleres-sirlop-san-vicente-del-raspeig-1f40dd7f","https://www.tallermap.es/talleres/talleres-solmar-hermanos-soliva-castello-de-la-plana-049d2881","https://www.tallermap.es/talleres/talleres-soria-sagunt-s-l-sagunto-023da9e5","https://www.tallermap.es/talleres/talleres-tecnovega-guardamar-guardamar-del-segura-31b99e65","https://www.tallermap.es/talleres/talleres-tilauto-s-l-vilamarxant-894713c2","https://www.tallermap.es/talleres/talleres-torrellano-elche-d380f834","https://www.tallermap.es/talleres/talleres-torres-real-de-gandia-el-real-de-gandia-a53b93b2","https://www.tallermap.es/talleres/talleres-trifal-castello-de-la-plana-ae456a58","https://www.tallermap.es/talleres/talleres-vela-chapa-y-pintura-elche-7ac9a6aa","https://www.tallermap.es/talleres/talleres-vilamarxant-bosch-car-service-vilamarxant-bd40c0d6","https://www.tallermap.es/talleres/talleres-y-neumaticos-jaime-martinez-san-fulgencio-1c148006","https://www.tallermap.es/talleres/taller-fonollosa-vinaros-7675fcde","https://www.tallermap.es/talleres/taller-iron-service-f-c-quart-de-poblet-4484d1c5","https://www.tallermap.es/talleres/taller-l-c-tuning-torrevieja-c8f6c2c8","https://www.tallermap.es/talleres/taller-mecanico-a-j-ordaz-mendoza-s-l-valencia-fc306c60","https://www.tallermap.es/talleres/taller-mecanico-cooperativa-cheste-agraria-cheste-4efda5ed","https://www.tallermap.es/talleres/taller-mecanico-valero-s-l-san-miguel-de-salinas-436657bf","https://www.tallermap.es/talleres/taller-mecanico-vimarauto-s-l-lliria-ef422d8a","https://www.tallermap.es/talleres/taller-mecanico-y-tapiceria-torrevieja-03531263","https://www.tallermap.es/talleres/taller-mecanic-toni-sirerol-simat-de-la-valldigna-43d1a70c","https://www.tallermap.es/talleres/taller-murcia-especialistas-en-limpieza-de-filtros-de-particulas-orihuela-1fc8fa44","https://www.tallermap.es/talleres/taller-oficial-kgm-aquamotor-valencia-e55c856d","https://www.tallermap.es/talleres/taller-oficial-kgm-ssangval-automocion-valencia-2e048a0f","https://www.tallermap.es/talleres/taller-oficial-toyota-sakurauto-valencia-907c85e1","https://www.tallermap.es/talleres/taller-pardo-morales-elda-5c24256e","https://www.tallermap.es/talleres/taller-pdr-motor-san-vicente-d3a30cc4","https://www.tallermap.es/talleres/taller-piqueras-banyeres-banyeres-de-mariola-dc11d368","https://www.tallermap.es/talleres/taller-planauto-castello-de-la-plana-e2ef657f","https://www.tallermap.es/talleres/taller-salvador-vercher-tavernes-de-la-valldigna-e8663b04","https://www.tallermap.es/talleres/taller-sanchez-ibanez-lliria-3a81be35","https://www.tallermap.es/talleres/taller-san-vicente-san-vicente-del-raspeig-78eb0447","https://www.tallermap.es/talleres/tallers-auta-tavernes-de-la-valldigna-36549bd9","https://www.tallermap.es/talleres/tallers-germans-escriva-el-real-de-gandia-122174b3","https://www.tallermap.es/talleres/tallers-gualmont-castello-de-la-plana-4c3c948c","https://www.tallermap.es/talleres/tallers-ibiza-ramirez-pego-b2036e77","https://www.tallermap.es/talleres/tallers-pinorro-s-l-u-guadassuar-5bb26ad2","https://www.tallermap.es/talleres/tallers-quatre-camins-carcaixent-s-l-carcaixent-08209cd9","https://www.tallermap.es/talleres/tallers-roimar-aielo-de-malferit-e5cc5e9c","https://www.tallermap.es/talleres/tallerxxi-talleres-verauto-la-pobla-de-vallbona-8464c16c","https://www.tallermap.es/talleres/tecnics-mecanics-mogauto-s-l-ontinyent-b7989cd9","https://www.tallermap.es/talleres/tecnomotor-oropesa-s-l-orpesa-oropesa-del-mar-ffe95b7d","https://www.tallermap.es/talleres/tecnomovil-levante-s-l-valencia-6a27f2f3","https://www.tallermap.es/talleres/tecnotyres-first-stop-orihuela-orihuela-4fce7647","https://www.tallermap.es/talleres/tello-automocion-castello-de-la-plana-de5b9edc","https://www.tallermap.es/talleres/tj-s-british-auto-repair-centre-pilar-de-la-horadada-f49bc91e","https://www.tallermap.es/talleres/toniauto-automocion-s-l-denia-066c72b5","https://www.tallermap.es/talleres/top-car-automocion-s-l-u-san-miguel-de-salinas-d71fba47","https://www.tallermap.es/talleres/top-movil-proyectos-de-movilidad-elx-elche-00745b0e","https://www.tallermap.es/talleres/toptruck-talleres-la-pista-massanassa-00462da7","https://www.tallermap.es/talleres/toyota-medimotors-premium-elche-elx-elche-22c170fe","https://www.tallermap.es/talleres/treceauto-plancha-pintura-catarroja-0139ec1e","https://www.tallermap.es/talleres/tu-taller-expres-castello-de-la-plana-a25cde9a","https://www.tallermap.es/talleres/valdimotor-mercedes-benz-sagunto-sagunt-30545fd2","https://www.tallermap.es/talleres/vedat-mediterraneo-ford-castellon-castello-de-la-plana-cd57438c","https://www.tallermap.es/talleres/vicente-ferrairo-s-l-el-real-de-gandia-c7dfa79d","https://www.tallermap.es/talleres/vicente-y-alfredo-molina-guerrero-elche-5c117312","https://www.tallermap.es/talleres/villenauto-compraventa-y-taller-villena-b5482ca2","https://www.tallermap.es/talleres/visauto-mercedes-benz-gandia-gandia-84501a1d","https://www.tallermap.es/talleres/visauto-trucks-mercedes-benz-el-real-de-gandia-01077b3f"]};

function resolveOpenSeoNotices(){
 const root=process.cwd(),origin="https://www.tallermap.es",g=OPENSEO_NOTICES_20261216;
 const esc=s=>String(s??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");
 const dec=s=>String(s??"").replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi,(m,k)=>{if(k[0]==="#"){const n=k[1].toLowerCase()==="x"?parseInt(k.slice(2),16):parseInt(k.slice(1),10);return n>=0&&n<=0x10ffff?String.fromCodePoint(n):m}return ({amp:"&",lt:"<",gt:">",quot:'"',apos:"'",nbsp:" "})[k.toLowerCase()]??m});
 const clean=s=>dec(String(s??"").replace(/<[^>]*>/g," ")).replace(/\s+/g," ").trim();
 const norm=s=>clean(s).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
 const attr=(s,k)=>{const a=[...s.matchAll(/\s+([^\s=/>]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g)].find(a=>a[1].toLowerCase()===k);return a?dec(a[2]??a[3]??a[4]):""};
 const route=u=>{const x=new URL(u,origin);if(x.origin!==origin||!/^\/[a-z0-9/-]*(?:\.html)?\/?$/i.test(x.pathname))throw Error("Invalid route "+u);return x.pathname};
 const file=u=>{const p=route(u);return path.join(root,p.slice(1).replace(/\/$/,"")+(p.endsWith(".html")?"":"/index.html"))};
 const exists=u=>{try{return fs.existsSync(file(u))&&fs.statSync(file(u)).isFile()}catch{return false}};
 const pending=new Map(),read=u=>pending.get(file(u))??fs.readFileSync(file(u),"utf8"),save=(u,h)=>pending.set(file(u),h);
 const schema=h=>[...h.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)].filter(m=>attr(m[1],"type")==="application/ld+json").flatMap(m=>{try{const v=JSON.parse(m[2]);return Array.isArray(v)?v:v["@graph"]??[v]}catch{return []}});
 const tags=h=>[...h.matchAll(/<meta\b[^>]*>/gi)].map(m=>m[0]);
 const meta=(h,k)=>attr(tags(h).find(t=>attr(t,"name").toLowerCase()===k)??"","content");
 const canonical=h=>{const a=[...h.matchAll(/<link\b[^>]*>/gi)].map(m=>m[0]).filter(t=>attr(t,"rel").toLowerCase().split(/\s+/).includes("canonical"));return a.length===1?attr(a[0],"href"):""};
 const title=h=>clean(h.match(/<title\b[^>]*>([\s\S]*?)<\/title\s*>/i)?.[1]);
 const biz=(h,u)=>schema(h).find(b=>b?.name&&b.address?.addressLocality&&b.url?.replace(/\/$/,"")===u.replace(/\/$/,""));
 const valid=(h,u)=>{if(/\bnoindex\b/i.test(meta(h,"robots")))throw Error("Noindex");const c=canonical(h);if(c&&c.replace(/\/$/,"")!==u.replace(/\/$/,""))throw Error("Canonical mismatch");if(/\/(?:talleres|desguace)\//.test(u)&&!c)throw Error("Missing canonical")};
 const replaceHead=(h,t,d)=>{const head=h.match(/<head\b[^>]*>[\s\S]*?<\/head\s*>/i)?.[0];if(!head)throw Error("Missing head");let n=0,m=0;let x=head;if(t)x=x.replace(/<title\b[^>]*>[\s\S]*?<\/title\s*>/gi,()=>{n++;return "<title>"+esc(t)+"</title>"});x=x.replace(/<meta\b[^>]*>/gi,s=>{const k=attr(s,"name").toLowerCase(),p=attr(s,"property").toLowerCase();if(d&&k==="description"){m++;return '<meta name="description" content="'+esc(d)+'">'}let val=null;if(t&&(p==="og:title"||k==="twitter:title"))val=t;if(d&&(p==="og:description"||k==="twitter:description"))val=d;return val?s.replace(/(\bcontent\s*=\s*)(?:"[^"]*"|'[^']*'|[^\s>]+)/i,(_,a)=>a+'"'+esc(val)+'"'):s});if(t&&n!==1||d&&m!==1)throw Error("Invalid head tag count");return h.replace(head,()=>x)};
 const skipped=[],stats={title:{changed:0,already:0,preserved:0},description:{changed:0,already:0},noindex:0,canonical:0,depth:0,links:0};
 const sitemapUrls=f=>[...fs.readFileSync(path.join(root,f),"utf8").matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1].trim());
 const workshopUrls=sitemapUrls("sitemap-talleres.xml"),desguaceUrls=sitemapUrls("sitemap-desguaces.xml");
 const occupied=new Map();
 for(const u of [...workshopUrls,...desguaceUrls,...results.map(r=>origin+"/municipios/"+r.file),origin+"/provincias/alicante.html",origin+"/provincias/castellon.html",origin+"/provincias/valencia.html",origin+"/matriculas.html"]){if(!exists(u))continue;const t=norm(title(read(u)));if(!occupied.has(t))occupied.set(t,new Set());occupied.get(t).add(u)}
 const explicitTitles={"/matriculas.html":"¿De qué año es mi matrícula? | TallerMap","/municipios/les-alqueries-alquerias-del-nino-perdido-12901.html":"Talleres en Alquerías del Niño Perdido | TallerMap","/municipios/sant-joan-dalacant-03119.html":"Talleres mecánicos en San Juan de Alicante | TallerMap","/provincias/alicante.html":"Talleres en la provincia de Alicante | TallerMap","/provincias/castellon.html":"Talleres en la provincia de Castellón | TallerMap","/provincias/valencia.html":"Talleres en la provincia de Valencia | TallerMap"};
 for(const u of g["title-too-long"]){try{
  const h=read(u);valid(h,u);const old=title(h);if(!old)throw Error("Missing title");if(old.length<=60){stats.title.already++;continue}
  const b=biz(h,u),candidates=[];if(explicitTitles[route(u)])candidates.push(explicitTitles[route(u)]);
  if(b){const name=clean(b.name).replace(/,?\s+(?:S\.?\s*L\.?\s*(?:U\.?)?|S\.?\s*A\.?|C\.?\s*B\.?|S\.?\s*C\.?)$/i,"").trim(),town=clean(b.address.addressLocality),cp=clean(b.address.postalCode);
   const identity=norm(name).includes(norm(town))?name:name+" en "+town;
   const prefix=u.includes("/desguace/")&&!/desguace/i.test(name)?"Desguace ":"";
   candidates.push(prefix+identity+" | TallerMap",identity+" | TallerMap",prefix+identity,identity,name+" | "+town,name+" | "+cp+" | TallerMap",name+" | "+cp,name+" | TallerMap",name);
  }
  candidates.push(old.replace(/\s*\|\s*TallerMap$/i,""));
  const chosen=candidates.find(t=>t&&t.length<=60&&(!occupied.has(norm(t))||[...occupied.get(norm(t))].every(x=>x===u)));
  if(!chosen){stats.title.preserved++;skipped.push({type:"title-preserved",u,reason:"Full identity or unique title would be lost"});continue}
  const next=replaceHead(h,chosen,null);if(title(next)!==chosen||canonical(next)!==canonical(h)||meta(next,"robots")!==meta(h,"robots"))throw Error("Title preservation");
  occupied.get(norm(old))?.delete(u);if(!occupied.has(norm(chosen)))occupied.set(norm(chosen),new Set());occupied.get(norm(chosen)).add(u);save(u,next);stats.title.changed++;
 }catch(e){skipped.push({type:"title",u,reason:String(e.message??e)})}}
 const explicitDescriptions={"/pages/accesibilidad.html":"Consulta el compromiso de accesibilidad de TallerMap, las medidas aplicadas y cómo comunicar problemas de uso del directorio.","/pages/aviso-legal.html":"Aviso legal de TallerMap: titular del sitio, finalidad del directorio, información publicada, responsabilidad y comunicación de errores.","/pages/condiciones-fotografias.html":"Consulta las condiciones de publicación de fotografías en TallerMap: autorización, contenido permitido, datos visibles, uso y retirada de imágenes.","/talleres-oficiales.html":"Consulta talleres oficiales de la Comunidad Valenciana por marca y municipio, con fichas y datos de contacto disponibles en TallerMap.","/recambios-oficiales.html":"Encuentra establecimientos con recambios originales y fuente registrada en TallerMap. Consulta disponibilidad de piezas directamente con el negocio.","/solicitar-pieza.html":"Solicita una pieza a un desguace publicado en TallerMap. Indica los datos de tu vehículo y del recambio que necesitas para facilitar la consulta."};
 const descUrls=[...g["meta-description-too-long"],...g["meta-description-too-short"]];
 for(const u of descUrls){try{
  const h=read(u),old=meta(h,"description");if(old.length>=70&&old.length<=160){stats.description.already++;continue}
  if(route(u)!=="/solicitar-pieza.html")valid(h,u);
  let d=explicitDescriptions[route(u)];
  if(!d){const b=biz(h,u);if(!b)throw Error("Missing business schema");const name=clean(b.name),town=clean(b.address.addressLocality),identity=norm(name).includes(norm(town))?name:name+" en "+town;
   const snippet=improveTargetedSnippet(h,u).desc;
   d=[snippet,identity+". Consulta los servicios publicados, la dirección y los datos de contacto disponibles en TallerMap.",identity+". Consulta la ficha, los servicios y los datos de contacto en TallerMap."].find(x=>x&&x.length>=70&&x.length<=160);
  }
  if(!d||d.length<70||d.length>160)throw Error("Description length");
  const next=replaceHead(h,null,d);if(meta(next,"description")!==d||canonical(next)!==canonical(h)||meta(next,"robots")!==meta(h,"robots")||title(next)!==title(h))throw Error("Description preservation");
  save(u,next);stats.description.changed++;
 }catch(e){skipped.push({type:"description",u,reason:String(e.message??e)})}}
 const noindex=read(origin+"/solicitar-pieza.html"),dgSet=new Set(desguaceUrls);
 for(const u of g["noindex-page"]){const x=new URL(u);if(x.pathname==="/solicitar-pieza.html"&&x.searchParams.get("desguace")&&dgSet.has(origin+"/desguace/"+x.searchParams.get("desguace"))&&/\bnoindex\b/i.test(meta(noindex,"robots")))stats.noindex++;else skipped.push({type:"noindex",u,reason:"Unexpected exclusion"})}
 for(const u of g["canonicalized-page"]){const expected=u.endsWith("/servicios/index.html")?origin+"/servicios/":origin+"/";if(canonical(read(u))===expected&&exists(expected))stats.canonical++;else skipped.push({type:"canonical",u,reason:"Unexpected alias canonical"})}
 const provinces={"03":{name:"Alicante",url:origin+"/provincias/alicante.html",rows:[]},"12":{name:"Castellón",url:origin+"/provincias/castellon.html",rows:[]},"46":{name:"Valencia",url:origin+"/provincias/valencia.html",rows:[]}};
 const owners=new Map();for(const r of results){for(const m of r.html.matchAll(/<article\b[^>]*>[\s\S]*?<\/article\s*>/gi)){const op=m[0].match(/^<article\b[^>]*>/i)[0];if(!attr(op,"class").split(/\s+/).includes("taller-card"))continue;const a=m[0].match(/<h3\b[^>]*>\s*(<a\b[^>]*>)([\s\S]*?)<\/a\s*>/i);if(!a)continue;const href=attr(a[1],"href");try{const p=route(href).replace(/\/$/,"");if(!/^\/talleres\/[^/]+$/.test(p))continue;const u=origin+p;const prev=owners.get(u)??[];prev.push(r);owners.set(u,prev)}catch{}}}
 const audit21=JSON.parse(fs.readFileSync(new URL("./openseo-20261221.json",import.meta.url),"utf8"));
 const directTargets=new Set([...g["deep-page"],...audit21["deep-page"].map(p=>origin+p)]);
 for(const u of directTargets){try{
  const h=read(u);valid(h,u);
  let r,b;if(u.includes("/municipios/"))r=results.find(r=>u===origin+"/municipios/"+r.file);else{b=biz(h,u);const own=owners.get(u)??[];if(own.length===1)r=own[0];if(!r&&b){const crumbs=schema(h).find(x=>x["@type"]==="BreadcrumbList")?.itemListElement??[];r=results.find(r=>crumbs.some(x=>x.item===origin+"/municipios/"+r.file));}}
  if(!r||!provinces[r.code.slice(0,2)]||!r.count)throw Error("Missing verified municipal association");
  if(b&&clean(b.address.postalCode)&&!clean(b.address.postalCode).startsWith(r.code.slice(0,2)))throw Error("Province mismatch");
  if(!b&&!u.includes("/municipios/"))throw Error("Missing business name");
  provinces[r.code.slice(0,2)].rows.push({u,r,name:b?clean(b.name):r.name,municipality:!b});
 }catch(e){skipped.push({type:"depth",u,reason:String(e.message??e)})}}
 const strip=h=>h.replace(/<!-- tm-audit-direct-access:start -->[\s\S]*?<!-- tm-audit-direct-access:end -->\r?\n?/g,"");
 for(const v of Object.values(provinces)){
  const h=strip(read(v.url));valid(h,v.url);const byTown=new Map();
  for(const x of v.rows){if(!byTown.has(x.r.file))byTown.set(x.r.file,{r:x.r,shops:[],municipality:false});const t=byTown.get(x.r.file);if(x.municipality)t.municipality=true;else t.shops.push(x)}
  let count=0;const items=[...byTown.values()].sort((a,b)=>a.r.name.localeCompare(b.r.name,"es")).map(t=>{const town=origin+"/municipios/"+t.r.file;if(!exists(town))throw Error("Missing municipality");const shops=t.shops.sort((a,b)=>a.name.localeCompare(b.name,"es"));count+=1+shops.length;return '<li style="margin-bottom:8px"><a href="'+esc(route(town))+'"><strong>'+esc(t.r.name)+'</strong></a>'+(shops.length?'<ul style="padding-left:1.3rem">'+shops.map(x=>'<li><a href="'+esc(route(x.u))+'">'+esc(x.name)+'</a></li>').join("")+'</ul>':'')+'</li>'}).join("");
  const block='<section class="seccion" id="tm-audit-direct-access" aria-labelledby="tm-audit-direct-access-title"><div class="contenedor"><h2 id="tm-audit-direct-access-title">Acceso directo a fichas de talleres de '+esc(v.name)+'</h2><p>Consulta estas fichas organizadas por municipio, o accede al listado completo de cada localidad.</p><details open><summary>Ver accesos directos por municipio ('+byTown.size+')</summary><ul style="padding-left:1.4rem;line-height:1.6">'+items+'</ul></details></div></section>';
  if((h.match(/<\/main\s*>/gi)||[]).length!==1)throw Error("Province main");
  const next=h.replace(/<\/main\s*>/i,m=>"<!-- tm-audit-direct-access:start -->\n"+block+"\n<!-- tm-audit-direct-access:end -->\n"+m);if(strip(next)!==h)throw Error("Depth preservation");save(v.url,next);stats.depth+=v.rows.length;stats.links+=count;
 }
 const home=read(origin+"/");const homeLinks=[...home.matchAll(/<a\b[^>]*>/gi)].map(m=>attr(m[0],"href"));if(!Object.values(provinces).every(v=>homeLinks.some(h=>{try{return route(h)===route(v.url)}catch{return false}})))throw Error("Missing direct homepage route to province");
 if(!process.argv.includes("--dry-run"))for(const [f,h] of pending)if(fs.readFileSync(f,"utf8")!==h)fs.writeFileSync(f,h,"utf8");
 console.log("OPENSEO NOTICE SUMMARY "+JSON.stringify({targets:Object.values(g).reduce((s,a)=>s+a.length,0)+directTargets.size-g["deep-page"].length,...stats,files:pending.size,provinceDepth:Object.values(provinces).map(v=>({province:v.name,targets:v.rows.length})),skipped}));
}
resolveOpenSeoNotices();


function applyVerifiedRecoverySnippets(){
 const root=process.cwd();
 const esc=s=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");
 const attr=(s,k)=>{const a=[...s.matchAll(/\s+([^\s=/>]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g)].find(a=>a[1].toLowerCase()===k);return a?(a[2]??a[3]??a[4]):""};
 const updates=[];
 for(const [url,r] of Object.entries(RANK_RECOVERY_20261216)){
  const file=path.join(root,new URL(url).pathname.slice(1),"index.html"),h=fs.readFileSync(file,"utf8");
  if(!h.includes('id="tm-rank-context"'))throw Error("Missing recovery context "+url);
  const head=h.match(/<head\b[^>]*>[\s\S]*?<\/head\s*>/i)?.[0];
  if(!head||r.title.length>60||r.description.length<70||r.description.length>160)throw Error("Invalid recovery metadata "+url);
  const canon=[...head.matchAll(/<link\b[^>]*>/gi)].map(m=>m[0]).filter(t=>attr(t,"rel").toLowerCase().split(/\s+/).includes("canonical"));
  if(canon.length!==1||attr(canon[0],"href").replace(/\/$/,"")!==url||[...head.matchAll(/<meta\b[^>]*>/gi)].some(m=>attr(m[0],"name").toLowerCase()==="robots"&&/\bnoindex\b/i.test(attr(m[0],"content"))))throw Error("Invalid indexability "+url);
  const transform=x=>{let titles=0,descs=0;let next=x.replace(/<title\b[^>]*>[\s\S]*?<\/title\s*>/gi,()=>{titles++;return "<title>"+esc(r.title)+"</title>"});next=next.replace(/<meta\b[^>]*>/gi,m=>{const n=attr(m,"name").toLowerCase(),p=attr(m,"property").toLowerCase();if(n==="description"){descs++;return '<meta name="description" content="'+esc(r.description)+'">'}const v=p==="og:title"||n==="twitter:title"?r.title:p==="og:description"||n==="twitter:description"?r.description:null;return v?m.replace(/(\bcontent\s*=\s*)(?:"[^"]*"|'[^']*'|[^\s>]+)/i,(_,a)=>a+'"'+esc(v)+'"'):m});if(titles!==1||descs!==1)throw Error("Metadata count "+url);return next};
  const next=transform(head);
  if(transform(next)!==next)throw Error("Non-idempotent recovery "+url);
  updates.push({file,html:h.replace(head,()=>next),changed:next!==head,url});
 }
 if(!process.argv.includes("--dry-run"))for(const x of updates)if(x.changed)fs.writeFileSync(x.file,x.html,"utf8");
 console.log("RANK RECOVERY SUMMARY "+JSON.stringify({targets:Object.keys(RANK_RECOVERY_20261216).length,validated:updates.length,metadataChanged:updates.filter(x=>x.changed).length,urls:updates.map(x=>x.url)}));
}
applyVerifiedRecoverySnippets();


function installAnalyticsCoverage(){
 const root=process.cwd(),origin="https://www.tallermap.es";
 const version="20261216-analytics-1";
 const code=fs.readFileSync(path.join(root,"js/cookie-consent.js"),"utf8");
 const statsCode=fs.readFileSync(path.join(root,"js/reclamacion-link.js"),"utf8");
 new vm.Script(statsCode);
 // Test the production event dispatcher with a minimal simulated browser,
 // keeping all measurement calls local to this test.
 function test(choice,pathname){
  const events={},winEvents={},scripts=[],dataLayer=[],stored=new Map(),session={};
  if(choice)stored.set("tallermap_cookie_consent_v1",JSON.stringify({version:"1.0",choice}));
  const document={readyState:"loading",cookie:"",head:{appendChild(n){scripts.push(n)}},querySelector(){return null},getElementById(){return null},querySelectorAll(){return []},createElement(){return {dataset:{}}},addEventListener(n,f){(events[n]??=[]).push(f)}};
  const window={location:{pathname,origin,hostname:"www.tallermap.es",reload(){}},localStorage:{getItem:k=>stored.get(k)??null,setItem:(k,v)=>stored.set(k,v)},dataLayer,addEventListener(n,f){(winEvents[n]??=[]).push(f)},dispatchEvent(e){for(const f of winEvents[e.type]??[])f(e)},setTimeout(){}};
  vm.runInNewContext(code,{document,window,URL,Event:class{constructor(type){this.type=type}}},{timeout:2000});
  if(choice)for(const f of events.DOMContentLoaded??[])f();
  function anchor(href,opts={}){
   const el={id:opts.id??"",classList:{contains:k=>k===opts.cls},textContent:opts.label??"",getAttribute:k=>k==="href"?href:"",querySelectorAll:()=>[],closest(sel){if(sel==="#tm-badge-copy")return opts.copy?el:null;if(sel==="a[href]")return opts.copy?null:el;return null}};
   return el;
  }
  const fire=(n,target,trusted=true)=>{for(const f of events[n]??[])f({target,isTrusted:trusted,preventDefault(){}})};
  const calls=()=>dataLayer.filter(x=>x[0]==="event").map(x=>({name:x[1],params:x[2]}));
  return {fire,anchor,calls,scripts,window,stored,winEvents};
 }
 const fixture="/talleres/taller-de-prueba-12345678";
 const exercise=t=>{
  t.fire("click",t.anchor("tel:600123456"));
  t.fire("click",t.anchor("https://www.google.com/maps/dir/?destination=Private"));
  t.fire("click",t.anchor("https://example.com/private",{cls:"accion-web",label:"Web"}));
  t.fire("click",t.anchor("/talleres/otro-taller-12345678"));
  t.fire("click",t.anchor("/solicitar-pieza.html?desguace=demo"));
  t.fire("click",t.anchor("mailto:private@example.com",{id:"reclamar-ficha"}));
  t.fire("click",t.anchor("",{copy:true}));
  t.fire("submit",{id:"buscador-municipio",closest:()=>null,querySelector:()=>({value:"neumaticos",options:[{value:"neumaticos"}]})});
 };
 const denied=test("rejected",fixture),unknown=test(null,fixture),accepted=test("accepted",fixture);
 exercise(denied);exercise(unknown);exercise(accepted);
 const expected=["click_llamar","click_como_llegar","click_web","click_ficha","solicitar_pieza","reclamar_ficha","copiar_insignia","buscar_taller"];
 if(denied.calls().length||unknown.calls().length||denied.scripts.some(s=>s.dataset.tallermapTagManager)||unknown.scripts.some(s=>s.dataset.tallermapTagManager))throw Error("Consent gate failed");
 if(accepted.calls().map(x=>x.name).join("|")!==expected.join("|"))throw Error("Unexpected analytics events "+JSON.stringify(accepted.calls()));
 if(accepted.scripts.filter(s=>s.dataset.tallermapTagManager).length!==1)throw Error("Google Tag Manager duplication");
 if(JSON.stringify(accepted.calls()).match(/600123456|Private|private@example|example\.com\/private|desguace=demo/))throw Error("Sensitive parameter leak");
 accepted.fire("click",accepted.anchor("tel:600123456"),false);
 if(accepted.calls().length!==8)throw Error("Synthetic event tracked");
 accepted.stored.set("tallermap_cookie_consent_v1",JSON.stringify({version:"1.0",choice:"rejected"}));
 for(const f of accepted.winEvents.storage??[])f({key:"tallermap_cookie_consent_v1"});
 exercise(accepted);
 if(accepted.calls().length!==8||accepted.window.TallerMapCookies.hasAnalyticsConsent())throw Error("Revocation failed");
 const paths=new Set(["index.html","talleres.html","talleres-oficiales.html","recambios-oficiales.html","desguaces.html","solicitar-pieza.html","pages/cookies.html","provincias/index.html","municipios/index.html","servicios/index.html"]);
 for(const name of ["sitemap.xml","sitemap-talleres.xml","sitemap-desguaces.xml","sitemap-municipios.xml","sitemap-provincias.xml","servicios/sitemap.xml"]){
  const full=path.join(root,name);if(!fs.existsSync(full))continue;
  const xml=fs.readFileSync(full,"utf8");
  for(const m of xml.matchAll(/<loc>(.*?)<\/loc>/g)){
   const u=new URL(m[1].trim());
   if(u.origin!==origin||u.search||u.hash)continue;
   const p=u.pathname;
   if(p==="/"||/^\/(?:talleres|desguace|municipios|provincias|servicios|guias)(?:\/|$)/.test(p)){
    if(/\.xml$/i.test(p))continue;
    paths.add(p==="/"?"index.html":p.slice(1).replace(/\/$/,"")+(p.endsWith(".html")?"":"/index.html"));
   }
  }
 }
 // Include municipalities not listed in the indexable sitemap; do not alter their robots directives.
 for(const r of results)paths.add("municipios/"+r.file);
 const updates=[],missing=[];let added=0,versioned=0;
 const scriptRe=/<script\b[^>]*\bsrc\s*=\s*["'][^"']*\/?js\/cookie-consent\.js(?:\?[^"']*)?["'][^>]*>\s*<\/script\s*>/gi;
 const recRe=/<script\b[^>]*\bsrc\s*=\s*["'][^"']*\/?js\/reclamacion-link\.js(?:\?[^"']*)?["'][^>]*>\s*<\/script\s*>/gi;
 for(const p of paths){
  const full=path.join(root,p);if(!fs.existsSync(full)||!fs.statSync(full).isFile()){missing.push(p);continue}
  const h=fs.readFileSync(full,"utf8");let next=h;
  const matches=[...h.matchAll(scriptRe)];if(matches.length>1)throw Error("Duplicate cookie script "+p);
  const tag='<script defer src="/js/cookie-consent.js?v='+version+'"></script>';
  if(matches.length){next=next.replace(scriptRe,tag);versioned++;}
  else{if(!/<\/body\s*>/i.test(next))throw Error("Missing body "+p);next=next.replace(/<\/body\s*>/i,m=>tag+"\n"+m);added++;}
  next=next.replace(recRe,m=>m.replace(/(\bsrc\s*=\s*)["'][^"']+["']/i,(_,a)=>a+'"/js/reclamacion-link.js?v='+version+'"'));
  if([...next.matchAll(scriptRe)].length!==1)throw Error("Analytics coverage "+p);
  if(next!==h)updates.push({full,next});
 }
 if(!process.argv.includes("--dry-run"))for(const x of updates)fs.writeFileSync(x.full,x.next,"utf8");
 console.log("ANALYTICS CONSENT SUMMARY "+JSON.stringify({eventTests:8,preConsentEvents:0,deniedEvents:0,revocationTest:"passed",tagManagerInstances:1,targets:paths.size,covered:paths.size-missing.length,updated:updates.length,added,versioned,missing}));
}
installAnalyticsCoverage();

// Published content and contextual links verified against deployment 3rAtBswojWogDVfiJZxGeCSQP7ig.
function applyVerifiedSitemapLastmod() {
  // Applies after all static HTML generators. The dated snapshot is opt-in:
  // never use build time and never carry a date onto changed HTML without evidence.
  const origin = 'https://www.tallermap.es';
  const root = process.cwd();
  const maps = ['sitemap.xml','sitemap-municipios.xml','sitemap-provincias.xml','sitemap-talleres.xml','sitemap-desguaces.xml','servicios/sitemap.xml'];
  const pages = [
    ["/desguace/autodesguace-otoniel-alicante","2026-12-16","63424912906a824f3ebdb8a9ec9231b0954bfcbbac43e2e9b6e80ce884bbbdb5"],
    ["/desguace/desguace-rufete-san-vicente-del-raspeig","2026-12-16","3eff1f9ab54a17231d6d8e16acd291dd64461641b3d5b66fe8d009e79c73ec91"],
    ["/desguace/desguaces-la-magdalena-s-l-castello","2026-12-16","760dbb80c92ba88beae72ad16eca6f1199dbd6570aa44eb4f5ab7743e3945cac"],
    ["/desguace/recambios-nora-san-vicente-del-raspeig","2026-12-16","fe1782a28600fae126c238d2d231064d309a313e5b822e05e1323a7729f75637"],
    ["/desguaces.html","2026-12-16","774e25299cb5ee07da81a4025720eae0fc70ec36f9ddf00aa41ab540b1ecc246"],
    ["/municipios/alacant-alicante-03014.html","2026-12-16","0d8480494f8417aa39da7c0bffa25f875348a09d15fe05b7a35f20b99ee509d6"],
    ["/municipios/benidorm-03031.html","2026-12-16","f6c80267971303b72cf18b9de9f0f9f13d243d0191721e0243fa3ebdcb3be000"],
    ["/municipios/castello-de-la-plana-castellon-de-la-plana-12040.html","2026-12-16","0fc32c71fc8c11428ad55bf2d8932d1f43939c9914e7d129ee659ba722d5840d"],
    ["/municipios/gandia-46131.html","2026-12-16","ef5bdcd7b4c9bd04e5213d504e623ddcd2b70635dc503dd40aef8600491c58e4"],
    ["/municipios/paiporta-46186.html","2026-12-16","97c44d1796289c9be1f64c98a69da6098120502f80f3f4a9b233d88c18f664bc"],
    ["/municipios/san-isidro-03904.html","2026-12-16","0298a35a5fad47efb5dc2a4e628ca9ed3b4eba915fbd3ac58e68446eb6816ee0"],
    ["/municipios/valencia-46250.html","2026-12-16","92d7ecb736540791184b5dd5b2a2463d89a2cc9498756ed2515e5488f66d59e0"],
    ["/provincias/alicante.html","2026-12-16","118ecd7a4c26eae6463dc3841a2eef2e0abcada3ec79817b3694faa2b596803e"],
    ["/provincias/castellon.html","2026-12-16","0eee3e44a872a5a321f92d23e76b8a80c71e1ab7530cd8aee3f3b32937561917"],
    ["/provincias/valencia.html","2026-12-16","ce4358cbb8fd2142480e22410b34fbcd4b9b1c139fbc3baf4edae9adcd2df256"],
    ["/servicios/cambio-aceite-filtros.html","2026-12-16","3e6476043d0935300b5d7c0d2bc9258172c6188b4c9fe9bf78225ed8f81c67ae"],
    ["/servicios/diagnosis-electronica.html","2026-12-16","5d8246e373d2d104d23639bf1d5f7648afd109d8bb1d65eefc1a34d47f841b5f"],
    ["/servicios/filtro-particulas-dpf-fap.html","2026-12-16","b6fb65be8fc14dc9779f3cb1e54a80741ba6b5f0e404e34913dfbd8bc647fa32"],
    ["/servicios/turbo.html","2026-12-16","92ad7b55934185e24405211e90662ba92aa3fa18f4319d104168e08334254de5"],
    ["/talleres/auto-ingenieria-reprogramacion-de-centralitas-san-vicente-del-raspeig-58521681","2026-12-16","d378c92c2af6b19aa7eb1c58c524034ea46da77c1cf439994dc8e34cc7358624"],
    ["/talleres/autochapa-banyeres-s-l-banyeres-de-mariola-f18deb04","2026-12-16","a86c0a65f3d992c7a0b76905611e617d881f7a38a88a1bcce5b899e8374fab9c"],
    ["/talleres/automoviles-andra-callosa-de-segura-96b1dbf3","2026-12-16","a4b220a1e5a2a31c680f9941dc80f8228b8a3e65fc3ff7de2ade5935e05ca084"],
    ["/talleres/automoviles-l-horta-sud-s-l-paiporta-61529316","2026-12-16","b757a8b45baaac09b6dfbf1785f8bd4dedb13d363f6f882b508e0b528fb47b0e"],
    ["/talleres/autotalleres-toni-s-l-benetusser-1bf58ec9","2026-12-16","f86db9b039e2f30874b01c4d0e53f1f4355f1583248d82c217221bfc74ea98bc"],
    ["/talleres/b-b-garage-benicarlo-a6c11af0","2026-12-16","d5a0066c40ee336ac05d64d57e7b55ef128d96d13c71896ec1554138d046a227"],
    ["/talleres/carroceria-autotecnica-paiporta-fc82111c","2026-12-16","f8456320f2584b73e7315f321ad0395ce8a7d9ff9305a747352baac33258c21b"],
    ["/talleres/chapa-y-pintura-alzamora-alcoy-dc5a1308","2026-12-16","ad0391c32b3d88e97d9c78ffd13b43a6289e31e178fe4a391859e89530ef8390"],
    ["/talleres/chapa-y-pintura-la-pedrera-benissa-b7629af1","2026-12-16","3f4e27b5d43c205b881cbae4b940a1da8727eb5b262e6254add0ee6f3274f08d"],
    ["/talleres/chapalcoy-reparaciones-alcoi-7ac1054e","2026-12-16","d6d740ad0f857104643d6ac60dedd5d4e5315d71d545654602cb74dde45390d2"],
    ["/talleres/confortauto-neumaticos-soledad-gandia-acacdf0e","2026-12-16","0e55f5d7be26581ad4134375566d5bed535357b14ec210bcbf2a93c002d65dd4"],
    ["/talleres/elite-auto-agullo-alcoy-alcoy-4a59aa11","2026-12-16","e51a3be7305c2b1c7215046d07864a2c8d585a3bf6649cfe889c504dd10873e4"],
    ["/talleres/euromaster-gandia-neumaticos-gandia-2-gandia-2419321d","2026-12-16","23a61f58a262f70ae4d6cd364462ee7a2565ebde5bcfcad4f81f2157f411c4bc"],
    ["/talleres/feu-vert-alfafar-alfafar-07487c45","2026-12-16","95c6b5ab3259d1515f37d7a34d81dac21ea06123b6132fff34561ec881b23e29"],
    ["/talleres/grupo-i-tek-alcoi-alcoi-20588dcc","2026-12-16","f6ab169af6d5e365b8352c3373346e2cc20616ffafe4f825f8df743c83539d7a"],
    ["/talleres/mecanica-rapida-valencia-84f8d267","2026-12-16","2c4eac5ccf3932318b52761de70bf9c268c327a6f416a3fc01a944911b694d67"],
    ["/talleres/mj-cars-foios-b40b3b1e","2026-12-16","bb4f6a4ca318f370a817bd7855b33b342107e12ff37fd5e8379dcb1bd8d597bb"],
    ["/talleres/neumaticos-marcos-orihuela-orihuela-b43ef192","2026-12-16","2f67c711f85799ad301c8f58846ca53a096a2ac7151b79ea881ef77633f31cb2"],
    ["/talleres/paint-car-s-l-castello-de-la-plana-9356286d","2026-12-16","8b77c37d730ff218d6a7fc2d9f00e5d07ceeb80e0d2045b238df725761789aba"],
    ["/talleres/racar-electromecanica-y-neumaticos-vila-real-6ce087d6","2026-12-16","f66d1ad6b495109cd44dd859a11baa68a16a5f314016026c44213a1365a90837"],
    ["/talleres/rbmotor-ibi-garage-s-l-ibi-aad2ac83","2026-12-16","2e44ee0641061195fec53de475ee28a2765391772b329d477684475d0a530a16"],
    ["/talleres/rv-automocion-banyeres-de-mariola-6057b43f","2026-12-16","a6570d671149169f8a3dcb028bc95558e76eb73aeb48774f94a53719212f04d3"],
    ["/talleres/sedamovil-automocion-sedavi-ef9efc8e","2026-12-16","a48714a30edb5bf45526e4b244b2bb65ef7df37dbe9b3509480a67216a445576"],
    ["/talleres/taller-oficial-toyota-sakurauto-valencia-907c85e1","2026-12-16","6013996de38ef02b4dad20bbc43c79bd8b066a1bd652fad609e35f5f480d2dfc"],
    ["/talleres/taller-salvador-vercher-tavernes-de-la-valldigna-e8663b04","2026-12-16","6832ce587c54e9fb384c583f87c3e1deee28509bb60af227649173b527e8942e"],
    ["/talleres/taller-san-vicente-san-vicente-del-raspeig-78eb0447","2026-12-16","cabc598c7b0ddf9ba0ca43a4516f914e281816595adb9f6f8987d879bf9d2123"],
    ["/talleres/taller-santos-betera-514b9be9","2026-12-16","0303604879c380af9ffa282c8266fcae407f897d601948e66488ac4efaf9fa22"],
    ["/talleres/talleres-alfredo-rodriguez-s-l-orihuela-1afa368a","2026-12-16","376dfbab49628add94a4df02774750d5605f4f67d666788dd7baeba91d76b24b"],
    ["/talleres/talleres-enma-godelleta-c25a9004","2026-12-16","18c7c304be8ef5fa8ef46011e814f4e8de3be4787df7d6604ae82e2c74226e01"],
    ["/talleres/talleres-felix-alfafar-s-l-alfafar-0ec63dc7","2026-12-16","75de458c8334759ba623429a5b5e70d06170d97f1b36e209f917187f5cab629f"],
    ["/talleres/talleres-gagomovil-quart-de-poblet-ca16bb84","2026-12-16","2fdee53448388b33d73b2ea981cb90a06fb08df3669e6c4f67628266079e1f2f"],
    ["/talleres/talleres-josa-vinaros-e6403b59","2026-12-16","fb09c69f61fad7b68e2784798815f26b38d0a1eabd30797cec7491d0bcd289f9"],
    ["/talleres/talleres-monzon-delgado-cheste-f27b5a50","2026-12-16","82e0f248abbcf2af9246a8dc3cd222ceb178478743fd854658bf65a002fb604a"],
    ["/talleres/talleres-ribarroja-s-l-riba-roja-de-turia-c53dbea9","2026-12-16","4f345a84c9c24cf515fecd793f93955b7778b590f252a47731918511523348c4"],
    ["/talleres/tecnixapa-alcoi-alcoi-f77de684","2026-12-16","02a4c8d6c5ee7ff42c97ddda1e23f041b29eae3fe141a70847e528c2f57d9268"],
    ["/talleres/totnet-benetusser-549936fa","2026-12-16","328586a4b28ac5e24bea0c6727d92b299707add0b2b264a8cf42c742849e3323"],
    ["/talleres/vcv-automocion-valencia-c7ee336a","2026-12-16","834cd06245ee20026d72cf34ccb9544e7ca9a92c94971f21c074a9ac1510e5fa"],
  ];
  const eligible = new Map(), seen = new Set(), stale = [];
  const pathPattern = /^\/(?:municipios\/[a-z0-9-]+\.html|provincias\/[a-z0-9-]+\.html|servicios\/[a-z0-9-]+\.html|talleres\/[a-z0-9-]+|desguace\/[a-z0-9-]+|desguaces\.html)$/;
  for (const [route, lastmod, sha256] of pages) {
    if (!pathPattern.test(route) || seen.has(route) || !/^\d{4}-\d{2}-\d{2}$/.test(lastmod) ||
        !/^\p{ASCII_Hex_Digit}{64}$/u.test(sha256)) throw new Error('Invalid verified lastmod record: ' + route);
    const ts = Date.parse(lastmod);
    if (!Number.isFinite(ts) || new Date(ts).toISOString().slice(0,10) !== lastmod || ts > Date.now()) {
      throw new Error('Invalid verified lastmod date: ' + route);
    }
    seen.add(route);
    const file = path.join(root, route.slice(1) + (route.endsWith('.html') ? '' : '/index.html'));
    if (!fs.existsSync(file) || createHash('sha256').update(fs.readFileSync(file)).digest('hex') !== sha256) {
      stale.push(route);
      continue;
    }
    eligible.set(origin + route, lastmod);
  }
  const dated = new Set(), matched = new Set(), updates = [];
  let entries = 0;
  for (const file of maps) {
    const full = path.join(root, file);
    const xml = fs.readFileSync(full, 'utf8');
    if (!/<urlset\b/.test(xml)) throw new Error('Expected sitemap URL set: ' + file);
    const out = xml.replace(/<url>[\s\S]*?<\/url>/g, block => {
      const loc = block.match(/<loc>([^<]+)<\/loc>/)?.[1];
      const date = eligible.get(loc);
      if (!date) return block;
      matched.add(loc);
      const previous = [...block.matchAll(/<lastmod>([^<]*)<\/lastmod>/g)];
      if (previous.length > 1) throw new Error('Duplicate lastmod: ' + loc);
      if (previous.length && previous[0][1].slice(0,10) >= date) return block;
      dated.add(loc);
      entries++;
      if (previous.length) return block.replace(previous[0][0], '<lastmod>'+date+'</lastmod>');
      return block.replace(/(<loc>[^<]+<\/loc>)/, '$1<lastmod>'+date+'</lastmod>');
    });
    if (out !== xml) updates.push({full,out});
  }
  if (!process.argv.includes('--dry-run')) for (const {full,out} of updates) fs.writeFileSync(full,out);
  console.log('VERIFIED SITEMAP LASTMOD '+JSON.stringify({verified:eligible.size,dated:dated.size,entries,stale,notListed:eligible.size-matched.size}));
}
applyVerifiedSitemapLastmod();

// La portada usa las hojas originales como fuente. No se toca el CSS compartido.
function inlineHomeStyles(){
 const file=path.join(process.cwd(),"index.html");
 let html=fs.readFileSync(file,"utf8");
 const before=html.length;
 for(const name of ["estilo","cookie-consent","fondo-portada-9x16","carrusel-insignias-portada"]){
  const link=new RegExp('<link rel="stylesheet" href="/?css/'+name+'\\.css(?:\\?[^"]*)?">');
  if(!link.test(html))continue;
  let css=fs.readFileSync(path.join(process.cwd(),"css",name+".css"),"utf8");
  if(name==="estilo"){
   // Omitir los bloques de otras páginas en el inicio.
   for(const [from,to] of [[".hero-visual {",".seccion {"],["/* Solicitud de alta de taller */",".mensaje-talleres {"],["/* Administración */","/* Favicon utilizado"],["/* Reloj digital debajo",".campo-sugerencias {"]]){
    const start=css.indexOf("\n"+from),end=css.indexOf("\n"+to,start+1);
    if(start>=0&&end>start)css=css.slice(0,start)+css.slice(end);
   }
  }
  if(/<\/style|@import|url\(\s*["']?(?!["'/]|data:|https?:)[a-z.]/i.test(css))continue;
  css=css.replace(/\/\*[\s\S]*?\*\//g,"").split("\n").map(line=>line.trim()).filter(Boolean).join(" ");
  if(css.split("{").length!==css.split("}").length)throw Error("CSS incompleto "+name);
  html=html.replace(link,()=>'<style data-source="'+name+'">'+css+'</style>');
 }
 if(!process.argv.includes("--dry-run"))fs.writeFileSync(file,html);
 console.log("HOME CSS "+JSON.stringify({before,after:html.length}));
}
inlineHomeStyles();
