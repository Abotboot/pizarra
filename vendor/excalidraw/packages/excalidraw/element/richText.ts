// PIZARRA: texto con formato dentro de los textos de Excalidraw.
//
// Un texto puede llevar un campo `richText`: sus párrafos (normales, con
// viñeta o numerados), hechos de trozos, y cada trozo con sus marcas
// (negrita, cursiva, subrayado, tachado, color, resaltado y enlace). La fuente
// y la alineación siguen siendo de la caja entera, como en Miro; el TAMAÑO,
// desde el Plan 13, también puede ser de unas palabras (la marca `size`, una
// proporción del de la caja: ver element/pizarraLineas.ts).
//
// Los campos de siempre se mantienen: `originalText` es el texto plano (los
// párrafos unidos con saltos de línea) y `text` ese mismo texto ya repartido
// en líneas. Así, todo lo que no sabe de formato (buscar, Mermaid, el
// Excalidraw normal) sigue funcionando: ve el texto sin formato.
//
// Reparto en líneas: el mismo algoritmo que `textWrapping.ts`, pero midiendo
// cada trozo con SU fuente (una palabra en negrita es más ancha). Dibujo: se
// sigue el reparto guardado en `text` (la verdad, como en Excalidraw) y a cada
// letra se le aplica su estilo.

import { getFontFamilyString, getFontString, isRTL } from "../utils";
import { sanitizeUrl } from "@braintree/sanitize-url";
import {
  getLineHeightInPx,
  getLineWidth,
  measureText,
} from "./textMeasurements";
import { pizarraTrozosDe } from "./pizarraTramos";
import { parseTokens, wrapText } from "./textWrapping";
import { pizarraLineas } from "./pizarraLineas";
import type {
  ExcalidrawTextElement,
  FontString,
  RichText,
  RichTextList,
  RichTextMarks,
  RichTextParagraph,
  RichTextRun,
} from "./types";

export type {
  RichText,
  RichTextList,
  RichTextMarks,
  RichTextParagraph,
  RichTextRun,
};

/** Las marcas que se encienden o apagan (las de «Formato»). */
export type RichTextToggleMark = "bold" | "italic" | "underline" | "strike";
/** Las marcas con valor. */
export type RichTextValueMark = "color" | "highlight" | "link";

/** Color de un enlace sin color propio. */
export const RICH_TEXT_LINK_COLOR = "#1971c2";

type TextProps = Pick<
  ExcalidrawTextElement,
  "fontSize" | "fontFamily" | "lineHeight"
>;
type LayoutProps = TextProps &
  Pick<
    ExcalidrawTextElement,
    "text" | "width" | "textAlign" | "strokeColor" | "richText"
  >;

// -----------------------------------------------------------------------------
// Modelo
// -----------------------------------------------------------------------------

const TOGGLE_MARKS: RichTextToggleMark[] = [
  "bold",
  "italic",
  "underline",
  "strike",
];
const VALUE_MARKS: RichTextValueMark[] = ["color", "highlight", "link"];

const RE_COLOR = /^(#[0-9a-f]{3,8}|transparent)$/i;

const cleanColor = (value: unknown) =>
  typeof value === "string" && RE_COLOR.test(value.trim())
    ? value.trim()
    : undefined;

/**
 * PIZARRA (Plan 13): el tamaño de unas palabras, como proporción del de la
 * caja (de 0,05 a 20, con 4 decimales: 44 en una caja de 24 sale 43,999). El 1
 * (el de la caja) no se guarda.
 */
const cleanSize = (value: unknown) => {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return undefined;
  }
  const size = Math.round(value * 10000) / 10000;
  return size >= 0.05 && size <= 20 && size !== 1 ? size : undefined;
};

/** Solo enlaces http(s) y mailto, pasados por el mismo limpiador de Excalidraw. */
export const cleanRichTextLink = (value: unknown) => {
  if (typeof value !== "string" || !value.trim()) {
    return undefined;
  }
  let link = value.trim();
  if (!/^[a-z][a-z0-9+.-]*:/i.test(link)) {
    link = link.includes("@") && !link.includes("/") ? `mailto:${link}` : `https://${link}`;
  }
  const sanitized = sanitizeUrl(link);
  return /^(https?:|mailto:)/i.test(sanitized) ? sanitized : undefined;
};

const cleanMarks = (run: Record<string, unknown>): RichTextMarks => {
  const marks: RichTextMarks = {};
  for (const mark of TOGGLE_MARKS) {
    if (run[mark] === true) {
      marks[mark] = true;
    }
  }
  const color = cleanColor(run.color);
  if (color && color !== "transparent") {
    marks.color = color;
  }
  const highlight = cleanColor(run.highlight);
  if (highlight && highlight !== "transparent") {
    marks.highlight = highlight;
  }
  const link = cleanRichTextLink(run.link);
  if (link) {
    marks.link = link;
  }
  const size = cleanSize(run.size);
  if (size) {
    marks.size = size;
  }
  return marks;
};

export const getRunMarks = (run: RichTextMarks): RichTextMarks => {
  const marks: RichTextMarks = {};
  for (const mark of TOGGLE_MARKS) {
    if (run[mark]) {
      marks[mark] = true;
    }
  }
  for (const mark of VALUE_MARKS) {
    if (run[mark]) {
      marks[mark] = run[mark];
    }
  }
  if (run.size) {
    marks.size = run.size;
  }
  return marks;
};

const sameMarks = (a: RichTextMarks, b: RichTextMarks) =>
  TOGGLE_MARKS.every((mark) => !!a[mark] === !!b[mark]) &&
  VALUE_MARKS.every((mark) => (a[mark] || null) === (b[mark] || null)) &&
  (a.size ?? 1) === (b.size ?? 1);

const hasAnyMark = (run: RichTextMarks) =>
  TOGGLE_MARKS.some((mark) => run[mark]) ||
  VALUE_MARKS.some((mark) => run[mark]) ||
  !!run.size;

/** Como `normalizeText` de Excalidraw: sin \r y los tabuladores como espacios. */
const cleanText = (text: string) =>
  text.replace(/\r\n?/g, "\n").replace(/\t/g, "        ").normalize("NFC");

/** El texto plano, limpio igual que el del formato (para textos sin formato). */
export const cleanRichTextPlainText = cleanText;

/**
 * Deja el formato limpio y en su forma canónica: trozos contiguos con las
 * mismas marcas unidos, sin trozos vacíos, texto en NFC. Si no queda NINGÚN
 * formato (ni marcas ni listas), devuelve `null`: el texto es plano y se
 * guarda como siempre.
 */
export const normalizeRichText = (input: unknown): RichText | null => {
  if (!input || typeof input !== "object") {
    return null;
  }
  const rawParagraphs = (input as { paragraphs?: unknown }).paragraphs;
  if (!Array.isArray(rawParagraphs) || !rawParagraphs.length) {
    return null;
  }

  const paragraphs: RichTextParagraph[] = [];
  for (const rawParagraph of rawParagraphs) {
    const list: RichTextList | undefined =
      rawParagraph?.list === "bullet" || rawParagraph?.list === "ordered"
        ? rawParagraph.list
        : undefined;
    let current: RichTextParagraph = { ...(list && { list }), runs: [] };
    paragraphs.push(current);
    const rawRuns = Array.isArray(rawParagraph?.runs) ? rawParagraph.runs : [];
    for (const rawRun of rawRuns) {
      if (!rawRun || typeof rawRun.text !== "string") {
        continue;
      }
      const marks = cleanMarks(rawRun);
      // un salto de línea dentro de un trozo abre otro párrafo (del mismo tipo)
      cleanText(rawRun.text)
        .split("\n")
        .forEach((piece, index) => {
          if (index > 0) {
            current = { ...(list && { list }), runs: [] };
            paragraphs.push(current);
          }
          if (!piece) {
            return;
          }
          const last = current.runs[current.runs.length - 1];
          if (last && sameMarks(last, marks)) {
            current.runs[current.runs.length - 1] = {
              ...last,
              text: last.text + piece,
            };
          } else {
            current.runs.push({ text: piece, ...marks });
          }
        });
    }
  }

  const hasFormatting = paragraphs.some(
    (paragraph) => paragraph.list || paragraph.runs.some(hasAnyMark),
  );
  return hasFormatting ? { paragraphs } : null;
};

export const getParagraphText = (paragraph: RichTextParagraph) =>
  paragraph.runs.map((run) => run.text).join("");

/** El texto plano: los párrafos unidos con saltos de línea (= `originalText`). */
export const getRichTextPlainText = (richText: RichText) =>
  richText.paragraphs.map(getParagraphText).join("\n");

export const getRichTextFromPlainText = (text: string): RichText => ({
  paragraphs: cleanText(text)
    .split("\n")
    .map((line) => ({ runs: line ? [{ text: line }] : [] })),
});

export const hasRichText = <T extends { richText?: RichText | null }>(
  element: T,
): element is T & { richText: RichText } =>
  !!element.richText && Array.isArray(element.richText.paragraphs);

// -----------------------------------------------------------------------------
// Cambios a TODO el texto (con la caja seleccionada, sin escribir)
// -----------------------------------------------------------------------------

const forEveryRun = (
  richText: RichText,
  update: (run: RichTextRun) => RichTextRun,
): RichText => ({
  paragraphs: richText.paragraphs.map((paragraph) => ({
    ...paragraph,
    runs: paragraph.runs.map(update),
  })),
});

/** ¿Lleva TODO el texto esta marca? (sin texto, no) */
export const isRichTextMarkEverywhere = (
  richText: RichText | null | undefined,
  mark: RichTextToggleMark,
) => {
  if (!richText) {
    return false;
  }
  const runs = richText.paragraphs.flatMap((paragraph) => paragraph.runs);
  return runs.length > 0 && runs.every((run) => !!run[mark]);
};

/** El valor de una marca si es el MISMO en todo el texto; si no, null. */
export const getRichTextValueEverywhere = (
  richText: RichText | null | undefined,
  mark: RichTextValueMark,
): string | null => {
  if (!richText) {
    return null;
  }
  const runs = richText.paragraphs.flatMap((paragraph) => paragraph.runs);
  if (!runs.length) {
    return null;
  }
  const first = runs[0][mark] ?? null;
  return runs.every((run) => (run[mark] ?? null) === first) ? first : null;
};

/** La lista si TODOS los párrafos son de ese tipo; si no, null. */
export const getRichTextListEverywhere = (
  richText: RichText | null | undefined,
): RichTextList | null => {
  if (!richText?.paragraphs.length) {
    return null;
  }
  const first = richText.paragraphs[0].list ?? null;
  return richText.paragraphs.every(
    (paragraph) => (paragraph.list ?? null) === first,
  )
    ? first
    : null;
};

export const setRichTextMarkEverywhere = (
  richText: RichText | null | undefined,
  plainText: string,
  mark: RichTextToggleMark | RichTextValueMark,
  value: boolean | string | null,
): RichText | null =>
  normalizeRichText(
    forEveryRun(richText ?? getRichTextFromPlainText(plainText), (run) => {
      const next: RichTextRun = { ...run };
      if (value === false || value === null || value === "") {
        delete next[mark];
      } else {
        (next as Record<string, unknown>)[mark] = value;
      }
      return next;
    }),
  );

export const setRichTextListEverywhere = (
  richText: RichText | null | undefined,
  plainText: string,
  list: RichTextList | null,
): RichText | null => {
  const base = richText ?? getRichTextFromPlainText(plainText);
  return normalizeRichText({
    paragraphs: base.paragraphs.map((paragraph) => ({
      runs: paragraph.runs,
      ...(list && { list }),
    })),
  });
};

// -----------------------------------------------------------------------------
// Medir y repartir en líneas
// -----------------------------------------------------------------------------

export const getRichTextFontString = (
  element: Pick<TextProps, "fontSize" | "fontFamily">,
  marks: RichTextMarks,
) =>
  `${marks.italic ? "italic " : ""}${marks.bold ? "bold " : ""}${
    // PIZARRA (Plan 13): con su tamaño, si lo tiene
    getRichTextRunFontSize(element, marks)
  }px ${getFontFamilyString(element)}` as FontString;

/** PIZARRA (Plan 13): la letra de unas palabras, en px (la de la caja × su proporción). */
export const getRichTextRunFontSize = (
  element: Pick<TextProps, "fontSize">,
  marks: RichTextMarks,
) => (marks.size ? element.fontSize * marks.size : element.fontSize);

/**
 * PIZARRA (Plan 13): las proporciones de tamaño que usa un texto (sin
 * repetir, sin el 1). Vacío = todo con la letra de la caja.
 */
export const getRichTextSizes = (richText: RichText | null | undefined) => {
  const sizes = new Set<number>();
  for (const paragraph of richText?.paragraphs ?? []) {
    for (const run of paragraph.runs) {
      if (run.size) {
        sizes.add(run.size);
      }
    }
  }
  return [...sizes];
};

/**
 * PIZARRA (Plan 13): si TODAS las palabras tienen el mismo tamaño (distinto
 * del de la caja), ese pasa a ser el de la caja y las palabras se quedan sin
 * el suyo: `{ fontSize, richText }` nuevos, o `null` si no hay nada que hacer.
 * Se ve igual (misma letra y mismas líneas).
 */
export const unifyRichTextSizes = (
  richText: RichText | null | undefined,
  fontSize: number,
): { fontSize: number; richText: RichText | null } | null => {
  const runs = (richText?.paragraphs ?? []).flatMap((p) => p.runs);
  const first = runs[0]?.size;
  if (!richText || !first || !runs.every((run) => run.size === first)) {
    return null;
  }
  return {
    fontSize: Math.round(fontSize * first * 100) / 100,
    richText: stripRichTextSizes(richText),
  };
};

/** PIZARRA (Plan 13): el texto sin tamaños por palabra (en una nota no hay). */
export const stripRichTextSizes = (richText: RichText): RichText | null =>
  normalizeRichText(
    forEveryRun(richText, (run) => {
      const { size: _size, ...rest } = run;
      return rest;
    }),
  );


/**
 * PIZARRA (2026-11-10, punto 4): dónde y de qué tamaño va el CÍRCULO de una viñeta.
 * Como el disco que pinta el navegador en el editor (un tercio de la letra, a media
 * altura de las minúsculas), con su borde derecho donde acababa la letra «•».
 */
export const pizarraVineta = (x: number, baseline: number, fontSize: number) => {
  const r = fontSize * 0.16;
  return { cx: x - fontSize * 0.4 - r, cy: baseline - fontSize * 0.3, r };
};

/** Sangría de los párrafos de lista (ahí va la viñeta o el número). */
export const getRichTextListIndent = (fontSize: number) =>
  Math.round(fontSize * 1.6);

/** Trozos de un párrafo entre dos posiciones, con su estilo. */
const sliceParagraph = (
  paragraph: RichTextParagraph,
  start: number,
  end: number,
) => {
  const pieces: { text: string; marks: RichTextMarks }[] = [];
  let offset = 0;
  for (const run of paragraph.runs) {
    const runStart = offset;
    const runEnd = offset + run.text.length;
    offset = runEnd;
    const from = Math.max(start, runStart);
    const to = Math.min(end, runEnd);
    if (from < to) {
      pieces.push({
        text: run.text.slice(from - runStart, to - runStart),
        marks: getRunMarks(run),
      });
    }
  }
  return pieces;
};

const measureRange = (
  paragraph: RichTextParagraph,
  start: number,
  end: number,
  element: TextProps,
) =>
  sliceParagraph(paragraph, start, end).reduce(
    (width, piece) =>
      width +
      getLineWidth(piece.text, getRichTextFontString(element, piece.marks)),
    0,
  );

type Range = [start: number, end: number];

const RE_WHITESPACE = /\s/;
const RE_EMOJI_ONLY = /^\p{Extended_Pictographic}/u;

/** Tokens con su posición (los de `parseTokens`, el troceo de Excalidraw). */
const getTokenRanges = (text: string): Range[] => {
  const tokens = parseTokens(text);
  if (tokens.join("") !== text) {
    // no debería pasar (el texto ya está en NFC): letra a letra, por si acaso
    let offset = 0;
    return Array.from(text).map((char) => {
      const range: Range = [offset, offset + char.length];
      offset += char.length;
      return range;
    });
  }
  let offset = 0;
  return tokens.map((token) => {
    const range: Range = [offset, offset + token.length];
    offset += token.length;
    return range;
  });
};

const trimEndRange = (text: string, [start, end]: Range): Range => {
  let next = end;
  while (next > start && RE_WHITESPACE.test(text[next - 1])) {
    next--;
  }
  return [start, next];
};

/** Reparte un párrafo en líneas de como mucho `maxWidth` (= `wrapLine`). */
const wrapParagraph = (
  paragraph: RichTextParagraph,
  element: TextProps,
  maxWidth: number,
): Range[] => {
  const text = getParagraphText(paragraph);
  if (measureRange(paragraph, 0, text.length, element) <= maxWidth) {
    return [[0, text.length]];
  }

  const lines: Range[] = [];
  let line: Range | null = null;
  const tokens = getTokenRanges(text);

  for (let i = 0; i < tokens.length; ) {
    const [tokenStart, tokenEnd] = tokens[i];
    const token = text.slice(tokenStart, tokenEnd);
    const candidate: Range = [line ? line[0] : tokenStart, tokenEnd];

    if (
      RE_WHITESPACE.test(token) ||
      measureRange(paragraph, candidate[0], candidate[1], element) <= maxWidth
    ) {
      line = candidate;
      i++;
      continue;
    }

    if (!line) {
      // la palabra sola no cabe: se parte por letras (los emojis, enteros)
      if (RE_EMOJI_ONLY.test(token)) {
        line = [tokenStart, tokenEnd];
        i++;
        continue;
      }
      let pieceStart = tokenStart;
      let offset = tokenStart;
      for (const char of Array.from(token)) {
        const next = offset + char.length;
        if (
          next - pieceStart > char.length &&
          measureRange(paragraph, pieceStart, next, element) > maxWidth
        ) {
          lines.push([pieceStart, offset]);
          pieceStart = offset;
        }
        offset = next;
      }
      line = [pieceStart, tokenEnd];
      i++;
    } else {
      lines.push(trimEndRange(text, line));
      line = null;
    }
  }

  if (line) {
    // como `trimLine`: los espacios del final, solo los que se salen
    if (measureRange(paragraph, line[0], line[1], element) > maxWidth) {
      const [start, trimmedEnd] = trimEndRange(text, line);
      let end = trimmedEnd;
      while (
        end < line[1] &&
        measureRange(paragraph, start, end + 1, element) <= maxWidth
      ) {
        end++;
      }
      line = [start, end];
    }
    lines.push(line);
  }

  return lines.length ? lines : [[0, text.length]];
};

/**
 * `wrapText` con formato: el texto plano ya repartido en líneas (para el
 * campo `text`). Sin ancho máximo válido, el texto tal cual.
 */
export const wrapRichText = (
  richText: RichText,
  element: TextProps,
  maxWidth: number,
): string => {
  if (!Number.isFinite(maxWidth) || maxWidth < 0) {
    return getRichTextPlainText(richText);
  }
  const indent = getRichTextListIndent(element.fontSize);
  return richText.paragraphs
    .map((paragraph) => {
      const text = getParagraphText(paragraph);
      const available = Math.max(1, maxWidth - (paragraph.list ? indent : 0));
      return wrapParagraph(paragraph, element, available)
        .map(([start, end]) => text.slice(start, end))
        .join("\n");
    })
    .join("\n");
};

// -----------------------------------------------------------------------------
// Qué letra va en cada línea
// -----------------------------------------------------------------------------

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
const matchLines = (
  richText: RichText,
  wrappedText: string,
): LineRange[] | null => {
  const lines = wrappedText.replace(/\r\n?/g, "\n").split("\n");
  const result: LineRange[] = [];
  let lineIndex = 0;

  for (let p = 0; p < richText.paragraphs.length; p++) {
    const text = getParagraphText(richText.paragraphs[p]);
    let offset = 0;
    let first = true;
    do {
      if (lineIndex >= lines.length) {
        return null;
      }
      const line = lines[lineIndex];
      if (!first) {
        while (
          offset < text.length &&
          !text.startsWith(line, offset) &&
          RE_WHITESPACE.test(text[offset])
        ) {
          offset++;
        }
      }
      if (!text.startsWith(line, offset)) {
        return null;
      }
      result.push({
        paragraph: p,
        start: offset,
        end: offset + line.length,
        first,
      });
      offset += line.length;
      lineIndex++;
      first = false;
    } while (offset < text.length && text.slice(offset).trim() !== "");
  }

  return lineIndex === lines.length ? result : null;
};

// PIZARRA (Plan 5): el subrayado inteligente (element/pizarraSubrayado.ts)
// necesita saber qué tramo de qué párrafo va en cada línea.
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
export const layoutRichText = (
  element: LayoutProps,
  verticalOffset = 0,
): RichTextLayoutLine[] | null => {
  if (!hasRichText(element) || isRTL(element.text)) {
    return null;
  }
  const ranges = matchLines(element.richText, element.text);
  if (!ranges) {
    return null;
  }
  const indentSize = getRichTextListIndent(element.fontSize);
  let ordinal = 0;
  let previousParagraph = -1;

  const lines = ranges.map((range) => {
    const paragraph = element.richText.paragraphs[range.paragraph];
    if (range.paragraph !== previousParagraph) {
      ordinal = paragraph.list === "ordered" ? ordinal + 1 : 0;
      previousParagraph = range.paragraph;
    }
    const indent = paragraph.list ? indentSize : 0;
    const pieces = sliceParagraph(paragraph, range.start, range.end);
    const measured = pieces.map((piece) => {
      const font = getRichTextFontString(element, piece.marks);
      return {
        ...piece,
        font,
        width: getLineWidth(piece.text, font),
        fontSize: getRichTextRunFontSize(element, piece.marks),
      };
    });
    const width = measured.reduce((sum, piece) => sum + piece.width, 0);
    const available = element.width - indent;
    const x =
      indent +
      (element.textAlign === "center"
        ? (available - width) / 2
        : element.textAlign === "right"
        ? available - width
        : 0);
    let cursor = x;
    const segments = measured.map((piece) => {
      const segment = { ...piece, x: cursor };
      cursor += piece.width;
      return segment;
    });
    return {
      marker:
        range.first && paragraph.list
          ? paragraph.list === "ordered"
            ? `${ordinal}.`
            : "•"
          : null,
      x,
      width,
      indent,
      segments,
    };
  });

  // PIZARRA (Plan 13): el alto de cada línea, el de su palabra más grande
  const { lineas } = pizarraLineas(
    lines.map((line) =>
      line.segments.map((segment) => segment.marks.size ?? 1),
    ),
    getLineHeightInPx(element.fontSize, element.lineHeight),
    verticalOffset,
  );
  return lines.map((line, index) => ({
    ...line,
    top: lineas[index].top,
    height: lineas[index].alto,
    baseline: lineas[index].renglon,
    scale: lineas[index].escala,
  }));
};

/**
 * `measureText` con formato. Si el reparto no casa con el formato, se mide
 * como texto plano (lo mismo que se dibujaría).
 */
export const measureRichText = (
  element: TextProps & Pick<ExcalidrawTextElement, "richText" | "textAlign">,
  wrappedText: string,
) => {
  const plain = () =>
    measureText(wrappedText, getFontString(element), element.lineHeight);
  if (!hasRichText(element)) {
    return plain();
  }
  const lines = layoutRichText({
    ...element,
    text: wrappedText,
    // el ancho no importa para medir (solo coloca las líneas)
    width: 0,
    textAlign: "left",
    strokeColor: "",
  });
  if (!lines) {
    return plain();
  }
  const width = Math.max(0, ...lines.map((line) => line.indent + line.width));
  // PIZARRA (Plan 13): la suma de las líneas (cada una, la de su palabra más
  // grande); sin palabras de otro tamaño, lo de siempre
  const height = pizarraLineas(
    lines.map((line) =>
      line.segments.map((segment) => segment.marks.size ?? 1),
    ),
    getLineHeightInPx(element.fontSize, element.lineHeight),
    0,
  ).alto;
  return { width, height };
};

// -----------------------------------------------------------------------------
// Puentes para el código de Excalidraw: con formato o sin él
// -----------------------------------------------------------------------------

/** `wrapText` de un texto: con su formato si lo tiene. */
export const wrapTextElementText = (
  element: TextProps & Pick<ExcalidrawTextElement, "richText">,
  originalText: string,
  maxWidth: number,
) =>
  hasRichText(element)
    ? wrapRichText(element.richText, element, maxWidth)
    : wrapText(originalText, getFontString(element), maxWidth);

/** `measureText` de un texto: con su formato si lo tiene. */
export const measureTextElementText = (
  element: TextProps & Pick<ExcalidrawTextElement, "richText" | "textAlign">,
  wrappedText: string,
) =>
  hasRichText(element)
    ? measureRichText(element, wrappedText)
    : measureText(wrappedText, getFontString(element), element.lineHeight);

// -----------------------------------------------------------------------------
// Dibujar
// -----------------------------------------------------------------------------

const getDecorationThickness = (fontSize: number) =>
  Math.max(1, Math.round(fontSize / 16));

/** Pide al navegador las fuentes (negrita, cursiva…) que aún no tiene. */
let fontLoadedListener: ((fontFaces: readonly FontFace[]) => void) | null =
  null;
const requestedFonts = new Set<string>();

export const setRichTextFontLoadedListener = (
  listener: ((fontFaces: readonly FontFace[]) => void) | null,
) => {
  fontLoadedListener = listener;
};

/**
 * PIZARRA (Plan 13): también para las letras de los gráficos y las tablas
 * (renderer/pizarraPiezas.ts): al llegar, se vuelven a dibujar.
 */
export const pizarraAsegurarLetra = (font: string, text: string) =>
  ensureFontLoaded(font, text);

const ensureFontLoaded = (font: string, text: string) => {
  if (typeof document === "undefined" || !document.fonts) {
    return;
  }
  const key = `${font}\u0000${text}`;
  if (requestedFonts.has(key) || document.fonts.check(font, text)) {
    return;
  }
  requestedFonts.add(key);
  document.fonts
    .load(font, text)
    .then((fontFaces) => {
      if (fontFaces.length) {
        fontLoadedListener?.(fontFaces);
      }
    })
    .catch(() => {});
};

/**
 * PIZARRA (Plan 23): ¿lleva esta línea algo que se dibuja con las MEDIDAS del
 * texto (resaltado, subrayado, tachado, enlace)? Entonces sus trozos se dibujan
 * donde dice la medida (`trozosDeSegmento`), para que lo de detrás y lo de
 * encima acaben en el mismo sitio. Una línea sin nada de eso se dibuja entera,
 * como siempre (más rápido, y idéntica a la de antes).
 */
const lineaConDecoracion = (line: RichTextLayoutLine) =>
  line.segments.some(
    (segment) =>
      segment.marks.highlight ||
      segment.marks.underline ||
      segment.marks.strike ||
      segment.marks.link,
  );

/**
 * Los trozos con que se dibuja un segmento: cada uno con su texto y dónde
 * empieza según la medida (la anchura de lo de antes MÁS el trozo, menos la del
 * trozo: así cuenta también el ajuste con la letra anterior).
 */
const trozosDeSegmento = (segment: RichTextLayoutSegment) =>
  pizarraTrozosDe(segment.text).map(([desde, hasta]) => ({
    texto: segment.text.slice(desde, hasta),
    x:
      desde === 0
        ? segment.x
        : segment.x +
          getLineWidth(segment.text.slice(0, hasta), segment.font) -
          getLineWidth(segment.text.slice(desde, hasta), segment.font),
  }));

/**
 * Dibuja el texto con formato. Devuelve `false` si no puede (sin formato o
 * sin casar): entonces Excalidraw lo dibuja como siempre.
 */
export const drawRichText = (
  context: CanvasRenderingContext2D,
  element: LayoutProps,
  verticalOffset: number,
): boolean => {
  const lines = layoutRichText(element, verticalOffset);
  if (!lines) {
    return false;
  }
  const lineHeightPx = getLineHeightInPx(element.fontSize, element.lineHeight);
  const markerFont = getRichTextFontString(element, {});

  context.save();
  context.textAlign = "left";
  lines.forEach((line) => {
    // PIZARRA (Plan 13): cada línea con su alto y su renglón; y el resaltado,
    // el subrayado y el tachado, a la medida de cada trozo
    const { baseline } = line;

    for (const segment of line.segments) {
      if (segment.marks.highlight) {
        const scale = segment.marks.size ?? 1;
        context.fillStyle = segment.marks.highlight;
        context.fillRect(
          segment.x,
          // (sin tamaños, exactamente lo de antes: la línea entera)
          line.scale === 1 && scale === 1
            ? line.top
            : baseline - verticalOffset * scale,
          segment.width,
          lineHeightPx * scale,
        );
      }
    }

    if (line.marker === "•") {
      // PIZARRA (2026-11-10, punto 4 de Alejandro): la viñeta, un CÍRCULO como el
      // del editor (antes la letra «•» de la fuente, que en muchas sale diminuta)
      const vineta = pizarraVineta(line.x, baseline, element.fontSize);
      context.fillStyle = element.strokeColor;
      context.beginPath();
      context.arc(vineta.cx, vineta.cy, vineta.r, 0, Math.PI * 2);
      context.fill();
    } else if (line.marker) {
      context.font = markerFont;
      context.fillStyle = element.strokeColor;
      context.textAlign = "right";
      context.fillText(
        line.marker,
        line.x - element.fontSize * 0.4,
        baseline,
      );
      context.textAlign = "left";
    }

    const decorada = lineaConDecoracion(line);
    for (const segment of line.segments) {
      ensureFontLoaded(segment.font, segment.text);
      const color =
        segment.marks.color ??
        (segment.marks.link ? RICH_TEXT_LINK_COLOR : element.strokeColor);
      context.font = segment.font;
      context.fillStyle = color;
      if (decorada) {
        // PIZARRA (Plan 23): por trozos, donde dice la medida
        for (const trozo of trozosDeSegmento(segment)) {
          context.fillText(trozo.texto, trozo.x, baseline);
        }
      } else {
        context.fillText(segment.text, segment.x, baseline);
      }
      const thickness = getDecorationThickness(segment.fontSize);
      if (segment.marks.underline || segment.marks.link) {
        context.fillRect(
          segment.x,
          baseline + segment.fontSize * 0.12,
          segment.width,
          thickness,
        );
      }
      if (segment.marks.strike) {
        context.fillRect(
          segment.x,
          baseline - segment.fontSize * 0.3,
          segment.width,
          thickness,
        );
      }
    }
  });
  context.restore();
  return true;
};

/**
 * Lo mismo que `drawRichText`, pero en SVG (exportar). Mismas posiciones: se
 * calculan con las mismas medidas.
 */
export const renderRichTextToSvg = (
  document: Document,
  element: LayoutProps,
  verticalOffset: number,
): SVGElement[] | null => {
  const lines = layoutRichText(element, verticalOffset);
  if (!lines) {
    return null;
  }
  const SVG_NS = "http://www.w3.org/2000/svg";
  const lineHeightPx = getLineHeightInPx(element.fontSize, element.lineHeight);
  const family = getFontFamilyString(element);
  const nodes: SVGElement[] = [];

  const rect = (x: number, y: number, width: number, height: number, fill: string) => {
    const node = document.createElementNS(SVG_NS, "rect");
    node.setAttribute("x", `${x}`);
    node.setAttribute("y", `${y}`);
    node.setAttribute("width", `${width}`);
    node.setAttribute("height", `${height}`);
    node.setAttribute("fill", fill);
    return node;
  };
  const text = (content: string, x: number, y: number, fill: string, marks: RichTextMarks, anchor = "start") => {
    const node = document.createElementNS(SVG_NS, "text");
    node.textContent = content;
    node.setAttribute("x", `${x}`);
    node.setAttribute("y", `${y}`);
    node.setAttribute("font-family", family);
    // PIZARRA (Plan 13): con su tamaño, si lo tiene
    node.setAttribute(
      "font-size",
      `${getRichTextRunFontSize(element, marks)}px`,
    );
    if (marks.bold) {
      node.setAttribute("font-weight", "bold");
    }
    if (marks.italic) {
      node.setAttribute("font-style", "italic");
    }
    node.setAttribute("fill", fill);
    node.setAttribute("text-anchor", anchor);
    node.setAttribute("style", "white-space: pre;");
    node.setAttribute("dominant-baseline", "alphabetic");
    return node;
  };

  lines.forEach((line) => {
    // PIZARRA (Plan 13): como en `drawRichText`
    const { baseline } = line;
    for (const segment of line.segments) {
      if (segment.marks.highlight) {
        const scale = segment.marks.size ?? 1;
        nodes.push(
          rect(
            segment.x,
            line.scale === 1 && scale === 1
              ? line.top
              : baseline - verticalOffset * scale,
            segment.width,
            lineHeightPx * scale,
            segment.marks.highlight,
          ),
        );
      }
    }
    if (line.marker === "•") {
      // PIZARRA (2026-11-10): la viñeta, un círculo (como en `drawRichText`)
      const vineta = pizarraVineta(line.x, baseline, element.fontSize);
      const circulo = document.createElementNS(SVG_NS, "circle");
      circulo.setAttribute("cx", `${vineta.cx}`);
      circulo.setAttribute("cy", `${vineta.cy}`);
      circulo.setAttribute("r", `${vineta.r}`);
      circulo.setAttribute("fill", element.strokeColor);
      nodes.push(circulo);
    } else if (line.marker) {
      nodes.push(text(line.marker, line.x - element.fontSize * 0.4, baseline, element.strokeColor, {}, "end"));
    }
    for (const segment of line.segments) {
      const color =
        segment.marks.color ??
        (segment.marks.link ? RICH_TEXT_LINK_COLOR : element.strokeColor);
      // PIZARRA (Plan 23): una línea con resaltado, subrayado, tachado o enlace se
      // pone por trozos, donde dice la medida (como en el lienzo)
      const pieces: SVGElement[] = lineaConDecoracion(line)
        ? trozosDeSegmento(segment).map((trozo) => text(trozo.texto, trozo.x, baseline, color, segment.marks))
        : [text(segment.text, segment.x, baseline, color, segment.marks)];
      const thickness = getDecorationThickness(segment.fontSize);
      if (segment.marks.underline || segment.marks.link) {
        pieces.push(rect(segment.x, baseline + segment.fontSize * 0.12, segment.width, thickness, color));
      }
      if (segment.marks.strike) {
        pieces.push(rect(segment.x, baseline - segment.fontSize * 0.3, segment.width, thickness, color));
      }
      if (segment.marks.link) {
        const anchor = document.createElementNS(SVG_NS, "a");
        anchor.setAttribute("href", segment.marks.link);
        anchor.setAttribute("target", "_blank");
        anchor.setAttribute("rel", "noopener noreferrer");
        pieces.forEach((piece) => anchor.appendChild(piece));
        nodes.push(anchor);
      } else {
        nodes.push(...pieces);
      }
    }
  });
  return nodes;
};

/**
 * La palabra con enlace que hay en un punto (en coordenadas de la caja, sin
 * girar): su enlace y su caja, o `null`. Para abrirlo con Ctrl + clic y para
 * el letrerito con «Abrir» que sale al pasar el ratón (botón «Texto»).
 */
export const getRichTextLinkSegmentAt = (
  element: LayoutProps,
  x: number,
  y: number,
): {
  link: string;
  x: number;
  y: number;
  width: number;
  height: number;
} | null => {
  if (
    !hasRichText(element) ||
    !element.richText.paragraphs.some((paragraph) =>
      paragraph.runs.some((run) => run.link),
    )
  ) {
    return null;
  }
  const lines = layoutRichText(element);
  if (!lines) {
    return null;
  }
  // PIZARRA (Plan 13): cada línea con su alto
  const line = lines.find((l) => y >= l.top && y < l.top + l.height);
  const segment = line?.segments.find(
    (piece) => x >= piece.x && x < piece.x + piece.width,
  );
  const link = segment?.marks.link;
  return line && segment && link
    ? {
        link,
        x: segment.x,
        y: line.top,
        width: segment.width,
        height: line.height,
      }
    : null;
};

/**
 * El enlace de la palabra que hay en un punto (en coordenadas de la caja, sin
 * girar), o `null`.
 */
export const getRichTextLinkAt = (
  element: LayoutProps,
  x: number,
  y: number,
): string | null => getRichTextLinkSegmentAt(element, x, y)?.link ?? null;

/**
 * Los estilos de letra que usa un texto con formato además del normal, con
 * el mismo prefijo que `getRichTextFontString` («bold », «italic »…). Para
 * cargarlos ANTES de medir: si no, se mide con la letra de reserva.
 */
export const getRichTextFontVariants = (element: {
  richText?: RichText | null;
}): string[] => {
  if (!hasRichText(element)) {
    return [];
  }
  const variants = new Set<string>();
  for (const paragraph of element.richText.paragraphs) {
    for (const run of paragraph.runs) {
      if (run.bold || run.italic) {
        variants.add(`${run.italic ? "italic " : ""}${run.bold ? "bold " : ""}`);
      }
    }
  }
  return [...variants];
};

/** Para meter en las fuentes del SVG las letras de viñetas y números. */
export const getRichTextExtraCharacters = (element: {
  richText?: RichText | null;
}) =>
  hasRichText(element) &&
  element.richText.paragraphs.some((paragraph) => paragraph.list)
    ? "•.0123456789"
    : "";
