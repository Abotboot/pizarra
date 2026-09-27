import { getCommonBounds, getPizarraSubrayadoTexto, newElementWith } from "@excalidraw/excalidraw";
import type {
  ExcalidrawElement,
  ExcalidrawFreeDrawElement,
  ExcalidrawTextElement,
} from "@excalidraw/excalidraw/element/types";
import type { AppState } from "@excalidraw/excalidraw/types";

/**
 * El «subrayado inteligente» (Plan 5): un trazo del subrayador que pasa por
 * encima de textos escritos con teclado resalta las palabras que tocó, con el
 * resaltado propio de cada texto. Lo que se calcula de verdad (qué palabras)
 * está en la copia de Excalidraw (`getPizarraSubrayadoTexto`); aquí, qué textos
 * mirar y de qué color.
 */

/** El color del subrayador mezclado con blanco según su opacidad (#rrggbb). */
export const colorMezclado = (color: string, opacidad: number) => {
  const hex = color.replace("#", "");
  const largo = hex.length === 3 ? hex.split("").map((c) => c + c).join("") : hex.slice(0, 6);
  const alfa = Math.min(1, Math.max(0, opacidad / 100));
  const canal = (i: number) => {
    const valor = parseInt(largo.slice(i, i + 2), 16);
    const mezcla = Math.round(255 - (255 - (Number.isFinite(valor) ? valor : 255)) * alfa);
    return mezcla.toString(16).padStart(2, "0");
  };
  return `#${canal(0)}${canal(2)}${canal(4)}`;
};

/**
 * Los textos con sus palabras resaltadas (copias nuevas, listas para guardar),
 * o `null` si el trazo no cae sobre ningún texto. Se saltan el texto que se
 * está escribiendo y los bloqueados.
 */
export const subrayarTextos = (
  trazo: ExcalidrawFreeDrawElement,
  escena: readonly ExcalidrawElement[],
  appState: Pick<AppState, "editingTextElement">,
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
    if (
      element.type !== "text" ||
      element.locked ||
      element.id === appState.editingTextElement?.id
    ) {
      continue;
    }
    const [x1, y1, x2, y2] = getCommonBounds([element], mapa as never);
    if (x2 < tx1 - margen || x1 > tx2 + margen || y2 < ty1 - margen || y1 > ty2 + margen) {
      continue;
    }
    const texto = element as ExcalidrawTextElement;
    const richText = getPizarraSubrayadoTexto(texto, puntos, vivos, color);
    if (richText) {
      cambiados.push(newElementWith(texto, { richText } as Partial<ExcalidrawTextElement>));
    }
  }
  return cambiados.length ? cambiados : null;
};
