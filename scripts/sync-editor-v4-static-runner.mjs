import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const source=path.join(process.cwd(),'scripts','sync-editor-v4-static.mjs');
const target=path.join(process.cwd(),'.sync-editor-v4-static-runtime.mjs');
const code=fs.readFileSync(source,'utf8').replace("itemListElement':","itemListElement:");
fs.writeFileSync(target,code,'utf8');
try{
  await import(pathToFileURL(target).href+`?t=${Date.now()}`);
} finally {
  fs.rmSync(target,{force:true});
}

// Regeneración del lote pendiente mediante el cursor existente de sincronización.

// Sincronizar el lote de 26 altas que completa los 2.000 talleres de Alicante.

// Regeneración del primer lote de 16 altas de Valencia.

// Regeneración del segundo lote de 19 altas de Valencia.

// Regeneración del lote final de 21 altas de Valencia.

// Regenerar las fichas con servicios completados durante la auditoría global.

// Regeneración de cuatro fichas corregidas en auditoría de direcciones coincidentes.

// Regenerar ficha Neumáticos Diago Segarra con enlace oficial Driver Center verificado.

// Regenerar las nueve fichas con horarios oficiales y Auto Palazón con teléfono.

// Regenerar cinco fichas de Alicante con horarios contrastados en webs oficiales.

// Regeneración del lote de horarios de Motos Martín, Neumáticos Alejandro y Automecánica RC.

// Regeneración de horarios de ELAT, Taller Domingo e Hijos y Taller Alhama.

// Regeneración de horarios PowerFix, Speed Motors, Beralcar y Wall-auto.

// Regenerar las cuatro altas verificadas de Macastre, Senija y Daimús (13/12/2026).

// Regenerar las cinco altas verificadas de Benicolet, Llutxent, Albalat dels Tarongers y Benirredrà (13/12/2026).

// Regenerar las cinco altas de Llocnou de Sant Jeroni, Piles, Dos Aguas y Llutxent (13/12/2026).

// Regenerar las ocho altas verificadas de Alcàntera de Xúquer, Càrcer, Estivella, Favara, Fontanars dels Alforins y Benferri (13/12/2026).

// Regenerar las dos altas verificadas de Benissoda y Alborache (13/12/2026).

// Regenerar las tres altas de Alcublas y Ròtova (13/12/2026).

// Regenerar las siete altas verificadas de Alfarrasí y Castelló (13/12/2026).

// Regenerar las dos altas verificadas de Antella y Torres Torres (13/12/2026).

// Regenerar alta de Remolques Abargues en Ludiente (13/12/2026).

// Conservar insignias al regenerar fichas estáticas.
await import('./sync-insignias-fichas.mjs');

// Publicar altas verificadas de Neumáticos Matola y Boxes Truck y actualizar Gruacar / Talleres Rafa Molina (16/12/2026).

// Recupera las tarjetas de fichas oficiales que siguen en el sitemap.
await import('./restore-directory-cards.mjs');

// Admite también un prefijo internacional con espacios en la tarjeta de origen.
