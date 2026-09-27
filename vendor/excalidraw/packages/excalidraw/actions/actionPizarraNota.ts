// PIZARRA (notas): el TAMAÑO de la letra de una nota, elegido en la barra de
// encima (maqueta aprobada por Alejandro, opciones A + E): «Auto» (la letra se
// ajusta sola a la nota, 12 % del lado como mucho) o un número, que es un TOPE:
// si el texto no cabe con él, la letra baja lo justo y la nota no crece.
//
// Se guarda en la NOTA (`customData.pizarraNota.tamano`), no en su texto: así
// sobrevive a borrar el texto entero, y el texto nuevo nace con él
// (`startTextEditing` en App.tsx). La letra que cabe la calcula
// `pizarraLetraDeNota` (element/textElement.ts). Un paso de deshacer.
import { register } from "./register";
import { CaptureUpdateAction } from "../store";
import { newElementWith } from "../element/mutateElement";
import {
  getBoundTextElement,
  redrawTextBoundingBox,
} from "../element/textElement";
import { isTextElement } from "../element/typeChecks";
import { esPizarraNota, pizarraTamanoDeNota } from "../element/pizarraNota";
import type { ExcalidrawElement } from "../element/types";

const TAMANO_MAXIMO = 999;

/** `null` = «Auto»; un número de 1 a 999; `undefined` si no vale. */
const tamanoValido = (value: unknown): number | null | undefined => {
  if (value === null || value === undefined) {
    return null;
  }
  if (typeof value === "number" && Number.isFinite(value)) {
    return Math.min(TAMANO_MAXIMO, Math.max(1, Math.round(value)));
  }
  return undefined;
};

export const actionPizarraTamanoNota = register({
  name: "pizarraTamanoNota",
  label: "labels.fontSize",
  trackEvent: false,
  perform: (elements, appState, value, app) => {
    const tamano = tamanoValido(value);
    if (tamano === undefined) {
      return false;
    }
    const elementsMap = app.scene.getNonDeletedElementsMap();
    const cambios = new Map<string, ExcalidrawElement>();
    for (const el of elements) {
      if (el.isDeleted || !appState.selectedElementIds[el.id]) {
        continue;
      }
      // la nota elegida, o la nota del texto elegido
      const nota = esPizarraNota(el)
        ? el
        : isTextElement(el) && el.containerId
        ? elementsMap.get(el.containerId)
        : undefined;
      if (
        !nota ||
        !esPizarraNota(nota) ||
        cambios.has(nota.id) ||
        pizarraTamanoDeNota(nota) === tamano
      ) {
        continue;
      }
      const datos = { ...nota.customData?.pizarraNota };
      delete datos.tamano;
      const nuevaNota = newElementWith(nota, {
        customData: {
          ...nota.customData,
          pizarraNota: tamano === null ? datos : { ...datos, tamano },
        },
      });
      cambios.set(nota.id, nuevaNota);
      const texto = getBoundTextElement(nota, elementsMap);
      if (texto) {
        // una copia (con `true`: si no, devolvería el mismo y se tocaría la escena)
        const nuevoTexto = newElementWith(texto, {}, true);
        redrawTextBoundingBox(nuevoTexto, nuevaNota, elementsMap);
        cambios.set(texto.id, nuevoTexto);
      }
    }
    if (!cambios.size) {
      return false;
    }
    return {
      elements: elements.map((el) => cambios.get(el.id) ?? el),
      captureUpdate: CaptureUpdateAction.IMMEDIATELY,
    };
  },
});
