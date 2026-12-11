import { verifiedWorkshopRoute, workshopRoute } from "./municipal-workshop-route.mjs";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const CSV = path.join(ROOT, "datos", "municipios.csv");
const NAMES = JSON.parse(fs.readFileSync(path.join(ROOT, "scripts", "municipios-nombres-castellanos.json"), "utf8"));
const replacementsProvince = [
  ["Alicante/Alacant", "Alicante"],
  ["Alicante / Alacant", "Alicante"],
  ["Castellón/Castelló", "Castellon"],
  ["Castellón / Castelló", "Castellon"],
  ["Valencia/València", "Valencia"],
  ["Valencia / València", "Valencia"],
  ["Castellón", "Castellon"]
];

function entities(s) {
  return String(s).replaceAll("&", "&amp;").replaceAll("'", "&#39;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}
function variants(s) {
  return [...new Set([s, s.replaceAll("'", "&#x27;"), s.replaceAll("'", "&#39;"), s.replaceAll("'", "&apos;")])];
}
function canonicalize(s, original, name) {
  let out = s;
  for (const [a,b] of replacementsProvince) out = out.replaceAll(a,b);
  const suffix = name.slice(original.length);
  if (name.startsWith(original) && /^\p{L}+$/u.test(original) && /^\p{L}$/u.test(suffix)) {
    const municipalName = new RegExp(`(?<![\\p{L}])${original}${suffix}*(?![\\p{L}])`, "gu");
    out = out.replace(municipalName, name);
  } else {
    for (const a of variants(original)) {
      if (a !== name) out = out.replaceAll(a, entities(a) === a ? name : entities(name));
    }
  }
  // The Valencia page previously used "Valencia y València" in editorial text.
  out = out.replaceAll(name + " y " + name, name).replaceAll(name + "/" + name, name);
  return out;
}
function cleanAlicanteAddress(location) {
  return location
    .replace(/\b(\d{5})[.,]?\s+(?:Alacant|Alicante)(?:,\s*Alicante)?,\s*\1(?=,\s*Alicante$|,\s*Alicante,\s*Alicante$)/gi, "$1")
    .replace(/,\s*Alicante,\s*Alicante$/i, ", Alicante");
}
function titleFor(name) {
  const first = "Talleres mecánicos en " + name + " | TallerMap";
  if (first.length <= 65) return first;
  const next = "Talleres en " + name + " | TallerMap";
  return next.length <= 65 ? next : name + " | TallerMap";
}
function normalizeWorkshopActions(contacts) {
  const links = contacts
    .replace(/>Ver servicios<\/a>/g, ">Ver ficha</a>")
    .replace(/aria-label="Ver servicios de /g, 'aria-label="Ver ficha de ')
    .replace(/>Abrir en Google Maps<\/a>/g, ">Cómo llegar</a>")
    .replace(/https:\/\/www\.google\.com\/maps\/search\/\?api=1&amp;query=/g,
      "https://www.google.com/maps/dir/?api=1&amp;destination=");

  return links.replace(
    /(<a\b[^>]*class="enlace-ficha-taller"[^>]*>Ver ficha<\/a>)(\s*)(<a\b[^>]*class="accion-mapa"[^>]*>Cómo llegar<\/a>)/g,
    "$3$2$1"
  );
}

function placeWorkshopActions(card) {
  const actions = card.match(/<div class="taller-pie">\s*<span class="taller-contactos">[\s\S]*?<\/span>\s*<\/div>/);
  const address = card.match(/<p class="ubicacion">[\s\S]*?<\/p>/);
  if (!actions || !address) return card;
  return card.replace(actions[0], "").replace(address[0], () => address[0] + actions[0]);
}

function alignWorkshopRoute(card) {
  const slug = card.match(/^<article\b[^>]*\bdata-taller-slug="([^"]+)"/i)?.[1];
  const verified = verifiedWorkshopRoute(slug);
  if (verified) {
    return card.replace(/(<a class="accion-mapa" href=")https:\/\/www\.google\.com\/maps\/dir\/\?[^"]+(")/,
      (_match, opening, closing) => opening + verified.replaceAll("&", "&amp;") + closing);
  }
  const address = card.match(/<p class="ubicacion">\s*(?:⌖\s*)?([^<]+)<\/p>/);
  if (!address) return card;

  const entities = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", "#39": "'" };
  const decoded = address[1].replace(/&(amp|lt|gt|quot|apos|#39);/g, (_, key) => entities[key]);
  const route = workshopRoute(decoded);
  if (!route) return card;

  return card.replace(
    /(<a class="accion-mapa" href=")https:\/\/www\.google\.com\/maps\/dir\/\?api=1&amp;destination=([^"&]+)(")/,
    (match, opening, destination, closing) => {
      if (/^-?\d+(?:\.\d+)?(?:%2C|,)(?:%20)?-?\d+(?:\.\d+)?$/i.test(destination)) return match;
      return opening + route.replace("&", "&amp;") + closing;
    }
  );
}

function fixMunicipality(html, original, newName, fileName) {
  const originalCanonical = html.match(/<link\b[^>]*\brel="canonical"[^>]*\bhref="([^"]+)"/i)?.[1];
  if (!originalCanonical) throw Error("Falta canonical en " + fileName);
  const originalCards = (html.match(/<article\b[^>]*class="[^"]*\btaller-card\b/g) || []).length;
  const stored = [];
  const isAlicante = path.basename(fileName) === "alacant-alicante-03014.html";
  // Workshop names/descriptions remain verbatim. Only geographic labels are changed.
  let out = html.replace(/<article\b[^>]*class="[^"]*\btaller-card\b[^"]*>[\s\S]*?<\/article>/gi, block => {
    const updated = block.replace(/(<p class="ubicacion">)([\s\S]*?)(<\/p>)/gi, (_all, opening, location, closing) => {
      const label = canonicalize(location, original, newName);
      return opening + label + closing;
    });
    stored.push(updated);
    return "PLACEHOLDER_TALLERMAP_CARD_" + (stored.length - 1) + "_END";
  });
  out = canonicalize(out, original, newName);
  const isCapital = /(?:^|\/)(?:valencia-46250|alacant-alicante-03014)\.html$/.test(fileName);
  const titleName = path.basename(fileName) === "castello-de-la-plana-castellon-de-la-plana-12040.html"
    ? "Castellón de la Plana capital"
    : isCapital ? newName + " capital" : newName;
  out = out.replace(/<title>[\s\S]*?<\/title>/i, "<title>" + entities(titleFor(titleName)) + "</title>");
  out = out.replace(/PLACEHOLDER_TALLERMAP_CARD_(\d+)_END/g, (_m,i) => stored[Number(i)]);
  if (path.basename(fileName) === "castello-de-la-plana-castellon-de-la-plana-12040.html") {
    out = out.replace(/Castelló de la Plana\s*\/\s*Castell[oó]n de la Plana/g, "Castellón de la Plana");
  }
  out = out.replace(
    /(<span class="taller-contactos">)([\s\S]*?)(<\/span>)/g,
    (_match, opening, links, closing) => opening + normalizeWorkshopActions(links) + closing
  );
  out = out.replace(/<article\b[^>]*class="[^"]*\btaller-card\b[^"]*"[^>]*>[\s\S]*?<\/article>/gi, placeWorkshopActions);
  if (isAlicante) {
    out = out.replace(/(<p class="ubicacion">)([^<]+)(<\/p>)/g,
      (_match, opening, address, closing) => opening + cleanAlicanteAddress(address) + closing);
  }
  out = out.replace(/<article\b[^>]*class="[^"]*\btaller-card\b[^"]*"[^>]*>[\s\S]*?<\/article>/gi, alignWorkshopRoute);
  out = out.replace(/(<p class="ubicacion">)\s*⌖\s*/g, "$1");
  const newCanonical = out.match(/<link\b[^>]*\brel="canonical"[^>]*\bhref="([^"]+)"/i)?.[1];
  const newCards = (out.match(/<article\b[^>]*class="[^"]*\btaller-card\b/g) || []).length;
  if (originalCanonical !== newCanonical || newCards !== originalCards) {
    throw Error("Cambio inesperado en enlaces o tarjetas de " + fileName);
  }
  if (!out.includes("data-codigo-municipal=")) throw Error("Sin codigo municipal: " + fileName);
  return out;
}
const rows = fs.readFileSync(CSV,"utf8").replace(/^\uFEFF/,"").trim().split(/\r?\n/).slice(1);
if (rows.length !== 542) throw Error("Se esperaban 542 municipios; encontrados " + rows.length);
let changed=0;
for (const row of rows) {
  const [original,code,relative] = row.split(";");
  const name = NAMES[code];
  if (!name || !relative || !/^\d{5}$/.test(code) || name.includes("/")) throw Error("Nombre municipal no valido: " + row);
  const target = path.join(ROOT,relative);
  const html = fs.readFileSync(target,"utf8");
  const revised = fixMunicipality(html,original,name,relative);
  if (revised !== html) {
    fs.writeFileSync(target,revised,"utf8");
    changed++;
  }
}
const homepage = path.join(ROOT,"index.html");
let home = fs.readFileSync(homepage,"utf8");
const firstHome = home;
home = home.replace(/(<a class="selector-provincia" href="\/municipios\/[^"]+-(\d{5})\.html">\s*<strong>)[\s\S]*?(<\/strong>)/g,(all,a,code,b) => {
  if (!NAMES[code]) throw Error("No se encontro el nombre de " + code + " en la portada");
  return a + entities(NAMES[code]) + b;
});
if (home !== firstHome) fs.writeFileSync(homepage,home,"utf8");
const indexFile = path.join(ROOT,"municipios","index.html");
let index = fs.readFileSync(indexFile,"utf8");
let fixed = index.replaceAll("Castellón","Castellon");
if (fixed !== index) fs.writeFileSync(indexFile,fixed,"utf8");
console.log("MUNICIPIOS_VERIFICADOS="+rows.length);
console.log("MUNICIPIOS_CORREGIDOS="+changed);
console.log("PORTADA_ACTUALIZADA="+(home !== firstHome));
