/**
 * PIZARRA (2026-11-10, punto 10 de Alejandro: «10 A, B, C, D»; y la cruz del punto
 * 3): las cuentas de los imanes NUEVOS, PURAS (sin imports: `npm run probar:imanes`).
 * Lo que se mueve o se estira y las piezas de alrededor son CAJAS
 * `[minX, minY, maxX, maxY]` en unidades de la pizarra; `snapping.ts` las usa y
 * `renderer/renderSnaps.ts` pinta las rayas.
 *
 * - A · DISTANCIAS: hasta la pieza más cercana de cada lado (que se solape con lo
 *   que se mueve en el otro eje), con su número.
 * - B · MISMO HUECO EN CRUZ: el hueco de lo que se mueve con su vecina de un lado
 *   se pega a un hueco ya hecho en la OTRA dirección (los 4 rombos en cruz).
 * - C · MISMO TAMAÑO al estirar: el ancho o el alto se pega al de otra pieza.
 * - La CRUZ: lo que se mueve, centrado en la forma que lo contiene (un texto
 *   encima de un rectángulo): las dos rayas cruzan la forma.
 * (La D, las piezas de fuera de la pantalla, es en `snapping.ts`: qué piezas mira.)
 */
export type PizarraCaja = readonly [number, number, number, number];
export type PizarraLado = "izquierda" | "derecha" | "arriba" | "abajo";
/** Una medida para pintar: una raya de `desde` a `hasta` con su número. */
export type PizarraMedida = {
    desde: readonly [number, number];
    hasta: readonly [number, number];
    direccion: "horizontal" | "vertical";
    valor: number;
};
/**
 * La pieza más cercana de cada LADO de `caja` que se solapa con ella en el otro
 * eje, y el hueco hasta ella. Las que la tocan o se meten dentro, no (hueco ≤ 0).
 */
export declare function pizarraVecinos(caja: PizarraCaja, refs: readonly PizarraCaja[]): Partial<Record<PizarraLado, {
    caja: PizarraCaja;
    hueco: number;
}>>;
/** La raya de la distancia entre `caja` y su vecina de un `lado`, a media altura (o anchura) de lo que comparten. */
export declare function pizarraMedidaHasta(caja: PizarraCaja, lado: PizarraLado, vecina: PizarraCaja): PizarraMedida;
/** Las medidas de la A: hasta la vecina de cada lado. */
export declare function pizarraDistancias(caja: PizarraCaja, refs: readonly PizarraCaja[]): PizarraMedida[];
/**
 * La distancia entre DOS piezas (mantener Alt y pasar por otra, como en Figma): en
 * horizontal si una está a un lado de la otra, en vertical si está encima o debajo.
 */
export declare function pizarraDistanciasEntre(a: PizarraCaja, b: PizarraCaja): PizarraMedida[];
/** Un hueco ya hecho entre dos piezas (de `getVisibleGaps`): su largo y su raya. */
export type PizarraHueco = {
    largo: number;
    medida: PizarraMedida;
};
/**
 * B · MISMO HUECO EN CRUZ. Para el eje `x` (mover en horizontal): el hueco de
 * `caja` con su vecina de la izquierda o la derecha, comparado con los huecos
 * VERTICALES ya hechos (`huecosOtroEje`); para el eje `y`, al revés. Devuelve el
 * más cercano a `distancia` o menos: cuánto mover (`desplazar`) y lo que se pinta
 * (el hueco nuevo y el de referencia, con el mismo número).
 */
export declare function pizarraHuecoCruzado(caja: PizarraCaja, refs: readonly PizarraCaja[], huecosOtroEje: readonly PizarraHueco[], eje: "x" | "y", distancia: number): {
    desplazar: number;
    medidas: PizarraMedida[];
} | null;
/**
 * C · MISMO TAMAÑO al estirar. `ancho` y `alto` de lo que se estira y los de las
 * piezas de alrededor: cuánto cambiar el ancho (o el alto) para ser igual que el
 * más cercano a `distancia` o menos, y a qué pieza se iguala.
 */
export declare function pizarraMismoTamano(medida: number, medidasRefs: readonly number[], distancia: number): {
    cambio: number;
    igualA: number;
} | null;
/** La pieza MÁS PEQUEÑA de `refs` que contiene entera a `caja` (la forma de debajo de un texto). */
export declare function pizarraContenedor(caja: PizarraCaja, refs: readonly PizarraCaja[]): PizarraCaja | null;
/**
 * La CRUZ (punto 3): si el centro de `caja` coincide con el de la forma que la
 * contiene (en x, en y o en los dos), las rayas que la cruzan de lado a lado.
 */
export declare function pizarraCruzCentrado(caja: PizarraCaja, refs: readonly PizarraCaja[], margen?: number): {
    vertical: [readonly [number, number], readonly [number, number]] | null;
    horizontal: [readonly [number, number], readonly [number, number]] | null;
};
