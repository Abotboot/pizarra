import type { GlobalPoint, LineSegment } from "@excalidraw/math";
import type { ExcalidrawElement } from "./types";
/**
 * La forma vista como una CAJA: una copia (solo para calcular, nunca se guarda
 * ni se cambia) con `x, y` en la esquina de arriba a la izquierda, `width` y
 * `height` los de la caja y los puntos movidos para que sigan en su sitio. Gira
 * sobre el mismo centro que Excalidraw usa al pintarla. Cualquier otro elemento
 * se devuelve tal cual, y una copia también (se puede llamar dos veces).
 */
export declare const pizarraComoCaja: <T extends ExcalidrawElement>(elemento: T) => T;
/** El centro de la caja (sobre el que gira). */
export declare const pizarraCentroForma: (elemento: ExcalidrawElement) => GlobalPoint;
/**
 * PIZARRA (Plan 13): ¿tiene un contorno propio (no el de su caja)? Las 8 formas
 * de dibujo (líneas cerradas) y las 6 de silueta (rectángulos con su silueta):
 * las flechas se enganchan a él, el clic lo mira y se resalta con él.
 */
export declare const pizarraConContorno: (elemento: ExcalidrawElement | null | undefined) => boolean;
/**
 * El contorno de verdad, girado y en coordenadas del lienzo; con `holgura`,
 * ensanchado hacia fuera esa distancia.
 */
export declare const pizarraPoligonoForma: (elemento: ExcalidrawElement, holgura?: number) => GlobalPoint[];
/** La distancia de un punto a su contorno. */
export declare const pizarraDistanciaForma: (elemento: ExcalidrawElement, p: GlobalPoint) => number;
/** ¿El punto cae dentro del contorno? */
export declare const pizarraDentroForma: (elemento: ExcalidrawElement, p: GlobalPoint) => boolean;
/**
 * Dónde cruza un segmento el contorno (ensanchado `holgura`), del más cercano
 * al principio del segmento al más lejano. Es la pieza que Excalidraw pide a
 * `intersectElementWithLineSegment`.
 */
export declare const pizarraCortesForma: (elemento: ExcalidrawElement, segmento: LineSegment<GlobalPoint>, holgura?: number) => GlobalPoint[];
/**
 * El punto del contorno en una dirección de la forma (sin girar: [1, 0] es su
 * derecha, [0, -1] su arriba), apartado `separacion` hacia fuera y girado con
 * ella. Es el «punto medio del lado» de una caja, pero en su borde de verdad:
 * en el triángulo, el de la izquierda cae en su lado inclinado.
 */
export declare const pizarraBordeEnEje: (elemento: ExcalidrawElement, dx: number, dy: number, separacion?: number) => GlobalPoint;
