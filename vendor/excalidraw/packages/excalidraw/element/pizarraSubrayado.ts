// PIZARRA: el «subrayado inteligente» (Plan 5, 2026-09-27). Cuando el
// subrayador del estuche pasa por encima de un texto escrito con teclado, las
// palabras que tocó se resaltan con el resaltado PROPIO del texto (el mismo del
// botón «Resaltado» del panel): va con las palabras, se mueve y se recoloca con
// ellas. La Pizarra lo llama desde fuera (components/formasPerfectas/), y aquí
// solo se calcula el texto con formato resultante.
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
import { getLineHeightInPx, getLineWidth } from "./textMeasurements";
import type {
  ElementsMap,
  ExcalidrawElement,
  ExcalidrawTextElement,
  FontString,
  RichText,
  RichTextRun,
} from "./types";

/** Qué parte de la raya tiene que caer sobre el texto para contar. */
const MIN_SOBRE_TEXTO = 0.7;

const RE_LETRA = /[\p{L}\p{N}\p{M}]/u;
const esLetra = (texto: string, i: number) =>
  i >= 0 && i < texto.length && RE_LETRA.test(texto[i]);

/** El carácter (índice) de `texto` que cae en la posición `x` de su línea. */
const caracterEn = (texto: string, font: FontString, x: number) => {
  let inicio = 0;
  for (const letra of Array.from(texto)) {
    const fin = inicio + letra.length;
    if (x < getLineWidth(texto.slice(0, fin), font)) {
      return inicio;
    }
    inicio = fin;
  }
  return Math.max(0, texto.length - 1);
};

/**
 * El texto con las palabras que toca la raya resaltadas en `color` (hexadecimal
 * de 6 cifras), o `null` si no toca palabras, si menos del 70 % de la raya cae
 * sobre el texto, si es de derecha a izquierda o si el formato no cuadra con el
 * texto (el resaltado no se vería: no se toca nada).
 *
 * `puntos`: la línea central de la raya, en coordenadas de la escena.
 * `elementos`: la escena (para la posición real de los textos de las flechas).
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
  const alto = getLineHeightInPx(texto.fontSize, texto.lineHeight);
  const aLocal = ([x, y]: readonly [number, number]) => [
    coseno * (x - cx) - seno * (y - cy) + texto.width / 2,
    seno * (x - cx) + coseno * (y - cy) + texto.height / 2,
  ];

  // con puntos cada cuarto de línea, para no saltarse palabras cortas
  const paso = Math.max(2, alto / 4);
  const densos: (readonly [number, number])[] = [puntos[0]];
  for (let i = 1; i < puntos.length; i++) {
    const [ax, ay] = puntos[i - 1];
    const [bx, by] = puntos[i];
    const tramos = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / paso));
    for (let k = 1; k <= tramos; k++) {
      densos.push([ax + ((bx - ax) * k) / tramos, ay + ((by - ay) * k) / tramos]);
    }
  }

  const inicioParrafo: number[] = [];
  let acumulado = 0;
  for (const parrafo of formato.paragraphs) {
    inicioParrafo.push(acumulado);
    acumulado += getParagraphText(parrafo).length + 1;
  }

  let sobreTexto = 0;
  let desde = Infinity;
  let hasta = -Infinity;
  for (const punto of densos) {
    const [x, y] = aLocal(punto);
    // PIZARRA (Plan 13): cada línea con su alto (palabras de otro tamaño)
    const indice = lineas.findIndex((l) => y >= l.top && y < l.top + l.height);
    const linea = lineas[indice];
    const rango = rangos[indice];
    if (!linea || !rango || linea.width <= 0) {
      continue;
    }
    if (x < linea.x || x > linea.x + linea.width) {
      continue;
    }
    sobreTexto++;
    let desplazamiento = rango.start;
    let caracter = rango.end - 1;
    for (const segmento of linea.segments) {
      if (x <= segmento.x + segmento.width) {
        caracter =
          desplazamiento +
          caracterEn(segmento.text, segmento.font, x - segmento.x);
        break;
      }
      desplazamiento += segmento.text.length;
    }
    const plano = inicioParrafo[rango.paragraph] + caracter;
    desde = Math.min(desde, plano);
    hasta = Math.max(hasta, plano + 1);
  }
  if (sobreTexto / densos.length < MIN_SOBRE_TEXTO || desde >= hasta) {
    return null;
  }

  // a palabras enteras, sin espacios ni signos en los bordes
  const plano = texto.originalText;
  while (desde < hasta && !esLetra(plano, desde)) {
    desde++;
  }
  while (hasta > desde && !esLetra(plano, hasta - 1)) {
    hasta--;
  }
  if (desde >= hasta) {
    return null;
  }
  while (esLetra(plano, desde - 1)) {
    desde--;
  }
  while (esLetra(plano, hasta)) {
    hasta++;
  }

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
