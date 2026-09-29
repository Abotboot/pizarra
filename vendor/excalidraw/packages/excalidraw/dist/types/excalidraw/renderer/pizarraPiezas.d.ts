/**
 * PIZARRA (Plan 13): el PINTADO de las piezas de «Más elementos» (icono,
 * gráfico, tabla: element/pizarraPiezas.ts). Para Excalidraw son rectángulos;
 * en vez de su rectángulo se pinta esto, en el lienzo (`pizarraPintarPieza`,
 * desde renderElement.ts) y en el SVG (`pizarraPiezaEnSvg`, desde
 * staticSvgScene.ts). Lo que dibujan los gráficos y las tablas sale de sus
 * cuentas (pizarraGrafico.ts, pizarraTabla.ts), iguales en los dos.
 *
 * En las coordenadas de la caja (0, 0 arriba a la izquierda): quien llama ya
 * ha movido y girado el lienzo a la pieza.
 */
import type { NonDeletedExcalidrawElement } from "../element/types";
/**
 * Medir con la letra de verdad (un lienzo aparte, siempre el mismo). También
 * la usa la Pizarra (el editor de la tabla, para saber cuánto crece una fila).
 */
export declare const pizarraLetraDeFamilia: (familia: number) => import("../element/pizarraDibujo").PizarraLetra;
/**
 * Pinta una pieza en el lienzo (ya movido a su caja). `false` si no es una
 * pieza: entonces se pinta como el rectángulo que es.
 */
export declare const pizarraPintarPieza: (element: NonDeletedExcalidrawElement, context: CanvasRenderingContext2D) => boolean;
/**
 * La pieza en SVG (en las coordenadas de su caja), o `null` si no es una
 * pieza. Los recortes de las casillas llevan el id de la pieza.
 */
export declare const pizarraPiezaEnSvg: (element: NonDeletedExcalidrawElement, documento: Document) => SVGElement | null;
