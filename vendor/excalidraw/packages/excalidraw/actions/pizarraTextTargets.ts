// PIZARRA: a qué textos se aplica el formato con la caja seleccionada (sin
// estar escribiendo). Aparte y ligero porque también lo miran los atajos de
// actionLink.tsx y actionExport.tsx, para no pisarse con los nuestros.
import { getActiveRichTextEditor } from "../element/richTextEditor";
import { isTextElement } from "../element/typeChecks";
import type { ExcalidrawElement, ExcalidrawTextElement } from "../element/types";
import { getSelectedElements } from "../scene/selection";
import type { AppState } from "../types";

/** Los textos seleccionados y los de dentro de formas y flechas. */
export const getRichTextTargets = (
  elements: readonly ExcalidrawElement[],
  appState: Pick<AppState, "editingTextElement" | "selectedElementIds">,
): ExcalidrawTextElement[] =>
  appState.editingTextElement
    ? []
    : getSelectedElements(elements, appState, {
        includeBoundTextElement: true,
      }).filter(
        (element): element is ExcalidrawTextElement =>
          isTextElement(element) && !element.isDeleted,
      );

/** ¿Hay textos a los que aplicar un atajo de formato? */
export const hasRichTextShortcutTargets = (
  elements: readonly ExcalidrawElement[],
  appState: Pick<AppState, "editingTextElement" | "selectedElementIds">,
) => getRichTextTargets(elements, appState).length > 0;

/** El editor activo, si es el del texto que se está escribiendo. */
export const getEditingRichTextHandle = (
  appState: Pick<AppState, "editingTextElement">,
) => {
  const active = getActiveRichTextEditor();
  return appState.editingTextElement &&
    active?.elementId === appState.editingTextElement.id
    ? active.handle
    : null;
};
