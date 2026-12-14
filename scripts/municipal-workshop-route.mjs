// Destinos comprobados en Maps. Cada excepción corresponde a una ficha exacta.
const verifiedMunicipalPlaces = new Map([
  // 14/12/2026: A&N ID existente en Supabase; Castejón nombre y dirección oficial; Fonta coordenadas de directorio coincidente; Serrano y Esteller mapas de sus webs oficiales.
  ["a-n-vila-real-2eeba2b0",["A&N, Carrer Ducat d'Atenes, s/n, 12540, Vila-real, Castellón, España","ChIJ7aS2Ji8HYA0RQ2NN0VWMrfA"]],
  ["angel-castejon-vinaros-db356390",["Citroën Ángel Castejón, Avenida Zaragoza, s/n, 12500 Vinaròs, Castellón, España",""]],
  ["auto-fonta-vinaros-b0101ab5",["40.4831152,0.4734240",""]],
  ["agustin-serrano-monsonis-s-l-vinaros-06ed7096",["40.457053,0.4580741",""]],
  ["auto-esteller-s-l-vinaros-fc0fc0cf",["40.4697911,0.4644146",""]],
  // Segundo grupo de coincidencias cartográficas comprobadas 13/12/2026.
  ["talleres-zara-valencia-de5042d1",["Talleres Zara, Calle Guardia Civil, 9, 46020, València, Valencia, España","ChIJo0umGaFIYA0R6G96HRhIZyM"]],
  ["talleres-mafer-castello-de-la-plana-5abb013c",["Talleres Mafer, Avenida Castell Vell, 147, naves 1 y 2, Polígono Industrial Peri 11, 12004, Castelló de la Plana, Castellón, España","ChIJCQ7bB03-Xw0RLMPLuBCaBnI"]],
  ["talleres-martos-valencia-a81e7206",["Talleres Martos, Duque de Gaeta 54, 46022, València, Valencia, España","ChIJCVWzN5JIYA0R8hibGZoqVlk"]],
  ["jra-valencia-0e034f7f",["Talleres J.R.A., S.L., Carrer de Fontanars dels Alforins, 33, 46014, València, Valencia, España","ChIJzRMI9z1PYA0RBAm9nGBZazQ"]],
  ["lexus-castellon-castello-de-la-plana-67ed6908",["Lexus Castellón, Carrer de Grècia, 29, Ciudad del Transporte II, 12006, Castelló de la Plana, Castellón, España","ChIJ6UrSUKsAYA0RJ_5J4TmDetk"]],
  ["tres-cruces-valencia-bec436ab",["Tres Cruces, Avenida Tres Cruces, 26, 46014, València, Valencia, España","ChIJsdFHxAxPYA0R0FRCrDPsfUw"]],
  ["talleres-rufo-valencia-74e79741",["Talleres Rufo, Calle Obispo Puchol Montis, 16, 46025, Valencia, Valencia, España","ChIJXQGSr_JFYA0RGVWRVG1iUYI"]],
  ["talleres-solmar-hermanos-soliva-castello-de-la-plana-049d2881",["Talleres Solmar - Hermanos Soliva, Avinguda de Barcelona, Polígono Estadio, nave 58, 12004, Castelló de la Plana, Castellón, España","ChIJn5AVNzL-Xw0RXSyIVRGmNWc"]],
  ["jf-motors-onda-onda-1e98d236",["JF Motors Automoción Fuentes 2018, Avinguda Mediterrani 28, 12200 Onda, Castellón, España","ChIJncHI1mgKYA0R68UTs0E7YvQ"]],
  // Coincidencias cartográficas comprobadas 13/12/2026.
  ["auto-almela-pego-40c8c03a",["Auto Almela, Polígono Sequies, 4, 03780, Pego, Alicante, España","ChIJLzZ0suvkYQ0RUnuh8uKUqCI"]],
  ["auto-betxi-s-l-betxi-46e49d41",["Auto-Betxí, S.L., Polígono Industrial El Canyaret, nave 6, 12549, Betxí, Castellón, España","ChIJRclfYQ8JYA0RJ0eaOTZ4y6c"]],
  ["auto-bot-elda-15767110",["Auto-Bot, Avenida Ronda, 33, 03600, Elda, Alicante, España","ChIJQ3eJRtrEYw0RBu5rD3eqmFs"]],
  ["autos-escandinavia-altea-28118fe3",["Autos Escandinavia, Partida Cap-Blanch, 98, 03590, Altea, Alicante, España","ChIJSdx-ZFsBYg0R16l1pygHDeA"]],
  ["diagonal-electromecanica-alacant-841333d6",["Diagonal Electromecánica, Calle Diagonal, 26, 03009, Alacant, Alicante, España","ChIJMUoiePo2Yg0RzWlE3j2V8os"]],
  ["motorauto-monovar-ae217d81",["Motorauto, Carrer Carles Tortosa, 8, 03640, Monòver, Alicante, España","ChIJH5gRtm7DYw0RWOCM9aPMVwY"]],
  ["movilsa-sant-joan-d-alacant-5c916e72",["Movilsa, Carretera Valencia, km 88,8, 03550, Sant Joan d'Alacant, Alicante, España","ChIJnV_EpfQ5Yg0RKhH80PYzqYU"]],
  ["taller-vifran-car-repair-valencia-a4434508",["Taller Vifran Car Repair, Calle Paco Sanz, 6, 46017, València, Valencia, España","ChIJ_4MJv7pPYA0RKOe2dWdpzy0"]],
  ["talleres-dinelsa-novelda-eefb5d4e",["Talleres Dinelsa, Avenida de la Libertad, 12, 03660, Novelda, Alicante, España","ChIJe2kyNW3GYw0RtljNc1KNa3Q"]],
  ["talleres-just-valencia-02a5fc3b",["Talleres Just, Calle Baja del Mar, 17, 46024, València, Valencia, España","ChIJqwAxbS1JYA0RThK_WCGcWtI"]],
  ["talleres-rafa-molina-la-vall-d-uixo-387ab3e4",["Talleres Rafa Molina, Polígono Industrial Belcaire, calle C, nave 513, 12600, la Vall d'Uixó, Castellón, España","ChIJEXQ6iTwRYA0RZhrJk1dOqBY"]],
  ["confortauto-doctor-jimenez-diaz-alicante-9e7a6f8b",["Confortauto Neumáticos Soledad, Avenida Doctor Jiménez Díaz 22, 03005 Alicante, España","ChIJBVQN51g2Yg0R5tgblNPFYpQ"]],
  // Place IDs documentados en auditorías previas de horarios.
  ["talleres-medina-xativa-96691026",["Talleres Medina, Polígono Industrial F, nave 4, 46800, Xàtiva, Valencia, España","ChIJtxRr2gKiYQ0RIxAaO4LmEKM"]],
  ["motos-ruta-22-javea-xabia-javea-6984acfc",["Motos Ruta 22 Jávea, Calle de la Falzia, 2, locales 2 y 3, 03738, Xàbia, Alicante, España","ChIJI1UbenoPnhIR7ZZWuAs0eLA"]],
  ["smartech-alicante-sant-vicent-del-raspeig-48069c84",["Smartech Alicante, Calle Artistas Falleros 6, 03690 San Vicente del Raspeig, Alicante, España","ChIJffV8UgQ0Yg0Rs-Ot-0ovws8"]],
  // Bloque de 50: IDs recuperados de fuentes documentadas y nuevas coincidencias (13/12/2026).
  ["adrian-valls-ruiz-moncofa-b4690231",["Automecànica Picazo, Calle Sant Pasqual, 46, bajo, 12593, Moncofa, Castellón, España","ChIJwYOxiBgbYA0ROVWe6PmB5UU"]],
  ["autama-serveis-d-automocio-i-reparacions-ama-alicante-b900b7af",["AUTAMA, Carretera de Ocaña 60B, 03006 Alicante, España","ChIJXwO4vss3Yg0RA5ZlApK_z2w"]],
  ["auto-team-r-n-s-l-valencia-f0b90fae",["Auto Team R-N S.L., Carrer del Periodista Roberto Castrovido, 3, 46014, València, Valencia, España","ChIJ1Qt9RhJPYA0RKiv5yxtwzYE"]],
  ["automocion-benijofar-rojales-850e25b7",["Automoción Benijófar, Calle Constitución, 55A, 03170, Rojales, Alicante, España","ChIJvTFKEACvYw0Rfu5DldgI81Q"]],
  ["automocion-hondon-hondon-de-los-frailes-ebfe6589",["Automoción Hondón, Avenida Enrique Pastor, 43, 03689, Hondón de los Frailes, Alicante, España","ChIJO9seEQuVYw0RQhB0oj9Ja3E"]],
  ["autos-merlica-pilar-de-la-horadada-d3c7b7be",["Autos Merlica, Carretera de Orihuela, km 3,5, 03190, Pilar de la Horadada, Alicante, España","ChIJEZBsLLgOYw0R01ZNu8hJL1w"]],
  ["brian-neumaticos-yeray-san-isidro-5158d620",["Brian Neumáticos Yeray San Isidro, Ronda Estación, 44, 03349, San Isidro, Alicante, España","ChIJt_Xs__y8Yw0RSQOfBh4HNT4"]],
  ["carglass-castellon-pi-gros-castello-de-la-plana-6c7693a2",["Carglass, Polígono Industrial Pi Gros, Camí Pi Gros 9, 12006 Castellón de la Plana, España","ChIJFT7W_ZcAYA0RfddQ4dpcFyg"]],
  ["ciao-moto-alicante-alacant-alicante-50117f08",["Ciao Moto Alicante, Avenida de Orihuela, 99, 03007, Alacant, Alicante, España","ChIJP-acQQA3Yg0RiPdMJ47MQC4"]],
  ["crevicotxe-crevillent-e5ad9ef0",["Crevicotxe, Calle Gutiérrez de Cárdenas, 5, 03330, Crevillent, Alicante, España","ChIJcdCeUeC5Yw0R5qDf6bziGM8"]],
  ["dmotor-torrent-8ab2b0c6",["Dmotor, Calle Vicent Pallardó, 103, 46900, Torrent, Valencia, España","ChIJP7xunsBRYA0RqTV0p3I1lR0"]],
  ["eci-reparaciones-san-miguel-de-salinas-67948451",["ECI Reparaciones, Calle Ruda, 6, Polígono Industrial Lo Quilez, 03193, San Miguel de Salinas, Alicante, España","ChIJhZN-zJCnYw0RZTXQbb8fWBY"]],
  ["hermanos-gonzaclim-s-l-la-pobla-del-duc-9a143184",["Talleres Hnos. González, Polígono Industrial Oeste, Calle Viveristes nave 4, 46840 La Pobla del Duc, Valencia, España","ChIJbSGgqsyQYQ0RqLBZWufT4jg"]],
  ["jm-car-service-orihuela-0d030682",["JM Car Service, Calle Papaya, CC 154, Los Dolses, 03189, Orihuela, Alicante, España","ChIJEw57XNUHYw0RmTF1clWY2Yg"]],
  ["jose-alpuente-soriano-pucol-d21c21f0",["José Alpuente Soriano, Carrer Altamira, 42, 46530, Puçol, Valencia, España","ChIJmXFxQXBAYA0R6P88mo37u3M"]],
  ["juan-lopez-niceto-almassora-c62d0d98",["Radiadores Almazora, Carrer de la Caritat, 55, 12550, Almassora, Castellón, España","ChIJZ57nDQABYA0RlsMjg6mpZ2M"]],
  ["mecanica-automotriz-rafif-elda-c399cf8e",["Mecánica Automotriz Rafif, Calle Maruja y Ricardo Agulló, 9, 03600, Elda, Alicante, España","ChIJSYpfyvXFYw0RyyxYCcxgB-o"]],
  ["motocircuit-castellon-castello-de-la-plana-29325df3",["Motocircuit Castellón, Calle Pintor Oliet, 13, 12006, Castelló de la Plana, Castellón, España","ChIJCbEWoKIAYA0RawSlLCyLp_M"]],
  ["neumaticos-carlos-miras-crevillent-387b19e0",["Neumáticos Carlos Miras, Polígono Industrial I8, 19C, Catxapets, 03339, Crevillent, Alicante, España","ChIJySZphWy5Yw0RJkPpG1FQiD0"]],
  ["rsi-taller-de-motos-la-vila-joiosa-villajoyosa-b48da706",["RSI Taller de Motos, Avenida Ensenyants de la Vila, 2, local 2, 03570, la Vila Joiosa, Alicante, España","ChIJv-S91IsZYg0REwQCDFWsWNk"]],
  ["servicio-nissan-calp-calp-e2478cf0",["Taller Riu Calp, Calle La Niña, 9, 03710, Calp, Alicante, España","ChIJqa1SD0z_nRIR6mflGaW1UjY"]],
  ["tacografos-benejuzar-orihuela-13ea3558",["Tacógrafos Benejúzar, Calle Santos de Piedra, s/n, San Bartolomé, 03314, Orihuela, Alicante, España","ChIJO-CWU72jYw0R-_qdrGXFb-Y"]],
  ["taller-jv-motors-catarroja-2ba00543",["Taller JV Motors, Carrer 21, nave 28, 46470, Catarroja, Valencia, España","ChIJYyNDOA9NYA0RaaC2Bc7vDzU"]],
  ["taller-rives-auto-crevillent-22832c8a",["Taller Rives Auto, Partida d'Eula, 71, 03330, Crevillent, Alicante, España","ChIJaw0C8LG5Yw0RGUiFPWH0NBs"]],
  ["talleres-albir-auto-albir-fb899748",["Talleres Albir Auto, Carrer Rambla de l'Albir, 2, 03581, Albir, Alicante, España","ChIJlXx18dgDYg0RasztGUcckbA"]],
  ["talleres-autocapsa-catarroja-bc76b856",["Talleres Autocapsa, Carrer 31, 523, 46470, Catarroja, Valencia, España","ChIJ2-YJMCJMYA0R-1r6IfZR4iM"]],
  ["talleres-cerro-villena-9c1638fb",["Talleres Cerro, Carretera CV-799 (Biar), km 0,8, 03400, Villena, Alicante, España","ChIJDeHg2kDfYw0RyxfsdByYQac"]],
  ["talleres-gorreta-s-l-sax-acd3321f",["Talleres Gorreta S.L., Calle Cuba, 11, 03630, Sax, Alicante, España","ChIJxztLlJrbYw0Rka2joBcQLIE"]],
  ["talleres-route-46-xativa-5cc444a2",["Talleres Route 46, Ronda Séquia de la Vila, Polígono F, 46800, Xàtiva, Valencia, España","ChIJ5zoIvAKiYQ0RVnJgG-mOOCQ"]],
  ["talleres-turell-alberic-2426b8db",["Talleres Turell, Carrer dels Fusters, 49, 46260, Alberic, Valencia, España","ChIJ47RGvm6nYQ0RFjtiPpDCK5A"]],
  ["zone-lujo-cars-catral-a3f55f10",["Zone Lujo Cars, Calle Carlos Arniches, 38, 03158, Catral, Alicante, España","ChIJk6fcxNO7Yw0RxGhoyIXNfmI"]],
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
  return match ? "https://www.google.com/maps/dir/?api=1&destination=" + encodeURIComponent(match[0]) + (match[1] ? "&destination_place_id=" + encodeURIComponent(match[1]) : "") : "";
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
