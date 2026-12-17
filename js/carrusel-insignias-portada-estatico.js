/* TallerMap: version sin peticion de datos. Las 30 marcas principales estan en el HTML. */
(function(){
  'use strict';
  const seccion=document.getElementById('tm-carrusel-marcas');
  if(!seccion)return;
  const tira=seccion.querySelector('.tm-marcas-tira');
  const primera=seccion.querySelector('.tm-marcas-bloque');
  const ventana=seccion.querySelector('.tm-marcas-ventana');
  if(!tira||!primera||!ventana)return;
  const botones=primera.querySelectorAll('.tm-marca-boton');
  if(botones.length<2)return;

  /* Mantener las marcas en HTML y duplicar solo para cerrar el ciclo. */
  primera.querySelectorAll('img').forEach(img=>{img.loading='eager';img.draggable=false;});
  const copia=primera.cloneNode(true);
  copia.classList.add('tm-marcas-duplicado');
  copia.removeAttribute('role');
  copia.removeAttribute('aria-label');
  copia.setAttribute('aria-hidden','true');
  copia.querySelectorAll('.tm-marca-boton').forEach(b=>{b.tabIndex=-1;});
  tira.appendChild(copia);
  seccion.classList.add('tm-marcas-nativo','tm-marcas-listo');

  const items=Array.from(tira.querySelectorAll('.tm-marca-item'));
  const reducido=window.matchMedia('(prefers-reduced-motion: reduce)');
  let ciclo=0,paso=0,base=0,ancho=0,central=null;
  let posicion=ventana.scrollLeft,ultimo=0,esperar=0,propio=posicion;
  let visible=true,tocando=false,raton=null,suprimirHasta=0,frame=0;
  const velocidad=28; // pixeles por segundo, independiente del tamaño de pantalla
  function destacar(){
    if(!paso)return;
    const indice=Math.max(0,Math.min(items.length-1,Math.round((ventana.scrollLeft+ancho/2-base)/paso)));
    const nuevo=items[indice];
    if(nuevo!==central){
      if(central)central.classList.remove('tm-en-centro');
      central=nuevo;
      if(central)central.classList.add('tm-en-centro');
    }
  }
  function medir(){
    ciclo=primera.getBoundingClientRect().width;
    ancho=ventana.clientWidth;
    paso=items[1].getBoundingClientRect().left-items[0].getBoundingClientRect().left;
    base=items[0].getBoundingClientRect().left-ventana.getBoundingClientRect().left+ventana.scrollLeft+items[0].getBoundingClientRect().width/2;
    posicion=propio=ventana.scrollLeft;
    destacar();
  }
  function pausa(ms=1500){esperar=performance.now()+ms;ultimo=0;}
  function mover(x){
    ventana.scrollLeft=x;
    propio=ventana.scrollLeft;
    destacar();
  }
  function tick(t){
    frame=0;
    if(document.hidden||!visible||reducido.matches)return;
    const dt=ultimo?Math.min(t-ultimo,64)/1000:0;
    ultimo=t;
    const enfocado=ventana.contains(document.activeElement)&&document.activeElement.matches(':focus-visible');
    if(ciclo>ancho&&!tocando&&!raton&&!enfocado&&t>=esperar&&!seccion.classList.contains('tm-marcas-ampliando')){
      if(Math.abs(ventana.scrollLeft-propio)>1){posicion=ventana.scrollLeft;pausa();}
      else{
        posicion+=velocidad*dt;
        if(posicion>=ciclo)posicion%=ciclo;
        mover(posicion);
      }
    }else{posicion=ventana.scrollLeft;}
    frame=requestAnimationFrame(tick);
  }
  function activar(){
    if(!frame&&!document.hidden&&visible&&!reducido.matches){ultimo=0;frame=requestAnimationFrame(tick);}
  }
  ventana.addEventListener('scroll',()=>{
    if(Math.abs(ventana.scrollLeft-propio)>1){posicion=propio=ventana.scrollLeft;pausa();}
    destacar();
  },{passive:true});
  ventana.addEventListener('touchstart',()=>{tocando=true;pausa();},{passive:true});
  function finToque(e){if(!e.touches.length){tocando=false;pausa();}}
  ventana.addEventListener('touchend',finToque,{passive:true});
  ventana.addEventListener('touchcancel',finToque,{passive:true});
  ventana.addEventListener('wheel',()=>pausa(),{passive:true});
  ventana.addEventListener('pointerdown',e=>{
    if(e.pointerType!=='mouse'||e.button!==0)return;
    raton={id:e.pointerId,x:e.clientX,scroll:ventana.scrollLeft,arrastre:false};
    pausa();
  });
  ventana.addEventListener('pointermove',e=>{
    if(!raton||e.pointerId!==raton.id)return;
    const dx=e.clientX-raton.x;
    if(!raton.arrastre&&Math.abs(dx)<6)return;
    if(!raton.arrastre){raton.arrastre=true;ventana.setPointerCapture(e.pointerId);}
    e.preventDefault();mover(raton.scroll-dx);
  });
  function finRaton(e){
    if(!raton||e.pointerId!==raton.id)return;
    if(raton.arrastre)suprimirHasta=performance.now()+350;
    raton=null;pausa();
  }
  window.addEventListener('pointerup',finRaton);
  window.addEventListener('pointercancel',finRaton);
  ventana.addEventListener('lostpointercapture',finRaton);
  ventana.addEventListener('dragstart',e=>e.preventDefault());
  if('ResizeObserver' in window)new ResizeObserver(medir).observe(ventana);
  else window.addEventListener('resize',medir);
  if('IntersectionObserver' in window)new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;activar();}).observe(seccion);
  document.addEventListener('visibilitychange',()=>{ultimo=0;activar();});
  function cambioMovimiento(){medir();activar();}
  if(reducido.addEventListener)reducido.addEventListener('change',cambioMovimiento);
  else if(reducido.addListener)reducido.addListener(cambioMovimiento);
  medir();activar();

  const overlay=document.createElement('div');
  overlay.className='tm-logo-overlay';
  overlay.setAttribute('role','dialog');
  overlay.setAttribute('aria-modal','true');
  overlay.setAttribute('aria-hidden','true');
  overlay.setAttribute('aria-labelledby','tm-logo-nombre');
  overlay.setAttribute('aria-describedby','tm-logo-instruccion');
  overlay.inert=true;
  overlay.innerHTML=
    '<div class="tm-logo-panel">'+
    '<button class="tm-logo-ampliado" type="button" aria-label="Cerrar insignia ampliada">'+
    '<img alt="" width="420" height="320" decoding="async"></button>'+
    '<strong class="tm-logo-nombre" id="tm-logo-nombre"></strong>'+
    '<p class="tm-logo-instruccion" id="tm-logo-instruccion">Toca de nuevo la insignia para cerrarla</p>'+
    '</div>';
  document.body.appendChild(overlay);
  const grande=overlay.querySelector('.tm-logo-ampliado');
  const imagen=grande.querySelector('img');
  const titulo=overlay.querySelector('.tm-logo-nombre');
  let origen=null;
  let overflowAnterior='';

  function abrir(boton){
    const figura=boton.closest('.tm-marca-item');
    const img=boton.querySelector('img');
    if(!figura||!img)return;
    const marca=figura.querySelector('figcaption').textContent.trim();
    if(!marca||!img.src)return;
    origen=boton;
    titulo.textContent=marca;
    imagen.src=img.currentSrc||img.src;
    imagen.alt='Insignia de '+marca;
    grande.setAttribute('aria-label','Cerrar insignia de '+marca);
    overflowAnterior=document.body.style.overflow;
    document.body.style.overflow='hidden';
    seccion.classList.add('tm-marcas-ampliando');
    overlay.inert=false;
    overlay.setAttribute('aria-hidden','false');
    overlay.classList.add('abierto');
    grande.focus({preventScroll:true});
  }
  function cerrar(){
    if(!overlay.classList.contains('abierto'))return;
    overlay.classList.remove('abierto');
    overlay.setAttribute('aria-hidden','true');
    overlay.inert=true;
    seccion.classList.remove('tm-marcas-ampliando');
    document.body.style.overflow=overflowAnterior;
    if(origen&&origen.isConnected)origen.focus({preventScroll:true});
    origen=null;
  }

  ventana.addEventListener('click',function(evento){
    if(performance.now()<suprimirHasta){evento.preventDefault();return;}
    const boton=evento.target.closest('.tm-marca-boton');
    if(boton&&ventana.contains(boton))abrir(boton);
  });
  grande.addEventListener('click',cerrar);
  overlay.addEventListener('click',function(evento){
    if(evento.target===overlay||evento.target.classList.contains('tm-logo-panel'))cerrar();
  });
  document.addEventListener('keydown',function(evento){
    if(!overlay.classList.contains('abierto'))return;
    if(evento.key==='Escape'){evento.preventDefault();cerrar();}
    if(evento.key==='Tab'){evento.preventDefault();grande.focus({preventScroll:true});}
  });
})();