/**
 * PIZARRA (Plan 17, 2026-09-30): las cuentas del borrador «A trozos»
 * (pizarraBorrador.ts): qué parte de un trazo a mano se lleva la goma y qué
 * trozos quedan. PURO y sin imports (se prueba con node:
 * `npm run probar:goma`).
 *
 * Cómo: el trazo se pasa a puntos ABSOLUTOS (girados si el trazo lo estaba) y
 * se DENSIFICA (ningún hueco mayor que `paso`), para que el corte caiga justo
 * donde pasa la goma y no en el punto siguiente. Cada tramo de la goma marca
 * los puntos a menos de `radio` de él (`pizarraGomaMarcar`, acumulando: así
 * cada movimiento solo mira su tramo). Lo que queda son las rachas de puntos sin
 * marcar de 2 o más (`pizarraGomaTrozos`); los sueltos se van.
 */
export type PuntoGoma = readonly [number, number];
/**
 * Los puntos ABSOLUTOS de un trazo (sus `points` son relativos a x, y), girados
 * `angulo` alrededor de su centro (cx, cy), como los pinta Excalidraw.
 */
export declare const pizarraGomaAbsolutos: (x: number, y: number, puntos: readonly PuntoGoma[], angulo: number, cx: number, cy: number) => PuntoGoma[];
/**
 * Los mismos puntos sin ningún hueco mayor que `paso` (se añaden los de en
 * medio, en línea recta), con sus presiones (si las hay) repartidas igual, y
 * cuáles son los del trazo de verdad (`original`): los trozos llevan esos y
 * solo los añadidos de sus puntas (así lo que no se borra se dibuja igual).
 */
export declare const pizarraGomaDensificar: (puntos: readonly PuntoGoma[], presiones: readonly number[] | null, paso: number) => {
    puntos: PuntoGoma[];
    presiones: number[] | null;
    original: Uint8Array;
};
/**
 * Marca (en `quitar`) los puntos a menos de `radio` del tramo a-b de la goma.
 * Devuelve si ha marcado alguno nuevo.
 */
export declare const pizarraGomaMarcar: (puntos: readonly PuntoGoma[], quitar: Uint8Array, a: PuntoGoma, b: PuntoGoma, radio: number) => boolean;
/**
 * Los TROZOS que quedan: [desde, hasta] (incluidos) de cada racha de 2 o más
 * puntos sin marcar. Un punto suelto no es un trazo: se va.
 */
export declare const pizarraGomaTrozos: (quitar: Uint8Array) => Array<readonly [number, number]>;
/**
 * Los puntos (sus posiciones en la lista densificada) de un trozo [desde,
 * hasta]: sus dos puntas y, entre medias, solo los del trazo de verdad.
 */
export declare const pizarraGomaIndices: (desde: number, hasta: number, original: Uint8Array) => number[];
