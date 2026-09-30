// PIZARRA (Plan 7): unir dos formas con una flecha en codo, como el «+» de
// Miro y de Canva. Es lo que hace `createBindingArrow` (flowchart.ts) con la
// forma nueva del «+», pero entre DOS formas cualesquiera y por los lados que se
// elijan: el del «+» en la de origen y el más cercano al soltar en la otra.
import {
  lineSegment,
  pointDistance,
  pointFrom,
  pointFromVector,
  pointRotateRads,
  vectorFromPoint,
  vectorNormalize,
  vectorScale,
} from "@excalidraw/math";
import type { GlobalPoint, LocalPoint, Radians } from "@excalidraw/math";

import { toBrandedType } from "../utils";

import {
  bindLinearElement,
  FIXED_BINDING_DISTANCE,
  normalizeFixedPoint,
} from "./binding";
import { intersectElementWithLineSegment } from "./collision";
import { updateElbowArrowPoints } from "./elbowArrow";
import { LinearElementEditor } from "./linearElementEditor";
import { mutateElement } from "./mutateElement";
import { newArrowElement } from "./newElement";
// PIZARRA: sin borde (una forma «Sin borde»), la flecha sale negra
import { PIZARRA_TINTA_OSCURA } from "./pizarraAjuste";
import {
  pizarraConContorno,
  pizarraBordeEnEje,
  pizarraComoCaja,
} from "./pizarraFormaCerradaGeometria";
import { isElbowArrow } from "./typeChecks";

import type { AppState } from "../types";
import type {
  ElementsMap,
  ExcalidrawBindableElement,
  ExcalidrawElbowArrowElement,
  ExcalidrawElement,
  FixedSegment,
  NonDeletedSceneElementsMap,
  Ordered,
} from "./types";

export type PizarraLado = "up" | "right" | "down" | "left";

const RUMBO: Record<PizarraLado, readonly [number, number]> = {
  up: [0, -1],
  right: [1, 0],
  down: [0, 1],
  left: [-1, 0],
};

/** Lo que separa la punta de la flecha del borde (como `createBindingArrow`). */
export const PIZARRA_SEPARACION_FLECHA = 6;

/**
 * El punto medio de un lado (el de la caja, girado con el elemento), apartado
 * `separacion` hacia fuera. En el rectángulo, el óvalo y el rombo cae en su
 * borde; en las formas de dibujo, en su CONTORNO (el lado inclinado del
 * triángulo).
 */
export const pizarraPuntoDeLado = (
  elemento: ExcalidrawElement,
  lado: PizarraLado,
  separacion = 0,
): GlobalPoint => {
  const [dx, dy] = RUMBO[lado];
  if (pizarraConContorno(elemento)) {
    return pizarraBordeEnEje(elemento, dx, dy, separacion);
  }
  const cx = elemento.x + elemento.width / 2;
  const cy = elemento.y + elemento.height / 2;
  return pointRotateRads(
    pointFrom<GlobalPoint>(
      cx + dx * (elemento.width / 2 + separacion),
      cy + dy * (elemento.height / 2 + separacion),
    ),
    pointFrom<GlobalPoint>(cx, cy),
    elemento.angle,
  );
};

/**
 * Una flecha en codo de `origen` (por `ladoOrigen`) a `destino` (por
 * `ladoDestino`), enganchada a las dos. ⚠️ Cambia `boundElements` de las dos
 * formas que recibe: hay que pasarle COPIAS y meter esas copias en la escena
 * (con la flecha) en el mismo paso de deshacer. `mapa` tiene que llevar ya las
 * copias (lo necesita el cálculo del codo, que no mira la escena).
 */
export const pizarraFlechaEntre = (
  origen: ExcalidrawBindableElement,
  ladoOrigen: PizarraLado,
  destino: ExcalidrawBindableElement,
  ladoDestino: PizarraLado,
  mapa: ElementsMap,
  appState: AppState,
  // PIZARRA (Plan 17): por dónde va su tramo largo (y si sale por arriba o
  // abajo; x si sale por un lado), para RODEAR lo que hay en medio: la flecha
  // de vuelta de un ciclo del MCP. Es lo mismo que arrastrar ese tramo a mano
  // (un tramo fijo: al mover las formas, se queda y la flecha las sigue)
  carril?: number,
) => {
  const a = pizarraPuntoDeLado(origen, ladoOrigen, PIZARRA_SEPARACION_FLECHA);
  const b = pizarraPuntoDeLado(destino, ladoDestino, PIZARRA_SEPARACION_FLECHA);

  const flecha = newArrowElement({
    type: "arrow",
    x: a[0],
    y: a[1],
    startArrowhead: null,
    endArrowhead: appState.currentItemEndArrowhead,
    // sin borde (una forma «Sin borde») saldría invisible: negra
    strokeColor:
      origen.strokeColor === "transparent"
        ? PIZARRA_TINTA_OSCURA
        : origen.strokeColor,
    strokeStyle: origen.strokeStyle,
    strokeWidth: origen.strokeWidth,
    opacity: origen.opacity,
    roughness: origen.roughness,
    points: [pointFrom(0, 0), pointFrom(b[0] - a[0], b[1] - a[1])],
    elbowed: true,
  });

  const conTodo = toBrandedType<NonDeletedSceneElementsMap>(
    new Map([
      ...mapa.entries(),
      [origen.id, origen],
      [destino.id, destino],
      [flecha.id, flecha],
    ] as [string, Ordered<ExcalidrawElement>][]),
  );

  bindLinearElement(flecha, origen, "start", conTodo);
  bindLinearElement(flecha, destino, "end", conTodo);

  LinearElementEditor.movePoints(flecha, [
    {
      index: 1,
      point: flecha.points[1],
    },
  ]);

  const update = updateElbowArrowPoints(flecha, conTodo, {
    points: flecha.points,
  });
  const trazada = { ...flecha, ...update } as ExcalidrawElbowArrowElement;
  if (carril === undefined) {
    return trazada;
  }
  // el tramo más largo en la dirección de la fila (en horizontal si sale por
  // arriba o por abajo), llevado al carril
  const horizontal = ladoOrigen === "up" || ladoOrigen === "down";
  const puntos = trazada.points;
  let indice = -1;
  let largo = 0;
  for (let i = 1; i < puntos.length; i++) {
    const [x0, y0] = puntos[i - 1];
    const [x1, y1] = puntos[i];
    const esDeLaFila = horizontal ? y0 === y1 : x0 === x1;
    const l = Math.abs(horizontal ? x1 - x0 : y1 - y0);
    if (esDeLaFila && l > largo) {
      indice = i;
      largo = l;
    }
  }
  if (indice < 0) {
    return trazada;
  }
  const local = carril - (horizontal ? trazada.y : trazada.x);
  const [x0, y0] = puntos[indice - 1];
  const [x1, y1] = puntos[indice];
  const tramo: FixedSegment = {
    index: indice,
    start: horizontal
      ? pointFrom<LocalPoint>(x0, local)
      : pointFrom<LocalPoint>(local, y0),
    end: horizontal
      ? pointFrom<LocalPoint>(x1, local)
      : pointFrom<LocalPoint>(local, y1),
  };
  const movida = updateElbowArrowPoints(trazada, conTodo, {
    fixedSegments: [tramo],
  });
  return { ...trazada, ...movida };
};

/**
 * Tras cambiar una forma por otra en su sitio («Cambiar forma»), las flechas en
 * CODO enganchadas a ella se recolocan en su borde NUEVO. Las flechas normales
 * ya lo hacen solas (se vuelven a cortar con el borde); las de codo guardan un
 * punto fijo relativo a la CAJA, que con otro contorno puede quedar flotando
 * (de la estrella al triángulo, la punta se quedaba en el aire). Cada punta se
 * lleva por la recta que va del centro a donde estaba hasta el borde nuevo,
 * más la separación de siempre. Hay que llamarla con la forma nueva YA en la
 * escena: la flecha se vuelve a trazar mirándola.
 */
export const pizarraRecolocarFlechasEnCodo = (
  elemento: ExcalidrawBindableElement,
  mapa: ElementsMap,
) => {
  const caja = pizarraComoCaja(elemento);
  if (!caja.width || !caja.height) {
    return;
  }
  const centro = pointFrom<GlobalPoint>(
    caja.x + caja.width / 2,
    caja.y + caja.height / 2,
  );
  const lejos = Math.hypot(caja.width, caja.height) * 2 + 10;
  for (const { id } of elemento.boundElements ?? []) {
    const flecha = mapa.get(id);
    if (!flecha || flecha.isDeleted || !isElbowArrow(flecha)) {
      continue;
    }
    for (const prop of ["startBinding", "endBinding"] as const) {
      const binding = flecha[prop];
      if (!binding || binding.elementId !== elemento.id) {
        continue;
      }
      const local =
        flecha.points[prop === "startBinding" ? 0 : flecha.points.length - 1];
      const punta = pointFrom<GlobalPoint>(
        flecha.x + local[0],
        flecha.y + local[1],
      );
      if (pointDistance(punta, centro) < 1e-6) {
        continue;
      }
      const rumbo = vectorNormalize(vectorFromPoint(punta, centro));
      const cortes = intersectElementWithLineSegment(
        elemento,
        lineSegment(centro, pointFromVector(vectorScale(rumbo, lejos), centro)),
      );
      if (!cortes.length) {
        continue;
      }
      // el más exterior (una forma cóncava puede cortarse más de una vez)
      const borde = cortes.reduce((a, b) =>
        pointDistance(b, centro) > pointDistance(a, centro) ? b : a,
      );
      const fuera = pointFromVector(
        vectorScale(rumbo, FIXED_BINDING_DISTANCE),
        borde,
      );
      const recto = pointRotateRads(fuera, centro, -elemento.angle as Radians);
      mutateElement(flecha, {
        [prop]: {
          ...binding,
          fixedPoint: normalizeFixedPoint([
            (recto[0] - caja.x) / caja.width,
            (recto[1] - caja.y) / caja.height,
          ]),
        },
      });
    }
  }
};
