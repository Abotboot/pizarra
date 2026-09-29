"use client";

import {
  FONT_FAMILY,
  PIZARRA_FONT_CATEGORY,
  PIZARRA_FONT_SIZES,
  type PizarraFontCategory,
} from "@excalidraw/excalidraw";

/**
 * Las letras y los tamaños de la Pizarra (los grupos del panel de Excalidraw y
 * los 12 de Miro). Las listas que los enseñan son las propias:
 * components/comunes/ListaDesplegable.tsx (`ListaLetra`) y
 * components/formas/SelectorTamano.tsx (desde el 2026-09-29: ya no las del
 * sistema, que salían con el azul de Windows).
 */

export const NOMBRE_LETRA = Object.fromEntries(
  Object.entries(FONT_FAMILY).map(([nombre, id]) => [id, nombre]),
) as Record<number, string>;

const porNombre = (a: number, b: number) => NOMBRE_LETRA[a].localeCompare(NOMBRE_LETRA[b], "es");

/**
 * Con los mismos grupos y el mismo orden (por nombre) que el selector de fuentes
 * del panel. «De Excalidraw» son las que ese selector enseña de las suyas (las
 * antiguas y la de servidor no salen).
 */
export const GRUPOS_LETRA: { titulo: string; letras: number[] }[] = [
  {
    titulo: "De Excalidraw",
    letras: [FONT_FAMILY.Excalifont, FONT_FAMILY.Nunito, FONT_FAMILY["Lilita One"], FONT_FAMILY["Comic Shanns"]].sort(
      porNombre,
    ),
  },
  ...(
    [
      ["sans", "Sin remates"],
      ["serif", "Con remates"],
      ["display", "Llamativas"],
      ["hand", "A mano"],
      ["mono", "De código"],
    ] as [PizarraFontCategory, string][]
  ).map(([grupo, titulo]) => ({
    titulo,
    letras: Object.entries(PIZARRA_FONT_CATEGORY)
      .filter(([, g]) => g === grupo)
      .map(([id]) => Number(id))
      .sort(porNombre),
  })),
];

export const LETRAS = new Set(GRUPOS_LETRA.flatMap((g) => g.letras));

/** Los 12 tamaños de Miro. */
export const TAMANOS: readonly number[] = PIZARRA_FONT_SIZES;
