import { type PizarraTramo } from "./pizarraTramos";
import { type PizarraCuentaGrupo } from "./pizarraGruposArbol";
import type { ElementsMap, ExcalidrawElement, RichText } from "./types";
/** El nombre de un grupo sin nombre puesto. */
export declare const PIZARRA_GRUPO_NOMBRE = "Grupo";
/** El margen alrededor de lo elegido al agrupar. */
export declare const PIZARRA_GRUPO_MARGEN = 24;
/** El margen con el que crece un grupo para que quepa algo que sobresale. */
export declare const PIZARRA_GRUPO_MARGEN_CRECER = 16;
type Plegado = {
    ancho: number;
    alto: number;
};
/** El tamaño de antes de plegarlo, o `null` si no está plegado. */
export declare const pizarraPlegado: (element: ExcalidrawElement | null | undefined) => Plegado | null;
/** ¿Es un grupo plegado? */
export declare const esGrupoPlegado: (element: ExcalidrawElement | null | undefined) => boolean;
/**
 * ¿Hay que esconder este elemento porque su grupo está plegado? También el
 * texto de dentro de algo escondido y las flechas enganchadas a algo escondido
 * (apuntarían a un hueco).
 */
export declare const pizarraEscondido: (element: ExcalidrawElement, elementsMap: ElementsMap, profundidad?: number) => boolean;
/**
 * Lo que se ve de una lista: sin lo escondido por un grupo plegado. Devuelve
 * la MISMA lista si no hay ningún grupo plegado (lo normal), sin copiarla.
 */
export declare const pizarraSinEscondidos: <T extends ExcalidrawElement>(elements: readonly T[], elementsMap: ElementsMap) => readonly T[];
/**
 * Lo que tiene cada grupo dentro (sin contar los textos de dentro de una
 * forma, que van con ella), para el «· 3 cosas» de su nombre. Desde los grupos
 * dentro de grupos, también cuántos grupos tiene y todo lo que esconde
 * plegado (pizarraGruposArbol.ts).
 */
export declare const pizarraCosasPorGrupo: (elements: readonly ExcalidrawElement[]) => Map<string, PizarraCuentaGrupo>;
export { pizarraTextoCuentaGrupo, type PizarraCuentaGrupo, } from "./pizarraGruposArbol";
/**
 * PIZARRA (grupos dentro de grupos): los grupos de una lista, de FUERA a
 * DENTRO, para pintar sus fondos (el de fuera primero: si no, taparía al de
 * dentro, que en las capas va antes que él). Los del mismo nivel, en su orden.
 */
export declare const pizarraGruposDeFueraADentro: <T extends ExcalidrawElement>(elements: readonly T[], elementsMap: ElementsMap) => T[];
/** «1 cosa», «3 cosas». */
export declare const pizarraTextoCosas: (n: number) => string;
/** El tamaño de una carpeta recién plegada. */
export declare const PIZARRA_CARPETA_ANCHO = 240;
export declare const PIZARRA_CARPETA_ALTO = 160;
/**
 * Por debajo de esta letra EN PANTALLA (px), el nombre de dentro no se lee: al
 * CAMBIARLO, la casilla va encima de la carpeta (y no dentro). Sin cambiarlo, no
 * hay etiqueta encima desde el 2026-09-30: el nombre se encoge con el zoom, como
 * todo el tablero.
 */
export declare const PIZARRA_CARPETA_LETRA_MINIMA = 11;
/** Lo más pequeña que se puede dejar al estirarla. */
export declare const PIZARRA_CARPETA_MIN_ANCHO = 90;
export declare const PIZARRA_CARPETA_MIN_ALTO = 60;
/** El tamaño que se le dejó a la carpeta la última vez, o `null`. */
export declare const pizarraCarpeta: (element: ExcalidrawElement | null | undefined) => Plegado | null;
/** Los trazos de la carpeta para una caja de w × h (contorno y «+» por separado). */
export declare const pizarraTrazosCarpeta: (w: number, h: number) => {
    contorno: Path2D;
    mas: Path2D;
};
/** Lo mismo para el SVG: los `d` de la maqueta y cómo escalarlos. */
export declare const pizarraCarpetaSvg: (w: number, h: number) => {
    contorno: string;
    mas: string;
    escala: string;
};
/**
 * Dónde van el nombre y las cosas dentro de la carpeta (proporciones de la
 * maqueta: letra de 16 y 12 en 120 de alto, a 22 del borde izquierdo, líneas
 * base a 66 y 88) y cuánto pueden ocupar a lo ancho (hasta antes del «+»).
 */
export declare const pizarraTextosCarpeta: (w: number, h: number) => {
    x: number;
    nombre: {
        base: number;
        letra: number;
    };
    cosas: {
        base: number;
        letra: number;
    };
    ancho: number;
};
/** La letra de la Pizarra por fuera de Excalidraw (la de su interfaz). */
export declare const PIZARRA_LETRA_CARPETA = "Assistant, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif";
export declare const PIZARRA_COLOR_NOMBRE_CARPETA = "#1b1b1f";
export declare const PIZARRA_COLOR_COSAS_CARPETA = "#6b6b73";
/** El texto, cortado con «…» si no cabe en `max` con esa letra (CSS `font`). */
export declare const pizarraRecortar: (texto: string, font: string, max: number) => string;
/** Lo que tiene el grupo dentro (con caché por mapa de elementos). */
export declare const pizarraCosasDe: (frameId: string, elementsMap: ElementsMap) => PizarraCuentaGrupo | undefined;
/** ¿Tiene algo dentro (grupos o cosas, a cualquier profundidad)? */
export declare const pizarraCuentaConAlgo: (cuenta: PizarraCuentaGrupo | undefined) => boolean;
/** Lo resaltado del nombre de un grupo, recolocado sobre el nombre que tiene AHORA (`titulo`). */
export declare const pizarraResaltadoDeGrupo: (element: ExcalidrawElement | null | undefined, titulo: string) => PizarraTramo[];
/** ¿Tiene resaltado el nombre de este grupo? */
export declare const pizarraGrupoConResaltado: (element: ExcalidrawElement | null | undefined) => boolean;
/** El `customData` del grupo con un resaltado más en su nombre (sin espacios en las puntas). */
export declare const pizarraDatosGrupoConResaltado: (element: ExcalidrawElement, titulo: string, desde: number, hasta: number, color: string) => {
    pizarraGrupo?: {
        [x: string]: any;
    } | undefined;
};
/** El `customData` del grupo sin el resaltado de ese tramo de su nombre (sin tramo, de todo). */
export declare const pizarraDatosGrupoSinResaltado: (element: ExcalidrawElement, titulo: string, desde?: number, hasta?: number) => {
    pizarraGrupo?: {
        [x: string]: any;
    } | undefined;
};
/** El nombre partido en trozos con y sin resaltado (para pintarlo en el DOM). */
export declare const pizarraTrozosDeNombre: (titulo: string, tramos: readonly PizarraTramo[]) => {
    texto: string;
    color: string | null;
}[];
/** El nombre como texto con formato, con lo resaltado (para la etiqueta que se dibuja al exportar). */
export declare const pizarraRichTextDeNombre: (texto: string, tramos: readonly PizarraTramo[]) => RichText;
/** Lo que se enseña de un nombre cortado con «…»: sin el «…». */
export declare const pizarraVisibleDeNombre: (titulo: string, mostrado: string) => string;
/**
 * Los rectángulos del resaltado del nombre DENTRO de una carpeta (lienzo y
 * SVG): `x`, `y` y `ancho`/`alto` en las coordenadas de la carpeta. `medir`
 * mide un texto con la letra del nombre de la carpeta.
 */
export declare const pizarraRectasResaltadoCarpeta: (ancho: number, alto: number, titulo: string, mostrado: string, tramos: readonly PizarraTramo[], medir: (texto: string) => number) => {
    x: number;
    y: number;
    ancho: number;
    alto: number;
    color: string;
}[];
/**
 * Qué letras del nombre de una CARPETA (un grupo plegado) cubre una raya del
 * subrayador. `puntos`: la raya en las coordenadas de la escena. `medir`: como
 * en `pizarraRectasResaltadoCarpeta`. Devuelve el tramo sobre `titulo`.
 */
export declare const pizarraTramoDeRayaCarpeta: (element: Pick<ExcalidrawElement, "x" | "y" | "width" | "height">, titulo: string, mostrado: string, puntos: readonly (readonly [number, number])[], medir: (texto: string) => number) => {
    desde: number;
    hasta: number;
} | null;
/**
 * Qué letras del nombre de un grupo DESPLEGADO (que pinta el DOM, en un
 * `<span>`) cubre una raya. `puntosCliente`: la raya en píxeles de la ventana.
 * Mide las letras como las dejó el navegador (un `Range` por letra), con lo
 * que cabe a la vista (el nombre largo se corta con «…»).
 */
export declare const pizarraTramoDeNombreEnDom: (nombre: HTMLElement, puntosCliente: readonly (readonly [number, number])[]) => {
    desde: number;
    hasta: number;
} | null;
