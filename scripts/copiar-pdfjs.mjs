// Copia pdf.js (pdfjs-dist) a public/pdfjs para que se sirva DESDE AQUÍ.
//
// Para qué: la ficha de un PDF adjunto enseña su portada y cuántas páginas
// tiene, y eso lo saca pdf.js en el navegador (components/adjuntar/leer.ts).
// No se mete en el código de la Pizarra: se carga desde /pdfjs solo cuando
// llega un PDF, con su «worker», su wasm, sus cmaps y sus fuentes también
// desde aquí. Así la librería y su «worker» son siempre de la misma versión
// y el navegador no le pide nada a un CDN (la pizarra tiene que ser privada,
// como con las fuentes: scripts/copiar-fuentes.mjs).
//
// Se ejecuta solo, por los ganchos `predev` y `prebuild` de package.json.
// En Node, no en shell, porque `cp -r` no existe en Windows.

import { cpSync, existsSync, mkdirSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const origen = join(raiz, "node_modules", "pdfjs-dist");
const destino = join(raiz, "public", "pdfjs");

if (!existsSync(join(origen, "build", "pdf.min.mjs"))) {
  console.error(`[pdfjs] NO ENCONTRADO: ${origen}`);
  console.error("[pdfjs] ¿Falta `npm install`? Sin esto, los PDF adjuntos salen sin portada.");
  process.exit(1);
}

// Se borra antes de copiar: al cambiar de versión no quedan restos de la vieja.
if (existsSync(destino)) rmSync(destino, { recursive: true, force: true });
mkdirSync(destino, { recursive: true });
for (const archivo of ["pdf.min.mjs", "pdf.worker.min.mjs"]) {
  cpSync(join(origen, "build", archivo), join(destino, archivo));
}
for (const carpeta of ["wasm", "cmaps", "standard_fonts", "iccs"]) {
  if (existsSync(join(origen, carpeta))) cpSync(join(origen, carpeta), join(destino, carpeta), { recursive: true });
}
console.log("[pdfjs] Copiado a public/pdfjs — se sirve en local, no desde un CDN.");
