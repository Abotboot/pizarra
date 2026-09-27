import {
  convertToExcalidrawElements,
  mutateElement,
  newElementWith,
  PIZARRA_ANCHO_POR_STROKE_WIDTH,
  pizarraEngancharFlecha,
} from "@excalidraw/excalidraw";
import type {
  ExcalidrawArrowElement,
  ExcalidrawElement,
  ExcalidrawFreeDrawElement,
} from "@excalidraw/excalidraw/element/types";
import type { AppState } from "@excalidraw/excalidraw/types";
import { puntosCorazon, type Forma, type Punto } from "./reconocer";

/**
 * De una forma reconocida a piezas de verdad de Excalidraw (Plan 5).
 *
 * - Con `convertToExcalidrawElements`, la API oficial (Golden Rule #2).
 * - El estilo, del TRAZO dibujado (no del lápiz que haya ahora): su color, su
 *   opacidad, su marco y su grosor (`strokeWidth × 4,25` px). Limpias
 *   (`roughness: 0`) y con las esquinas como estén elegidas en Formas.
 * - Las flechas, como mucho de grosor 8: la punta de Excalidraw mide siempre
 *   25 px y con más grosor queda como una mancha.
 * - Todo son copias sueltas (fuera de la escena): se pueden retocar sin tocar
 *   el lienzo. Quien las mete es `useFormasPerfectas`, en su propio paso de
 *   deshacer.
 */

const GROSOR_MAXIMO_FLECHA = 8;

/** Una pieza a medio describir, como la pide `convertToExcalidrawElements`. */
type Esqueleto = NonNullable<Parameters<typeof convertToExcalidrawElements>[0]>[number];

/** Recalcula ancho y alto con los puntos, sobre una copia SUELTA (no la del lienzo). */
const ajustarTamano = (elemento: ExcalidrawElement) =>
  mutateElement(elemento, { points: (elemento as ExcalidrawArrowElement).points } as never);

/** Excalidraw: esquinas redondeadas «adaptativas» (rectángulo) y proporcionales (rombo). */
const REDONDEZ_RECTANGULO = { type: 3 } as const;
const REDONDEZ_ROMBO = { type: 2 } as const;

const idGrupo = () => `pizarra-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

type Estilo = Pick<
  ExcalidrawElement,
  "strokeColor" | "opacity" | "frameId" | "strokeWidth"
> & { roughness: 0; backgroundColor: "transparent"; strokeStyle: "solid" };

const estiloDelTrazo = (trazo: ExcalidrawFreeDrawElement): Estilo => ({
  strokeColor: trazo.strokeColor,
  opacity: trazo.opacity,
  frameId: trazo.frameId,
  strokeWidth: Math.max(1, Math.round(trazo.strokeWidth * PIZARRA_ANCHO_POR_STROKE_WIDTH)),
  roughness: 0,
  backgroundColor: "transparent",
  strokeStyle: "solid",
});

/** Una línea (abierta o cerrada) por estos puntos de la escena. */
const linea = (
  puntos: readonly Punto[],
  estilo: Estilo,
  extra: Partial<ExcalidrawElement> & { type?: "line" | "arrow" } = {},
): ExcalidrawElement => {
  const [x0, y0] = puntos[0];
  const [elemento] = convertToExcalidrawElements(
    [
      {
        type: "line",
        x: x0,
        y: y0,
        points: puntos.map(([x, y]) => [x - x0, y - y0]),
        ...estilo,
        ...extra,
      } as Esqueleto,
    ],
    { regenerateIds: true },
  );
  // el conversor no calcula el tamaño de las líneas (una vertical salía de 100
  // de ancho): se recalcula con los puntos
  ajustarTamano(elemento);
  return elemento;
};

/** Las piezas que sustituyen al trazo (sin enganchar aún las flechas). */
export const construirPiezas = (
  forma: Forma,
  trazo: ExcalidrawFreeDrawElement,
  appState: Pick<AppState, "currentItemRoundness">,
): ExcalidrawElement[] => {
  const estilo = estiloDelTrazo(trazo);
  const redondas = appState.currentItemRoundness === "round";
  const marca = { customData: { pizarraForma: forma.tipo } };

  switch (forma.tipo) {
    case "recta":
      return [linea([forma.a, forma.b], estilo, marca)];
    case "flecha": {
      const [x0, y0] = forma.a;
      const [flecha] = convertToExcalidrawElements(
        [
          {
            type: "arrow",
            x: x0,
            y: y0,
            points: [
              [0, 0],
              [forma.b[0] - x0, forma.b[1] - y0],
            ],
            ...estilo,
            strokeWidth: Math.min(estilo.strokeWidth, GROSOR_MAXIMO_FLECHA),
            endArrowhead: "arrow",
            startArrowhead: null,
            elbowed: false,
            ...marca,
          } as Esqueleto,
        ],
        { regenerateIds: true },
      );
      ajustarTamano(flecha);
      return [flecha];
    }
    case "tic":
      return [linea(forma.puntos, estilo, marca)];
    case "punta":
      return []; // una punta sola no es nada: solo sirve con una recta al lado
    case "triangulo":
      return [linea([...forma.vertices, forma.vertices[0]], estilo, marca)];
    case "estrella":
      return [linea([...forma.vertices, forma.vertices[0]], estilo, marca)];
    case "corazon": {
      const puntos = puntosCorazon(forma.x, forma.y, forma.ancho, forma.alto);
      return [linea([...puntos, puntos[0]], estilo, marca)];
    }
    case "rectangulo":
    case "elipse":
    case "rombo": {
      const tipo = forma.tipo === "rectangulo" ? "rectangle" : forma.tipo === "elipse" ? "ellipse" : "diamond";
      return convertToExcalidrawElements(
        [
          {
            type: tipo,
            x: forma.x,
            y: forma.y,
            width: forma.ancho,
            height: forma.alto,
            ...estilo,
            roundness:
              redondas && tipo === "rectangle"
                ? REDONDEZ_RECTANGULO
                : redondas && tipo === "diamond"
                ? REDONDEZ_ROMBO
                : null,
            ...marca,
          } as Esqueleto,
        ],
        { regenerateIds: true },
      );
    }
  }
};

/** Una cruz: dos rectas limpias, agrupadas. */
export const construirCruz = (
  rectas: readonly { a: Punto; b: Punto }[],
  trazo: ExcalidrawFreeDrawElement,
): ExcalidrawElement[] => {
  const estilo = estiloDelTrazo(trazo);
  const grupo = idGrupo();
  return rectas.map(({ a, b }) =>
    linea([a, b], estilo, { groupIds: [grupo], customData: { pizarraForma: "cruz" } }),
  );
};

/**
 * El subrayador enderezado: el MISMO trazo (mismo id, sigue siendo subrayador)
 * con sus puntos en línea recta de `a` a `b`.
 */
export const enderezarSubrayado = (
  trazo: ExcalidrawFreeDrawElement,
  a: Punto,
  b: Punto,
): ExcalidrawFreeDrawElement => {
  const n = 12;
  const puntos = Array.from({ length: n }, (_, i) => {
    const t = i / (n - 1);
    return [(b[0] - a[0]) * t, (b[1] - a[1]) * t] as [number, number];
  });
  const copia = newElementWith(trazo, {
    x: a[0],
    y: a[1],
    pressures: trazo.simulatePressure ? [] : puntos.map(() => 0.5),
    lastCommittedPoint: puntos[n - 1],
  } as Partial<ExcalidrawFreeDrawElement>);
  mutateElement(copia, { points: puntos } as never);
  return copia;
};

/**
 * Engancha las flechas de `piezas` a las cajas de la escena (con las reglas de
 * Excalidraw). Devuelve las piezas enganchadas y las COPIAS de las cajas que
 * hay que guardar también.
 */
export const engancharFlechas = (
  piezas: ExcalidrawElement[],
  escena: readonly ExcalidrawElement[],
  appState: Pick<AppState, "zoom" | "isBindingEnabled">,
): { piezas: ExcalidrawElement[]; cajas: ExcalidrawElement[] } => {
  if (!appState.isBindingEnabled) {
    return { piezas, cajas: [] };
  }
  const cajas: ExcalidrawElement[] = [];
  const enganchadas = piezas.map((pieza) => {
    if (pieza.type !== "arrow") {
      return pieza;
    }
    const resultado = pizarraEngancharFlecha(pieza as ExcalidrawArrowElement, escena, appState.zoom);
    cajas.push(...resultado.cajas);
    return resultado.flecha;
  });
  return { piezas: enganchadas, cajas };
};
