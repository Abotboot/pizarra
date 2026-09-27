import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";

/**
 * Empezar a escribir dentro de una forma recién puesta, como en Miro: cuando
 * Excalidraw haya terminado con ella (seleccionada, sin nada a medias). Lo usan
 * la herramienta de formas (al ponerla) y el «+» (al crear otra unida). En las
 * formas de dibujo no hace nada: no llevan texto.
 */
export const escribirDentro = (api: ExcalidrawImperativeAPI, id: string) => {
  window.setTimeout(() => {
    const ahora = api.getAppState();
    if (ahora.selectedElementIds[id] && !ahora.editingTextElement && !ahora.newElement) {
      api.pizarraEditarTexto(id);
    }
  }, 0);
};
