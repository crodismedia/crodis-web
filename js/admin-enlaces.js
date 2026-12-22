(()=>{
'use strict';
const el=id=>document.getElementById('ev-'+id);
const node=(tag,value)=>{const n=document.createElement(tag);n.textContent=value;return n};
const safe=value=>{
 try{const u=new URL(value);if(!/^https?:$/.test(u.protocol)||u.username||u.password||/(^|\.)tallermap\.es\.?$/i.test(u.hostname))return '';
 u.hash='';return u.href}catch{return ''}
};
const link=(text,url)=>Object.assign(node('a',text),{href:url,target:'_blank',rel:'noopener noreferrer'});
const normalized=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const db=()=>{if(document.body.dataset.authState!=='ready')throw Error('Inicia sesión como administrador.');return window.supabaseClient};
let rows=[],events=[],badges=new Set(),page=0,busy=false;
const table='tm_enlaces_historial';
async function all(query){
 const items=[];
 for(;;){
 const {data,error,count}=await query().range(items.length,items.length+499);
 if(error)throw error;
 items.push(...data);
 if(items.length>=count||!data.length)return items;
 }
}
function draw(){
 const latest=new Map(),months=new Map(),bySlug=new Map();
 el('log').replaceChildren();
 for(const event of events){
 const {slug,fecha,estado,origen}=event;
 const day=new Date(fecha).toLocaleDateString('sv-SE',{timeZone:'Europe/Madrid'}),month=day.slice(0,7);
 latest.set(slug+' '+origen,event);
 if(!months.has(month))months.set(month,{reviews:0,active:0});
 months.get(month).reviews++;
 const row=node('p',day+' · '+slug+' · '+estado+' · ');
 if(safe(origen))row.append(link(origen,safe(origen)));
 el('log').prepend(row);
 }
 const domains=new Set();let active=0,removed=0;
 for(const e of latest.values()){
 if(!bySlug.has(e.slug))bySlug.set(e.slug,[]);
 bySlug.get(e.slug).unshift(e);
 if(e.estado==='Activo'){active++;domains.add(new URL(e.origen).hostname.replace(/^www\./,''))}
 if(e.estado==='Retirado')removed++;
 }
 const running=new Map();
 for(const e of events){
 running.set(e.slug+' '+e.origen,e.estado);
 const month=new Date(e.fecha).toLocaleDateString('sv-SE',{timeZone:'Europe/Madrid'}).slice(0,7);
 months.get(month).active=[...running.values()].filter(s=>s==='Activo').length;
 }
 el('month').textContent=[...months].map(([m,v])=>m+' · '+v.reviews+' revisiones · '+v.active+' activos al cierre registrado').join(' | ')||'Sin revisiones registradas.';
 el('kpi').textContent=rows.length+' fichas · '+rows.filter(t=>t.url).length+' con URL externa · '+rows.filter(t=>badges.has(t.slug)).length+' con insignia · '+active+' enlaces activos en '+domains.size+' dominios · '+removed+' retirados';
 const f=el('filter').value,q=normalized(el('q').value.trim());
 const items=rows.filter(t=>{
 const h=bySlug.get(t.slug)||[];
 return normalized([t.nombre,t.ciudad,t.url,...h.map(e=>e.origen)].join(' ')).includes(q)&&
 (f==='Todos'||(f==='Con web'&&t.url)||(f==='Sin web'&&!t.url)||(f==='Sin revisar'&&t.url&&!h.length)||h.some(e=>e.estado===f))
 });
 page=Math.min(page,Math.max(0,Math.ceil(items.length/10)-1));
 el('list').replaceChildren();
 for(const t of items.slice(page*10,page*10+10)){
 const box=node('details','');box.style.cssText='padding:12px 0;border-bottom:1px solid #aaa6;overflow-wrap:anywhere';
 const h=bySlug.get(t.slug)||[];
 const summary=node('summary',[t.nombre,t.ciudad,...new Set(h.map(e=>e.estado))].join(' · '));summary.style.cursor='pointer';
 box.append(summary);
 const ficha='https://www.tallermap.es/talleres/'+encodeURIComponent(t.slug);
 box.append(link(badges.has(t.slug)?'Ver insignia':'Ver ficha',ficha+(badges.has(t.slug)?'#tm-voluntary-badge':'')));
 if(t.url)box.append(' · ',link(new URL(t.url).hostname,t.url));
 const form=node('div','');form.className='v4-actions';
 const input=node('input','');input.type='url';input.placeholder='https://… Página de origen';input.value=h[0]?.origen||t.url;input.setAttribute('aria-label','URL de origen');input.style.cssText='min-width:0;max-width:100%;flex:1 1 270px';
 const status=node('select','');status.setAttribute('aria-label','Resultado de la revisión');
 for(const s of ['Pendiente','Activo','Sin enlace','Retirado'])status.add(new Option(s,s));
 for(const e of h){
 const p=node('p',e.estado+' · ');if(safe(e.origen))p.append(link(e.origen,safe(e.origen)));
 const use=node('button','Revisar');use.type='button';use.className='v4-btn';use.onclick=()=>{input.value=e.origen;status.value=e.estado};p.append(' ',use);box.append(p);
 }
 const save=node('button','Guardar revisión');save.type='button';save.className='v4-btn v4-primary';
 const note=node('p','');note.setAttribute('role','status');
 save.onclick=async()=>{
 if(busy)return;
 const origen=safe(input.value.trim()),estado=status.value;
 if(!origen||origen.length>2048){note.textContent='Introduce una URL externa válida.';return}
 if(estado==='Retirado'&&!h.some(e=>e.origen===origen&&e.estado==='Activo')){note.textContent='Solo se puede retirar un enlace activo de esta misma URL.';return}
 busy=true;save.disabled=true;el('load').disabled=true;
 try{
 const {data,error}=await db().from(table).insert({slug:t.slug,origen,estado}).select().single();
 if(error)throw error;
 events.push(data);draw();el('msg').textContent='Revisión guardada para '+t.nombre+' · '+estado;
 }catch(e){note.textContent=e.message;el('msg').textContent=e.message}finally{busy=false;save.disabled=false;el('load').disabled=false}
 };
 form.append(input,status,save);box.append(form,note);el('list').append(box);
 }
 el('prev').disabled=!page;el('next').disabled=(page+1)*10>=items.length;
 el('page').textContent=items.length? (page*10+1)+'–'+Math.min(items.length,(page+1)*10)+' de '+items.length:'Sin resultados';
}
el('prev').onclick=()=>{page--;draw()};el('next').onclick=()=>{page++;draw()};
el('q').oninput=el('filter').onchange=()=>{page=0;draw()};
el('load').onclick=async()=>{
 if(busy)return;busy=true;el('load').disabled=true;el('msg').textContent='Cargando…';el('data').hidden=true;
 try{
 const client=db();
 const [ts,history,manifest]=await Promise.all([
 all(()=>client.from('talleres').select('nombre,ciudad,web,slug',{count:'exact'}).eq('activo',true).eq('estado','publicado').order('id')),
 all(()=>client.from(table).select('*',{count:'exact'}).order('id')),
 fetch('/js/insignias-publicadas.json',{cache:'no-store'}).then(r=>r.json())]);
 db();rows=ts.filter(t=>t.slug).map(t=>({...t,url:safe(t.web)})).sort((a,b)=>String(a.nombre).localeCompare(b.nombre,'es'));
 events=history;badges=new Set(manifest);page=0;draw();el('data').hidden=false;el('msg').textContent='Datos actualizados.';
 }catch(e){el('msg').textContent='No se pudo cargar el panel. '+e.message}finally{busy=false;el('load').disabled=false}
};
new MutationObserver(()=>{if(document.body.dataset.authState!=='ready'){rows=[];events=[];el('data').hidden=true;el('list').replaceChildren();el('log').replaceChildren();el('msg').textContent=''}}).observe(document.body,{attributes:true,attributeFilter:['data-auth-state']});
})();