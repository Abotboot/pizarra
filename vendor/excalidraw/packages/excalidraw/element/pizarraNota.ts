/**
 * PIZARRA: las NOTAS adhesivas (botón «Notas» de la barra nueva; fuera de aquí:
 * components/notas/ de la Pizarra). Una nota es un RECTÁNGULO normal con
 * `customData.pizarraNota` y su texto dentro. Lo propio de las notas (maqueta
 * aprobada por Alejandro, opción D):
 *
 * - La caja NO crece nunca con el texto: la LETRA se encoge para caber (y
 *   vuelve a crecer al borrar o al estirar la nota). La busca
 *   `pizarraLetraDeNota` (textElement.ts) con la misma medida de siempre.
 * - Un margen interior proporcionado (no los 5 px de las cajas).
 * - El texto, negro y opaco, pase lo que pase con los de fábrica.
 *
 * Sin imports a propósito (como pizarraFormaCerrada.ts): lo usan textElement,
 * newElement, textWysiwyg y App, y así no hay ciclos.
 */

/** La letra: de 12 % a 2,5 % del lado corto (24 y 5 px en una nota de 200). */
export const PIZARRA_NOTA_LETRA_MAXIMA = 0.12;
export const PIZARRA_NOTA_LETRA_MINIMA = 0.025;
/** Pasos de la búsqueda: el lado ÷ 400 (medio píxel en una nota de 200). */
export const PIZARRA_NOTA_PASOS = 400;
/** El margen interior: 7 % del lado corto. */
export const PIZARRA_NOTA_MARGEN = 0.07;
export const PIZARRA_NOTA_TINTA = "#1b1b1f";

type Caja = {
  type: string;
  width: number;
  height: number;
  customData?: Record<string, any>;
} | null | undefined;

/** ¿Es una nota? (un rectángulo con `customData.pizarraNota`) */
export const esPizarraNota = (caja: Caja): boolean =>
  !!caja && caja.type === "rectangle" && !!caja.customData?.pizarraNota;

/** El margen interior de una nota (en vez de BOUND_TEXT_PADDING). */
export const pizarraMargenNota = (caja: { width: number; height: number }) =>
  Math.min(caja.width, caja.height) * PIZARRA_NOTA_MARGEN;

/**
 * El tamaño ELEGIDO en la barra de encima (maqueta aprobada, opciones A + E):
 * `customData.pizarraNota.tamano`, o `null` si la nota está en «Auto». Es un
 * TOPE: si el texto no cabe con él, la letra baja lo justo (la nota no crece).
 */
export const pizarraTamanoDeNota = (caja: Caja): number | null => {
  const tamano = caja?.customData?.pizarraNota?.tamano;
  return typeof tamano === "number" && Number.isFinite(tamano) && tamano >= 1
    ? tamano
    : null;
};

/**
 * La letra más grande de una nota (la de una nota vacía o con poco texto): la
 * elegida o, en «Auto», el 12 % del lado corto.
 */
export const pizarraLetraMaximaDeNota = (
  caja: { width: number; height: number; type: string; customData?: Record<string, any> },
) => {
  const elegida = pizarraTamanoDeNota(caja);
  if (elegida !== null) {
    return elegida;
  }
  const unidad = Math.min(caja.width, caja.height) / PIZARRA_NOTA_PASOS;
  return Math.round(PIZARRA_NOTA_LETRA_MAXIMA * PIZARRA_NOTA_PASOS) * unidad;
};
