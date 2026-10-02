// PIZARRA: el «subrayado inteligente» (Plan 5, 2026-09-27; letra a letra desde el
// Plan 23). Cuando el subrayador del estuche pasa por encima de un texto escrito
// con teclado, las LETRAS que tocó se resaltan con el resaltado PROPIO del texto
// (el mismo del botón «Resaltado» del panel): va con las letras, se mueve y se
// recoloca con ellas. La Pizarra lo llama desde fuera (components/formasPerfectas/),
// y aquí solo se calcula el texto con formato resultante.
//
// Aparte de richText.ts a propósito: `bounds.ts` (la posición real del texto)
// importa cosas que a su vez importan richText.ts, y el ciclo no compila bien.

import { arrayToMap, isRTL } from "../utils";
import { getElementAbsoluteCoords } from "./bounds";
import {
  getParagraphText,
  getRichTextFromPlainText,
  getRichTextLineRanges,
  getRichTextPlainText,
  hasRichText,
  layoutRichText,
  normalizeRichText,
} from "./richText";
import type { RichTextLayoutLine } from "./richText";
import { getLineHeightInPx, getLineWidth } from "./textMeasurements";
import {
  pizarraLetrasDe,
  pizarraSinEspaciosEnLasPuntas,
  pizarraTramoDeRaya,
  type PizarraCelda,
  type PizarraLineaTramos,
  type PizarraZona,
} from "./pizarraTramos";
import type {
  ElementsMap,
  ExcalidrawElement,
  ExcalidrawTextElement,
  RichText,
  RichTextRun,
} from "./types";

// Plan 23 (2026-10-02): la cuenta de QUÉ LETRAS cubre la raya es común a todo lo
// que tiene texto y vive en pizarraTramos.ts (PURA, `npm run probar:subrayado`):
// letra a letra (una letra entra si la raya cubre su mitad o más), los signos
// cuentan y la raya puede pasarse un poco. Aquí, solo lo de un texto: sus
// líneas, sus letras medidas y el resaltado de cada trozo.

/**
 * Las letras de una línea con su sitio (donde se dibujan): su tramo en el texto
 * plano del documento (`base` = dónde empieza la línea) y hasta dónde llegan.
 */
const celdasDeLinea = (linea: RichTextLayoutLine, base: number): PizarraCelda[] => {
  const celdas: PizarraCelda[] = [];
  let desplazamiento = base;
  for (const segmento of linea.segments) {
    for (const [a, b] of pizarraLetrasDe(segmento.text)) {
      celdas.push({
        desde: desplazamiento + a,
        hasta: desplazamiento + b,
        x0: segmento.x + getLineWidth(segmento.text.slice(0, a), segmento.font),
        x1: segmento.x + getLineWidth(segmento.text.slice(0, b), segmento.font),
      });
    }
    desplazamiento += segmento.text.length;
  }
  return celdas;
};

/**
 * El texto con las LETRAS que toca la raya resaltadas en `color` (hexadecimal de
 * 6 cifras), o `null` si no toca letras, si menos del 70 % de la raya cae sobre
 * el texto (o su forma), si es de derecha a izquierda o si el formato no cuadra
 * con el texto (el resaltado no se vería: no se toca nada).
 *
 * `puntos`: la línea central de la raya, en coordenadas de la escena.
 * `elementos`: la escena (para la posición real de los textos de las flechas y la
 * forma que contiene el texto: dentro de ella, la raya puede pasarse).
 */
export const getPizarraSubrayadoTexto = (
  texto: ExcalidrawTextElement,
  puntos: readonly (readonly [number, number])[],
  elementos: readonly ExcalidrawElement[],
  color: string,
): RichText | null => {
  if (!puntos.length || isRTL(texto.text)) {
    return null;
  }
  const formato = hasRichText(texto)
    ? texto.richText
    : getRichTextFromPlainText(texto.originalText);
  if (getRichTextPlainText(formato) !== texto.originalText) {
    return null; // tabuladores, \r o letras sin normalizar: no cuadraría
  }
  const lineas = layoutRichText({ ...texto, richText: formato });
  const rangos = getRichTextLineRanges(formato, texto.text);
  if (!lineas || !rangos || lineas.length !== rangos.length) {
    return null;
  }

  // la raya, en coordenadas de la caja del texto sin girar
  const mapa = arrayToMap(elementos) as ElementsMap;
  const [, , , , cx, cy] = getElementAbsoluteCoords(texto, mapa);
  const coseno = Math.cos(-texto.angle);
  const seno = Math.sin(-texto.angle);
  const aLocal = ([x, y]: readonly [number, number]): [number, number] => [
    coseno * (x - cx) - seno * (y - cy) + texto.width / 2,
    seno * (x - cx) + coseno * (y - cy) + texto.height / 2,
  ];

  // la forma que contiene el texto: dentro de ella la raya cuenta aunque se pase del texto
  let zona: PizarraZona | null = null;
  const contenedor = texto.containerId ? mapa.get(texto.containerId) : undefined;
  if (contenedor && contenedor.type !== "arrow") {
    const [, , , , ccx, ccy] = getElementAbsoluteCoords(contenedor, mapa);
    const [lx, ly] = aLocal([ccx, ccy]);
    zona = { x: lx - contenedor.width / 2, y: ly - contenedor.height / 2, ancho: contenedor.width, alto: contenedor.height };
  }

  const inicioParrafo: number[] = [];
  let acumulado = 0;
  for (const parrafo of formato.paragraphs) {
    inicioParrafo.push(acumulado);
    acumulado += getParagraphText(parrafo).length + 1;
  }

  // PIZARRA (Plan 13): cada línea con su alto (palabras de otro tamaño)
  const lineasDeRaya: PizarraLineaTramos[] = lineas.map((l, i) => ({
    top: l.top,
    alto: l.height,
    x: l.x,
    ancho: l.width,
    celdas: () => celdasDeLinea(l, inicioParrafo[rangos[i].paragraph] + rangos[i].start),
  }));
  const tramo = pizarraTramoDeRaya(lineasDeRaya, puntos.map(aLocal), zona);
  if (!tramo) {
    return null;
  }
  // sin espacios en las puntas; los signos («%», «)», «.») se quedan
  const sinBlancos = pizarraSinEspaciosEnLasPuntas(texto.originalText, tramo.desde, tramo.hasta);
  if (!sinBlancos) {
    return null;
  }
  const { desde, hasta } = sinBlancos;

  const resaltado: RichText = {
    paragraphs: formato.paragraphs.map((parrafo, p) => {
      const inicio = inicioParrafo[p];
      const a = Math.max(desde, inicio) - inicio;
      const b = Math.min(hasta, inicio + getParagraphText(parrafo).length) - inicio;
      if (a >= b) {
        return parrafo;
      }
      const runs: RichTextRun[] = [];
      let offset = 0;
      for (const run of parrafo.runs) {
        const runInicio = offset;
        const runFin = offset + run.text.length;
        offset = runFin;
        const cortes = [
          runInicio,
          Math.min(runFin, Math.max(runInicio, a)),
          Math.min(runFin, Math.max(runInicio, b)),
          runFin,
        ];
        for (let k = 0; k < 3; k++) {
          if (cortes[k] >= cortes[k + 1]) {
            continue;
          }
          const trozo = run.text.slice(cortes[k] - runInicio, cortes[k + 1] - runInicio);
          runs.push(k === 1 ? { ...run, text: trozo, highlight: color } : { ...run, text: trozo });
        }
      }
      return { ...parrafo, runs };
    }),
  };

  const limpio = normalizeRichText(resaltado);
  return limpio && getRichTextPlainText(limpio) === texto.originalText
    ? limpio
    : null;
};
