/**
 * PIZARRA (Plan 13): la TABLA de «Más elementos» (la de Canva, para enseñar,
 * con el interruptor «Modo datos» de Miro: columnas con tipo, ordenar y
 * filtrar).
 *
 * Una tabla es un rectángulo con `customData.pizarraTabla`: sus casillas, los
 * PESOS de sus columnas y filas (lo que ocupa cada una de la caja: al estirar
 * la tabla, todas crecen igual) y su estilo. Aquí, de eso a trazos dentro de
 * la caja (element/pizarraDibujo.ts); el pintado los pasa al lienzo y al SVG.
 *
 * - El texto de cada casilla se parte en líneas; lo que no cabe se CORTA al
 *   dibujar (con «…»). Dibujar nunca cambia la tabla: la hace crecer el
 *   editor al terminar de escribir (`pizarraTablaAltosNecesarios`).
 * - En «Modo datos», una columna de tipo «estado» sale como etiquetas de
 *   color; una de «número», a la derecha; y las filas que no cuadran con el
 *   filtro, APAGADAS (la tabla no cambia de tamaño).
 *
 * PURO: de pizarraDibujo.ts solo TIPOS (`npm run probar:tabla`).
 */
import type { PizarraLetra, PizarraTrazo } from "./pizarraDibujo";
import { type PizarraTramo } from "./pizarraTramos";
export type PizarraAlinear = "left" | "center" | "right";
/** Un lado de una casilla. */
export type PizarraLado = "arriba" | "abajo" | "izquierda" | "derecha";
/** Una raya: su color y su grosor (0 = sin raya). */
export type PizarraRaya = {
    color: string;
    grosor: number;
};
export type PizarraCelda = {
    texto: string;
    negrita?: boolean;
    cursiva?: boolean;
    /** PIZARRA (2026-09-29): el «Formato» de la barra entero, como en un texto */
    subrayado?: boolean;
    tachado?: boolean;
    color?: string;
    relleno?: string;
    alinear?: PizarraAlinear;
    /**
     * PIZARRA (2026-09-29, opción B de Alejandro: los bordes de Google Sheets):
     * las rayas propias de esta casilla. Un lado sin nada lleva la de la tabla
     * (`estilo.borde` y `estilo.grosor`). Dos casillas vecinas comparten su raya:
     * quien la cambia pone las dos; si difieren, gana la más gruesa.
     */
    bordes?: Partial<Record<PizarraLado, PizarraRaya>>;
    /**
     * PIZARRA (Plan 23): lo que el SUBRAYADOR resaltó de esta casilla, en unidades
     * de su texto. Se guardan sobre el texto que había al resaltar
     * (`resaltadoTexto`) y al DIBUJAR se recolocan sobre el de ahora
     * (`pizarraResaltadosDeCelda`): así sigue bien aunque el texto se cambie
     * desde donde sea (el editor, el MCP, pegar datos) y al ordenar las filas va
     * con su casilla. Cada cambio que se guarda lo vuelve a poner al día
     * (`pizarraTablaRebasada`).
     */
    resaltados?: PizarraTramo[];
    resaltadoTexto?: string;
};
export declare const PIZARRA_TIPOS_COLUMNA: readonly ["texto", "numero", "estado", "fecha"];
export type PizarraTipoColumna = (typeof PIZARRA_TIPOS_COLUMNA)[number];
export type PizarraDatosTabla = {
    /** el tipo de cada columna */
    tipos: PizarraTipoColumna[];
    /** por qué columna está ordenada (lo reordena la Pizarra: components/tabla/datos.ts) */
    orden?: {
        columna: number;
        ascendente: boolean;
    };
    /** lo escrito en el filtro de cada columna */
    filtros?: Record<string, string>;
    /** las filas (del cuerpo, contando la cabecera) que no cuadran con el filtro */
    apagadas?: number[];
};
export type PizarraEstiloTabla = {
    cabecera: boolean;
    colorCabecera: string;
    /** filas alternas un poco más oscuras */
    rayas: boolean;
    borde: string;
    /** PIZARRA (2026-09-29): el grosor de las rayas, en px de la pizarra (1, si no se dice) */
    grosor?: number;
};
export type PizarraTabla = {
    columnas: number[];
    filas: number[];
    /** [fila][columna] */
    celdas: PizarraCelda[][];
    estilo: PizarraEstiloTabla;
    /** la letra de las casillas, en px de la pizarra */
    tam: number;
    /**
     * PIZARRA (2026-09-29, auditoría de coherencia): la LETRA de toda la tabla (el
     * número de familia; Inter, si no se dice: pizarraPiezas.ts). La elige su
     * barra, con la misma lista que los textos.
     */
    letra?: number;
    datos?: PizarraDatosTabla;
};
export declare const PIZARRA_TABLA_MAX = 30;
/** El interlineado de las casillas. */
export declare const PIZARRA_TABLA_INTERLINEADO = 1.3;
export declare const PIZARRA_ESTILO_TABLA: PizarraEstiloTabla;
/** La tabla de un elemento (comprobada: sin casillas de más ni de menos), o `null`. */
export declare const pizarraTablaDe: (elemento: {
    type: string;
    customData?: Record<string, any> | null;
} | null | undefined) => PizarraTabla | null;
/** Dónde empieza cada columna y cada fila (y donde acaba la última), por sus pesos. */
export declare const pizarraTablaMedidas: (tabla: Pick<PizarraTabla, "columnas" | "filas">, ancho: number, alto: number) => {
    xs: number[];
    ys: number[];
};
/**
 * La raya que se ve en un borde de la rejilla. `h`: la de ARRIBA de la fila
 * `f` (f = número de filas: la de abajo del todo) en la columna `c`; `v`: la
 * de la IZQUIERDA de la columna `c` (c = número de columnas: la de la derecha
 * del todo) en la fila `f`. Si las dos casillas de un borde dicen cosas
 * distintas, gana la más gruesa (y, a igual grosor, la de abajo o la de la
 * derecha); si ninguna dice nada, la de la tabla.
 */
export declare const pizarraTablaRaya: (tabla: Pick<PizarraTabla, "celdas" | "estilo">, que: "h" | "v", f: number, c: number) => PizarraRaya;
/** El relleno de las casillas: la mitad de la letra. */
export declare const pizarraTablaRelleno: (tam: number) => number;
/** Las líneas de un texto en un ancho (por palabras; una palabra enorme, por letras). */
export declare const pizarraPartir: (texto: string, ancho: number, medir: (t: string) => number) => string[];
/** El color de una etiqueta de estado (los de siempre en español; otros, fijos por su nombre). */
export declare const pizarraColorEstado: (texto: string) => string;
/**
 * ¿Es oscuro un color? (para poner la letra blanca encima). Con opacidad
 * (`#rrggbbaa`), mezclado con el blanco de debajo: un negro al 10 % es claro.
 */
export declare const pizarraTablaOscuro: (hex: string) => boolean;
/** Lo resaltado de una casilla, recolocado sobre el texto que tiene AHORA. */
export declare const pizarraResaltadosDeCelda: (celda: Pick<PizarraCelda, "texto" | "resaltados" | "resaltadoTexto">) => PizarraTramo[];
/** Una casilla con un resaltado más encima (sin espacios en las puntas), ya sobre su texto de ahora. */
export declare const pizarraCeldaConResaltado: (celda: PizarraCelda, desde: number, hasta: number, color: string) => PizarraCelda;
/** Una casilla sin resaltado (o sin el de ese tramo). */
export declare const pizarraCeldaSinResaltado: (celda: PizarraCelda, desde?: number, hasta?: number) => PizarraCelda;
/**
 * La tabla con lo resaltado de cada casilla puesto al día sobre su texto de
 * AHORA (`resaltadoTexto` = `texto`). Lo hace cada cambio que se guarda, para
 * que las ediciones sucesivas se vayan recolocando de una en una (y no todas
 * juntas desde el texto de la primera vez).
 */
export declare const pizarraTablaRebasada: (tabla: PizarraTabla) => PizarraTabla;
/** ¿Tiene alguna casilla de la tabla algo resaltado? */
export declare const pizarraTablaConResaltado: (tabla: Pick<PizarraTabla, "celdas">) => boolean;
/**
 * Dónde empieza y acaba cada línea (que `pizarraPartir` dio) en el texto de la
 * casilla: se saltan los espacios en que se cortó la línea. Una línea que no
 * casa (no debería pasar) se queda sin tramo.
 */
export declare const pizarraDesdeLineas: (texto: string, lineas: readonly string[]) => {
    desde: number;
    hasta: number;
}[];
/**
 * Lo que mide cada fila como poco para que quepa su texto (con su relleno),
 * en px de la pizarra: el editor hace crecer la tabla con esto.
 */
export declare const pizarraTablaAltosNecesarios: (tabla: PizarraTabla, ancho: number, letra: PizarraLetra) => number[];
/**
 * El dibujo de una tabla en una caja de `ancho × alto`. `tinta`: el color de
 * la letra; `fondo`: el de las casillas (el relleno del elemento).
 */
export declare const pizarraTablaDibujo: (tabla: PizarraTabla, ancho: number, alto: number, tinta: string, fondo: string, letra: PizarraLetra) => PizarraTrazo[];
/**
 * Qué letras de qué casillas cubre una raya del subrayador.
 *
 * `puntos`: la línea central de la raya, en las coordenadas de la caja de la
 * tabla (0, 0 arriba a la izquierda; sin girar). La raya cuenta si va por UNA
 * fila (al menos el 70 % de sus puntos: un barrido en vertical por varias filas
 * no es subrayar); dentro de ella, por cada casilla que cruza se aplica la
 * misma cuenta que a un texto (`pizarraTramoDeRaya`) con la casilla como zona:
 * pasarse un poco del texto, o por arriba y por abajo, no la anula.
 *
 * Devuelve, por casilla, el tramo de su texto (`desde`/`hasta` sin quitar los
 * espacios de las puntas: eso lo hace `pizarraCeldaConResaltado`), o `null`.
 */
export declare const pizarraTablaTramoDeRaya: (tabla: PizarraTabla, ancho: number, alto: number, puntos: readonly (readonly [number, number])[], letra: PizarraLetra) => {
    f: number;
    c: number;
    desde: number;
    hasta: number;
}[] | null;
