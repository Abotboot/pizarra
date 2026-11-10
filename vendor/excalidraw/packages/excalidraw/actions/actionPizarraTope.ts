// PIZARRA (Plan 17; antes `pizarraTamanoNota`, solo en las notas): el TAMAÑO
// de la letra de una FORMA, elegido en «Tamaño» de la barra de encima: «Auto»
// (la letra se ajusta sola a la forma, 20 % del lado corto como mucho) o un
// número, que es un TOPE: si el texto no cabe con él, la letra baja lo justo y
// la forma no crece.
//
// Y desde el 2026-11-10 (punto 9 de Alejandro, opción A): el número elegido en
// la barra es FIJO (`pizarraTexto.fijo`): la letra no baja y, si no cabe, la
// forma crece. «Auto» lo quita. Ctrl+Mayús+&lt; y &gt; (`changeFontSize`) cambian el
// número y dejan el modo como estaba.
//
// Se guarda en la FORMA (`customData.pizarraTexto.tope`), no en su texto: así
// sobrevive a borrar el texto entero, y el texto nuevo nace con él
// (`startTextEditing` en App.tsx). La letra que cabe la calcula
// `pizarraLetraQueCabe` (element/textElement.ts). Un paso de deshacer.
import { register } from "./register";
import { CaptureUpdateAction } from "../store";
import { newElementWith } from "../element/mutateElement";
import {
  getBoundTextElement,
  redrawTextBoundingBox,
} from "../element/textElement";
import { isTextElement } from "../element/typeChecks";
import {
  pizarraEncoge,
  pizarraLetraFija,
  pizarraTopeDe,
} from "../element/pizarraAjuste";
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

/**
 * La forma con su tope nuevo (`null` = «Auto») y su texto vuelto a medir, en
 * `cambios`. La usan esta acción y `changeFontSize` (Ctrl+Mayús+&lt; y &gt;, y
 * «Tamaño» con formas y textos sueltos elegidos a la vez).
 */
export const pizarraPonerTope = (
  forma: ExcalidrawElement,
  tope: number | null,
  elementsMap: Parameters<typeof getBoundTextElement>[1],
  cambios: Map<string, ExcalidrawElement>,
  // `true`: el tamaño queda FIJO (elegido en la barra); sin decir, como estaba
  fijo?: boolean,
) => {
  const datos = { ...forma.customData?.pizarraTexto };
  delete datos.tope;
  if (tope === null || fijo === false) {
    delete datos.fijo;
  } else if (fijo) {
    datos.fijo = true;
  }
  const nuevaForma = newElementWith(forma, {
    customData: {
      ...forma.customData,
      pizarraTexto: tope === null ? datos : { ...datos, tope },
    },
  });
  cambios.set(forma.id, nuevaForma);
  const texto = getBoundTextElement(forma, elementsMap);
  if (texto) {
    // una copia (con `true`: si no, devolvería el mismo y se tocaría la escena)
    const nuevoTexto = newElementWith(texto, {}, true);
    redrawTextBoundingBox(nuevoTexto, nuevaForma, elementsMap);
    cambios.set(texto.id, nuevoTexto);
  }
};

export const actionPizarraTopeTexto = register({
  name: "pizarraTopeTexto",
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
      // la forma elegida, o la forma del texto elegido (escribiendo)
      const forma = pizarraEncoge(el)
        ? el
        : isTextElement(el) && el.containerId
        ? elementsMap.get(el.containerId)
        : undefined;
      if (
        !forma ||
        !pizarraEncoge(forma) ||
        cambios.has(forma.id) ||
        (pizarraTopeDe(forma) === tamano &&
          (tamano === null || pizarraLetraFija(forma)))
      ) {
        continue;
      }
      pizarraPonerTope(forma, tamano, elementsMap, cambios, tamano !== null);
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
