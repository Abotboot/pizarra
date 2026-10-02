/**
 * PIZARRA (Plan 13): los GRÁFICOS de «Más elementos» (4, los que eligió
 * Alejandro: barras, líneas, circular o anillo y barra de progreso).
 *
 * Un gráfico es un rectángulo con `customData.pizarraGrafico` (sus datos); lo
 * que se dibuja sale de aquí: de los datos a trazos dentro de la caja
 * (element/pizarraDibujo.ts), y el pintado los pasa al lienzo y al SVG. Al
 * cambiar un número, el dibujo se pone al día solo (es el mismo cálculo).
 *
 * - Números al estilo español (1.234,5), etiquetas cortadas con «…».
 * - Nada se sale de la caja: la letra y los márgenes van con su tamaño.
 * - El color de los textos y de los ejes es el del elemento (`strokeColor`);
 *   el de las barras, trozos y líneas, `colores` (se repiten si hay más datos).
 *
 * PURO: de pizarraDibujo.ts solo TIPOS (`npm run probar:graficos`).
 */
import type { PizarraLetra, PizarraTrazo } from "./pizarraDibujo";
import { type PizarraTramo } from "./pizarraTramos";
export declare const PIZARRA_TIPOS_GRAFICO: readonly ["barras", "barrasH", "lineas", "circular", "anillo", "progreso"];
export type PizarraTipoGrafico = (typeof PIZARRA_TIPOS_GRAFICO)[number];
export type PizarraDatoGrafico = {
    etiqueta: string;
    valor: number;
    /** PIZARRA (2026-09-29): con varias series, los valores de la 2.ª, 3.ª… */
    otros?: number[];
};
/** Una serie (una línea, o las barras de un color): su nombre y su color. */
export type PizarraSerie = {
    nombre: string;
    color: string;
};
/** Como mucho, 5 líneas (o series de barras). */
export declare const PIZARRA_GRAFICO_MAX_SERIES = 5;
export type PizarraGrafico = {
    tipo: PizarraTipoGrafico;
    datos: PizarraDatoGrafico[];
    colores: string[];
    /** Enseñar el número de cada dato (sí, si no se dice). */
    valores?: boolean;
    /** La barra de progreso: de cuánto (100, si no se dice: un porcentaje). */
    maximo?: number;
    /**
     * PIZARRA (2026-09-29): VARIAS LÍNEAS (o barras juntas por dato), de 2 a 5.
     * Sin esto, una sola serie, como siempre (y el color, uno por dato). Solo lo
     * usan «Líneas», «Barras» y «Barras horizontales»; los demás, la primera.
     */
    series?: PizarraSerie[];
    /**
     * PIZARRA (2026-09-29, auditoría de coherencia): el TAMAÑO de su letra, en px
     * de la pizarra (el «Tamaño» de su barra, el de los textos). Sin esto, «Auto»:
     * el que le toca por su tamaño (`pizarraTamGrafico`).
     */
    tam?: number;
    /** Y su LETRA (el número de familia; Inter, si no se dice: pizarraPiezas.ts). */
    letra?: number;
    /**
     * PIZARRA (Plan 23): lo que el SUBRAYADOR resaltó, por texto del gráfico (su
     * `clave`: `etiqueta:2`, `leyenda:0`, `valor:1:0`…). Cada uno guarda el texto
     * sobre el que se resaltó, y al dibujar se recoloca sobre el de ahora.
     */
    resaltados?: Record<string, PizarraResaltadoGrafico>;
};
export type PizarraResaltadoGrafico = {
    texto: string;
    tramos: PizarraTramo[];
};
export declare const PIZARRA_GRAFICO_MAX_DATOS = 12;
/** Los colores de fábrica (los fuertes de la paleta de la Pizarra). */
export declare const PIZARRA_GRAFICO_COLORES: string[];
/** Números al estilo español: 1.234,5 (los de 4 cifras sin punto, como la RAE). */
export declare const pizarraNumero: (valor: number, decimales?: number) => string;
/** El gráfico de un elemento (comprobado), o `null`. */
export declare const pizarraGraficoDe: (elemento: {
    type: string;
    customData?: Record<string, any> | null;
} | null | undefined) => PizarraGrafico | null;
/** Los valores de un dato, uno por serie (con una serie, solo el suyo). */
export declare const pizarraValoresDe: (g: Pick<PizarraGrafico, "series">, d: PizarraDatoGrafico) => number[];
/** Las marcas del eje (de un valor redondo a otro, 3-6 marcas). */
export declare const pizarraMarcasEje: (minimo: number, maximo: number) => {
    desde: number;
    hasta: number;
    marcas: number[];
};
/**
 * El tamaño de la letra de un gráfico: el elegido o, en «Auto», el que le toca
 * por su tamaño. La barra de progreso es baja por naturaleza: en «Auto» su letra
 * sale de su ANCHO, para que sea la misma que la de un gráfico de barras de ese
 * ancho (360 → 14,4) y no la de su franja (con tres barras salía diminuta).
 */
export declare const pizarraTamGrafico: (g: Pick<PizarraGrafico, "tipo" | "tam">, ancho: number, alto: number) => number;
/**
 * El alto que necesita una barra de progreso para que el letrero de cada barra
 * quepa con su letra (la Pizarra lo hace crecer hasta aquí al cambiar sus
 * datos, su tipo o su tamaño).
 */
export declare const pizarraAltoProgreso: (g: Pick<PizarraGrafico, "tipo" | "tam" | "datos">, ancho: number) => number;
/** Los tramos de un texto del gráfico (por su clave), recolocados sobre el texto que tiene ahora. */
export declare const pizarraResaltadoDeClave: (g: Pick<PizarraGrafico, "resaltados">, clave: string, textoActual: string) => PizarraTramo[];
/** Los resaltados con un tramo más (sin espacios en las puntas), sobre el texto de ahora. */
export declare const pizarraResaltadosConTramo: (resaltados: PizarraGrafico["resaltados"], clave: string, textoActual: string, desde: number, hasta: number, color: string) => Record<string, PizarraResaltadoGrafico>;
/**
 * Los resaltados sin el de ese tramo de ese texto; sin `clave`, todos. `textos`
 * dice qué texto tiene cada clave ahora (para recolocar lo que se queda).
 */
export declare const pizarraResaltadosSin: (resaltados: PizarraGrafico["resaltados"], clave?: string, textoActual?: string, desde?: number, hasta?: number) => Record<string, PizarraResaltadoGrafico>;
/**
 * El dibujo de un gráfico en una caja de `ancho × alto`: el de siempre y, detrás
 * de cada texto que el subrayador resaltó, el color de sus letras. Un gráfico sin
 * nada resaltado sale idéntico (el mismo arreglo de trazos).
 */
export declare const pizarraGraficoDibujo: (g: PizarraGrafico, ancho: number, alto: number, tinta: string, letra: PizarraLetra) => PizarraTrazo[];
/**
 * Qué letras de qué textos de un gráfico cubre una raya del subrayador.
 * `puntos`: la línea central de la raya, en las coordenadas de la caja del
 * gráfico (0, 0 arriba a la izquierda, sin girar). Cuenta si va por UN renglón
 * (al menos el 70 % de sus puntos: un barrido en vertical no es subrayar) y,
 * dentro de él, por cada texto que cruza vale la misma cuenta que en un texto.
 * Devuelve el tramo de cada texto, en su texto ENTERO (`texto`), con su `clave`.
 */
export declare const pizarraGraficoTramoDeRaya: (g: PizarraGrafico, ancho: number, alto: number, tinta: string, letra: PizarraLetra, puntos: readonly (readonly [number, number])[]) => {
    clave: string;
    texto: string;
    desde: number;
    hasta: number;
}[] | null;
/** ¿Tiene algo resaltado el gráfico? */
export declare const pizarraGraficoConResaltado: (g: Pick<PizarraGrafico, "resaltados">) => boolean;
/**
 * Los resaltados al quitar un DATO del gráfico: se va el de ese dato y los de
 * los siguientes bajan un puesto (sus claves llevan el número del dato).
 */
export declare const pizarraResaltadosSinDato: (resaltados: PizarraGrafico["resaltados"], i: number) => Record<string, PizarraResaltadoGrafico> | undefined;
/**
 * Los resaltados al quitar una SERIE (una línea o las barras de un color): se va
 * el de esa serie y los de las siguientes bajan un puesto.
 */
export declare const pizarraResaltadosSinSerie: (resaltados: PizarraGrafico["resaltados"], j: number) => Record<string, PizarraResaltadoGrafico> | undefined;
