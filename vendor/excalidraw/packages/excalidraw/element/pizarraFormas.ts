// PIZARRA: «formas perfectas» (Plan 5, 2026-09-27). Un garabato del estuche de
// Dibujo que se convierte en flecha se engancha a las cajas donde empieza y
// acaba, con las MISMAS reglas que las flechas de Excalidraw (a qué se puede
// enganchar, a qué distancia del borde, sin enganchar las dos puntas de una
// flecha recta a la misma caja). La Pizarra lo llama desde fuera
// (components/formasPerfectas/construir.ts), antes de meter la flecha.

import { arrayToMap } from "../utils";
import { bindLinearElement, getHoveredElementForBinding } from "./binding";
import { isBindableElement } from "./typeChecks";
import type {
  ExcalidrawArrowElement,
  ExcalidrawElement,
  NonDeletedExcalidrawElement,
  NonDeletedSceneElementsMap,
} from "./types";
import type { AppState } from "../types";

/**
 * Engancha `flecha` (una COPIA que aún no está en la escena) a las cajas de
 * `elementos` (la escena). Devuelve la flecha enganchada y COPIAS de las cajas
 * con la flecha apuntada en sus `boundElements`: las de la escena no se tocan
 * (si se mutaran, el cambio se saldría del paso de deshacer). Vacío si no
 * engancha nada.
 */
export const pizarraEngancharFlecha = (
  flecha: ExcalidrawArrowElement,
  elementos: readonly ExcalidrawElement[],
  zoom: AppState["zoom"],
  // PIZARRA (2026-09-29, auditoría 3, AU-16): con las piezas YA sabidas (el
  // MCP dice «de A a B»), se engancha a ESAS, sin mirar qué hay bajo cada
  // punta: con dos cajas a 24 px, las dos quedan cerca de cada punta y ganaba
  // la de encima (la flecha salía «desde B» y sin final).
  fijos?: { inicio?: string | null; fin?: string | null },
): { flecha: ExcalidrawArrowElement; cajas: ExcalidrawElement[] } => {
  const vivos = elementos.filter(
    (element): element is NonDeletedExcalidrawElement =>
      !element.isDeleted && element.id !== flecha.id,
  );
  const mapa = arrayToMap(vivos) as NonDeletedSceneElementsMap;

  const puntoGlobal = (indice: number) => ({
    x: flecha.x + flecha.points[indice][0],
    y: flecha.y + flecha.points[indice][1],
  });
  const fijo = (id: string | null | undefined) => {
    const element = id ? mapa.get(id) : undefined;
    return element && isBindableElement(element, false) ? element : null;
  };
  const inicio =
    fijos && "inicio" in fijos
      ? fijo(fijos.inicio)
      : getHoveredElementForBinding(puntoGlobal(0), vivos, mapa, zoom);
  let fin =
    fijos && "fin" in fijos
      ? fijo(fijos.fin)
      : getHoveredElementForBinding(
          puntoGlobal(flecha.points.length - 1),
          vivos,
          mapa,
          zoom,
        );
  // como Excalidraw: una flecha recta no se engancha por las dos puntas a la
  // misma caja
  if (inicio && fin && inicio.id === fin.id && flecha.points.length < 3) {
    fin = null;
  }
  if (!inicio && !fin) {
    return { flecha, cajas: [] };
  }

  // todo sobre copias: la flecha, que ya lo es, y un clon de cada caja
  const enganchada = { ...flecha } as ExcalidrawArrowElement;
  const clones = new Map<string, ExcalidrawElement>();
  const clon = <T extends ExcalidrawElement>(element: T): T => {
    const existente = clones.get(element.id);
    if (existente) {
      return existente as T;
    }
    const copia = { ...element } as T;
    clones.set(element.id, copia);
    return copia;
  };
  const mapaConCopias = new Map(mapa) as NonDeletedSceneElementsMap;
  // el mapa de la escena lleva sus tipos «ordenados»; las copias son lo mismo
  const poner = (element: ExcalidrawElement) =>
    (mapaConCopias as Map<string, ExcalidrawElement>).set(element.id, element);
  poner(enganchada);

  if (inicio) {
    const caja = clon(inicio);
    poner(caja);
    bindLinearElement(enganchada, caja, "start", mapaConCopias);
  }
  if (fin) {
    const caja = clon(fin);
    poner(caja);
    bindLinearElement(enganchada, caja, "end", mapaConCopias);
  }
  return { flecha: enganchada, cajas: [...clones.values()] };
};
