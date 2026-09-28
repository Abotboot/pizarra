/**
 * PIZARRA (2026-09-28): el puntero LÁSER con los ajustes de su panel (botón
 * «Láser» de la barra nueva, maqueta aprobada por Alejandro): color, grosor y
 * cuánto dura la estela, o «mientras mantengas pulsado» (la estela se queda
 * entera hasta soltar y entonces se desvanece). Los pone la Pizarra desde
 * fuera (`setPizarraLaser`, como `setPizarraLapiz`) y los lee `laser-trails.ts`
 * al EMPEZAR cada estela.
 *
 * Sin tocar nada, lo mismo que Excalidraw: rojo, 4 px, 1 s.
 */
export type PizarraLaser = {
    color: string;
    /** Ancho de la estela en la PANTALLA, en px (con cualquier zoom). */
    grosor: number;
    /** Segundos que tarda en borrarse. */
    duracion: number;
    /** La estela se queda entera mientras se mantiene pulsado. */
    mientras: boolean;
};
export declare const setPizarraLaser: (cambio: Partial<PizarraLaser>) => void;
export declare const getPizarraLaser: () => PizarraLaser;
/**
 * La «hora» de los puntos de una estela que aún no debe apagarse (modo
 * «mientras»): al soltar, todos pasan a la hora de soltar y empieza a
 * desvanecerse.
 */
export declare const PIZARRA_LASER_VIVO: number;
/** En modo «mientras», lo que tarda en desvanecerse al soltar. */
export declare const PIZARRA_LASER_DESVANECER_MS = 500;
/**
 * Cuántos puntos de largo tiene la estela por cada segundo que dura (Excalidraw:
 * 50 en 1 s). Sin esto, con 5 s la estela seguiría cortándose por su largo.
 */
export declare const PIZARRA_LASER_PUNTOS_POR_SEGUNDO = 50;
