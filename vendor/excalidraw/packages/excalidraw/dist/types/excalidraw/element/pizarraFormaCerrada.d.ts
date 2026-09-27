import type { ExcalidrawElement } from "./types";
/** Las formas cerradas: las 8 de la cuadrícula y las de «formas perfectas». */
export declare const PIZARRA_FORMAS_CERRADAS: ReadonlySet<string>;
/**
 * ¿Es una forma cerrada de la Pizarra? Se estira como una caja (sin editar sus
 * puntos uno a uno) y se agarra por dentro, como un rectángulo.
 */
export declare const isPizarraFormaCerrada: (element: ExcalidrawElement | null | undefined) => boolean;
