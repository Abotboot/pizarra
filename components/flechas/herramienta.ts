import { CaptureUpdateAction } from "@excalidraw/excalidraw";
import type { AppState, ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { FLECHA_POR_ID, type IdFlecha } from "./catalogo";
import { setFlechaElegida } from "./eleccion";

/**
 * Qué pone cada opción del panel de «Flecha»: SIEMPRE la herramienta flecha de
 * Excalidraw, con su tipo (recta, curva, en codo) y sus puntas como «lo
 * siguiente que se dibuje» (`currentItem*`). La «Línea» es una flecha sin
 * puntas: así se engancha a las cajas y admite texto, como las demás.
 */

type Herramienta = AppState["activeTool"];

/** ¿La herramienta puesta es la flecha (o la línea de Excalidraw, tecla L)? */
export const esHerramientaFlecha = (tool: Herramienta) => tool.type === "arrow" || tool.type === "line";

/**
 * La opción del panel que corresponde a lo puesto ahora (también si se eligió en
 * la barra de Excalidraw, con A —que cambia el tipo— o con L), o `null`.
 */
export const flechaDeEstado = (s: AppState): IdFlecha | null => {
  if (s.activeTool.type === "line") return "linea";
  if (s.activeTool.type !== "arrow") return null;
  if (!s.currentItemStartArrowhead && !s.currentItemEndArrowhead) return "linea";
  return s.currentItemArrowType === "round" ? "curva" : s.currentItemArrowType === "elbow" ? "codo" : "recta";
};

/** Elegir una opción: la recuerda y pone la flecha así (con el candado como esté). */
export const ponerFlecha = (api: ExcalidrawImperativeAPI, id: IdFlecha) => {
  setFlechaElegida(id);
  const flecha = FLECHA_POR_ID.get(id);
  if (!flecha) return;
  const { activeTool } = api.getAppState();
  api.updateScene({
    appState: {
      currentItemArrowType: flecha.tipo,
      currentItemStartArrowhead: null,
      currentItemEndArrowhead: flecha.conPunta ? "arrow" : null,
    },
    // elegir cómo será la siguiente no es un cambio del dibujo
    captureUpdate: CaptureUpdateAction.NEVER,
  });
  api.setActiveTool({ type: "arrow", locked: activeTool.locked });
};
