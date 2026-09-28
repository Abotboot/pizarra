import type { NonDeletedExcalidrawElement } from "../element/types";
import type { StaticCanvasRenderConfig } from "../scene/types";
import type { StaticCanvasAppState } from "../types";
/**
 * PIZARRA (2026-09-28): lo DIMINUTO se pinta en SENCILLO.
 *
 * Con el zoom que baja al 1 % (como Canva y AI Studio) una pizarra grande se
 * ve entera: miles de cosas a la vez, cada una de unos pocos píxeles. Excalidraw
 * las pinta una a una desde su dibujo guardado (unos 11 µs cada una, medido):
 * con 2.000 a la vista, 25-40 ms en CADA paso de la rueda o del arrastre, y
 * tirones. Pero a ese tamaño no se distingue nada del dibujo: el borde es más
 * fino que un píxel, el trazo a mano no tiembla y la letra es una mancha. Así
 * que lo que en pantalla no pasa de `PIZARRA_DIMINUTO_PX` se pinta con su
 * silueta y sus colores (rectángulo, elipse, rombo, la línea por sus puntos, el
 * texto como una mancha de su color), que a esa escala se ve igual y cuesta
 * muy poco. Solo en pantalla: al exportar y en la miniatura, todo entero.
 *
 * «Se ve igual» está MEDIDO: 2.150 cosas pintadas así frente a la exportación
 * de verdad, al 1, 2, 3 y 4 %, en celdas de 600 × 600 de pizarra: como mucho 3
 * niveles de 255 de diferencia de media. Para eso, el borde fino se pinta
 * como lo pinta Excalidraw (a mano alzada repasa cada línea: × 1,5), el trazo
 * a mano más fino (× 0,75: sus puntas se afilan) y la letra como una mancha
 * al 25 % (y nada si mide menos de 0,3 px: el navegador ya no la pinta).
 *
 * Fuera quedan los grupos (marcos y carpetas), las imágenes y las fichas, y lo
 * de dentro de las páginas web: se pintan siempre enteros.
 */
export declare const PIZARRA_DIMINUTO_PX = 8;
/**
 * PIZARRA (2026-09-28): rehacer los dibujos guardados POR TURNOS.
 *
 * Excalidraw guarda el dibujo de cada cosa al zoom de ese momento y, al parar
 * la rueda, los rehace TODOS al zoom nuevo de una vez: con 2.000 a la vista,
 * medio segundo de página congelada (medido: 540 ms al 10 %, 680 al 15 %). Con
 * el zoom hasta el 1 % eso pasa mucho más. Ahora se rehacen dibujos hasta
 * gastar `PIZARRA_TURNO_MS` REHACIENDO en cada pintado (solo cuenta ese
 * tiempo: así siempre avanza, por llena que esté la pantalla); lo demás se ve
 * como estaba (o con su silueta, si es la primera vez) y se vuelve a pintar en
 * el siguiente fotograma, hasta terminar. Al acabar, todo queda rehecho a su
 * zoom, tan nítido como antes (reaprovechar el dibujo de un zoom mayor al
 * alejarse ahorraba más, pero el texto quedaba un poco borroso: descartado).
 * Nunca se aplaza lo elegido (se está tocando) ni nada fuera del pintado de la
 * pizarra (lo que se está dibujando, exportar, la miniatura).
 */
export declare const PIZARRA_TURNO_MS = 12;
export declare const pizarraEmpezarPintado: () => void;
/** Lo que ha tardado en rehacer un dibujo. */
export declare const pizarraGastado: (ms: number) => void;
/** true si algo se quedó para el siguiente fotograma. */
export declare const pizarraAcabarPintado: () => boolean;
/** ¿Se deja este dibujo para el siguiente fotograma? (y lo apunta) */
export declare const pizarraAplazar: (element: NonDeletedExcalidrawElement, appState: StaticCanvasAppState) => boolean;
/** ¿Se aplazó justo este (y no tiene dibujo que enseñar)? */
export declare const pizarraFueAplazado: (element: NonDeletedExcalidrawElement) => boolean;
/**
 * true si lo ha pintado (y el pintado normal ya no hace falta). Con `forzar`,
 * aunque no sea diminuto: la silueta mientras llega su dibujo.
 */
export declare const pizarraPintarDiminuto: (element: NonDeletedExcalidrawElement, context: CanvasRenderingContext2D, appState: StaticCanvasAppState, renderConfig: StaticCanvasRenderConfig, forzar?: boolean) => boolean;
