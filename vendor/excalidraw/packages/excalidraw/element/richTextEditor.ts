// PIZARRA: el editor con formato que sustituye a la caja de texto simple de
// Excalidraw mientras se escribe (ver textWysiwyg.tsx). Es TipTap (MIT, sobre
// ProseMirror), configurado SOLO con lo que la Pizarra sabe guardar: párrafos,
// listas de un nivel, negrita, cursiva, subrayado, tachado, color, resaltado,
// enlace y (Plan 13) el TAMAÑO de unas palabras, en `em` (la proporción del de
// la caja). Al pegar desde Word o Google Docs, TipTap descarta lo demás
// (también los tamaños en pt o px: solo valen los nuestros).
//
// Además deja un «editor activo» para que el panel de la izquierda pueda dar
// formato a las palabras seleccionadas mientras se escribe.

import { Editor, Extension } from "@tiptap/core";
import type { JSONContent } from "@tiptap/core";
import { Highlight } from "@tiptap/extension-highlight";
import { Color, FontSize, TextStyle } from "@tiptap/extension-text-style";
import { StarterKit } from "@tiptap/starter-kit";

import {
  cleanRichTextLink,
  cleanRichTextPlainText,
  getRichTextFromPlainText,
  getRichTextPlainText,
  normalizeRichText,
} from "./richText";
import type {
  RichText,
  RichTextList,
  RichTextParagraph,
  RichTextRun,
  RichTextToggleMark,
} from "./richText";

import "./richTextEditor.scss";

// -----------------------------------------------------------------------------
// Traducción entre nuestro formato y el de TipTap
// -----------------------------------------------------------------------------

const MARK_NAME: Record<RichTextToggleMark, string> = {
  bold: "bold",
  italic: "italic",
  underline: "underline",
  strike: "strike",
};

/** PIZARRA (Plan 13): la proporción de tamaño ⇄ su `font-size` en `em`. */
const sizeToEm = (size: number) => `${Math.round(size * 10000) / 10000}em`;
const emToSize = (value: unknown): number | undefined => {
  if (typeof value !== "string") {
    return undefined;
  }
  const match = /^\s*(\d+(?:\.\d+)?|\.\d+)em\s*$/.exec(value);
  const size = match ? Number(match[1]) : NaN;
  return Number.isFinite(size) && size > 0 ? size : undefined;
};

/**
 * PIZARRA (Plan 13): el tamaño de unas palabras, SOLO en `em`: lo pegado de
 * Word o de una web (pt, px) se descarta, como el resto de lo que no sabemos
 * guardar. Es el `FontSize` de TipTap (la misma marca que el color), con otra
 * lectura.
 */
const PizarraFontSize = FontSize.extend({
  addGlobalAttributes() {
    return [
      {
        types: ["textStyle"],
        attributes: {
          fontSize: {
            default: null,
            parseHTML: (element: HTMLElement) => {
              const size = emToSize(element.style.fontSize);
              return size ? sizeToEm(size) : null;
            },
            renderHTML: (attributes: Record<string, unknown>) =>
              attributes.fontSize
                ? { style: `font-size: ${attributes.fontSize}` }
                : {},
          },
        },
      },
    ];
  },
});

const runToNode = (run: RichTextRun): JSONContent => {
  const marks: JSONContent["marks"] = [];
  (Object.keys(MARK_NAME) as RichTextToggleMark[]).forEach((mark) => {
    if (run[mark]) {
      marks.push({ type: MARK_NAME[mark] });
    }
  });
  // el color y el tamaño (Plan 13) van en la MISMA marca de TipTap
  if (run.color || run.size) {
    marks.push({
      type: "textStyle",
      attrs: {
        ...(run.color && { color: run.color }),
        ...(run.size && { fontSize: sizeToEm(run.size) }),
      },
    });
  }
  if (run.highlight) {
    marks.push({ type: "highlight", attrs: { color: run.highlight } });
  }
  if (run.link) {
    marks.push({ type: "link", attrs: { href: run.link } });
  }
  return { type: "text", text: run.text, ...(marks.length && { marks }) };
};

const paragraphNode = (paragraph: RichTextParagraph): JSONContent => ({
  type: "paragraph",
  ...(paragraph.runs.length && { content: paragraph.runs.map(runToNode) }),
});

export const richTextToDoc = (richText: RichText): JSONContent => {
  const content: JSONContent[] = [];
  for (const paragraph of richText.paragraphs) {
    if (!paragraph.list) {
      content.push(paragraphNode(paragraph));
      continue;
    }
    const listType =
      paragraph.list === "ordered" ? "orderedList" : "bulletList";
    const last = content[content.length - 1];
    const item = { type: "listItem", content: [paragraphNode(paragraph)] };
    if (last?.type === listType) {
      last.content!.push(item);
    } else {
      content.push({ type: listType, content: [item] });
    }
  }
  return { type: "doc", content: content.length ? content : [{ type: "paragraph" }] };
};

const nodeToRun = (node: JSONContent): RichTextRun => {
  const run: RichTextRun = { text: node.text ?? "" };
  for (const mark of node.marks ?? []) {
    switch (mark.type) {
      case "bold":
      case "italic":
      case "underline":
      case "strike":
        run[mark.type] = true;
        break;
      case "textStyle": {
        if (mark.attrs?.color) {
          run.color = mark.attrs.color;
        }
        const size = emToSize(mark.attrs?.fontSize);
        if (size) {
          run.size = size;
        }
        break;
      }
      case "highlight":
        if (mark.attrs?.color) {
          run.highlight = mark.attrs.color;
        }
        break;
      case "link":
        if (mark.attrs?.href) {
          run.link = mark.attrs.href;
        }
        break;
    }
  }
  return run;
};

/** De TipTap a lo nuestro (sin limpiar: eso lo hace normalizeRichText). */
export const docToRichText = (doc: JSONContent): RichText => {
  const paragraphs: RichTextParagraph[] = [];
  const walk = (node: JSONContent, list: RichTextList | undefined) => {
    switch (node.type) {
      case "bulletList":
      case "orderedList":
        node.content?.forEach((child) =>
          walk(child, node.type === "orderedList" ? "ordered" : "bullet"),
        );
        return;
      case "listItem":
      case "doc":
        node.content?.forEach((child) => walk(child, list));
        return;
      default: {
        // párrafo (o lo que TipTap haya dejado al pegar): su texto, en línea;
        // un salto de línea suelto abre otro párrafo
        let current: RichTextParagraph = { ...(list && { list }), runs: [] };
        paragraphs.push(current);
        for (const child of node.content ?? []) {
          if (child.type === "hardBreak") {
            current = { ...(list && { list }), runs: [] };
            paragraphs.push(current);
          } else if (child.type === "text") {
            current.runs.push(nodeToRun(child));
          }
        }
      }
    }
  };
  walk(doc, undefined);
  return { paragraphs: paragraphs.length ? paragraphs : [{ runs: [] }] };
};

// -----------------------------------------------------------------------------
// El editor
// -----------------------------------------------------------------------------

export type RichTextEditorValue = {
  plainText: string;
  /** null = sin formato (texto plano, como siempre) */
  richText: RichText | null;
};

export type RichTextEditorHandle = {
  editor: Editor;
  /** la zona editable (el `contenteditable` de ProseMirror) */
  root: HTMLElement;
  getValue: () => RichTextEditorValue;
  hasSelection: () => boolean;
  isMarkActive: (mark: RichTextToggleMark) => boolean;
  toggleMark: (mark: RichTextToggleMark) => void;
  getColor: () => string | null;
  setColor: (color: string | null) => void;
  /**
   * PIZARRA (Plan 13): el tamaño de lo elegido, como proporción del de la caja
   * (1 = el de la caja), o `null` si hay varios.
   */
  getFontSize: () => number | null;
  /** PIZARRA (Plan 13): ese tamaño a lo elegido (1 = el de la caja). */
  setFontSize: (size: number) => void;
  /** quita el color de todas las palabras (al cambiar el de la caja entera) */
  clearColors: () => void;
  getHighlight: () => string | null;
  setHighlight: (color: string | null) => void;
  getLink: () => string | null;
  setLink: (link: string | null) => void;
  getList: () => RichTextList | null;
  toggleList: (list: RichTextList) => void;
  focus: () => void;
  selectAll: () => void;
  destroy: () => void;
};

const TAB = "    ";

export const createRichTextEditor = ({
  mount,
  richText,
  plainText,
  onUpdate,
  onKeyDown,
}: {
  mount: HTMLElement;
  richText: RichText | null | undefined;
  plainText: string;
  onUpdate: (value: RichTextEditorValue) => void;
  /** devuelve `true` si ya se ocupó de la tecla */
  onKeyDown: (event: KeyboardEvent) => boolean;
}): RichTextEditorHandle => {
  const PizarraKeys = Extension.create({
    name: "pizarraKeys",
    addKeyboardShortcuts() {
      return {
        // como la caja de texto de Excalidraw: sangría con espacios (y sin
        // listas dentro de listas, que la Pizarra no guarda)
        Tab: () => this.editor.commands.insertContent(TAB),
        "Shift-Tab": () => true,
        "Mod-k": () => {
          requestRichTextLinkEditor();
          return true;
        },
      };
    },
  });

  const editor = new Editor({
    element: mount,
    extensions: [
      StarterKit.configure({
        blockquote: false,
        code: false,
        codeBlock: false,
        dropcursor: false,
        gapcursor: false,
        heading: false,
        horizontalRule: false,
        trailingNode: false,
        listKeymap: false,
        link: {
          openOnClick: false,
          autolink: true,
          linkOnPaste: true,
          defaultProtocol: "https",
          protocols: ["https", "http", "mailto"],
          isAllowedUri: (url) => !!cleanRichTextLink(url),
          HTMLAttributes: { rel: "noopener noreferrer", target: "_blank" },
        },
      }),
      TextStyle,
      Color,
      // PIZARRA (Plan 13): el tamaño de unas palabras
      PizarraFontSize,
      Highlight.configure({ multicolor: true }),
      PizarraKeys,
    ],
    content: richTextToDoc(richText ?? getRichTextFromPlainText(plainText)),
    editorProps: {
      handleKeyDown: (_view, event) => onKeyDown(event),
      attributes: {
        // Excalidraw reconoce así su editor y no toma las teclas por atajos
        "data-type": "wysiwyg",
        class: "excalidraw-rich-text-editor",
        spellcheck: "true",
      },
    },
  });

  const root = editor.view.dom as HTMLElement;

  const getValue = (): RichTextEditorValue => {
    const raw = docToRichText(editor.getJSON());
    const cleaned = normalizeRichText(raw);
    return {
      // con formato, el suyo (ya limpio); sin él, el de los párrafos tal cual
      plainText: cleaned
        ? getRichTextPlainText(cleaned)
        : cleanRichTextPlainText(getRichTextPlainText(raw)),
      richText: cleaned,
    };
  };

  editor.on("update", () => {
    onUpdate(getValue());
    notifyActiveEditor();
  });
  editor.on("selectionUpdate", notifyActiveEditor);
  editor.on("transaction", notifyActiveEditor);

  // sin `.focus()`: el foco puede estar en el panel (una paleta, la casilla del
  // enlace) y quitárselo lo cerraría. El editor recupera el foco él solo.
  const chain = () => editor.chain();

  const handle: RichTextEditorHandle = {
    editor,
    root,
    getValue,
    hasSelection: () => !editor.state.selection.empty,
    isMarkActive: (mark) => editor.isActive(MARK_NAME[mark]),
    toggleMark: (mark) => {
      switch (mark) {
        case "bold":
          chain().toggleBold().run();
          break;
        case "italic":
          chain().toggleItalic().run();
          break;
        case "underline":
          chain().toggleUnderline().run();
          break;
        case "strike":
          chain().toggleStrike().run();
          break;
      }
    },
    getColor: () => editor.getAttributes("textStyle").color ?? null,
    setColor: (color) => {
      if (color) {
        chain().setColor(color).run();
      } else {
        chain().unsetColor().run();
      }
    },
    // PIZARRA (Plan 13): SOLO el color: el tamaño de las palabras va en la
    // misma marca y se queda
    clearColors: () => {
      const { state, schema } = editor;
      const textStyle = schema.marks.textStyle;
      if (!textStyle) {
        return;
      }
      const tr = state.tr;
      state.doc.descendants((node, pos) => {
        const mark = node.isText
          ? node.marks.find((m) => m.type === textStyle)
          : undefined;
        if (!mark?.attrs.color) {
          return;
        }
        const to = pos + node.nodeSize;
        tr.removeMark(pos, to, textStyle);
        const attrs = { ...mark.attrs, color: null };
        if (Object.values(attrs).some((value) => value != null)) {
          tr.addMark(pos, to, textStyle.create(attrs));
        }
      });
      if (tr.docChanged) {
        editor.view.dispatch(tr);
      }
    },
    getFontSize: () => {
      const { state } = editor;
      const { from, to, empty } = state.selection;
      if (empty) {
        return emToSize(editor.getAttributes("textStyle").fontSize) ?? 1;
      }
      const sizes = new Set<number>();
      state.doc.nodesBetween(from, to, (node) => {
        if (node.isText) {
          const mark = node.marks.find((m) => m.type.name === "textStyle");
          sizes.add(emToSize(mark?.attrs.fontSize) ?? 1);
        }
      });
      return sizes.size === 1 ? [...sizes][0] : sizes.size ? null : 1;
    },
    setFontSize: (size) => {
      if (Math.abs(size - 1) < 0.0005) {
        chain().unsetFontSize().run();
      } else {
        chain().setFontSize(sizeToEm(size)).run();
      }
    },
    getHighlight: () =>
      editor.isActive("highlight")
        ? editor.getAttributes("highlight").color ?? null
        : null,
    setHighlight: (color) => {
      if (color) {
        chain().setHighlight({ color }).run();
      } else {
        chain().unsetHighlight().run();
      }
    },
    getLink: () =>
      editor.isActive("link") ? editor.getAttributes("link").href ?? null : null,
    // Con palabras seleccionadas, solo a ESAS (aunque estén dentro de otro
    // enlace más largo); con el cursor dentro de un enlace, al enlace entero.
    setLink: (link) => {
      const clean = cleanRichTextLink(link);
      const isEmpty = editor.state.selection.empty;
      const target = () =>
        isEmpty ? chain().extendMarkRange("link") : chain();
      if (!clean) {
        target().unsetLink().run();
      } else if (isEmpty && !editor.isActive("link")) {
        // sin nada seleccionado: se escribe el propio enlace, enlazado
        chain()
          .insertContent({
            type: "text",
            text: clean.replace(/^mailto:/, ""),
            marks: [{ type: "link", attrs: { href: clean } }],
          })
          .run();
      } else {
        target().setLink({ href: clean }).run();
      }
    },
    getList: () =>
      editor.isActive("orderedList")
        ? "ordered"
        : editor.isActive("bulletList")
        ? "bullet"
        : null,
    toggleList: (list) => {
      if (list === "ordered") {
        chain().toggleOrderedList().run();
      } else {
        chain().toggleBulletList().run();
      }
    },
    // síncrono: el de TipTap espera a requestAnimationFrame, que el navegador
    // congela en las pestañas que no se ven
    focus: () => {
      if (!editor.isDestroyed) {
        editor.view.focus();
      }
    },
    selectAll: () => {
      editor.commands.selectAll();
    },
    destroy: () => {
      editor.destroy();
    },
  };

  return handle;
};

// -----------------------------------------------------------------------------
// El editor activo, para el panel (useSyncExternalStore)
// -----------------------------------------------------------------------------

type ActiveEditor = {
  elementId: string;
  handle: RichTextEditorHandle;
  /** PIZARRA: terminar de escribir como un Escape (api.pizarraTerminarTexto) */
  submit?: () => void;
};

let activeEditor: ActiveEditor | null = null;
let version = 0;
let linkRequests = 0;
const listeners = new Set<() => void>();

const notifyActiveEditor = () => {
  version++;
  listeners.forEach((listener) => listener());
};

export const setActiveRichTextEditor = (next: ActiveEditor | null) => {
  activeEditor = next;
  notifyActiveEditor();
};

export const getActiveRichTextEditor = () => activeEditor;

export const subscribeActiveRichTextEditor = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/** Cambia con cada cambio del editor activo (selección, marcas, texto). */
export const getActiveRichTextEditorVersion = () => version;

/** Ctrl+K: el panel abre su recuadro de enlace (escribiendo o no). */
export const requestRichTextLinkEditor = () => {
  linkRequests++;
  notifyActiveEditor();
};

export const getRichTextLinkRequests = () => linkRequests;

/**
 * PIZARRA (Plan 13): el tamaño de las palabras ELEGIDAS en el editor activo,
 * como proporción del de la caja (1 = el de la caja); `null` si hay varios; y
 * `undefined` si no se está escribiendo con palabras elegidas. Para que la
 * barra de encima enseñe el tamaño de lo elegido.
 */
export const getPizarraTamanoElegido = (): number | null | undefined => {
  const handle = activeEditor?.handle;
  if (!handle || handle.editor.isDestroyed || !handle.hasSelection()) {
    return undefined;
  }
  return handle.getFontSize();
};
