import { pizarraTrozosDeCelda, type PizarraCelda, type PizarraTrozoCelda } from "@excalidraw/excalidraw";
import type { Editor, JSONContent } from "@tiptap/core";
import { Fragment, Slice, type Node as NodoPm } from "@tiptap/pm/model";
import type { CSSProperties } from "react";
import type { Marca } from "../comunes/Formato";

/**
 * El FORMATO POR PALABRA de una casilla (2026-11-10, punto 5 B), del lado del
 * editor: los trozos de la casilla (`rico`, vendor element/pizarraTabla.ts) ↔ el
 * documento de TipTap, y cómo se ven en HTML.
 *
 * El documento es UN párrafo; un salto de línea de la casilla es un `hardBreak`.
 * Así cada letra (y cada salto) ocupa una posición: la posición de TipTap es la
 * del texto + 1 (la entrada del párrafo). El tamaño de un trozo va en `em` (la
 * proporción del de su casilla: el editor tiene la letra de la casilla).
 */

/** La marca de TipTap de cada una de «Formato». */
export const MARCA_PM: Record<Marca, "bold" | "italic" | "underline" | "strike"> = {
  negrita: "bold",
  cursiva: "italic",
  subrayado: "underline",
  tachado: "strike",
};

const RE_COLOR = /^#[0-9a-f]{6}([0-9a-f]{2})?$/i;

/** «1.5em» → 1,5 (o `null` si no es un tamaño en em). */
const proporcionDe = (v: unknown): number | null => {
  const m = typeof v === "string" ? /^([\d.]+)em$/.exec(v.trim()) : null;
  const n = m ? Number(m[1]) : NaN;
  return Number.isFinite(n) && n > 0 ? n : null;
};

/** Las marcas de TipTap de un trozo. */
const marcasPm = (t: PizarraTrozoCelda) => {
  const marcas: NonNullable<JSONContent["marks"]> = [];
  if (t.bold) marcas.push({ type: "bold" });
  if (t.italic) marcas.push({ type: "italic" });
  if (t.underline) marcas.push({ type: "underline" });
  if (t.strike) marcas.push({ type: "strike" });
  if (t.color || t.size) {
    marcas.push({ type: "textStyle", attrs: { color: t.color ?? null, fontSize: t.size ? `${t.size}em` : null } });
  }
  return marcas;
};

/** El documento de TipTap de una casilla. */
export const docDeCelda = (celda: PizarraCelda): JSONContent => {
  const contenido: JSONContent[] = [];
  for (const t of pizarraTrozosDeCelda(celda)) {
    const marks = marcasPm(t);
    t.text.split("\n").forEach((parte, i) => {
      if (i) contenido.push({ type: "hardBreak" });
      if (parte) contenido.push({ type: "text", text: parte, ...(marks.length ? { marks } : {}) });
    });
  }
  return { type: "doc", content: [{ type: "paragraph", ...(contenido.length ? { content: contenido } : {}) }] };
};

/** Un trozo de texto de TipTap → un trozo de la casilla. */
const trozoDeNodo = (n: NodoPm): PizarraTrozoCelda => {
  const t: PizarraTrozoCelda = { text: n.text ?? "" };
  for (const m of n.marks) {
    const nombre = m.type.name;
    if (nombre === "bold") t.bold = true;
    else if (nombre === "italic") t.italic = true;
    else if (nombre === "underline") t.underline = true;
    else if (nombre === "strike") t.strike = true;
    else if (nombre === "textStyle") {
      const color = m.attrs.color;
      if (typeof color === "string" && RE_COLOR.test(color)) t.color = color.toLowerCase();
      const p = proporcionDe(m.attrs.fontSize);
      if (p !== null && Math.abs(p - 1) > 1e-4) t.size = Math.round(p * 10000) / 10000;
    }
  }
  return t;
};

/** Los trozos de lo que hay escrito en el editor (un párrafo de más, por si acaso, cuenta como un salto). */
export const trozosDeEditor = (editor: Editor): PizarraTrozoCelda[] => {
  const trozos: PizarraTrozoCelda[] = [];
  editor.state.doc.forEach((parrafo, _desde, i) => {
    if (i) trozos.push({ text: "\n" });
    parrafo.forEach((n) => {
      if (n.type.name === "hardBreak") trozos.push({ text: "\n" });
      else if (n.isText) trozos.push(trozoDeNodo(n));
    });
  });
  return trozos;
};

/** Los tamaños (en proporción) de las letras elegidas en el editor. */
export const tamanosElegidos = (editor: Editor): number[] => {
  const { from, to } = editor.state.selection;
  const tamanos = new Set<number>();
  editor.state.doc.nodesBetween(from, to, (n) => {
    if (!n.isText || !n.text?.trim()) return;
    const estilo = n.marks.find((m) => m.type.name === "textStyle");
    tamanos.add(proporcionDe(estilo?.attrs.fontSize) ?? 1);
  });
  return [...tamanos];
};

/**
 * Meter texto LLANO donde está el cursor (lo pegado: nada del formato de
 * fuera), con el formato de donde se escribe; los saltos de línea, `hardBreak`.
 */
export const insertarLlano = (editor: Editor, texto: string) => {
  const { state, view } = editor;
  const marcas = state.storedMarks ?? state.selection.$from.marks();
  const nodos: NodoPm[] = [];
  texto.split("\n").forEach((parte, i) => {
    if (i) nodos.push(state.schema.nodes.hardBreak.create());
    if (parte) nodos.push(state.schema.text(parte, marcas));
  });
  view.dispatch(state.tr.replaceSelection(new Slice(Fragment.from(nodos), 0, 0)).scrollIntoView());
};

/** Cómo se ve un trozo en el HTML del editor (las casillas en las que no se escribe). */
export const estiloDeTrozo = (t: PizarraTrozoCelda): CSSProperties => ({
  ...(t.bold ? { fontWeight: "bold" } : {}),
  ...(t.italic ? { fontStyle: "italic" } : {}),
  ...(t.underline || t.strike
    ? { textDecoration: [t.underline && "underline", t.strike && "line-through"].filter(Boolean).join(" ") }
    : {}),
  ...(t.color ? { color: t.color } : {}),
  ...(t.size ? { fontSize: `${t.size}em` } : {}),
});
