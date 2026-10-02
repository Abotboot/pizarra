/** Un trozo resaltado de un texto: de `desde` (incluida) a `hasta` (excluida), en unidades de su texto plano. */
export type PizarraTramo = {
    desde: number;
    hasta: number;
    color: string;
};
/** Una letra (o grupo de marcas de una letra) de una línea: su sitio en el texto y en la línea. */
export type PizarraCelda = {
    desde: number;
    hasta: number;
    /** de dónde a dónde ocupa, en la misma medida que la raya */
    x0: number;
    x1: number;
};
export type PizarraLineaTramos = {
    /** su banda vertical: de `top` a `top + alto` */
    top: number;
    alto: number;
    /** dónde empieza y cuánto mide su texto */
    x: number;
    ancho: number;
    /** sus letras; una función si es caro calcularlas (solo se llama a las líneas tocadas) */
    celdas: readonly PizarraCelda[] | (() => readonly PizarraCelda[]);
};
export type PizarraZona = {
    x: number;
    y: number;
    ancho: number;
    alto: number;
};
/** Qué parte de la raya tiene que caer «sobre el texto» (o su zona) para contar. */
export declare const PIZARRA_MIN_SOBRE_TEXTO = 0.7;
/** Cuánto puede pasarse una raya por el final de una línea y seguir contando, en alturas de línea. */
export declare const PIZARRA_HOLGURA_LINEAS = 1;
/** Una raya más corta que esto en una línea (px de la pizarra) no resalta: es un toque, no una raya. */
export declare const PIZARRA_RAYA_MINIMA = 2;
/**
 * El tramo de letras que cubre una raya, o `null` si no cubre ninguna o si
 * menos del 70 % de la raya cae sobre el texto.
 *
 * - `puntos`: la línea central de la raya.
 * - `zona` (opcional): la forma o la casilla que contiene el texto. La raya cuenta
 *   mientras esté dentro: pasarse un poco por encima o por el final de una línea
 *   ya no la anula.
 * - Entre varias líneas, el tramo es CONTINUO (de la primera letra tocada a la
 *   última, como una selección de texto): un barrido en diagonal por 3 líneas
 *   resalta todo lo que hay entre medias.
 */
export declare function pizarraTramoDeRaya(lineas: readonly PizarraLineaTramos[], puntos: readonly (readonly [number, number])[], zona?: PizarraZona | null): {
    desde: number;
    hasta: number;
} | null;
/**
 * Las «letras» de un texto, cada una como su tramo `[desde, hasta)`: una letra
 * con su tilde suelta, un emoji con su tono o una familia de emojis cuentan como
 * UNA (el resaltado nunca parte una letra por la mitad). Con el segmentador del
 * navegador; sin él, por códigos pegando las marcas a la letra que acompañan.
 */
export declare function pizarraLetrasDe(texto: string): [number, number][];
/** Cuántas letras como mucho en cada trozo con el que se dibuja un texto con resaltado. */
export declare const PIZARRA_LETRAS_POR_TROZO = 12;
/**
 * Los trozos con los que se dibuja un texto con resaltado, subrayado, tachado o
 * enlace: de `PIZARRA_LETRAS_POR_TROZO` letras como mucho, sin partir ninguna.
 *
 * Por qué (Plan 23): el rectángulo del resaltado se calcula MIDIENDO el texto
 * y las letras las dibuja el navegador a su manera (el tamaño y el redondeo
 * cambian con el zoom y la pantalla: en un texto largo de 165 letras, el
 * resaltado se quedaba una letra corta, y el siguiente trozo se pegaba encima
 * de la última). Colocando cada trozo donde dice la medida, la diferencia
 * nunca pasa de lo que cabe en un trozo (menos de un píxel) y el resaltado
 * acaba justo donde acaba su letra.
 */
export declare function pizarraTrozosDe(texto: string, letrasPorTrozo?: number): [number, number][];
/** Quita los espacios (y saltos) de las puntas de un tramo: lo demás, signos incluidos, se queda. */
export declare function pizarraSinEspaciosEnLasPuntas(texto: string, desde: number, hasta: number): {
    desde: number;
    hasta: number;
} | null;
/**
 * Ordenados, sin vacíos, sin pisarse (donde dos se pisan, gana el ÚLTIMO de la
 * lista) y con los vecinos del mismo color unidos.
 */
export declare function pizarraTramosLimpios(tramos: readonly PizarraTramo[]): PizarraTramo[];
/** Pone un resaltado nuevo encima: donde se pisa con uno anterior, manda el nuevo. */
export declare function pizarraAplicarTramo(tramos: readonly PizarraTramo[], desde: number, hasta: number, color: string): PizarraTramo[];
/** Quita el resaltado de un tramo (o de todo el texto, sin `desde`/`hasta`): lo demás se queda. */
export declare function pizarraQuitarTramo(tramos: readonly PizarraTramo[], desde?: number, hasta?: number): PizarraTramo[];
/**
 * Los resaltados de un texto que cambió de `antes` a `despues`: lo de antes del
 * cambio se queda, lo de después se corre lo que haya crecido o encogido, y un
 * resaltado que abarcaba el cambio sigue abarcándolo. Lo que se escribe justo
 * al final de un resaltado, o al principio, no se resalta.
 */
export declare function pizarraAjustarTramos(tramos: readonly PizarraTramo[], antes: string, despues: string): PizarraTramo[];
/** Los tramos que caben en un texto de `largo` unidades (tras recortarlo): lo de fuera se tira. */
export declare function pizarraTramosEnTexto(tramos: readonly PizarraTramo[], largo: number): PizarraTramo[];
/** ¿Es un color de resaltado que se puede guardar y dibujar? (`#rrggbb` o `#rrggbbaa`). */
export declare const pizarraColorDeTramo: (c: unknown) => c is string;
/** Lo que llega de un archivo, comprobado: los tramos válidos y en orden (los demás, fuera). */
export declare function pizarraTramosValidos(valor: unknown, largo: number): PizarraTramo[];
