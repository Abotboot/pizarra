export type PizarraPuntoRecorrido = readonly [number, number];
/** Lo más cerca de las puntas que puede ir el texto (fracción del largo). */
export declare const PIZARRA_TEXTO_MINIMO = 0.05;
export declare const PIZARRA_TEXTO_MAXIMO = 0.95;
export declare const pizarraLimitarFraccion: (f: number) => number;
/**
 * La fracción guardada en un texto, o `null` si no la tiene (entonces va donde
 * lo pone Excalidraw: en el medio). Si alguien guardó algo fuera de rango, se
 * limita.
 */
export declare const pizarraFraccionGuardada: (customData: Record<string, unknown> | undefined | null) => number | null;
/** El largo acumulado hasta cada punto (el primero, 0). */
export declare const pizarraLargosAcumulados: (puntos: readonly PizarraPuntoRecorrido[]) => number[];
/** El punto que está a esa fracción del largo del recorrido. */
export declare const pizarraPuntoEnFraccion: (puntos: readonly PizarraPuntoRecorrido[], fraccion: number) => PizarraPuntoRecorrido;
/** La fracción del recorrido más cercana a un punto (su proyección). */
export declare const pizarraFraccionMasCercana: (puntos: readonly PizarraPuntoRecorrido[], p: PizarraPuntoRecorrido) => number;
/**
 * Puntos de una curva de Bézier de p0 a p3, con la MISMA cuenta que
 * `getBezierXY` de Excalidraw (que va al revés: t = 1 es p0 y t = 0 es p3).
 */
export declare const pizarraMuestrearBezier: (p0: PizarraPuntoRecorrido, p1: PizarraPuntoRecorrido, p2: PizarraPuntoRecorrido, p3: PizarraPuntoRecorrido, pasos?: number) => PizarraPuntoRecorrido[];
