/** Dónde se pega: horizontal, vertical y diagonal (cada 45°). */
export declare const PIZARRA_IMAN_RECTA_PASO: number;
/** Desde cuándo se pega: a menos de 5° de una de esas posiciones. */
export declare const PIZARRA_IMAN_RECTA_GRADOS: number;
type Punto = readonly [number, number];
/** Si es horizontal, vertical o diagonal (de 0 a 7 → 'h' | 'v' | 'd'). */
declare const eje: (paso: number) => "h" | "v" | "d";
/**
 * ¿El tramo ya cae EXACTO en horizontal, vertical o diagonal? (para pintar la
 * raya: vale también con Mayúsculas a 45°). `null` si no, o si no mide nada.
 */
export declare const pizarraTramoRecto: (desde: Punto, hasta: Punto, tolerancia?: number) => {
    paso: number;
    eje: "h" | "v" | "d";
} | null;
/**
 * El imán: lleva `destino` a la recta (horizontal, vertical o diagonal) que pasa
 * por una de las `referencias` (el punto de antes, o los dos vecinos si es uno
 * del medio) cuando está a menos de `umbral` de ella.
 *
 * - Con una referencia: proyecta el destino sobre la recta (no lo gira: queda
 *   donde el ratón, en la recta).
 * - Con dos: si solo una vale, esa; si valen las dos y NO son paralelas, donde se
 *   cruzan (las dos quedan rectas); si son paralelas, la de menos desvío.
 * - Horizontal y vertical, EXACTOS (la misma `y` o la misma `x`, sin restos).
 */
export declare const pizarraImanRecta: (destino: Punto, referencias: readonly Punto[], umbral?: number) => {
    punto: [number, number];
    pegado: boolean;
};
export {};
