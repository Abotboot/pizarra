import { casiIguales, type Familia } from "../../lib/colores";

/**
 * Los colores USADOS en el dibujo, que alimentan «Recientes» (Plan 26). PURO (sin
 * React ni Excalidraw: `npm run probar:colores`).
 *
 * Plan 27: en DOS familias (lib/colores.ts, `familiaDe`): los pálidos (el resaltado
 * de un texto, de una casilla, de un gráfico o del nombre de un grupo, y el fondo
 * de un grupo) y todo lo demás. Así «Recientes» de un Resaltado no enseña el
 * negro de una letra, ni el de un Borde el amarillo pastel de un resaltado.
 */

/** Cuántos colores usados se miran por familia. Más de los 8 que se enseñan en «Recientes» (lib/colores.ts): de ellos se quitan después los que ya están en «Fijos» (los de paleta, que son casi todos), y con solo 8 podían no quedar ninguno. */
export const MAX_USADOS = 40;
/** Un color de 6 cifras, o de 8 (con transparencia, el relleno de las formas). */
const COLOR = /^#[0-9a-f]{6}([0-9a-f]{2})?$/i;

/** El color sin su transparencia (`#rrggbbaa` → `#rrggbb`), en minúsculas. */
export const colorBase = (color: string) => color.slice(0, 7).toLowerCase();

export type ConColor = {
  type: string;
  strokeColor: string;
  backgroundColor: string;
  updated: number;
  isDeleted: boolean;
  customData?: Record<string, unknown> | null;
  richText?: unknown;
};

export type Usados = Readonly<Record<Familia, readonly string[]>>;
export const SIN_USADOS: Usados = Object.freeze({ comun: [], palidos: [] });

type Tramos = { color?: unknown }[] | undefined;
type Hallados = Record<Familia, unknown[]>;

/**
 * Los colores de DENTRO de un elemento, además de su raya y su relleno
 * (2026-09-29, auditoría de coherencia): el color y el resaltado de cada
 * palabra de un texto, los de cada casilla de una tabla (letra, relleno y
 * rayas) y los de cada dato y cada línea de un gráfico; y, en la familia de los
 * pálidos, todos los resaltados (palabras, casillas, textos de un gráfico y el
 * nombre de un grupo).
 */
const coloresDeDentro = (e: ConColor, a: Hallados) => {
  const cd = e.customData as
    | {
        pizarraTabla?: {
          celdas?: { color?: unknown; relleno?: unknown; bordes?: Record<string, { color?: unknown }>; resaltados?: Tramos; rico?: { color?: unknown }[] }[][];
        };
        pizarraGrafico?: {
          tipo?: unknown;
          datos?: unknown[];
          colores?: unknown[];
          series?: { color?: unknown }[];
          resaltados?: Record<string, { tramos?: Tramos } | undefined>;
        };
        pizarraGrupo?: { resaltado?: { tramos?: Tramos } };
      }
    | null
    | undefined;
  const texto = e.richText as { paragraphs?: { runs?: { color?: unknown; highlight?: unknown }[] }[] } | undefined;
  for (const p of texto?.paragraphs ?? [])
    for (const r of p.runs ?? []) {
      a.comun.push(r.color);
      a.palidos.push(r.highlight);
    }
  for (const fila of cd?.pizarraTabla?.celdas ?? [])
    for (const c of fila ?? []) {
      a.comun.push(c?.color, c?.relleno);
      for (const r of Object.values(c?.bordes ?? {})) a.comun.push(r?.color);
      for (const t of c?.resaltados ?? []) a.palidos.push(t?.color);
      // y el color de sus palabras (formato por palabra, 2026-11-10, punto 5 B)
      for (const t of c?.rico ?? []) a.comun.push(t?.color);
    }
  // de un gráfico, solo los que se VEN: los de sus líneas o los de sus datos
  // (guarda más de los que usa: los de fábrica son 8)
  const g = cd?.pizarraGrafico;
  if (g) {
    const series = g.series ?? [];
    const colores = g.colores ?? [];
    if (series.length >= 2) for (const x of series) a.comun.push(x?.color);
    else a.comun.push(...(g.tipo === "lineas" ? colores.slice(0, 1) : colores.slice(0, Math.max(1, g.datos?.length ?? 0))));
    for (const r of Object.values(g.resaltados ?? {})) for (const t of r?.tramos ?? []) a.palidos.push(t?.color);
  }
  for (const t of cd?.pizarraGrupo?.resaltado?.tramos ?? []) a.palidos.push(t?.color);
};

/** Los colores de la pizarra por familia, del último usado al primero (sin transparencia). */
export function coloresUsados(elementos: readonly ConColor[]): Record<Familia, string[]> {
  const ultimo: Record<Familia, Map<string, number>> = { comun: new Map(), palidos: new Map() };
  for (const e of elementos) {
    if (e.isDeleted) continue;
    const hallados: Hallados = { comun: [], palidos: [] };
    // el fondo de un grupo (un marco) es de los pálidos; su raya, de los de siempre
    const esMarco = e.type === "frame" || e.type === "magicframe";
    hallados.comun.push(e.strokeColor);
    (esMarco ? hallados.palidos : hallados.comun).push(e.backgroundColor);
    coloresDeDentro(e, hallados);
    for (const familia of ["comun", "palidos"] as const)
      for (const c of hallados[familia]) {
        if (typeof c !== "string" || !COLOR.test(c)) continue; // fuera «transparent» y los de 3 cifras
        const clave = colorBase(c);
        ultimo[familia].set(clave, Math.max(ultimo[familia].get(clave) ?? 0, e.updated));
      }
  }
  // Dos colores que a la vista son el mismo (el negro del texto de Excalidraw,
  // #1e1e1e, y el nuestro, #1b1b1f) cuentan como uno: el más reciente.
  const salida: Record<Familia, string[]> = { comun: [], palidos: [] };
  for (const familia of ["comun", "palidos"] as const) {
    const quedan = salida[familia];
    for (const [c] of [...ultimo[familia].entries()].sort((a, b) => b[1] - a[1])) {
      if (!quedan.some((otro) => casiIguales(otro, c))) quedan.push(c);
      if (quedan.length === MAX_USADOS) break;
    }
  }
  return salida;
}
