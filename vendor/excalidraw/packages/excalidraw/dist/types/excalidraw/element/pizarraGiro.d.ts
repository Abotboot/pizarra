/** Dónde se pega: recto, de lado, boca abajo y en diagonal (cada 45°). */
export declare const PIZARRA_GIRO_PASO: number;
/** Desde cuándo se pega: a menos de 5° de una de esas posiciones. */
export declare const PIZARRA_GIRO_IMAN: number;
/**
 * El ángulo al girar, con imán: a menos de 5° de un múltiplo de 45°, se queda
 * justo en él. `referencia` se suma para comparar (girando VARIAS cosas, el
 * ángulo es lo que se ha girado y la referencia, el que tenían todas antes).
 * Con Mayúsculas (`discreto`) el giro ya va a saltos de 15°: no se mueve, solo
 * se dice si ha caído en uno de 45° (para pintar la línea).
 */
export declare const pizarraImanGiro: (angulo: number, referencia?: number, discreto?: boolean) => {
    angulo: number;
    pegado: boolean;
};
/**
 * El ángulo que tienen TODAS las cosas que se giran juntas, o 0 si cada una
 * tiene el suyo (entonces el imán cuenta lo girado: vuelve a como estaban).
 */
export declare const pizarraAnguloComun: (angulos: readonly number[]) => number;
/** Los grados que se enseñan junto al ratón: de 0 a 359, sin decimales. */
export declare const pizarraGradosGiro: (angulo: number) => number;
/** Lo que se está girando AHORA, para pintarlo (coordenadas de la pizarra). */
export type PizarraGiro = {
    /** el centro del giro */
    cx: number;
    cy: number;
    /** el ángulo de lo girado (el de la cosa, o el común de varias) */
    angulo: number;
    /** si ha quedado en una de las posiciones del imán: se pinta la línea */
    pegado: boolean;
    /** lo que mide lo girado, sin girar: hasta dónde llega la línea */
    ancho: number;
    alto: number;
    /** el ratón: los grados van a su lado */
    px: number;
    py: number;
};
export declare const setPizarraGiro: (nuevo: PizarraGiro | null) => void;
/** Solo vale mientras `appState.isRotating`: al acabar se queda el último. */
export declare const getPizarraGiro: () => PizarraGiro | null;
