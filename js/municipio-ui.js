(() => {
  "use strict";

  const asegurarConsentimiento = () => {
    if (window.__tallerMapCookieConsentLoaded || document.querySelector('script[src*="cookie-consent.js"]')) return;
    const script = document.createElement("script");
    script.src = "/js/cookie-consent.js?v=20260903-1";
    script.defer = true;
    document.head.appendChild(script);
  };

  asegurarConsentimiento();

  const form = document.getElementById("buscador-municipio");
  const select = document.getElementById("servicio");
  const list = document.getElementById("lista-talleres");
  if (!form || !select || !list) return;

  const slugify = value => String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("es")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  const cards = Array.from(list.querySelectorAll(".taller-card"));
  const counter = document.querySelector(".orden-talleres.mapa-estado");

  const cardMatchesService = (card, service) => {
    if (!service) return true;

    const completeServices = String(card.dataset.servicios || "")
      .split(/\s+/)
      .map(value => value.trim())
      .filter(Boolean);
    if (completeServices.includes(service)) return true;

    const visibleServices = Array.from(card.querySelectorAll(".especialidades span")).map(span => slugify(span.textContent));
    if (visibleServices.includes(service)) return true;

    const description = String(card.querySelector(".taller-descripcion")?.textContent || "").toLocaleLowerCase("es");
    return description.includes(service.toLocaleLowerCase("es"));
  };

  const openFilter = document.createElement("label");
  const openCheck = document.createElement("input");
  openCheck.type = "checkbox"; openCheck.id = "tm-abiertos-municipio";
  openCheck.checked = new URLSearchParams(location.search).get("abiertos") === "1";
  openFilter.style.cssText = "display:flex;align-items:center;gap:8px;margin:12px 0;cursor:pointer";
  openFilter.append(openCheck, document.createTextNode("Abiertos ahora (según horario publicado)"));
  form.after(openFilter);
  const openNote = document.createElement("p");
  openNote.textContent = "Los festivos y cierres excepcionales pueden variar. Confirma por teléfono.";
  openNote.hidden = true; openNote.style.fontSize = ".85rem"; openFilter.after(openNote);
  const minutes = (h,m) => Number(h)*60+Number(m);
  const slots = text => Array.from(text.matchAll(/\b([01]?\d|2[0-3]):([0-5]\d)\s*[-–—]\s*([01]?\d|2[0-4]):([0-5]\d)\b/g)).map(x=>[minutes(x[1],x[2]),minutes(x[3],x[4])]).filter(([a,b])=>a!==b && b<=1440);
  function openAt(card,now) {
    const parts = Object.fromEntries(new Intl.DateTimeFormat("es-ES",{timeZone:"Europe/Madrid",weekday:"long",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).formatToParts(now).map(p=>[p.type,p.value]));
    const days=["lunes","martes","miercoles","jueves","viernes","sabado","domingo"];
    const today=days.indexOf(slugify(parts.weekday)), t=minutes(parts.hour,parts.minute);
    if(today<0)return false;
    const schedule=new Map(Array.from(card.querySelectorAll(".taller-horario dt")).map(dt=>[slugify(dt.textContent),dt.nextElementSibling?.textContent||""]));
    return slots(schedule.get(days[today])||"").some(([a,b])=>b>a?t>=a&&t<b:t>=a) || slots(schedule.get(days[(today+6)%7])||"").some(([a,b])=>b<a&&t<b);
  }
  const favoriteKey="tm-favoritos-v1";
  const getFavorites=()=>{try{return JSON.parse(localStorage.getItem(favoriteKey)||"{}")}catch{return {}}};
  cards.forEach(card=>{
    const link=card.querySelector("h3 a.enlace-ficha-taller");
    if(!link)return;
    const path=new URL(link.href,location.href).pathname;
    if(!/^\/talleres\/[a-z0-9%_-]+(?:\.html)?$/i.test(path))return;
    const save=document.createElement("button");save.type="button";
    save.style.cssText="margin:8px 8px 0 0;padding:7px 10px;border:1px solid #b9c9d7;border-radius:8px;background:white;color:#12344b;cursor:pointer";
    const sync=()=>{const active=Object.prototype.hasOwnProperty.call(getFavorites(),path);save.textContent=active?"♥ Quitar favorito":"♡ Guardar favorito";save.setAttribute("aria-pressed",String(active));};
    sync();
    save.addEventListener("click",()=>{try{const fav=getFavorites();if(Object.prototype.hasOwnProperty.call(fav,path))delete fav[path];else fav[path]=link.textContent.trim();localStorage.setItem(favoriteKey,JSON.stringify(fav));sync()}catch{save.textContent="No se pudo guardar";}});
    const report=document.createElement("a");report.textContent="Comunicar un error";
    report.href="mailto:crodismedia@outlook.es?subject="+encodeURIComponent("Corrección de ficha TallerMap")+"&body="+encodeURIComponent("Taller: "+link.textContent.trim()+"\nFicha: "+link.href+"\nError encontrado: ");
    report.style.cssText="font-size:.85rem;display:inline-block;margin-top:8px";
    (card.querySelector(".taller-informacion")||card).append(save,report);
  });
  const applyFilter = (updateUrl = true) => {
    const service = String(select.value || "").trim();
    let visible = 0;
    const now = new Date();
    openNote.hidden = !openCheck.checked;

    cards.forEach(card => {
      const matches = cardMatchesService(card, service) && (!openCheck.checked || openAt(card,now));
      card.hidden = !matches;
      if (matches) visible += 1;
    });

    if (counter) counter.textContent = `${visible} ${visible === 1 ? "taller publicado" : "talleres publicados"}`;

    if (updateUrl) {
      const url = new URL(window.location.href);
      if (service) url.searchParams.set("servicio", service);
      else url.searchParams.delete("servicio");
      if (openCheck.checked) url.searchParams.set("abiertos","1"); else url.searchParams.delete("abiertos");
      history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
    }
  };

  openCheck.addEventListener("change",()=>applyFilter(true));
  setInterval(()=>{if(openCheck.checked)applyFilter(false)},60000);
  form.addEventListener("submit", event => {
    event.preventDefault();
    applyFilter(true);
    document.getElementById("talleres")?.scrollIntoView({ behavior: "smooth", block: "start" });
  });

  const initial = new URLSearchParams(window.location.search).get("servicio") || "";
  if (initial && Array.from(select.options).some(option => option.value === initial)) {
    select.value = initial;
    applyFilter(false);
  } else if (openCheck.checked) { applyFilter(false); }
})();
