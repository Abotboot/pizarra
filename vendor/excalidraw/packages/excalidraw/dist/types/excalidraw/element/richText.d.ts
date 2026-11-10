import type { ExcalidrawTextElement, FontString, RichText, RichTextList, RichTextMarks, RichTextParagraph, RichTextRun } from "./types";
export type { RichText, RichTextList, RichTextMarks, RichTextParagraph, RichTextRun, };
/** Las marcas que se encienden o apagan (las de «Formato»). */
export type RichTextToggleMark = "bold" | "italic" | "underline" | "strike";
/** Las marcas con valor. */
export type RichTextValueMark = "color" | "highlight" | "link";
/** Color de un enlace sin color propio. */
export declare const RICH_TEXT_LINK_COLOR = "#1971c2";
type TextProps = Pick<ExcalidrawTextElement, "fontSize" | "fontFamily" | "lineHeight">;
type LayoutProps = TextProps & Pick<ExcalidrawTextElement, "text" | "width" | "textAlign" | "strokeColor" | "richText">;
/** Solo enlaces http(s) y mailto, pasados por el mismo limpiador de Excalidraw. */
export declare const cleanRichTextLink: (value: unknown) => string | undefined;
export declare const getRunMarks: (run: RichTextMarks) => RichTextMarks;
/** El texto plano, limpio igual que el del formato (para textos sin formato). */
export declare const cleanRichTextPlainText: (text: string) => string;
/**
 * Deja el formato limpio y en su forma canónica: trozos contiguos con las
 * mismas marcas unidos, sin trozos vacíos, texto en NFC. Si no queda NINGÚN
 * formato (ni marcas ni listas), devuelve `null`: el texto es plano y se
 * guarda como siempre.
 */
export declare const normalizeRichText: (input: unknown) => RichText | null;
export declare const getParagraphText: (paragraph: RichTextParagraph) => string;
/** El texto plano: los párrafos unidos con saltos de línea (= `originalText`). */
export declare const getRichTextPlainText: (richText: RichText) => string;
export declare const getRichTextFromPlainText: (text: string) => RichText;
export declare const hasRichText: <T extends {
    richText?: RichText | null | undefined;
}>(element: T) => element is T & {
    richText: RichText;
};
/** ¿Lleva TODO el texto esta marca? (sin texto, no) */
export declare const isRichTextMarkEverywhere: (richText: RichText | null | undefined, mark: RichTextToggleMark) => boolean;
/** El valor de una marca si es el MISMO en todo el texto; si no, null. */
export declare const getRichTextValueEverywhere: (richText: RichText | null | undefined, mark: RichTextValueMark) => string | null;
/** La lista si TODOS los párrafos son de ese tipo; si no, null. */
export declare const getRichTextListEverywhere: (richText: RichText | null | undefined) => RichTextList | null;
export declare const setRichTextMarkEverywhere: (richText: RichText | null | undefined, plainText: string, mark: RichTextToggleMark | RichTextValueMark, value: boolean | string | null) => RichText | null;
export declare const setRichTextListEverywhere: (richText: RichText | null | undefined, plainText: string, list: RichTextList | null) => RichText | null;
export declare const getRichTextFontString: (element: Pick<TextProps, "fontSize" | "fontFamily">, marks: RichTextMarks) => FontString;
/** PIZARRA (Plan 13): la letra de unas palabras, en px (la de la caja × su proporción). */
export declare const getRichTextRunFontSize: (element: Pick<TextProps, "fontSize">, marks: RichTextMarks) => number;
/**
 * PIZARRA (Plan 13): las proporciones de tamaño que usa un texto (sin
 * repetir, sin el 1). Vacío = todo con la letra de la caja.
 */
export declare const getRichTextSizes: (richText: RichText | null | undefined) => number[];
/**
 * PIZARRA (Plan 13): si TODAS las palabras tienen el mismo tamaño (distinto
 * del de la caja), ese pasa a ser el de la caja y las palabras se quedan sin
 * el suyo: `{ fontSize, richText }` nuevos, o `null` si no hay nada que hacer.
 * Se ve igual (misma letra y mismas líneas).
 */
export declare const unifyRichTextSizes: (richText: RichText | null | undefined, fontSize: number) => {
    fontSize: number;
    richText: RichText | null;
} | null;
/** PIZARRA (Plan 13): el texto sin tamaños por palabra (en una nota no hay). */
export declare const stripRichTextSizes: (richText: RichText) => RichText | null;
/**
 * PIZARRA (2026-11-10, punto 4): dónde y de qué tamaño va el CÍRCULO de una viñeta.
 * Como el disco que pinta el navegador en el editor (un tercio de la letra, a media
 * altura de las minúsculas), con su borde derecho donde acababa la letra «•».
 */
export declare const pizarraVineta: (x: number, baseline: number, fontSize: number) => {
    cx: number;
    cy: number;
    r: number;
};
/** Sangría de los párrafos de lista (ahí va la viñeta o el número). */
export declare const getRichTextListIndent: (fontSize: number) => number;
/**
 * `wrapText` con formato: el texto plano ya repartido en líneas (para el
 * campo `text`). Sin ancho máximo válido, el texto tal cual.
 */
export declare const wrapRichText: (richText: RichText, element: TextProps, maxWidth: number) => string;
type LineRange = {
    paragraph: number;
    start: number;
    end: number;
    first: boolean;
};
/**
 * Casa cada línea de `text` (ya repartido) con su párrafo y su tramo. El
 * reparto quita los espacios en los que se corta una línea: se saltan. Si algo
 * no casa (texto y formato desincronizados), `null`: se dibuja sin formato.
 */
declare const matchLines: (richText: RichText, wrappedText: string) => LineRange[] | null;
export { matchLines as getRichTextLineRanges };
export type RichTextLayoutSegment = {
    text: string;
    marks: RichTextMarks;
    font: FontString;
    /** desde el borde izquierdo de la caja */
    x: number;
    width: number;
    /** PIZARRA (Plan 13): su letra, en px */
    fontSize: number;
};
export type RichTextLayoutLine = {
    /** texto de la viñeta o del número, solo en la primera línea del párrafo */
    marker: string | null;
    /** donde empieza el texto de la línea */
    x: number;
    width: number;
    indent: number;
    segments: RichTextLayoutSegment[];
    /**
     * PIZARRA (Plan 13): dónde empieza, cuánto mide, dónde va su renglón (con
     * el `verticalOffset` que se le pase a `layoutRichText`) y cuánto mide
     * respecto a una línea normal (element/pizarraLineas.ts)
     */
    top: number;
    height: number;
    baseline: number;
    scale: number;
};
/**
 * Las líneas listas para dibujar (o `null` si no casan: sin formato).
 * `verticalOffset`: dónde va el renglón de una línea normal (para dibujar).
 */
export declare const layoutRichText: (element: LayoutProps, verticalOffset?: number) => RichTextLayoutLine[] | null;
/**
 * `measureText` con formato. Si el reparto no casa con el formato, se mide
 * como texto plano (lo mismo que se dibujaría).
 */
export declare const measureRichText: (element: TextProps & Pick<ExcalidrawTextElement, "richText" | "textAlign">, wrappedText: string) => {
    width: number;
    height: number;
};
/** `wrapText` de un texto: con su formato si lo tiene. */
export declare const wrapTextElementText: (element: TextProps & Pick<ExcalidrawTextElement, "richText">, originalText: string, maxWidth: number) => string;
/** `measureText` de un texto: con su formato si lo tiene. */
export declare const measureTextElementText: (element: TextProps & Pick<ExcalidrawTextElement, "richText" | "textAlign">, wrappedText: string) => {
    width: number;
    height: number;
};
export declare const setRichTextFontLoadedListener: (listener: ((fontFaces: readonly FontFace[]) => void) | null) => void;
/**
 * PIZARRA (Plan 13): también para las letras de los gráficos y las tablas
 * (renderer/pizarraPiezas.ts): al llegar, se vuelven a dibujar.
 */
export declare const pizarraAsegurarLetra: (font: string, text: string) => void;
/**
 * Dibuja el texto con formato. Devuelve `false` si no puede (sin formato o
 * sin casar): entonces Excalidraw lo dibuja como siempre.
 */
export declare const drawRichText: (context: CanvasRenderingContext2D, element: LayoutProps, verticalOffset: number) => boolean;
/**
 * Lo mismo que `drawRichText`, pero en SVG (exportar). Mismas posiciones: se
 * calculan con las mismas medidas.
 */
export declare const renderRichTextToSvg: (document: Document, element: LayoutProps, verticalOffset: number) => SVGElement[] | null;
/**
 * La palabra con enlace que hay en un punto (en coordenadas de la caja, sin
 * girar): su enlace y su caja, o `null`. Para abrirlo con Ctrl + clic y para
 * el letrerito con «Abrir» que sale al pasar el ratón (botón «Texto»).
 */
export declare const getRichTextLinkSegmentAt: (element: LayoutProps, x: number, y: number) => {
    link: string;
    x: number;
    y: number;
    width: number;
    height: number;
} | null;
/**
 * El enlace de la palabra que hay en un punto (en coordenadas de la caja, sin
 * girar), o `null`.
 */
export declare const getRichTextLinkAt: (element: LayoutProps, x: number, y: number) => string | null;
/**
 * Los estilos de letra que usa un texto con formato además del normal, con
 * el mismo prefijo que `getRichTextFontString` («bold », «italic »…). Para
 * cargarlos ANTES de medir: si no, se mide con la letra de reserva.
 */
export declare const getRichTextFontVariants: (element: {
    richText?: RichText | null;
}) => string[];
/** Para meter en las fuentes del SVG las letras de viñetas y números. */
export declare const getRichTextExtraCharacters: (element: {
    richText?: RichText | null;
}) => "" | "•.0123456789";
