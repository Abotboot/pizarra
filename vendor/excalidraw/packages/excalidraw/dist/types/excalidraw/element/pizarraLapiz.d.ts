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
export declare const PIZARRA_ANCHO_POR_STROKE_WIDTH = 4.25;
export declare const setPizarraLapiz: (lapiz: PizarraLapiz | null) => void;
export declare const getPizarraLapiz: () => PizarraLapiz | null;
export declare const getPizarraTipoLapiz: (element: ExcalidrawElement) => PizarraTipoLapiz | null;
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
export declare const getPizarraOpcionesLapiz: (tipo: PizarraTipoLapiz, _ancho: number) => Partial<StrokeOptions>;
