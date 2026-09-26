// Pone NUESTRA copia de Excalidraw en lugar de la del paquete de npm.
//
// La Pizarra usa una copia propia de Excalidraw 0.18.1 (vendor/excalidraw,
// ver su PIZARRA.md) con el texto con formato, las fuentes nuevas, etc. Se
// sigue instalando el paquete oficial 0.18.1 de npm (así sus dependencias y
// React son las de siempre, con una sola copia de React), y este script
// sustituye su carpeta `dist` por la compilada de la copia.
//
// Corre solo: después de `npm install` (postinstall) y antes de `npm run dev`
// y `npm run build`. Si ya está puesta, no hace nada.

import { cpSync, existsSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";

const origen = join("vendor", "excalidraw", "packages", "excalidraw", "dist");
const paqueteNpm = join("node_modules", "@excalidraw", "excalidraw");
const destino = join(paqueteNpm, "dist");
const MARCA = "PIZARRA.txt";

if (!existsSync(join(origen, MARCA))) {
  console.error(
    "[excalidraw] Falta la copia compilada en vendor/excalidraw. Compílala con: npm run excalidraw:construir",
  );
  process.exit(1);
}

const version = JSON.parse(readFileSync(join(paqueteNpm, "package.json"), "utf8")).version;
if (version !== "0.18.1") {
  // La copia es de la 0.18.1: sobre otra versión, sus dependencias podrían no cuadrar.
  console.error(`[excalidraw] El paquete de npm es la ${version}, pero la copia es de la 0.18.1. Vuelve a poner "0.18.1" en package.json.`);
  process.exit(1);
}

const leer = (ruta) => (existsSync(ruta) ? readFileSync(ruta, "utf8") : null);
if (leer(join(destino, MARCA)) === leer(join(origen, MARCA))) {
  console.log("[excalidraw] Copia propia ya colocada.");
  process.exit(0);
}

rmSync(destino, { recursive: true, force: true });
cpSync(origen, destino, { recursive: true });
console.log("[excalidraw] Copia propia colocada en node_modules/@excalidraw/excalidraw.");
