"use client";

import {
  FONT_FAMILY,
  PIZARRA_FONT_CATEGORY,
  PIZARRA_FONT_SIZES,
  type PizarraFontCategory,
} from "@excalidraw/excalidraw";

/**
 * Las listas Letra y Tamaño, las mismas que el panel de Excalidraw. Las usan el
 * estuche de Dibujo («Pasar a texto» → «A mi gusto») y la barra de las formas
 * (Plan 6).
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

/** Las opciones de una lista de letras, agrupadas como en el panel. */
export function OpcionesLetra({ extra }: { extra?: number | null }) {
  return (
    <>
      {extra != null && !LETRAS.has(extra) && (
        <option value={extra}>{NOMBRE_LETRA[extra] ?? String(extra)}</option>
      )}
      {GRUPOS_LETRA.map((g) => (
        <optgroup key={g.titulo} label={g.titulo}>
          {g.letras.map((l) => (
            <option key={l} value={l}>
              {NOMBRE_LETRA[l]}
            </option>
          ))}
        </optgroup>
      ))}
    </>
  );
}

/** Las opciones de una lista de tamaños (con el de ahora si no es de Miro). */
export function OpcionesTamano({ extra }: { extra?: number | null }) {
  const tamanos =
    extra != null && !TAMANOS.includes(extra) ? [...TAMANOS, extra].sort((a, b) => a - b) : TAMANOS;
  return (
    <>
      {tamanos.map((t) => (
        <option key={t} value={t}>
          {t}
        </option>
      ))}
    </>
  );
}
