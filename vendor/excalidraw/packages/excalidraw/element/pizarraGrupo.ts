// PIZARRA (Plan 8): el «Grupo» de la Pizarra es el MARCO (frame) de Excalidraw
// con color de fondo, nombre «Grupo», un contador de lo que tiene dentro y que
// se puede PLEGAR (se queda en una carpeta, Plan 9, y lo de dentro no se ve, no
// se toca y no sale al exportar, sin cambiar sus datos). Lo del plegado se guarda en el
// propio marco: `customData.pizarraGrupo.plegado = { ancho, alto }` (su tamaño
// de antes, para volver a él). Sin imports de código, como pizarraBloqueo.ts,
// para que lo puedan mirar el pintado, la colisión y App sin crear ciclos.
import type {
  ElementsMap,
  ExcalidrawElement,
  NonDeletedExcalidrawElement,
} from "./types";

/** El nombre de un grupo sin nombre puesto. */
export const PIZARRA_GRUPO_NOMBRE = "Grupo";
/** El margen alrededor de lo elegido al agrupar. */
export const PIZARRA_GRUPO_MARGEN = 24;
/** El margen con el que crece un grupo para que quepa algo que sobresale. */
export const PIZARRA_GRUPO_MARGEN_CRECER = 16;

type Plegado = { ancho: number; alto: number };

const esMarco = (element: ExcalidrawElement | null | undefined) =>
  !!element && (element.type === "frame" || element.type === "magicframe");

/** El tamaño de antes de plegarlo, o `null` si no está plegado. */
export const pizarraPlegado = (
  element: ExcalidrawElement | null | undefined,
): Plegado | null => {
  if (!esMarco(element)) {
    return null;
  }
  const datos = element!.customData?.pizarraGrupo as
    | { plegado?: Plegado }
    | undefined;
  const plegado = datos?.plegado;
  return plegado &&
    typeof plegado.ancho === "number" &&
    typeof plegado.alto === "number"
    ? plegado
    : null;
};

/** ¿Es un grupo plegado? */
export const esGrupoPlegado = (element: ExcalidrawElement | null | undefined) =>
  !!pizarraPlegado(element);

/**
 * ¿Hay que esconder este elemento porque su grupo está plegado? También el
 * texto de dentro de algo escondido y las flechas enganchadas a algo escondido
 * (apuntarían a un hueco).
 */
export const pizarraEscondido = (
  element: ExcalidrawElement,
  elementsMap: ElementsMap,
  profundidad = 0,
): boolean => {
  if (profundidad > 3) {
    return false;
  }
  if (element.frameId && esGrupoPlegado(elementsMap.get(element.frameId))) {
    return true;
  }
  if (element.type === "text" && element.containerId) {
    const contenedor = elementsMap.get(element.containerId);
    if (
      contenedor &&
      pizarraEscondido(contenedor, elementsMap, profundidad + 1)
    ) {
      return true;
    }
  }
  if (element.type === "arrow") {
    for (const enganche of [element.startBinding, element.endBinding]) {
      const otro = enganche ? elementsMap.get(enganche.elementId) : null;
      if (
        otro &&
        otro.type !== "arrow" &&
        pizarraEscondido(otro, elementsMap, profundidad + 1)
      ) {
        return true;
      }
    }
  }
  return false;
};

/**
 * Lo que se ve de una lista: sin lo escondido por un grupo plegado. Devuelve
 * la MISMA lista si no hay ningún grupo plegado (lo normal), sin copiarla.
 */
export const pizarraSinEscondidos = <T extends ExcalidrawElement>(
  elements: readonly T[],
  elementsMap: ElementsMap,
): readonly T[] => {
  let hayPlegados = false;
  for (const element of elements) {
    if (esGrupoPlegado(element)) {
      hayPlegados = true;
      break;
    }
  }
  if (!hayPlegados) {
    for (const element of elementsMap.values()) {
      if (!element.isDeleted && esGrupoPlegado(element)) {
        hayPlegados = true;
        break;
      }
    }
  }
  return hayPlegados
    ? elements.filter((element) => !pizarraEscondido(element, elementsMap))
    : elements;
};

/**
 * Cuántas cosas tiene cada grupo dentro (sin contar los textos de dentro de
 * una forma, que van con ella), para el «· 3 cosas» de su nombre.
 */
export const pizarraCosasPorGrupo = (
  elements: readonly NonDeletedExcalidrawElement[],
) => {
  const cuenta = new Map<string, number>();
  for (const element of elements) {
    if (
      !element.frameId ||
      element.isDeleted ||
      (element.type === "text" && element.containerId)
    ) {
      continue;
    }
    cuenta.set(element.frameId, (cuenta.get(element.frameId) ?? 0) + 1);
  }
  return cuenta;
};

/** «1 cosa», «3 cosas». */
export const pizarraTextoCosas = (n: number) =>
  `${n} ${n === 1 ? "cosa" : "cosas"}`;

// ── PIZARRA (Plan 9, 2026-09-28): el grupo plegado es una CARPETA grande (la
// maqueta D que eligió Alejandro): el icono del botón «Grupo» (con su «+»), del
// color del grupo, con el nombre y «N cosas» dentro. Se estira desde las
// esquinas, siempre 3 : 2; recuerda su tamaño en `customData.pizarraGrupo.carpeta`.

/** El tamaño de una carpeta recién plegada. */
export const PIZARRA_CARPETA_ANCHO = 240;
export const PIZARRA_CARPETA_ALTO = 160;
/**
 * Por debajo de esta letra EN PANTALLA (px), el nombre de dentro no se lee: al
 * CAMBIARLO, la casilla va encima de la carpeta (y no dentro). Sin cambiarlo, no
 * hay etiqueta encima desde el 2026-09-30: el nombre se encoge con el zoom, como
 * todo el tablero.
 */
export const PIZARRA_CARPETA_LETRA_MINIMA = 11;
/** Lo más pequeña que se puede dejar al estirarla. */
export const PIZARRA_CARPETA_MIN_ANCHO = 90;
export const PIZARRA_CARPETA_MIN_ALTO = 60;

/** La maqueta D está en una caja de 180 × 120. */
const CAJA_ANCHO = 180;
const CAJA_ALTO = 120;
const CONTORNO =
  "M4 22a10 10 0 0 1 10-10h40c4 0 7 1.5 9.5 4l8 8c2.5 2.5 5.5 4 9.5 4h85a10 10 0 0 1 10 10v70a10 10 0 0 1-10 10H14a10 10 0 0 1-10-10z";
const MAS = "M162 50v14M155 57h14";

/** El tamaño que se le dejó a la carpeta la última vez, o `null`. */
export const pizarraCarpeta = (
  element: ExcalidrawElement | null | undefined,
): Plegado | null => {
  if (!esMarco(element)) {
    return null;
  }
  const carpeta = (
    element!.customData?.pizarraGrupo as { carpeta?: Plegado } | undefined
  )?.carpeta;
  return carpeta &&
    typeof carpeta.ancho === "number" &&
    typeof carpeta.alto === "number"
    ? carpeta
    : null;
};

/** Los trazos de la carpeta para una caja de w × h (contorno y «+» por separado). */
export const pizarraTrazosCarpeta = (w: number, h: number) => {
  const escala = new DOMMatrix().scale(w / CAJA_ANCHO, h / CAJA_ALTO);
  const contorno = new Path2D();
  contorno.addPath(new Path2D(CONTORNO), escala);
  const mas = new Path2D();
  mas.addPath(new Path2D(MAS), escala);
  return { contorno, mas };
};

/** Lo mismo para el SVG: los `d` de la maqueta y cómo escalarlos. */
export const pizarraCarpetaSvg = (w: number, h: number) => ({
  contorno: CONTORNO,
  mas: MAS,
  escala: `scale(${w / CAJA_ANCHO} ${h / CAJA_ALTO})`,
});

/**
 * Dónde van el nombre y las cosas dentro de la carpeta (proporciones de la
 * maqueta: letra de 16 y 12 en 120 de alto, a 22 del borde izquierdo, líneas
 * base a 66 y 88) y cuánto pueden ocupar a lo ancho (hasta antes del «+»).
 */
export const pizarraTextosCarpeta = (w: number, h: number) => ({
  x: (22 / CAJA_ANCHO) * w,
  nombre: { base: (66 / CAJA_ALTO) * h, letra: (16 / CAJA_ALTO) * h },
  cosas: { base: (88 / CAJA_ALTO) * h, letra: (12 / CAJA_ALTO) * h },
  ancho: (128 / CAJA_ANCHO) * w,
});

/** La letra de la Pizarra por fuera de Excalidraw (la de su interfaz). */
export const PIZARRA_LETRA_CARPETA =
  "Assistant, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif";
export const PIZARRA_COLOR_NOMBRE_CARPETA = "#1b1b1f";
export const PIZARRA_COLOR_COSAS_CARPETA = "#6b6b73";

let medidor: CanvasRenderingContext2D | null = null;
/** El texto, cortado con «…» si no cabe en `max` con esa letra (CSS `font`). */
export const pizarraRecortar = (texto: string, font: string, max: number) => {
  if (!medidor) {
    medidor = document.createElement("canvas").getContext("2d");
  }
  if (!medidor) {
    return texto;
  }
  medidor.font = font;
  if (medidor.measureText(texto).width <= max) {
    return texto;
  }
  let corte = texto.length;
  while (corte > 0 && medidor.measureText(`${texto.slice(0, corte)}…`).width > max) {
    corte--;
  }
  return corte > 0 ? `${texto.slice(0, corte).trimEnd()}…` : "…";
};

const cosasCache = new WeakMap<ElementsMap, Map<string, number>>();
/** Cuántas cosas tiene el grupo (con caché por mapa de elementos). */
export const pizarraCosasDe = (frameId: string, elementsMap: ElementsMap) => {
  let cuenta = cosasCache.get(elementsMap);
  if (!cuenta) {
    cuenta = pizarraCosasPorGrupo(
      [...elementsMap.values()] as NonDeletedExcalidrawElement[],
    );
    cosasCache.set(elementsMap, cuenta);
  }
  return cuenta.get(frameId) ?? 0;
};
