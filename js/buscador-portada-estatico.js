(() => {
  "use strict";

  const form = document.getElementById("formulario-buscador-publico");
  const input = document.getElementById("poblacion");
  const service = document.getElementById("servicio");
  const controls = input?.closest(".poblacion-controles");
  const status = document.getElementById("estado-buscador-portada");
  const catalog = Array.isArray(window.TallerMapMunicipiosEstaticos)
    ? window.TallerMapMunicipiosEstaticos
    : [];

  if (!form || !input || !service || !controls || !catalog.length) return;

  const serviceGroups = [
    ["Mecánica y mantenimiento", [
      ["mecanica-general", "Mecánica general"],
      ["mantenimiento-programado", "Revisión y mantenimiento programado"],
      ["cambio-aceite-filtros", "Cambio de aceite y filtros"],
      ["pre-itv", "Revisión Pre-ITV"],
      ["frenos", "Frenos"],
      ["embrague", "Embrague"],
      ["correa-distribucion", "Correa de distribución"],
      ["cadena-distribucion", "Cadena de distribución"],
      ["reparacion-motor", "Reparación de motor"],
      ["sistema-refrigeracion", "Sistema de refrigeración"],
      ["escape-catalizador", "Escape y catalizador"],
      ["caja-cambios", "Caja de cambios"],
      ["filtro-particulas-dpf-fap", "Filtro de partículas DPF/FAP"],
      ["turbo", "Turbo"],
      ["inyeccion-diesel", "Inyección diésel"],
      ["inyeccion-gasolina", "Inyección gasolina"],
      ["descarbonizacion-motor", "Descarbonización de motor"],
      ["caja-cambios-automatica-dsg", "Caja de cambios automática / DSG"],
      ["sistema-scr-adblue", "Sistema SCR / AdBlue"],
      ["mantenimiento-flotas", "Mantenimiento de flotas"],
      ["mecanica-rapida", "Mecánica rápida"]
    ]],
    ["Neumáticos, dirección y suspensión", [
      ["neumaticos", "Neumáticos"],
      ["alineacion-direccion", "Alineación y dirección"],
      ["equilibrado-ruedas", "Equilibrado de ruedas"],
      ["suspension-amortiguadores", "Suspensión y amortiguadores"],
      ["direccion", "Sistema de dirección"],
      ["reparacion-llantas", "Reparación de llantas"]
    ]],
    ["Electricidad y diagnosis", [
      ["diagnosis-electronica", "Diagnosis electrónica"],
      ["electricidad-automovil", "Electricidad del automóvil"],
      ["baterias", "Baterías"],
      ["alternador-motor-arranque", "Alternador y motor de arranque"],
      ["centralitas-electronica", "Centralitas y electrónica"],
      ["sistemas-adas", "Sistemas ADAS y ayudas a la conducción"],
      ["llaves-codificacion", "Llaves y codificación"],
      ["reprogramacion-centralita", "Reprogramación de centralita"],
      ["tacografo", "Tacógrafo"]
    ]],
    ["Carrocería y cristales", [
      ["chapa-pintura", "Chapa y pintura"],
      ["carroceria", "Reparación de carrocería"],
      ["lunas-cristales", "Lunas y cristales"],
      ["desabollado-sin-pintura", "Desabollado sin pintura"],
      ["tapiceria", "Tapicería"],
      ["tintado-lunas", "Tintado de lunas"],
      ["pulido-restauracion-faros", "Pulido y restauración de faros"]
    ]],
    ["Climatización", [
      ["aire-acondicionado", "Aire acondicionado"],
      ["calefaccion-climatizacion", "Calefacción y climatización"]
    ]],
    ["Híbridos y eléctricos", [
      ["hibridos-electricos", "Vehículos híbridos y eléctricos"],
      ["baterias-alta-tension", "Baterías de alta tensión"],
      ["cargadores-vehiculo-electrico", "Cargadores para vehículo eléctrico"]
    ]],
    ["Vehículos especiales", [
      ["furgonetas", "Furgonetas"],
      ["vehiculos-industriales", "Vehículos industriales"],
      ["autocaravanas", "Autocaravanas"],
      ["vehiculos-4x4", "Vehículos 4x4"],
      ["motocicletas", "Motocicletas"],
      ["vehiculos-clasicos", "Vehículos clásicos"]
    ]],
    ["Personalización y multimedia", [
      ["equipos-sonido", "Equipos de sonido y audio para automóvil"],
      ["multimedia-navegacion", "Pantallas, multimedia y navegación"],
      ["vinilos-rotulacion", "Vinilos y rotulación"],
      ["wrapping", "Wrapping integral y cambio de color"],
      ["tuning-personalizacion", "Tuning y personalización"],
      ["iluminacion-automovil", "Iluminación y sistemas LED"]
    ]],
    ["Otros servicios", [
      ["grua-asistencia", "Grúa y asistencia en carretera"],
      ["lavado-detailing", "Lavado y detailing"],
      ["montaje-accesorios", "Montaje de accesorios"],
      ["homologaciones", "Homologaciones"],
      ["instalacion-glp", "Instalación y mantenimiento GLP"],
      ["recogida-entrega", "Recogida y entrega del vehículo"],
      ["gestion-traslado-itv", "Gestión y traslado a ITV"]
    ]],
    ["Concesionario y compraventa", [
      ["venta-vehiculos-nuevos", "Venta de vehículos nuevos"],
      ["venta-vehiculos-ocasion", "Venta de vehículos de ocasión"],
      ["recambios-originales", "Recambios originales"],
      ["garantia-oficial", "Garantía oficial y campañas de marca"],
      ["vehiculo-sustitucion", "Vehículo de sustitución"],
      ["tasacion-vehiculos", "Tasación de vehículos"]
    ]]
  ];

  // Solo estas especialidades tienen actualmente una landing estática publicada.
  // El resto siguen disponibles como filtro cuando se selecciona un municipio.
  const staticServicePages = new Set([
    "aire-acondicionado", "alineacion-direccion", "alternador-motor-arranque", "baterias",
    "cadena-distribucion", "caja-cambios", "calefaccion-climatizacion", "cambio-aceite-filtros",
    "carroceria", "centralitas-electronica", "chapa-pintura", "correa-distribucion",
    "diagnosis-electronica", "electricidad-automovil", "embrague", "equilibrado-ruedas",
    "escape-catalizador", "frenos", "hibridos-electricos", "lunas-cristales",
    "mecanica-general", "neumaticos", "pre-itv", "reparacion-motor",
    "sistema-refrigeracion", "suspension-amortiguadores",
    "turbo", "filtro-particulas-dpf-fap", "inyeccion-diesel",
    "caja-cambios-automatica-dsg", "sistemas-adas"
  ]);

  const populateServiceSelect = () => {
    const previous = service.value;
    service.replaceChildren(new Option("Todos los servicios", ""));
    serviceGroups.forEach(([label, items]) => {
      const group = document.createElement("optgroup");
      group.label = label.toLocaleUpperCase("es");
      [...items]
        .sort((a, b) => a[1].localeCompare(b[1], "es", { sensitivity: "base" }))
        .forEach(([value, text]) => group.appendChild(new Option(text, value)));
      service.appendChild(group);
    });
    if (previous && [...service.options].some(option => option.value === previous)) {
      service.value = previous;
    }
  };

  populateServiceSelect();

  // Las páginas de servicio pasan el filtro mediante el fragmento #servicio=...
  // para evitar crear URLs rastreables duplicadas con ?servicio= en la portada.
  const initialServiceFromHash = (() => {
    const match = String(window.location.hash || "").match(/^#servicio=([a-z0-9-]+)$/i);
    return match ? match[1].toLocaleLowerCase("es") : "";
  })();

  if (initialServiceFromHash && [...service.options].some(option => option.value === initialServiceFromHash)) {
    service.value = initialServiceFromHash;
    window.requestAnimationFrame(() => {
      form.scrollIntoView({ behavior: "smooth", block: "center" });
      input.focus({ preventScroll: true });
      setStatus(`Servicio seleccionado: ${service.options[service.selectedIndex]?.text || initialServiceFromHash}. Escribe una población o código postal.`);
    });
  }

  const normalize = value => String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("es")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  const province = code => ({
    "03": "Alicante / Alacant",
    "12": "Castellón / Castelló",
    "46": "Valencia / València"
  }[String(code || "").slice(0, 2)] || "Comunidad Valenciana");

  const prepared = catalog.map(item => ({
    ...item,
    searchName: normalize(item.nombre),
    aliases: [...String(item.nombre || "").split("/"), ...(Array.isArray(item.aliases) ? item.aliases.flatMap(value => String(value).split("/")) : [])].map(normalize).filter(Boolean),
    postales: Array.isArray(item.postales) ? item.postales : []
  }));

  let suggestions = document.getElementById("sugerencias-poblacion");
  if (!suggestions) {
    suggestions = document.createElement("div");
    suggestions.id = "sugerencias-poblacion";
    suggestions.setAttribute("role", "listbox");
    suggestions.setAttribute("aria-label", "Sugerencias de población");
    suggestions.hidden = true;
    controls.appendChild(suggestions);
  }

  let locationButton = document.getElementById("usar-mi-ubicacion");
  if (!locationButton) {
    locationButton = document.createElement("button");
    locationButton.type = "button";
    locationButton.id = "usar-mi-ubicacion";
    locationButton.className = "boton";
    locationButton.textContent = "Usar mi ubicación";
    controls.appendChild(locationButton);
  }

  let locationStatus = document.getElementById("estado-ubicacion");
  if (!locationStatus) {
    locationStatus = document.createElement("small");
    locationStatus.id = "estado-ubicacion";
    locationStatus.setAttribute("aria-live", "polite");
    controls.appendChild(locationStatus);
  }

  const setStatus = (message, showDirectoryLink = false) => {
    if (!status) return;
    status.replaceChildren(document.createTextNode(message));
    if (showDirectoryLink) {
      status.append(document.createTextNode(" "));
      const link = document.createElement("a");
      link.href = "/municipios/";
      link.textContent = "Ver todos los municipios";
      status.appendChild(link);
    }
    status.hidden = !message;
  };

  const closeSuggestions = () => {
    suggestions.replaceChildren();
    suggestions.hidden = true;
    input.setAttribute("aria-expanded", "false");
  };

  const destination = item => {
    const url = new URL(item.ruta, window.location.origin);
    if (service.value) url.searchParams.set("servicio", service.value);
    if (document.getElementById("tm-abiertos")?.getAttribute("aria-pressed") === "true") url.searchParams.set("abiertos", "1");
    url.hash = "talleres";
    return `${url.pathname}${url.search}${url.hash}`;
  };

  const selectMunicipality = item => {
    input.value = item.nombre;
    input.dataset.rutaMunicipio = item.ruta;
    closeSuggestions();
    setStatus(`Población seleccionada: ${item.nombre}.`);
    input.focus();
  };

  const matching = rawTerm => {
    const term = normalize(rawTerm);
    if (!term) return [];
    const digits = String(rawTerm || "").replace(/\D/g, "");

    return prepared.filter(item =>
      item.searchName.includes(term)
      || item.aliases.some(alias => alias.includes(term))
      || (digits.length === 5 && item.postales.includes(digits))
    );
  };

  const exactMatching = rawTerm => {
    const term = normalize(rawTerm);
    const digits = String(rawTerm || "").replace(/\D/g, "");

    return prepared.filter(item =>
      item.searchName === term
      || item.aliases.includes(term)
      || (digits.length === 5 && item.postales.includes(digits))
    );
  };

  const renderSuggestions = items => {
    suggestions.replaceChildren();
    if (!items.length) {
      closeSuggestions();
      return;
    }

    items.slice(0, 8).forEach(item => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "sugerencia-poblacion";
      button.setAttribute("role", "option");

      const name = document.createElement("strong");
      name.textContent = item.nombre;
      const detail = document.createElement("span");
      const postales = item.postales.length ? ` · CP ${item.postales.join(", ")}` : "";
      detail.textContent = `${province(item.codigo)}${postales}`;

      button.append(name, detail);
      button.addEventListener("pointerdown", event => event.preventDefault());
      button.addEventListener("click", () => selectMunicipality(item));
      suggestions.appendChild(button);
    });

    suggestions.hidden = false;
    input.setAttribute("aria-expanded", "true");
  };

  const locateMunicipality = () => {
    if (locationButton.disabled) return;
    if (!navigator.geolocation) {
      locationStatus.textContent = "Este navegador no permite obtener la ubicación.";
      return;
    }
    locationButton.disabled = true;
    locationButton.textContent = "Localizando…";
    locationStatus.textContent = "Buscando tu ubicación…";
    const finish = () => {
      locationButton.disabled = false;
      locationButton.textContent = "Usar mi ubicación";
    };
    const resolvePosition = async position => {
      let timer;
      try {
        const { latitude, longitude, accuracy } = position.coords;
        if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) throw new Error("Coordenadas no válidas");
        const approximate = !Number.isFinite(accuracy) || accuracy > 1000;
        locationStatus.textContent = "Identificando tu población…";
        const params = new URLSearchParams({latitude: String(latitude), longitude: String(longitude), localityLanguage: "es"});
        const controller = new AbortController();
        timer = setTimeout(() => controller.abort(), 12000);
        const response = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?${params}`, {headers: {Accept: "application/json"}, signal: controller.signal});
        if (!response.ok) throw new Error("No se pudo identificar la población");
        const place = await response.json();
        if (place.countryCode && String(place.countryCode).toUpperCase() !== "ES") {
          locationStatus.textContent = "Tu ubicación está fuera de la zona de cobertura de TallerMap.";
          return;
        }
        const names = [place.locality, place.city].map(value => String(value || "").trim()).filter(Boolean);
        const postcode = String(place.postcode || "").match(/\b\d{5}\b/)?.[0] || "";
        const localMatches = names.length ? exactMatching(names[0]) : [];
        const cityMatches = names.length > 1 ? exactMatching(names[1]) : [];
        const postalMatches = postcode ? exactMatching(postcode) : [];
        const unique = items => items.length === 1 ? items[0] : null;
        const intersection = items => items.filter(item => postalMatches.some(postal => postal.ruta === item.ruta));
        const item = unique(intersection(localMatches)) || unique(intersection(cityMatches)) || unique(localMatches) || unique(postalMatches) || unique(cityMatches);
        if (!item) {
          if (names.length) {
            input.value = names[0];
            delete input.dataset.rutaMunicipio;
            renderSuggestions(matching(names[0]));
          }
          throw new Error("No se pudo asociar la ubicación a un municipio");
        }
        const conflictingPostcode = postalMatches.length > 0 && !postalMatches.some(postal => postal.ruta === item.ruta);
        input.value = item.nombre;
        input.dataset.rutaMunicipio = item.ruta;
        closeSuggestions();
        if (approximate || conflictingPostcode) {
          locationStatus.textContent = `Ubicación aproximada: ${item.nombre}. Confirma pulsando Buscar talleres.`;
          setStatus(`Población sugerida: ${item.nombre}.`);
          return;
        }
        locationStatus.textContent = `Ubicación detectada: ${item.nombre}.`;
        setStatus(`Abriendo talleres de ${item.nombre}.`);
        window.location.assign(destination(item));
      } catch (error) {
        locationStatus.textContent = "No se pudo identificar tu municipio. Vuelve a intentarlo o escribe la población o el código postal.";
      } finally {
        if (timer !== undefined) clearTimeout(timer);
        finish();
      }
    };
    const onError = error => {
      finish();
      locationStatus.textContent = error?.code === 1
        ? "Permiso de ubicación denegado. Actívalo en los ajustes del navegador."
        : "No se pudo obtener tu ubicación. Activa la ubicación del dispositivo y vuelve a intentarlo.";
    };
    try {
      navigator.geolocation.getCurrentPosition(resolvePosition, error => {
        if (error?.code === 1) return onError(error);
        try {
          navigator.geolocation.getCurrentPosition(resolvePosition, onError, {enableHighAccuracy: false, timeout: 10000, maximumAge: 60000});
        } catch (retryError) { onError(retryError); }
      }, {enableHighAccuracy: true, timeout: 15000, maximumAge: 0});
    } catch (error) { onError(error); }
  };

  locationButton.addEventListener("click", locateMunicipality);
  document.getElementById("tm-cerca")?.addEventListener("click", () => {
    document.getElementById("tm-abiertos")?.setAttribute("aria-pressed", "false");
    locationButton.click();
    locationButton.scrollIntoView({block:"center"});
  });
  const openButton = document.getElementById("tm-abiertos");
  openButton?.addEventListener("click", () => {
    const active = openButton.getAttribute("aria-pressed") !== "true";
    openButton.setAttribute("aria-pressed", String(active));
    setStatus(active ? "Abiertos ahora: indica tu población o utiliza tu ubicación." : "Filtro de abiertos ahora desactivado.");
    input.focus();
  });
  document.getElementById("tm-gruas")?.addEventListener("click", () => {
    const option = Array.from(service.options).find(o => o.value === "grua-asistencia");
    if (option) service.value = option.value;
    openButton?.setAttribute("aria-pressed", "false");
    setStatus("Indica tu población o utiliza tu ubicación para buscar asistencia y grúas.");
    input.focus();
  });
  const favButton = document.getElementById("tm-favoritos");
  const favPanel = document.getElementById("tm-favoritos-lista");
  function renderFavorites() {
    if (!favPanel) return;
    favPanel.replaceChildren();
    let entries;
    try { entries = JSON.parse(localStorage.getItem("tm-favoritos-v1") || "{}"); } catch { favPanel.textContent = "No se puede acceder a los favoritos de este navegador."; return; }
    const items = Object.entries(entries).filter(([url,name]) => /^\/talleres\/[a-z0-9%_-]+(?:\.html)?$/i.test(url) && typeof name === "string");
    if (!items.length) { favPanel.textContent = "Todavía no tienes favoritos. Busca un taller por población y pulsa Guardar favorito."; return; }
    const list = document.createElement("ul");
    items.forEach(([url,name]) => {
      const li = document.createElement("li"), link = document.createElement("a"), remove = document.createElement("button");
      link.href = url; link.textContent = name; remove.type = "button"; remove.textContent = "Quitar";
      remove.addEventListener("click", () => { try { delete entries[url]; localStorage.setItem("tm-favoritos-v1",JSON.stringify(entries)); renderFavorites(); } catch { favPanel.textContent="No se pudo actualizar el favorito."; } });
      li.append(link,remove); list.append(li);
    }); favPanel.append(list);
  }
  favButton?.addEventListener("click", () => { if (!favPanel) return; favPanel.hidden = !favPanel.hidden; favButton.setAttribute("aria-expanded",String(!favPanel.hidden)); if (!favPanel.hidden) renderFavorites(); });
  window.addEventListener("pageshow", () => { if (favPanel && !favPanel.hidden) renderFavorites(); });

  input.addEventListener("input", () => {
    locationStatus.textContent = "";
    delete input.dataset.rutaMunicipio;
    setStatus("");
    const term = normalize(input.value);
    if (term.length < 2) return closeSuggestions();
    renderSuggestions(matching(input.value));
  });

  input.addEventListener("keydown", event => {
    if (event.key === "Escape") closeSuggestions();
    if (event.key !== "ArrowDown" || suggestions.hidden) return;
    event.preventDefault();
    suggestions.querySelector("button")?.focus();
  });

  suggestions.addEventListener("keydown", event => {
    const buttons = [...suggestions.querySelectorAll("button")];
    const current = buttons.indexOf(document.activeElement);
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const offset = event.key === "ArrowDown" ? 1 : -1;
      buttons[Math.max(0, Math.min(buttons.length - 1, current + offset))]?.focus();
    }
    if (event.key === "Escape") {
      closeSuggestions();
      input.focus();
    }
  });

  document.addEventListener("pointerdown", event => {
    if (!controls.contains(event.target)) closeSuggestions();
  });

  form.addEventListener("submit", event => {
    event.preventDefault();
    const term = input.value.trim();

    if (!term) {
      if (document.getElementById("tm-abiertos")?.getAttribute("aria-pressed") === "true") {
        setStatus("Indica una población o utiliza tu ubicación para ver los talleres abiertos.");
        input.focus();
        return;
      }
      const selectedService = String(service.value || "").trim();
      if (!selectedService) {
        window.location.assign("/municipios/");
        return;
      }

      if (staticServicePages.has(selectedService)) {
        window.location.assign(`/servicios/${encodeURIComponent(selectedService)}.html`);
        return;
      }

      setStatus("Para filtrar por este servicio, escribe una población o código postal.");
      input.focus();
      return;
    }

    const selected = prepared.find(item => item.ruta === input.dataset.rutaMunicipio);
    const exact = selected ? [selected] : exactMatching(term);

    if (exact.length === 1) {
      window.location.assign(destination(exact[0]));
      return;
    }

    const candidates = exact.length ? exact : matching(term);
    if (candidates.length === 1) {
      window.location.assign(destination(candidates[0]));
      return;
    }
    renderSuggestions(candidates);
    setStatus(
      candidates.length
        ? "Selecciona una población de la lista para abrir su página estática."
        : "No encontramos esa población o código postal.",
      !candidates.length
    );
  });
})();
