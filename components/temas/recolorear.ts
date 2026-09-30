/**
 * Cambiar los COLORES de un tablero de un tema a otro (Plan 13): cada color
 * pasa al de su mismo PAPEL en el tema nuevo (el 3.º relleno claro, al 3.º
 * claro del tema; el negro de los textos, a la tinta…).
 *
 * - Los colores de las paletas de la Pizarra (formas, bordes, textos, notas,
 *   grupos, resaltados, gráficos) tienen su papel apuntado aquí.
 * - Cualquier otro va al papel del MÁS PARECIDO (por eso dos colores distintos
 *   pueden acabar en el mismo: deshacer lo arregla).
 * - La transparencia de un color (`#rrggbbaa`) se queda.
 * - Y la letra de dentro de una forma, legible: blanca sobre un relleno oscuro,
 *   la tinta del tema sobre uno claro (la regla de vendor pizarraTinta.ts).
 *
 * PURO (solo tipos de fuera): `npm run probar:temas`.
 */

import type { Tema } from "./catalogo";

type Papel =
  | "fondo"
  | "superficie"
  | "tinta"
  | "gris"
  | "grisClaro"
  | "tenueGris"
  | `claro${number}`
  | `medio${number}`
  | `fuerte${number}`
  | `tenue${number}`;

const RE = /^#([0-9a-f]{6})([0-9a-f]{2})?$/i;

const rgb = (c: string) => {
  const v = parseInt(c.slice(1, 7), 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255] as const;
};
const mezclar = (a: string, b: string, t: number) => {
  const [r1, g1, b1] = rgb(a);
  const [r2, g2, b2] = rgb(b);
  const h = (v: number) => Math.round(v).toString(16).padStart(2, "0");
  return `#${h(r1 + (r2 - r1) * t)}${h(g1 + (g2 - g1) * t)}${h(b1 + (b2 - b1) * t)}`;
};

/** La luz de un color (0 negro, 1 blanco), como vendor pizarraTinta.ts. */
export const luz = (c: string) => {
  const [r, g, b] = rgb(c);
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
};

/** El color de un papel en un tema. */
export const colorDelPapel = (tema: Tema, papel: Papel): string => {
  const m = /^(claro|medio|fuerte|tenue)(\d)$/.exec(papel);
  if (m) {
    const i = Number(m[2]);
    if (m[1] === "tenue") return mezclar(tema.claros[i], tema.superficie, 0.55);
    return (m[1] === "claro" ? tema.claros : m[1] === "medio" ? tema.medios : tema.fuertes)[i];
  }
  if (papel === "tenueGris") return mezclar(tema.grisClaro, tema.superficie, 0.5);
  return tema[papel as "fondo" | "superficie" | "tinta" | "gris" | "grisClaro"];
};

/** Los colores de las paletas de la Pizarra que no son de ningún tema, con su papel. */
const FIJOS: readonly (readonly [string, Papel])[] = [
  // colores de nota (components/formas/coloresNota.ts)
  ["#fff3a3", "claro0"],
  ["#ffe27a", "medio0"],
  ["#ffc98f", "claro1"],
  ["#ffa99e", "medio2"],
  ["#ffc7e8", "claro2"],
  ["#d8cbff", "claro5"],
  ["#c4deff", "claro4"],
  ["#9fc9ff", "medio4"],
  ["#a9ede3", "claro3"],
  ["#b5e8a5", "claro3"],
  ["#ddf5a8", "claro0"],
  ["#eeeff3", "grisClaro"],
  // grupos (components/grupos/catalogo.ts)
  ["#f1efe8", "tenueGris"],
  ["#fcebeb", "tenue2"],
  ["#faeeda", "tenue1"],
  ["#eaf3de", "tenue3"],
  ["#e1f5ee", "tenue3"],
  ["#e6f1fb", "tenue4"],
  ["#eeedfe", "tenue5"],
  ["#fbeaf0", "tenue2"],
  // resaltados (la barra de encima)
  ["#ffec99", "claro0"],
  ["#b2f2bb", "claro3"],
  ["#a5d8ff", "claro4"],
  ["#ffc9c9", "claro2"],
  // gráficos (vendor pizarraGrafico.ts)
  ["#1971c2", "fuerte4"],
  ["#2f9e44", "fuerte3"],
  ["#f08c00", "fuerte1"],
  ["#e03131", "fuerte2"],
  ["#7048e8", "fuerte5"],
  ["#0c8599", "fuerte3"],
  ["#e8590c", "fuerte1"],
  ["#c2255c", "fuerte2"],
  // la tinta de siempre de Excalidraw y el blanco
  ["#1e1e1e", "tinta"],
  ["#000000", "tinta"],
  ["#ffffff", "superficie"],
];

/** Todos los colores con papel: los de un tema y los fijos. */
const papelesDe = (tema: Tema): (readonly [string, Papel])[] => {
  const lista: (readonly [string, Papel])[] = [
    [tema.superficie, "superficie"],
    [tema.tinta, "tinta"],
    [tema.gris, "gris"],
    [tema.grisClaro, "grisClaro"],
  ];
  for (let i = 0; i < 6; i++) {
    lista.push([tema.claros[i], `claro${i}`], [tema.medios[i], `medio${i}`], [tema.fuertes[i], `fuerte${i}`]);
  }
  return [...lista, ...FIJOS];
};

/** Lo que se parecen dos colores (0 = iguales), dando más peso a la luz. */
const distancia = (a: string, b: string) => {
  const [r1, g1, b1] = rgb(a);
  const [r2, g2, b2] = rgb(b);
  const rm = (r1 + r2) / 2;
  return Math.sqrt((2 + rm / 256) * (r1 - r2) ** 2 + 4 * (g1 - g2) ** 2 + (2 + (255 - rm) / 256) * (b1 - b2) ** 2);
};

/**
 * La función que cambia un color del tema `desde` al tema `hacia`. Lo que no es
 * un color (`transparent`, vacío) se queda como está.
 */
export const crearRecolor = (desde: Tema, hacia: Tema) => {
  const papeles = papelesDe(desde);
  const exactos = new Map<string, Papel>();
  for (const [c, p] of papeles) if (!exactos.has(c.toLowerCase())) exactos.set(c.toLowerCase(), p);
  const hechos = new Map<string, string>();
  return (color: string | null | undefined): string => {
    if (!color) return color ?? "";
    const m = RE.exec(color.trim());
    if (!m) return color;
    const base = `#${m[1].toLowerCase()}`;
    const alfa = m[2] ?? "";
    let nuevo = hechos.get(base);
    if (!nuevo) {
      let papel = exactos.get(base);
      if (!papel) {
        let mejor = Infinity;
        for (const [c, p] of papeles) {
          const d = distancia(base, c);
          if (d < mejor) {
            mejor = d;
            papel = p;
          }
        }
      }
      nuevo = colorDelPapel(hacia, papel ?? "tinta");
      hechos.set(base, nuevo);
    }
    return `${nuevo}${alfa}`;
  };
};

/**
 * La letra de dentro de una forma, legible sobre su relleno: blanca sobre uno
 * oscuro (luz < 0,3) y la tinta del tema sobre uno claro si estaba en blanco.
 * `null`: se queda como está.
 */
export const letraLegible = (relleno: string, letra: string, tinta: string): string | null => {
  if (!RE.test(relleno) || !RE.test(letra)) return null;
  const alfa = relleno.length === 9 ? parseInt(relleno.slice(7, 9), 16) / 255 : 1;
  if (alfa < 0.5) return null;
  if (luz(relleno) < 0.3 && luz(letra) < 0.5) return "#ffffff";
  if (luz(relleno) > 0.6 && luz(letra) > 0.9) return tinta;
  return null;
};
