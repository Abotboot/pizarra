// Compila la copia propia de Excalidraw → packages/excalidraw/dist.
//
// Hace lo mismo que su `yarn build:esm` («rm -rf dist && buildPackage.js &&
// tsc»), pero en Node para que funcione igual en Windows: su script usa
// `rm -rf`, que no existe en la consola de Windows.
//
// El resultado (dist/) SÍ va al repositorio: así nadie necesita compilar
// Excalidraw para usar la Pizarra. Lo pone en su sitio el
// `scripts/usar-excalidraw-propio.mjs` de la raíz.

import { execFileSync } from "node:child_process";
import { rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const paquete = join(raiz, "packages", "excalidraw");
const dist = join(paquete, "dist");

const correr = (script, args = []) =>
  execFileSync(process.execPath, [script, ...args], { cwd: paquete, stdio: "inherit" });

console.log("[excalidraw] Borrando dist/…");
rmSync(dist, { recursive: true, force: true });

console.log("[excalidraw] Compilando (esbuild, desarrollo y producción)…");
correr(join(raiz, "scripts", "buildPackage.js"));

console.log("[excalidraw] Generando los tipos (tsc)…");
// Solo los tipos de ESTA carpeta: si no, TypeScript sube por las carpetas y
// coge los del proyecto de la Pizarra (medido: un @types/d3-dispatch más
// nuevo que su TypeScript 4.9 no sabe leer).
correr(join(raiz, "node_modules", "typescript", "bin", "tsc"), [
  "--typeRoots",
  join(raiz, "node_modules", "@types"),
]);

// La marca que distingue esta copia del paquete de npm. La lee
// usar-excalidraw-propio.mjs para saber si hay que volver a colocarla.
writeFileSync(
  join(dist, "PIZARRA.txt"),
  `Excalidraw 0.18.1 · copia propia de la Pizarra (vendor/excalidraw) · compilada ${new Date().toISOString()}\n`,
);
console.log("[excalidraw] Hecho: packages/excalidraw/dist");
