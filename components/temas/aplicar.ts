import { newElementWith } from "@excalidraw/excalidraw";
import type { ExcalidrawElement, ExcalidrawTextElement } from "@excalidraw/excalidraw/element/types";
import type { Tema } from "./catalogo";
import { crearRecolor, letraLegible } from "./recolorear";

/**
 * Aplicar un TEMA a los elementos de una página (Plan 13): cada color, al de su
 * papel en el tema nuevo (recolorear.ts). Cambia:
 * - el borde y el relleno de todo (formas, notas, grupos, flechas, textos,
 *   dibujos a mano, iconos); las imágenes, no;
 * - el color y el resaltado de las palabras de un texto con formato;
 * - los colores de los gráficos y de las tablas (cabecera, borde, casillas);
 * - y la letra de dentro de una forma, legible sobre su relleno nuevo.
 * Y el fondo del lienzo, al del tema.
 *
 * Solo se tocan (con su versión nueva) los elementos que cambian.
 */

type Datos = Record<string, unknown>;

const cambiarGrafico = (g: Datos, r: (c: string) => string): Datos => ({
  ...g,
  ...(Array.isArray(g.colores) ? { colores: (g.colores as string[]).map(r) } : {}),
  // y el color de cada línea (varias líneas, 2026-09-29)
  ...(Array.isArray(g.series)
    ? { series: (g.series as Datos[]).map((x) => (typeof x.color === "string" ? { ...x, color: r(x.color) } : x)) }
    : {}),
});

const cambiarTabla = (t: Datos, r: (c: string) => string): Datos => {
  const estilo = (t.estilo ?? {}) as Datos;
  return {
    ...t,
    estilo: {
      ...estilo,
      ...(typeof estilo.colorCabecera === "string" ? { colorCabecera: r(estilo.colorCabecera) } : {}),
      ...(typeof estilo.borde === "string" ? { borde: r(estilo.borde) } : {}),
    },
    celdas: Array.isArray(t.celdas)
      ? (t.celdas as Datos[][]).map((fila) =>
          fila.map((c) => ({
            ...c,
            ...(typeof c.color === "string" ? { color: r(c.color) } : {}),
            ...(typeof c.relleno === "string" ? { relleno: r(c.relleno) } : {}),
            // y las rayas propias de cada casilla (bordes por casilla, 2026-09-29)
            ...(c.bordes && typeof c.bordes === "object"
              ? {
                  bordes: Object.fromEntries(
                    Object.entries(c.bordes as Record<string, Datos>).map(([lado, raya]) => [
                      lado,
                      typeof raya?.color === "string" ? { ...raya, color: r(raya.color) } : raya,
                    ]),
                  ),
                }
              : {}),
          })),
        )
      : t.celdas,
  };
};

export const temaAElementos = (
  elementos: readonly ExcalidrawElement[],
  desde: Tema,
  hacia: Tema,
): ExcalidrawElement[] => {
  const r = crearRecolor(desde, hacia);
  const cambiados = new Map<string, ExcalidrawElement>();
  for (const e of elementos) {
    if (e.isDeleted || e.type === "image") continue;
    const cambio: Record<string, unknown> = {};
    const borde = r(e.strokeColor);
    if (borde !== e.strokeColor) cambio.strokeColor = borde;
    const relleno = r(e.backgroundColor);
    if (relleno !== e.backgroundColor) cambio.backgroundColor = relleno;
    // las palabras de un texto con formato
    const texto = e as ExcalidrawTextElement;
    if (e.type === "text" && texto.richText) {
      const richText = {
        ...texto.richText,
        paragraphs: texto.richText.paragraphs.map((p) => ({
          ...p,
          runs: p.runs.map((run) => ({
            ...run,
            ...(run.color ? { color: r(run.color) } : {}),
            ...(run.highlight ? { highlight: r(run.highlight) } : {}),
          })),
        })),
      };
      if (JSON.stringify(richText) !== JSON.stringify(texto.richText)) cambio.richText = richText;
    }
    // los gráficos y las tablas
    const datos = e.customData as Datos | undefined;
    if (datos?.pizarraGrafico || datos?.pizarraTabla) {
      cambio.customData = {
        ...datos,
        ...(datos.pizarraGrafico ? { pizarraGrafico: cambiarGrafico(datos.pizarraGrafico as Datos, r) } : {}),
        ...(datos.pizarraTabla ? { pizarraTabla: cambiarTabla(datos.pizarraTabla as Datos, r) } : {}),
      };
    }
    if (Object.keys(cambio).length) cambiados.set(e.id, newElementWith(e, cambio as Parameters<typeof newElementWith>[1]));
  }
  // la letra de dentro de las formas, legible sobre su relleno nuevo
  const porId = new Map(elementos.map((e) => [e.id, cambiados.get(e.id) ?? e] as const));
  for (const e of elementos) {
    const t = e as ExcalidrawTextElement;
    if (e.isDeleted || e.type !== "text" || !t.containerId) continue;
    const forma = porId.get(t.containerId);
    const actual = (cambiados.get(e.id) ?? e) as ExcalidrawTextElement;
    const letra = forma ? letraLegible(forma.backgroundColor, actual.strokeColor, hacia.tinta) : null;
    if (letra && letra !== actual.strokeColor) cambiados.set(e.id, newElementWith(actual, { strokeColor: letra }));
  }
  return elementos.map((e) => cambiados.get(e.id) ?? e);
};
