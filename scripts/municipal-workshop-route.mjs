// Destinos comprobados en Maps. Cada excepción corresponde a una ficha exacta.
const verifiedMunicipalPlaces = new Map([
  ["a-motos-castello-de-la-plana-a03e14ff",["A.MOTOS, Carrer de l'Alcalde Tàrrega 87, 12004 Castelló de la Plana","ChIJbQvb4sz_Xw0RGlv-rS5s5Tw"]],
  ["neumaticos-aba-castello-de-la-plana-6cdf267d",["Neumáticos Aba, Avenida de Lairón 34, 12006 Castelló de la Plana","ChIJ68DpnrIAYA0RSqtABhUT-qs"]],
  ["montemar-motor-castello-de-la-plana-19d71247",["Montemar Motor, Calle Francia 62, nave 13E, 12006 Castelló de la Plana","ChIJg3rzslUHYA0RWro5zguDU3w"]],
  ["rdv-restauracion-de-vehiculos-castello-de-la-plana-0bc3d52b",["RDV Restauración de Vehículos, Carretera Ribesalbes 11A, 12006 Castelló de la Plana","ChIJn3bxcKoAYA0R3WC53tz82TQ"]],
  ["taller-cga-alcublas-43785aa3",["Taller CGA, Calle Ronda 6, 46172 Alcublas, Valencia","ChIJ-Z9Mj26PYA0Rcd0POmC_yro"]],
  ["auto-arguelles-fontanars-dels-alforins-f1c7b81b",["Auto Argüelles, Camino Naus Artesanals 6, 46635 Fontanars dels Alforins, Valencia","ChIJsWkTBEdlYQ0RJmRtfm9zqHE"]],
  ["eliteauto-favara-2fe72cf3",["EliteAuto, Carrer Villelaure 9, 46614 Favara, Valencia","ChIJa3CUlq7HYQ0ROmjFJu5CJFo"]],
  ["gimensa-service-car-carcer-b13725ec",["Gimensa Service Car, Avinguda Riu Xúquer 6, 46294 Càrcer, Valencia","ChIJqcfWdtWgYQ0RX2u1r4GSaFg"]],
  ["ismail-cars-alcantera-de-xuquer-70b25120",["Ismail Cars, Avinguda de la Ribera Alta 16, 46293 Alcàntera de Xúquer, Valencia","ChIJcUq48hShYQ0R4ssl3A8Nvxg"]],
  ["tallers-mendez-rotova-09ec2e65",["Tallers Méndez, Avenida Jaume I 2, 46725 Ròtova, Valencia","ChIJUWV_LKHrYQ0Rk7enMeJI5zE"]],
  ["vimart-xapa-i-pintura-alfarrasi-29e71f4d",["Vimart, Carrascalet 9, 46893 Alfarrasí, Valencia","ChIJafzDLNabYQ0RqxcHtiXgzu4"]],
  ["talleres-arturo-villar-castello-33a29da8",["Talleres Arturo Villar Aznar, Calle Proyecto 8, 4B, 46270 Castelló, Valencia","ChIJb_1WQQ2kYQ0RTg7wVG1HWHs"]],
  ["fabi-auto-chapa-pintura-aspe-0e539a27",["Fabi Auto Chapa y Pintura, Avenida Tres de Agosto 90, 03680 Aspe, Alicante","ChIJcQjxyu_HYw0RL071LCCpB6I"]],
  ["auto-banis-benidorm-76a56cdf",["Auto Banis, Calle Velázquez 11 bajo B, 03502 Benidorm, Alicante, España","ChIJG1TwknAFYg0RncZIN3mZv1k"]],
  ["automecanica-jose-navarro-mutxamel-6f0d5b2d",["Automecánica José Navarro, Carrer Dolores 4, 03110 Mutxamel, Alicante, España","ChIJDRaa2Ag6Yg0RKCthA-H9nbk"]],
  ["automocion-ch-motor-petrer-c401aa77",["Automoción CH Motor, Carrer Comparsa Estudiants 1, 03610 Petrer, Alicante, España","ChIJ983D2_3FYw0RgUYkQlpLbVo"]],
  ["motos-lozano-mx-center-petrer-c9044b8d",["Lozano MX Center, Carrer Nord 15 bajo izquierda, 03610 Petrer, Alicante, España","ChIJF22QlRHbYw0Rh251WBFlbvk"]],
  ["logistica-46-truck-garage-46-benferri-ebdced11",["Logística 46, Truck Garage 46, CV-870, 03316 Benferri, Alicante, España","ChIJjTKUmsSZYw0R-k990fV7Hgo"]],
  // Auditoría de 50 fichas (13/12/2026): destinos contrastados por identidad y dirección.
  ["remolques-abargues-ludiente-81f356e9",["Remolques Abargues, Carretera de Argelita 23, 12123 Ludiente, Castellón, España","ChIJSW50sXPcXw0RJGlOXdhxvzs"]],
  ["casteauto-castello-9f013733",["Casteauto, Carrer de la Diputació 26, 46270 Castelló, Valencia, España","ChIJIz0jBXOkYQ0RaZPMstISyGM"]],
  ["joyka-car-castello-8d88d560",["Joyka Car, Carrer de Salvador Pons 17, 46270 Castelló, Valencia, España","ChIJT2kWB_mlYQ0RkpES_a5SEnQ"]],
  ["reparacions-i-modificacions-mecafred-castello-705fa634",["Rep i Mod Mecafred, Polígono Industrial El Pla, 46270 Castelló, Valencia, España","ChIJT7ZnZ8yhYQ0Rp-TAqhczUG0"]],
  ["sc-automocio-castello-4ef26be3",["SC Automoció, Plaça Dr. F Picornell 6, 46270 Castelló, Valencia, España","ChIJzVcipA-kYQ0R99hVxyJ-vJo"]],
  ["talleres-momparler-castello-91489cc3",["Talleres Momparler, carretera de Sant Joan de l'Ènova, 46270 Castelló, Valencia, España","ChIJdQIAAASkYQ0RZJ7MaRcTIy4"]],
  ["autos-alfredo-benissoda-69de8f0e",["Autos Alfredo, Polígono Industrial Las Delicias, nave 52, 46869 Benissoda, Valencia, España","ChIJQS6xuV2dYQ0RgHyEnJMipWM"]],
  ["fibra-de-vidrio-alborache-alborache-dffb80b1",["Fibra de Vidrio Alborache, Partida Arnachares 3, 46369 Alborache, Valencia, España","ChIJJ_WkamTjYA0RiUpwzBDgmtY"]],
  ["atm-chiptuning-altea-677bd68c",["ATM-Chiptuning España, carretera N-332, partida El Planet 156 L, 03590 Altea, Alicante, España","ChIJuygOxAAEYg0RtvWDBgLRTG8"]],
  ["car-clinic-altea-05bb2c20",["Car Clinic Altea, Partida Cap-Blanch 75, 03590 Altea, Alicante, España","ChIJhaVa_F0BYg0RSZ8B1XFNUws"]],
  ["taller-de-neumaticos-jose-gato-senija-8695b836",["Taller de neumáticos José Gato, Avenida Constitución 46, 03729 Senija, Alicante, España","ChIJmc9aZnABnhIRymjSrOIQpRQ"]],
  ["the-mechanic-automocion-castello-de-la-plana-d6f40398",["The Mechanic Automoción, Camí del Serradal 9, 12100 Grau de Castelló, Castellón, España","ChIJiUiGNPb_nxIRjJw0tsyxkvo"]],
  ["glassdrive-castellon-poligono-castello-de-la-plana-38228a20",["Glassdrive Castellón Polígono, P.I. Los Cipreses 33B, 12006 Castelló de la Plana, Castellón, España","ChIJkaWV-LwAYA0RKYbVflmoojM"]],
  [
    "automocion-utiel-s-l-utiel-45ada907",
    [
      "Automoción Utiel, Utiel",
      "ChIJN4MQzJjMYA0Rnxgi1Pq2ivQ"
    ]
  ],
  [
    "automoviles-carcel-utiel-76f92b56",
    [
      "Automóviles Cárcel, Utiel",
      "ChIJqaMv0KHMYA0RGYrTnDpmGBQ"
    ]
  ],
  [
    "adaptaciones-de-vehiculos-pmr-talleres-carlos-burjassot-5fedd1be",
    [
      "Adaptaciones Talleres Carlos PMR, Burjassot",
      "ChIJ9aZ0pplFYA0RXY1r30gbzg4"
    ]
  ]
]);

export function verifiedWorkshopRoute(slug) {
  const match = verifiedMunicipalPlaces.get(slug);
  return match ? "https://www.google.com/maps/dir/?api=1&destination=" + encodeURIComponent(match[0]) + "&destination_place_id=" + match[1] : "";
}

function normalizePlace(value) {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
}

function placeNames(value) {
  return value.split("/").map(part => part.trim()).filter(Boolean);
}

export function workshopRoute(address) {
  const match = String(address ?? "").trim().match(/^(.+),\s*((?:03|12|46)\d{3}),\s*([^,]+)(?:,\s*([^,]+))?$/);
  if (!match) return "";
  const [, rawStreet, postalCode, city, province = ""] = match;
  const aliases = new Set([...placeNames(city), ...placeNames(province)].map(normalizePlace));
  const parts = rawStreet.split(new RegExp("\\b" + postalCode + "\\b"));
  let street = rawStreet.trim();

  if (parts.length === 2) {
    const suffix = parts[1].split(/[,./]/).map(normalizePlace).filter(Boolean);
    if (suffix.every(part => aliases.has(part) || part === "espana")) {
      street = parts[0].trim().replace(/,\s*$/, "");
    }
  }
  if (!street) return "";

  const places = [placeNames(city)[0], placeNames(province)[0]].filter(Boolean);
  const uniquePlaces = places.filter((place, index) =>
    places.findIndex(other => normalizePlace(other) === normalizePlace(place)) === index);
  const destination = [street, postalCode, ...uniquePlaces, "España"].join(", ");
  return "https://www.google.com/maps/dir/?api=1&destination=" + encodeURIComponent(destination);
}
