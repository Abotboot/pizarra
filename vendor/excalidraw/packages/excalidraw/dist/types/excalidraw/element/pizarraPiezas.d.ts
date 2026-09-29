/**
 * PIZARRA (Plan 13): las PIEZAS nuevas del «+» de la barra («Más elementos»):
 * un ICONO, un GRÁFICO o una TABLA. Para Excalidraw son RECTÁNGULOS con su
 * `customData` (`pizarraIcono`, `pizarraGrafico` o `pizarraTabla`) que dibuja
 * la Pizarra (renderer/pizarraPiezas.ts), como la carpeta de un grupo plegado:
 * se mueven, se copian, se deshacen, se guardan y se exportan como cualquier
 * cosa. Fuera de la Pizarra (en Excalidraw a secas) se verían como un
 * rectángulo vacío.
 *
 * Una pieza no es una forma: sin texto dentro, sin «+» ni Ctrl + flecha, sin
 * foto, maciza al hacer clic, y el doble clic abre SU editor.
 *
 * Sin imports: lo miran typeChecks, textElement, la colisión, el pintado y App.
 */
export type PizarraPieza = "icono" | "grafico" | "tabla";
type ConDatos = {
    type: string;
    customData?: Record<string, any> | null;
} | null | undefined;
/** Qué pieza es un elemento, o `null`. */
export declare const pizarraPiezaDe: (elemento: ConDatos) => PizarraPieza | null;
/** ¿Es una pieza (icono, gráfico o tabla)? */
export declare const esPizarraPieza: (elemento: ConDatos) => boolean;
/**
 * Un icono (Phosphor, 256 × 256): sus caminos rellenos (uno puede ir al 20 %:
 * los «Dos tonos» de antes). Desde el 2026-09-29 se pinta como una forma:
 * `strokeColor` = sus líneas (el «Borde») y `backgroundColor` = su parte de
 * dentro (el «Relleno», con su opacidad en `#rrggbbaa`), que es `dentro`: la
 * capa de dentro de sus «Dos tonos» de Phosphor, debajo de las líneas.
 */
export type PizarraIcono = {
    nombre: string;
    peso: string;
    trazos: (string | [string, number])[];
    dentro?: string[];
};
/** El icono de un elemento (comprobado), o `null`. */
export declare const pizarraIconoDe: (elemento: ConDatos) => PizarraIcono | null;
/** La letra de las piezas con texto: Inter, si no se dice otra. */
export declare const PIZARRA_LETRA_PIEZAS = 17;
/** La letra (el número de familia) de una pieza con texto (gráfico o tabla). */
export declare const pizarraLetraDePieza: (elemento: ConDatos) => number | null;
/**
 * Las letras que escribe una pieza (para meter en el SVG solo esas letras de
 * la fuente): textos, números y los signos que pone el dibujo.
 */
export declare const pizarraTextoDePieza: (elemento: ConDatos) => string;
export {};
