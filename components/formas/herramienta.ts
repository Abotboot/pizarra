import type { AppState, ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { FORMA_POR_ID, type IdForma, type TipoNativo } from "./catalogo";
import { getFormaElegida, setFormaElegida } from "./eleccion";

/**
 * Qué herramienta pone cada forma de la cuadrícula (Plan 6).
 *
 * - Las nativas, la de Excalidraw: rectángulo (con o sin esquinas redondeadas),
 *   óvalo o rombo. Así funciona también desde su barra y con R, O y D.
 * - Las de dibujo, una herramienta PROPIA (`custom`): Excalidraw no hace nada
 *   con ella y la maneja `HerramientaForma`.
 */

export const HERRAMIENTA_FORMA = "pizarra-forma";

const NATIVAS: readonly string[] = ["rectangle", "ellipse", "diamond"];

type Herramienta = AppState["activeTool"];

/** ¿La herramienta puesta es de formas (cualquiera de las 12)? */
export const esHerramientaForma = (tool: Herramienta) =>
  NATIVAS.includes(tool.type) || (tool.type === "custom" && tool.customType === HERRAMIENTA_FORMA);

/** ¿La herramienta propia de las formas de dibujo? */
export const esHerramientaDibujo = (tool: Herramienta) =>
  tool.type === "custom" && tool.customType === HERRAMIENTA_FORMA;

/**
 * La forma que corresponde a la herramienta puesta: la elegida si encaja (p. ej.
 * «Redondeado» con el rectángulo puesto), y si no, la de fábrica de ese tipo
 * (elegido desde la barra de Excalidraw o con su tecla).
 */
export const formaDeHerramienta = (tool: Herramienta): IdForma | null => {
  const elegida = getFormaElegida();
  if (esHerramientaDibujo(tool)) {
    return FORMA_POR_ID.get(elegida)?.nativa ? null : elegida;
  }
  if (!NATIVAS.includes(tool.type)) return null;
  const nativa = FORMA_POR_ID.get(elegida)?.nativa;
  if (nativa?.tipo === tool.type) return elegida;
  return ({ rectangle: "rectangulo", ellipse: "circulo", diamond: "rombo" } as const)[tool.type as TipoNativo];
};

/** Elegir una forma: la recuerda y pone su herramienta (con el candado como esté). */
export const ponerForma = (api: ExcalidrawImperativeAPI, id: IdForma) => {
  setFormaElegida(id);
  const forma = FORMA_POR_ID.get(id);
  if (!forma) return;
  const locked = api.getAppState().activeTool.locked;
  if (forma.nativa) {
    api.setActiveTool({ type: forma.nativa.tipo, locked });
  } else {
    api.setActiveTool({ type: "custom", customType: HERRAMIENTA_FORMA, locked });
  }
};
