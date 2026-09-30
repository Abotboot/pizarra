// PIZARRA: importa las 29 fuentes nuevas (26 elegidas por Alejandro el 2026-09-26:
// las 24 gratuitas de Miro + Inter y Montserrat; y 3 del Plan 19) desde los paquetes de
// Fontsource y genera su registro para Excalidraw.
//
// Se corre UNA vez (o al cambiar la lista): `node scripts/importar-fuentes.mjs`.
// Lo que genera SÍ va al repositorio:
//   packages/excalidraw/fonts/Pizarra/<Carpeta>/*.woff2 + LICENSE
//   packages/excalidraw/fonts/Pizarra/familias.ts  (nombres y números)
//   packages/excalidraw/fonts/Pizarra/index.ts     (archivos, medidas, categorías)
//
// De cada fuente: latín y latín extendido (español incluido), en normal (400)
// y negrita (700), rectas y cursivas, las que existan. Las medidas (unitsPerEm,
// ascender, descender) se leen del propio archivo, como pide FontMetadata.ts.

import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const opentype = require("opentype.js");

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const destino = join(raiz, "packages", "excalidraw", "fonts", "Pizarra");
const modulos = join(raiz, "node_modules", "@fontsource");

// [nombre en FONT_FAMILY, paquete de Fontsource, categoría]. El ORDEN fija los
// números (desde el 10): no reordenar nunca, o las pizarras guardadas
// cambiarían de fuente.
const FUENTES = [
  ["Roboto", "roboto", "sans"],
  ["Open Sans", "open-sans", "sans"],
  ["Noto Sans", "noto-sans", "sans"],
  ["IBM Plex Sans", "ibm-plex-sans", "sans"],
  ["PT Sans", "pt-sans", "sans"],
  ["PT Sans Narrow", "pt-sans-narrow", "sans"],
  ["Roboto Condensed", "roboto-condensed", "sans"],
  ["Inter", "inter", "sans"],
  ["Montserrat", "montserrat", "sans"],
  ["PT Serif", "pt-serif", "serif"],
  ["Noto Serif", "noto-serif", "serif"],
  ["EB Garamond", "eb-garamond", "serif"],
  ["Roboto Slab", "roboto-slab", "serif"],
  ["IBM Plex Serif", "ibm-plex-serif", "serif"],
  ["Abril Fatface", "abril-fatface", "display"],
  ["Bangers", "bangers", "display"],
  ["Titan One", "titan-one", "display"],
  ["Fredoka", "fredoka", "display"],
  ["Graduate", "graduate", "display"],
  ["Gravitas One", "gravitas-one", "display"],
  ["Rammetto One", "rammetto-one", "display"],
  ["Nixie One", "nixie-one", "display"],
  ["Caveat", "caveat", "hand"],
  ["Permanent Marker", "permanent-marker", "hand"],
  ["Roboto Mono", "roboto-mono", "mono"],
  ["IBM Plex Mono", "ibm-plex-mono", "mono"],
  // PIZARRA (Plan 19, 2026-09-30): las de las plantillas de Nico (su guía de
  // estilo: Archivo Black para los titulares, Archivo para el cuerpo y Courier
  // Prime para los encargos). AL FINAL: los números de las de arriba no cambian
  ["Archivo", "archivo", "sans"],
  ["Archivo Black", "archivo-black", "display"],
  ["Courier Prime", "courier-prime", "mono"],
];
const PRIMER_NUMERO = 10;
const SUBCONJUNTOS = ["latin", "latin-ext"];
const PESOS = ["400", "700"];
const ESTILOS = ["normal", "italic"];

const carpetaDe = (nombre) => nombre.replace(/\s+/g, "");

rmSync(destino, { recursive: true, force: true });
mkdirSync(destino, { recursive: true });

const importaciones = [];
const fuentes = [];

FUENTES.forEach(([nombre, paquete, categoria], i) => {
  const origen = join(modulos, paquete);
  const carpeta = carpetaDe(nombre);
  mkdirSync(join(destino, carpeta), { recursive: true });
  copyFileSync(join(origen, "LICENSE"), join(destino, carpeta, "LICENSE"));
  const rangos = JSON.parse(readFileSync(join(origen, "unicode.json"), "utf8"));

  const caras = [];
  for (const subconjunto of SUBCONJUNTOS) {
    for (const peso of PESOS) {
      for (const estilo of ESTILOS) {
        const archivo = `${paquete}-${subconjunto}-${peso}-${estilo}.woff2`;
        const ruta = join(origen, "files", archivo);
        if (!existsSync(ruta)) continue;
        copyFileSync(ruta, join(destino, carpeta, archivo));
        const variable = `f${i}_${caras.length}`;
        importaciones.push(`import ${variable} from "./${carpeta}/${archivo}";`);
        caras.push(
          `{ uri: ${variable}, descriptors: { unicodeRange: ${JSON.stringify(rangos[subconjunto])}, weight: "${peso}", style: "${estilo}" } }`,
        );
      }
    }
  }
  if (!caras.length) throw new Error(`Sin archivos para ${nombre}`);

  // Medidas: del archivo normal, en .woff (opentype.js no lee woff2).
  const fuente = opentype.parse(
    readFileSync(join(origen, "files", `${paquete}-latin-400-normal.woff`)).buffer,
  );
  const { ascender, descender } = fuente.tables.hhea;
  const unitsPerEm = fuente.unitsPerEm;
  // Interlineado sin unidad: el natural de la fuente, entre 1,15 y 1,45
  // (Excalidraw usa de 1,15 a 1,35 en las suyas).
  const natural = (ascender - descender) / unitsPerEm;
  const lineHeight = Math.round(Math.min(1.45, Math.max(1.15, natural)) * 100) / 100;

  fuentes.push({
    nombre,
    numero: PRIMER_NUMERO + i,
    categoria,
    medidas: { unitsPerEm, ascender, descender, lineHeight },
    caras,
    estilos: caras.length,
  });
});

const cabecera = `// GENERADO por scripts/importar-fuentes.mjs (PIZARRA). No editar a mano.\n`;

writeFileSync(
  join(destino, "familias.ts"),
  `${cabecera}
/** Las fuentes añadidas por la Pizarra, con su número (desde el ${PRIMER_NUMERO}). */
export const PIZARRA_FONT_FAMILY = {
${fuentes.map((f) => `  ${JSON.stringify(f.nombre)}: ${f.numero},`).join("\n")}
} as const;

export type PizarraFontCategory = "sans" | "serif" | "display" | "hand" | "mono";

/** Para agrupar el selector de fuentes. */
export const PIZARRA_FONT_CATEGORY: Record<number, PizarraFontCategory> = {
${fuentes.map((f) => `  ${f.numero}: ${JSON.stringify(f.categoria)},`).join("\n")}
};
`,
);

writeFileSync(
  join(destino, "index.ts"),
  `${cabecera}
${importaciones.join("\n")}

import type { ExcalidrawFontFaceDescriptor } from "../Fonts";
import type { FontMetadata } from "../FontMetadata";

export type PizarraFont = {
  name: string;
  family: number;
  metrics: FontMetadata["metrics"];
  faces: ExcalidrawFontFaceDescriptor[];
};

export const PIZARRA_FONTS: PizarraFont[] = [
${fuentes
  .map(
    (f) => `  {
    name: ${JSON.stringify(f.nombre)},
    family: ${f.numero},
    metrics: { unitsPerEm: ${f.medidas.unitsPerEm}, ascender: ${f.medidas.ascender}, descender: ${f.medidas.descender}, lineHeight: ${f.medidas.lineHeight} } as FontMetadata["metrics"],
    faces: [
      ${f.caras.join(",\n      ")},
    ],
  },`,
  )
  .join("\n")}
];
`,
);

console.log(
  fuentes.map((f) => `${f.numero} ${f.nombre}: ${f.estilos} archivos · ${JSON.stringify(f.medidas)}`).join("\n"),
);
