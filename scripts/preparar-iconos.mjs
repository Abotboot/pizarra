// Prepara los ICONOS de la Pizarra (Plan 13, «Más elementos» → Iconos): la
// biblioteca Phosphor (@phosphor-icons/core, licencia MIT) pasada a unos JSON
// en public/iconos que la Pizarra sirve DESDE AQUÍ (ni un CDN ni nadie de
// fuera, como las fuentes: scripts/copiar-fuentes.mjs).
//
// - public/iconos/indice.json: el nombre, las categorías y las etiquetas de
//   cada icono (para buscar), SIN la categoría de marcas: son logos con dueño.
// - public/iconos/<grosor>.json (thin, light, regular, bold, fill, duotone):
//   los trazos de cada icono en ese grosor. Cada icono es una lista de caminos
//   rellenos en una caja de 256 × 256 (el duotono lleva uno al 20 %).
//
// Solo se rehace si cambia la versión de Phosphor. Falla A PROPÓSITO si
// aparece una categoría que no sabemos llamar en español (así no se cuela en
// inglés en el panel) o un SVG con algo que no sea un camino.
//
// Se ejecuta solo, por los ganchos `predev` y `prebuild` de package.json.

import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const paquete = join(raiz, "node_modules", "@phosphor-icons", "core");
const destino = join(raiz, "public", "iconos");

/** Las categorías de Phosphor, en español (las de components/iconos/categorias.ts). */
const CATEGORIAS = new Set([
  "arrows",
  "commerce",
  "communications",
  "design",
  "editor",
  "finances",
  "games",
  "health & wellness",
  "maps & travel",
  "media",
  "nature",
  "objects",
  "office",
  "people",
  "system",
  "technology & development",
  "weather",
]);
const SIN = new Set(["brands"]);
const GROSORES = ["thin", "light", "regular", "bold", "fill", "duotone"];

if (!existsSync(join(paquete, "package.json"))) {
  console.error(`[iconos] NO ENCONTRADO: ${paquete}`);
  console.error("[iconos] ¿Falta `npm install`? Sin esto, el panel de iconos sale vacío.");
  process.exit(1);
}
const version = JSON.parse(readFileSync(join(paquete, "package.json"), "utf8")).version;

const indicePath = join(destino, "indice.json");
if (existsSync(indicePath)) {
  try {
    const hecho = JSON.parse(readFileSync(indicePath, "utf8"));
    if (hecho.version === version && GROSORES.every((g) => existsSync(join(destino, `${g}.json`)))) {
      console.log(`[iconos] Ya están (Phosphor ${version}).`);
      process.exit(0);
    }
  } catch {
    // roto: se rehace
  }
}

const { icons } = await import(new URL(`file:///${join(paquete, "dist", "index.mjs").replace(/\\/g, "/")}`).href);

const nuevas = new Set();
const indice = [];
for (const icono of icons) {
  if (icono.categories.some((c) => SIN.has(c))) continue;
  for (const c of icono.categories) if (!CATEGORIAS.has(c)) nuevas.add(c);
  indice.push({ n: icono.name, c: icono.categories, t: icono.tags });
}
if (nuevas.size) {
  console.error(`[iconos] Categorías de Phosphor sin nombre en español: ${[...nuevas].join(", ")}`);
  console.error("[iconos] Añádelas aquí y en components/iconos/categorias.ts.");
  process.exit(1);
}

const RE_CAMINO = /<path d="([^"]+)"(?: opacity="([\d.]+)")?\/>/g;
mkdirSync(destino, { recursive: true });
const pesos = {};
for (const grosor of GROSORES) {
  const carpeta = join(paquete, "assets", grosor);
  const archivos = new Set(readdirSync(carpeta));
  const iconos = {};
  for (const { n } of indice) {
    const archivo = grosor === "regular" ? `${n}.svg` : `${n}-${grosor}.svg`;
    if (!archivos.has(archivo)) {
      console.error(`[iconos] Falta ${grosor}/${archivo}`);
      process.exit(1);
    }
    const svg = readFileSync(join(carpeta, archivo), "utf8");
    const cuerpo = svg.replace(/^<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "");
    const caminos = [...cuerpo.matchAll(RE_CAMINO)].map(([, d, o]) => (o ? [d, Number(o)] : d));
    if (!caminos.length || cuerpo.replace(RE_CAMINO, "").trim()) {
      console.error(`[iconos] ${grosor}/${archivo} lleva algo que no es un camino`);
      process.exit(1);
    }
    iconos[n] = caminos.length === 1 && typeof caminos[0] === "string" ? caminos[0] : caminos;
  }
  const json = JSON.stringify({ version, grosor, iconos });
  writeFileSync(join(destino, `${grosor}.json`), json);
  pesos[grosor] = Math.round(json.length / 1024);
}
writeFileSync(indicePath, JSON.stringify({ version, iconos: indice }));
console.log(
  `[iconos] Phosphor ${version}: ${indice.length} iconos (sin marcas) en public/iconos — ` +
    Object.entries(pesos)
      .map(([g, kb]) => `${g} ${kb} KB`)
      .join(", "),
);
