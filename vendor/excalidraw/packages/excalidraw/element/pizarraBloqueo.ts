// PIZARRA (candado, 2026-09-27): lo BLOQUEADO se puede elegir con un clic
// (para desbloquearlo: la barra de encima enseña solo el candado), pero no se
// cambia. Mover y estirar ya lo impedía Excalidraw; esto cierra el teclado.
// Aparte y sin imports de código para que lo puedan mirar App y el gestor de
// acciones sin crear ciclos.
import type { Action } from "../actions/types";
import type { AppState } from "../types";
import type { ExcalidrawElement } from "./types";

/** ¿Hay algo elegido y está TODO bloqueado? */
export const pizarraSeleccionBloqueada = (
  elements: readonly ExcalidrawElement[],
  appState: Pick<AppState, "selectedElementIds">,
): boolean => {
  const elegidos = elements.filter(
    (element) => !element.isDeleted && appState.selectedElementIds[element.id],
  );
  return elegidos.length > 0 && elegidos.every((element) => element.locked);
};

/** Lo que el teclado SÍ puede hacer con algo bloqueado elegido. */
const PERMITIDAS_BLOQUEADO: ReadonlySet<string> = new Set([
  "toggleElementLock",
  "copy",
  "copyAsPng",
  "copyAsSvg",
  "copyText",
  "paste",
]);

/**
 * ¿Este atajo cambia lo elegido? Las acciones «de elemento» de Excalidraw
 * (borrar, duplicar, cortar, girar, capas, estilo…), las del enlace y las del
 * texto con formato de la Pizarra (negrita, cursiva…).
 */
export const pizarraCambiaLoElegido = (action: Action): boolean => {
  if (PERMITIDAS_BLOQUEADO.has(action.name)) {
    return false;
  }
  if (
    action.name.startsWith("toggleText") ||
    action.name === "textLink" ||
    action.name === "changeRichText"
  ) {
    return true;
  }
  return (
    typeof action.trackEvent === "object" &&
    (action.trackEvent.category === "element" ||
      action.trackEvent.category === "hyperlink")
  );
};
