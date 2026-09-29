// PIZARRA (Plan 7): las 8 formas de dibujo (líneas cerradas con
// `customData.pizarraForma`) como destino de una flecha. El código de enganche
// de Excalidraw calcula con `x`, `y`, `width` y `height` como si fueran la caja
// de la forma; en una línea `x, y` es su PRIMER PUNTO (en el triángulo, arriba
// en medio), no la esquina. Aquí está su caja de verdad y su contorno.
import { pointFrom, pointRotateRads } from "@excalidraw/math";
import type { GlobalPoint, LineSegment, LocalPoint } from "@excalidraw/math";

import { getElementAbsoluteCoords } from "./bounds";
import { isPizarraFormaCerrada } from "./pizarraFormaCerrada";
import {
  pizarraSiluetaDe,
  pizarraSiluetaPoligono,
  pizarraVolteoDe,
} from "./pizarraSilueta";
import {
  pizarraBordeEnRayo,
  pizarraCortesConPoligono,
  pizarraDentroDePoligono,
  pizarraDistanciaAPoligono,
  pizarraEnsancharPoligono,
  pizarraSinRepetidos,
  type PizarraPunto,
} from "./pizarraPoligono";

import type {
  ElementsMap,
  ExcalidrawElement,
  ExcalidrawLinearElement,
} from "./types";

const COPIAS = new WeakSet<object>();
const GUARDADAS = new WeakMap<
  object,
  { version: number; nonce: number; caja: ExcalidrawElement }
>();
const SIN_MAPA: ElementsMap = new Map();

/**
 * La forma vista como una CAJA: una copia (solo para calcular, nunca se guarda
 * ni se cambia) con `x, y` en la esquina de arriba a la izquierda, `width` y
 * `height` los de la caja y los puntos movidos para que sigan en su sitio. Gira
 * sobre el mismo centro que Excalidraw usa al pintarla. Cualquier otro elemento
 * se devuelve tal cual, y una copia también (se puede llamar dos veces).
 */
export const pizarraComoCaja = <T extends ExcalidrawElement>(elemento: T): T => {
  if (!isPizarraFormaCerrada(elemento) || COPIAS.has(elemento)) {
    return elemento;
  }
  const guardada = GUARDADAS.get(elemento);
  if (
    guardada &&
    guardada.version === elemento.version &&
    guardada.nonce === elemento.versionNonce
  ) {
    return guardada.caja as T;
  }
  const [x1, y1, x2, y2] = getElementAbsoluteCoords(elemento, SIN_MAPA);
  const dx = x1 - elemento.x;
  const dy = y1 - elemento.y;
  const caja = {
    ...elemento,
    x: x1,
    y: y1,
    width: x2 - x1,
    height: y2 - y1,
    points: (elemento as unknown as ExcalidrawLinearElement).points.map(
      ([px, py]) => pointFrom<LocalPoint>(px - dx, py - dy),
    ),
  } as T;
  COPIAS.add(caja);
  GUARDADAS.set(elemento, {
    version: elemento.version,
    nonce: elemento.versionNonce,
    caja,
  });
  return caja;
};

/** El centro de la caja (sobre el que gira). */
export const pizarraCentroForma = (elemento: ExcalidrawElement) => {
  const c = pizarraComoCaja(elemento);
  return pointFrom<GlobalPoint>(c.x + c.width / 2, c.y + c.height / 2);
};

/**
 * PIZARRA (Plan 13): ¿tiene un contorno propio (no el de su caja)? Las 8 formas
 * de dibujo (líneas cerradas) y las 6 de silueta (rectángulos con su silueta):
 * las flechas se enganchan a él, el clic lo mira y se resalta con él.
 */
export const pizarraConContorno = (
  elemento: ExcalidrawElement | null | undefined,
): boolean => isPizarraFormaCerrada(elemento) || !!pizarraSiluetaDe(elemento);

/** El contorno SIN girar (en coordenadas del lienzo), sin el punto de cierre. */
const contornoSinGirar = (elemento: ExcalidrawElement): PizarraPunto[] => {
  // PIZARRA (Plan 13): una silueta, en su caja (un rectángulo: x, y es la esquina)
  const silueta = pizarraSiluetaDe(elemento);
  if (silueta) {
    return pizarraSiluetaPoligono(
      silueta,
      elemento.width,
      elemento.height,
      pizarraVolteoDe(elemento),
    ).map(([px, py]) => [elemento.x + px, elemento.y + py] as const);
  }
  const c = pizarraComoCaja(elemento) as unknown as ExcalidrawLinearElement;
  return pizarraSinRepetidos(
    c.points.map(([px, py]) => [c.x + px, c.y + py] as const),
  );
};

/**
 * El contorno de verdad, girado y en coordenadas del lienzo; con `holgura`,
 * ensanchado hacia fuera esa distancia.
 */
export const pizarraPoligonoForma = (
  elemento: ExcalidrawElement,
  holgura = 0,
): GlobalPoint[] => {
  const centro = pizarraCentroForma(elemento);
  const contorno = contornoSinGirar(elemento);
  const ancho = holgura
    ? pizarraEnsancharPoligono(contorno, holgura)
    : contorno;
  return ancho.map((p) =>
    pointRotateRads(pointFrom<GlobalPoint>(p[0], p[1]), centro, elemento.angle),
  );
};

/** La distancia de un punto a su contorno. */
export const pizarraDistanciaForma = (
  elemento: ExcalidrawElement,
  p: GlobalPoint,
) => pizarraDistanciaAPoligono(pizarraPoligonoForma(elemento), p);

/** ¿El punto cae dentro del contorno? */
export const pizarraDentroForma = (elemento: ExcalidrawElement, p: GlobalPoint) =>
  pizarraDentroDePoligono(pizarraPoligonoForma(elemento), p);

/**
 * Dónde cruza un segmento el contorno (ensanchado `holgura`), del más cercano
 * al principio del segmento al más lejano. Es la pieza que Excalidraw pide a
 * `intersectElementWithLineSegment`.
 */
export const pizarraCortesForma = (
  elemento: ExcalidrawElement,
  segmento: LineSegment<GlobalPoint>,
  holgura = 0,
): GlobalPoint[] =>
  pizarraCortesConPoligono(
    pizarraPoligonoForma(elemento, holgura),
    segmento[0],
    segmento[1],
  ).map((p) => pointFrom<GlobalPoint>(p[0], p[1]));

/**
 * El punto del contorno en una dirección de la forma (sin girar: [1, 0] es su
 * derecha, [0, -1] su arriba), apartado `separacion` hacia fuera y girado con
 * ella. Es el «punto medio del lado» de una caja, pero en su borde de verdad:
 * en el triángulo, el de la izquierda cae en su lado inclinado.
 */
export const pizarraBordeEnEje = (
  elemento: ExcalidrawElement,
  dx: number,
  dy: number,
  separacion = 0,
): GlobalPoint => {
  const centro = pizarraCentroForma(elemento);
  const borde =
    pizarraBordeEnRayo(contornoSinGirar(elemento), centro, dx, dy) ?? centro;
  const largo = Math.hypot(dx, dy) || 1;
  return pointRotateRads(
    pointFrom<GlobalPoint>(
      borde[0] + (dx / largo) * separacion,
      borde[1] + (dy / largo) * separacion,
    ),
    centro,
    elemento.angle,
  );
};
