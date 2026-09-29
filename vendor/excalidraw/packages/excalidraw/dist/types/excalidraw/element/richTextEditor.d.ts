import { Editor } from "@tiptap/core";
import type { JSONContent } from "@tiptap/core";
import type { RichText, RichTextList, RichTextToggleMark } from "./richText";
import "./richTextEditor.scss";
export declare const richTextToDoc: (richText: RichText) => JSONContent;
/** De TipTap a lo nuestro (sin limpiar: eso lo hace normalizeRichText). */
export declare const docToRichText: (doc: JSONContent) => RichText;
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
export declare const createRichTextEditor: ({ mount, richText, plainText, onUpdate, onKeyDown, }: {
    mount: HTMLElement;
    richText: RichText | null | undefined;
    plainText: string;
    onUpdate: (value: RichTextEditorValue) => void;
    /** devuelve `true` si ya se ocupó de la tecla */
    onKeyDown: (event: KeyboardEvent) => boolean;
}) => RichTextEditorHandle;
type ActiveEditor = {
    elementId: string;
    handle: RichTextEditorHandle;
    /** PIZARRA: terminar de escribir como un Escape (api.pizarraTerminarTexto) */
    submit?: () => void;
};
export declare const setActiveRichTextEditor: (next: ActiveEditor | null) => void;
export declare const getActiveRichTextEditor: () => ActiveEditor | null;
export declare const subscribeActiveRichTextEditor: (listener: () => void) => () => void;
/** Cambia con cada cambio del editor activo (selección, marcas, texto). */
export declare const getActiveRichTextEditorVersion: () => number;
/** Ctrl+K: el panel abre su recuadro de enlace (escribiendo o no). */
export declare const requestRichTextLinkEditor: () => void;
export declare const getRichTextLinkRequests: () => number;
/**
 * PIZARRA (Plan 13): el tamaño de las palabras ELEGIDAS en el editor activo,
 * como proporción del de la caja (1 = el de la caja); `null` si hay varios; y
 * `undefined` si no se está escribiendo con palabras elegidas. Para que la
 * barra de encima enseñe el tamaño de lo elegido.
 */
export declare const getPizarraTamanoElegido: () => number | null | undefined;
export {};
