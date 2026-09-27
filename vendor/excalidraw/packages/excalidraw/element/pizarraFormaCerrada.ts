// PIZARRA (Plan 6): las formas «de dibujo» de la Pizarra (triángulo, estrella,
// nube…) son para Excalidraw líneas cerradas con `customData.pizarraForma`.
// Aparte y sin imports de código para que lo puedan mirar la colisión y App sin
// crear ciclos.
import type { ExcalidrawElement } from "./types";

/** Las formas cerradas: las 8 de la cuadrícula y las de «formas perfectas». */
export const PIZARRA_FORMAS_CERRADAS: ReadonlySet<string> = new Set([
  "triangulo",
  "pentagono",
  "hexagono",
  "estrella",
  "corazon",
  "flechaGruesa",
  "bocadillo",
  "nube",
]);

/**
 * ¿Es una forma cerrada de la Pizarra? Se estira como una caja (sin editar sus
 * puntos uno a uno) y se agarra por dentro, como un rectángulo.
 */
export const isPizarraFormaCerrada = (
  element: ExcalidrawElement | null | undefined,
): boolean =>
  !!element &&
  element.type === "line" &&
  typeof element.customData?.pizarraForma === "string" &&
  PIZARRA_FORMAS_CERRADAS.has(element.customData.pizarraForma);
