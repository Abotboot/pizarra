import type { ExcalidrawElement, ExcalidrawTextElement } from "../element/types";
import type { AppState } from "../types";
/** Los textos seleccionados y los de dentro de formas y flechas. */
export declare const getRichTextTargets: (elements: readonly ExcalidrawElement[], appState: Pick<AppState, "editingTextElement" | "selectedElementIds">) => ExcalidrawTextElement[];
/** ¿Hay textos a los que aplicar un atajo de formato? */
export declare const hasRichTextShortcutTargets: (elements: readonly ExcalidrawElement[], appState: Pick<AppState, "editingTextElement" | "selectedElementIds">) => boolean;
/** El editor activo, si es el del texto que se está escribiendo. */
export declare const getEditingRichTextHandle: (appState: Pick<AppState, "editingTextElement">) => import("../element/richTextEditor").RichTextEditorHandle | null;
