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

  const applyFilter = (updateUrl = true) => {
    const service = String(select.value || "").trim();
    let visible = 0;

    cards.forEach(card => {
      const matches = cardMatchesService(card, service);
      card.hidden = !matches;
      if (matches) visible += 1;
    });

    if (counter) counter.textContent = `${visible} ${visible === 1 ? "taller publicado" : "talleres publicados"}`;

    if (updateUrl) {
      const url = new URL(window.location.href);
      if (service) url.searchParams.set("servicio", service);
      else url.searchParams.delete("servicio");
      history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
    }
  };

  form.addEventListener("submit", event => {
    event.preventDefault();
    applyFilter(true);
    document.getElementById("talleres")?.scrollIntoView({ behavior: "smooth", block: "start" });
  });

  const initial = new URLSearchParams(window.location.search).get("servicio") || "";
  if (initial && Array.from(select.options).some(option => option.value === initial)) {
    select.value = initial;
    applyFilter(false);
  }
})();
