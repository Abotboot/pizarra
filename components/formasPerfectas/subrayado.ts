import {
  getCommonBounds,
  getFrameLikeTitle,
  getPizarraSubrayadoPieza,
  getPizarraSubrayadoTexto,
  newElementWith,
  pizarraDatosGrupoConResaltado,
} from "@excalidraw/excalidraw";
import type {
  ExcalidrawElement,
  ExcalidrawFrameLikeElement,
  ExcalidrawFreeDrawElement,
  ExcalidrawGenericElement,
  ExcalidrawTextElement,
} from "@excalidraw/excalidraw/element/types";
import type { AppState, ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";

/**
 * El «subrayado inteligente» (Plan 5; letra a letra y en todo lo que tiene texto
 * desde el Plan 23): un trazo del subrayador que pasa por encima de texto lo
 * resalta, con el resaltado propio de cada cosa:
 * - textos (sueltos, dentro de formas y flechas, de Mermaid y plantillas): su
 *   resaltado de siempre (`highlight`);
 * - casillas de una tabla y textos de un gráfico: su `customData`;
 * - el nombre de un grupo (y el de su carpeta): su `customData`.
 * Lo que se calcula de verdad (qué letras) está en la copia de Excalidraw
 * (element/pizarraTramos.ts, la cuenta común); aquí, qué piezas mirar y de qué
 * color.
 */

/** El color del subrayador mezclado con blanco según su opacidad (uno solo: el de las paletas). */
export { colorMezclado } from "../temas/paletas";
import { colorMezclado } from "../temas/paletas";

/** Lo que mide de más por arriba el nombre de un grupo desplegado (letra y hueco), en px de la pizarra. */
const MARGEN_NOMBRE_GRUPO = 60;

/**
 * Las piezas con lo que cubre el trazo resaltado (copias nuevas, listas para
 * guardar), o `null` si el trazo no cae sobre nada con texto. Se saltan el
 * texto que se está escribiendo y lo bloqueado.
 */
export const subrayar = (
  trazo: ExcalidrawFreeDrawElement,
  escena: readonly ExcalidrawElement[],
  appState: Pick<AppState, "editingTextElement">,
  api: Pick<ExcalidrawImperativeAPI, "pizarraTramoDeNombreGrupo">,
): ExcalidrawElement[] | null => {
  const puntos = trazo.points.map(([x, y]) => [trazo.x + x, trazo.y + y] as const);
  if (puntos.length < 2) {
    return null;
  }
  const vivos = escena.filter((e) => !e.isDeleted);
  const mapa = new Map(vivos.map((e) => [e.id, e]));
  const margen = (trazo.strokeWidth * 4.25) / 2;
  const [tx1, ty1, tx2, ty2] = getCommonBounds([trazo]);
  const color = colorMezclado(trazo.strokeColor, trazo.opacity);

  const cambiados: ExcalidrawElement[] = [];
  for (const element of vivos) {
    if (element.locked || element.id === appState.editingTextElement?.id) {
      continue;
    }
    const esMarco = element.type === "frame" || element.type === "magicframe";
    const esTexto = element.type === "text";
    const esPieza = !!element.customData?.pizarraTabla || !!element.customData?.pizarraGrafico;
    if (!esMarco && !esTexto && !esPieza) {
      continue;
    }
    const [x1, y1, x2, y2] = getCommonBounds([element], mapa as never);
    // el nombre de un grupo va justo encima de él
    const arriba = esMarco ? MARGEN_NOMBRE_GRUPO : 0;
    if (x2 < tx1 - margen || x1 > tx2 + margen || y2 < ty1 - margen || y1 - arriba > ty2 + margen) {
      continue;
    }
    if (esTexto) {
      const texto = element as ExcalidrawTextElement;
      const richText = getPizarraSubrayadoTexto(texto, puntos, vivos, color);
      if (richText) {
        cambiados.push(newElementWith(texto, { richText } as Partial<ExcalidrawTextElement>));
      }
    } else if (esMarco) {
      const tramo = api.pizarraTramoDeNombreGrupo(element.id, puntos);
      if (tramo) {
        const customData = pizarraDatosGrupoConResaltado(
          element,
          getFrameLikeTitle(element as never),
          tramo.desde,
          tramo.hasta,
          color,
        );
        cambiados.push(newElementWith(element as ExcalidrawFrameLikeElement, { customData }));
      }
    } else {
      const customData = getPizarraSubrayadoPieza(element, puntos, color);
      if (customData) {
        // una tabla o un gráfico: un rectángulo de Excalidraw
        cambiados.push(newElementWith(element as ExcalidrawGenericElement, { customData }));
      }
    }
  }
  return cambiados.length ? cambiados : null;
};
