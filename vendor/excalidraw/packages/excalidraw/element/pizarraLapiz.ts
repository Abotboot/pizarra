// PIZARRA: los tres lápices del estuche de Dibujo (barra nueva de la Pizarra,
// 2026-09-27): bolígrafo, rotulador y subrayador. La Pizarra dice cuál está
// puesto (`setPizarraLapiz`) y el trazo que se empieza a dibujar toma de él su
// color, grosor y opacidad, y guarda su tipo en `customData.pizarraLapiz`: así
// se sigue dibujando igual al volver a abrir la pizarra. Sin lápiz puesto
// (móvil, o la Pizarra no lo usa), todo es como en el Excalidraw original.

import type { StrokeOptions } from "perfect-freehand";

import type { ExcalidrawElement } from "./types";

export type PizarraTipoLapiz = "boligrafo" | "rotulador" | "subrayador";

export type PizarraLapiz = {
  tipo: PizarraTipoLapiz;
  color: string;
  /** Ancho del trazo en px con el zoom al 100 %. */
  grosor: number;
  /** De 1 a 100, como `opacity` de Excalidraw. */
  opacidad: number;
};

/** Excalidraw dibuja el trazo con `strokeWidth * 4.25` de ancho. */
export const PIZARRA_ANCHO_POR_STROKE_WIDTH = 4.25;

let lapizActual: PizarraLapiz | null = null;

export const setPizarraLapiz = (lapiz: PizarraLapiz | null) => {
  lapizActual = lapiz;
};

export const getPizarraLapiz = () => lapizActual;

export const getPizarraTipoLapiz = (
  element: ExcalidrawElement,
): PizarraTipoLapiz | null => {
  const tipo = element.customData?.pizarraLapiz;
  return tipo === "boligrafo" || tipo === "rotulador" || tipo === "subrayador"
    ? tipo
    : null;
};

/**
 * Cómo dibuja cada lápiz (sobre las opciones de siempre de Excalidraw):
 * - Bolígrafo: exactamente el lápiz de siempre de Excalidraw (se afina un poco
 *   con la velocidad). Tuvo puntas afiladas y Alejandro lo prefirió como antes
 *   (2026-09-27).
 * - Rotulador: el mismo ancho de punta a punta, con las puntas redondas.
 * - Subrayador: el mismo ancho y las puntas PLANAS, como uno de verdad. Se
 *   pinta además «multiplicando» (ver `renderElement` y `staticSvgScene`): la
 *   letra de debajo sigue negra y solo se colorea el fondo.
 */
export const getPizarraOpcionesLapiz = (
  tipo: PizarraTipoLapiz,
  // el ancho del trazo: hoy ningún lápiz lo usa (el bolígrafo lo usó para sus
  // puntas), se deja para no cambiar a quien llama
  _ancho: number,
): Partial<StrokeOptions> => {
  switch (tipo) {
    case "boligrafo":
      return {};
    case "rotulador":
      return { thinning: 0 };
    case "subrayador":
      return {
        thinning: 0,
        start: { taper: 0, cap: false },
        end: { taper: 0, cap: false },
      };
  }
};
