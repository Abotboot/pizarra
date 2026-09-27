export type PizarraPunto = readonly [number, number];
/** El contorno sin puntos repetidos seguidos ni el del final (igual al primero). */
export declare const pizarraSinRepetidos: (puntos: readonly PizarraPunto[]) => PizarraPunto[];
/** El área con signo (fórmula del cordón): su signo dice hacia dónde gira. */
export declare const pizarraAreaConSigno: (puntos: readonly PizarraPunto[]) => number;
/**
 * El contorno ensanchado `d` hacia fuera: cada lado se aparta `d` y las
 * esquinas se juntan donde se cortan, con un límite (`limite × d`) para que una
 * punta muy aguda (la estrella) no salga disparada.
 */
export declare const pizarraEnsancharPoligono: (puntos: readonly PizarraPunto[], d: number, limite?: number) => PizarraPunto[];
/** La distancia de un punto a un segmento. */
export declare const pizarraDistanciaASegmento: (p: PizarraPunto, a: PizarraPunto, b: PizarraPunto) => number;
/** La distancia de un punto al CONTORNO (dentro o fuera, da igual). */
export declare const pizarraDistanciaAPoligono: (puntos: readonly PizarraPunto[], p: PizarraPunto) => number;
/** ¿Está el punto dentro? (regla par-impar: vale para las cóncavas). */
export declare const pizarraDentroDePoligono: (puntos: readonly PizarraPunto[], p: PizarraPunto) => boolean;
/** Dónde se cortan dos segmentos (o `null`), extremos incluidos. */
export declare const pizarraCorteDeSegmentos: (a: PizarraPunto, b: PizarraPunto, c: PizarraPunto, d: PizarraPunto) => PizarraPunto | null;
/**
 * Los puntos donde el segmento a→b cruza el contorno, del más cercano a `a` al
 * más lejano y sin repetidos (un vértice cortado cuenta una vez).
 */
export declare const pizarraCortesConPoligono: (puntos: readonly PizarraPunto[], a: PizarraPunto, b: PizarraPunto) => PizarraPunto[];
/**
 * El borde en una dirección: donde el rayo que sale de `centro` hacia
 * (`dx`, `dy`) deja la forma por ÚLTIMA vez (el más exterior). `null` si no la
 * cruza (un centro fuera de una forma rara).
 */
export declare const pizarraBordeEnRayo: (puntos: readonly PizarraPunto[], centro: PizarraPunto, dx: number, dy: number) => PizarraPunto | null;
/** De unos puntos, el más cercano a `p` (o `null` si no hay ninguno). */
export declare const pizarraMasCercano: (puntos: readonly PizarraPunto[], p: PizarraPunto) => PizarraPunto | null;
