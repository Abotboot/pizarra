/**
 * PIZARRA (Plan 23): el SUBRAYADOR sobre las piezas que pintan su propio texto:
 * las casillas de una TABLA y los textos de un GRÁFICO. (Los textos de verdad
 * van por element/pizarraSubrayado.ts y el nombre de un grupo por
 * pizarraGrupo.ts.) La cuenta de qué letras cubre la raya es la común
 * (element/pizarraTramos.ts); aquí, la raya en la caja de la pieza (girada o no)
 * y el `customData` nuevo con el resaltado puesto, para que la Pizarra lo guarde
 * en UN paso de deshacer (components/formasPerfectas/subrayado.ts).
 */

import {
  pizarraGraficoDe,
  pizarraGraficoTramoDeRaya,
  pizarraResaltadosConTramo,
} from "../element/pizarraGrafico";
import { PIZARRA_LETRA_PIEZAS, pizarraPiezaDe } from "../element/pizarraPiezas";
import {
  pizarraCeldaConResaltado,
  pizarraTablaDe,
  pizarraTablaRebasada,
  pizarraTablaTramoDeRaya,
} from "../element/pizarraTabla";
import { pizarraLetraDeFamilia } from "./pizarraPiezas";

import type { ExcalidrawElement } from "../element/types";

/** La raya (en coordenadas de la escena) en la caja de la pieza sin girar, con (0, 0) arriba a la izquierda. */
const aLocal = (
  elemento: Pick<ExcalidrawElement, "x" | "y" | "width" | "height" | "angle">,
  puntos: readonly (readonly [number, number])[],
) => {
  const cx = elemento.x + elemento.width / 2;
  const cy = elemento.y + elemento.height / 2;
  const coseno = Math.cos(-elemento.angle);
  const seno = Math.sin(-elemento.angle);
  return puntos.map(
    ([x, y]) =>
      [
        coseno * (x - cx) - seno * (y - cy) + elemento.width / 2,
        seno * (x - cx) + coseno * (y - cy) + elemento.height / 2,
      ] as const,
  );
};

/**
 * El `customData` de una tabla o un gráfico con lo que cubre la raya resaltado
 * en `color` (hexadecimal de 6 cifras), o `null` si no es una tabla ni un
 * gráfico, está bloqueado o la raya no cubre ninguna letra.
 *
 * `puntos`: la línea central de la raya, en coordenadas de la escena.
 */
export const getPizarraSubrayadoPieza = (
  elemento: ExcalidrawElement,
  puntos: readonly (readonly [number, number])[],
  color: string,
): Record<string, any> | null => {
  if (elemento.locked || elemento.isDeleted || puntos.length < 2) {
    return null;
  }
  const pieza = pizarraPiezaDe(elemento);
  const local = aLocal(elemento, puntos);

  if (pieza === "tabla") {
    const tabla = pizarraTablaDe(elemento);
    if (!tabla) {
      return null;
    }
    const letra = pizarraLetraDeFamilia(tabla.letra ?? PIZARRA_LETRA_PIEZAS);
    const hechos = pizarraTablaTramoDeRaya(
      tabla,
      elemento.width,
      elemento.height,
      local,
      letra,
    );
    if (!hechos) {
      return null;
    }
    const celdas = tabla.celdas.map((fila) => [...fila]);
    let cambio = false;
    for (const { f, c, desde, hasta } of hechos) {
      const nueva = pizarraCeldaConResaltado(celdas[f][c], desde, hasta, color);
      cambio ||= nueva !== celdas[f][c];
      celdas[f][c] = nueva;
    }
    if (!cambio) {
      return null;
    }
    return {
      ...elemento.customData,
      pizarraTabla: pizarraTablaRebasada({ ...tabla, celdas }),
    };
  }

  if (pieza === "grafico") {
    const grafico = pizarraGraficoDe(elemento);
    if (!grafico) {
      return null;
    }
    const letra = pizarraLetraDeFamilia(grafico.letra ?? PIZARRA_LETRA_PIEZAS);
    const hechos = pizarraGraficoTramoDeRaya(
      grafico,
      elemento.width,
      elemento.height,
      elemento.strokeColor,
      letra,
      local,
    );
    if (!hechos) {
      return null;
    }
    let resaltados = grafico.resaltados;
    for (const { clave, texto, desde, hasta } of hechos) {
      resaltados = pizarraResaltadosConTramo(
        resaltados,
        clave,
        texto,
        desde,
        hasta,
        color,
      );
    }
    return {
      ...elemento.customData,
      pizarraGrafico: {
        ...elemento.customData?.pizarraGrafico,
        resaltados,
      },
    };
  }
  return null;
};
