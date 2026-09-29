// PIZARRA (Plan 6): los colores de la barra de las formas (la que sale encima
// de una forma, como en Miro). Excalidraw cambia el borde y el texto de una
// forma a la vez con su «Trazo»; aquí van por separado, como en Miro. Y el
// relleno se pone siempre liso (Miro no tiene tramas).
//
// No tocan `currentItem*`: la forma siguiente no hereda estos colores.
import { register } from "./register";
import { changeProperty } from "./actionProperties";
import { getEditingRichTextHandle } from "./pizarraTextTargets";
import { CaptureUpdateAction } from "../store";
import { newElementWith } from "../element/mutateElement";
import { isLinearElement, isTextElement } from "../element/typeChecks";
import { hasRichText, setRichTextMarkEverywhere } from "../element/richText";
import type { ExcalidrawTextElement } from "../element/types";

const COLOR = /^(transparent|#[0-9a-f]{6}([0-9a-f]{2})?)$/i;

const colorValido = (value: unknown): string | null =>
  value &&
  typeof value === "object" &&
  "color" in value &&
  typeof value.color === "string" &&
  COLOR.test(value.color)
    ? value.color
    : null;

/** El relleno de las formas seleccionadas (no el de su texto), liso. */
export const actionPizarraRelleno = register({
  name: "pizarraRelleno",
  label: "labels.background",
  trackEvent: false,
  perform: (elements, appState, value) => {
    const color = colorValido(value);
    if (!color) {
      return false;
    }
    return {
      elements: changeProperty(elements, appState, (el) => {
        if (isTextElement(el)) {
          return el;
        }
        // PIZARRA (Plan 13): elegir un color quita la foto (y el hueco), en
        // el mismo paso de deshacer
        const { pizarraFoto, ...resto } = el.customData ?? {};
        return newElementWith(el, {
          backgroundColor: color,
          fillStyle: "solid",
          ...(pizarraFoto
            ? { customData: Object.keys(resto).length ? resto : undefined }
            : {}),
        });
      }),
      captureUpdate: CaptureUpdateAction.IMMEDIATELY,
    };
  },
});

/** El color del borde, sin tocar el del texto de dentro. */
export const actionPizarraColorBorde = register({
  name: "pizarraColorBorde",
  label: "labels.stroke",
  trackEvent: false,
  perform: (elements, appState, value) => {
    const color = colorValido(value);
    if (!color) {
      return false;
    }
    return {
      elements: changeProperty(elements, appState, (el) =>
        isTextElement(el) ? el : newElementWith(el, { strokeColor: color }),
      ),
      captureUpdate: CaptureUpdateAction.IMMEDIATELY,
    };
  },
});

/**
 * El color del texto de dentro (sin tocar el borde). Escribiendo con palabras
 * seleccionadas, solo esas palabras; si no, todo el texto, y se quita el color
 * que tuviera cada palabra (como el «Trazo» de Excalidraw).
 */
export const actionPizarraColorTexto = register({
  name: "pizarraColorTexto",
  label: "labels.stroke",
  trackEvent: false,
  perform: (elements, appState, value) => {
    const color = colorValido(value);
    if (!color || color === "transparent") {
      return false;
    }
    const richTextHandle = getEditingRichTextHandle(appState);
    if (richTextHandle?.hasSelection()) {
      richTextHandle.setColor(color);
      return { captureUpdate: CaptureUpdateAction.EVENTUALLY };
    }
    richTextHandle?.clearColors();
    return {
      elements: changeProperty(
        elements,
        appState,
        (el) => {
          if (!isTextElement(el)) {
            return el;
          }
          if (hasRichText(el)) {
            return newElementWith(el as ExcalidrawTextElement, {
              strokeColor: color,
              richText:
                richTextHandle && el.id === appState.editingTextElement?.id
                  ? richTextHandle.getValue().richText
                  : setRichTextMarkEverywhere(
                      el.richText,
                      el.originalText,
                      "color",
                      null,
                    ),
            });
          }
          return newElementWith(el, { strokeColor: color });
        },
        true,
      ),
      captureUpdate: CaptureUpdateAction.IMMEDIATELY,
    };
  },
});

// PIZARRA (flecha como Formas, 2026-09-27): «Dar la vuelta» de la barra de la
// flecha, como el «invertir» de Miro: la punta del principio pasa al final y al
// revés, en UN paso de deshacer. Las flechas enganchadas siguen enganchadas.
/** Cambia entre sí las puntas del principio y del final. */
export const actionPizarraInvertirPuntas = register({
  name: "pizarraInvertirPuntas",
  label: "labels.arrowheads",
  trackEvent: false,
  perform: (elements, appState) => ({
    elements: changeProperty(elements, appState, (el) =>
      isLinearElement(el)
        ? newElementWith(el, {
            startArrowhead: el.endArrowhead,
            endArrowhead: el.startArrowhead,
          })
        : el,
    ),
    captureUpdate: CaptureUpdateAction.IMMEDIATELY,
  }),
});
