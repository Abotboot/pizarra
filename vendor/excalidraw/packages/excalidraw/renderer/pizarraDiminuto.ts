import { ELEMENT_READY_TO_ERASE_OPACITY } from "../constants";
import { getPizarraTipoLapiz } from "../element/pizarraLapiz";
import { getCornerRadius, isPathALoop } from "../shapes";
import { isTransparent } from "../utils";

import type { NonDeletedExcalidrawElement } from "../element/types";
import type { StaticCanvasRenderConfig } from "../scene/types";
import type { StaticCanvasAppState } from "../types";
import {
  pizarraSiluetaDe,
  pizarraSiluetaPoligono,
  pizarraVolteoDe,
} from "../element/pizarraSilueta";
import { esPizarraPieza, pizarraPiezaDe } from "../element/pizarraPiezas";

/**
 * PIZARRA (2026-09-28): lo DIMINUTO se pinta en SENCILLO.
 *
 * Con el zoom que baja al 1 % (como Canva y AI Studio) una pizarra grande se
 * ve entera: miles de cosas a la vez, cada una de unos pocos píxeles. Excalidraw
 * las pinta una a una desde su dibujo guardado (unos 11 µs cada una, medido):
 * con 2.000 a la vista, 25-40 ms en CADA paso de la rueda o del arrastre, y
 * tirones. Pero a ese tamaño no se distingue nada del dibujo: el borde es más
 * fino que un píxel, el trazo a mano no tiembla y la letra es una mancha. Así
 * que lo que en pantalla no pasa de `PIZARRA_DIMINUTO_PX` se pinta con su
 * silueta y sus colores (rectángulo, elipse, rombo, la línea por sus puntos, el
 * texto como una mancha de su color), que a esa escala se ve igual y cuesta
 * muy poco. Solo en pantalla: al exportar y en la miniatura, todo entero.
 *
 * «Se ve igual» está MEDIDO: 2.150 cosas pintadas así frente a la exportación
 * de verdad, al 1, 2, 3 y 4 %, en celdas de 600 × 600 de pizarra: como mucho 3
 * niveles de 255 de diferencia de media. Para eso, el borde fino se pinta
 * como lo pinta Excalidraw (a mano alzada repasa cada línea: × 1,5), el trazo
 * a mano más fino (× 0,75: sus puntas se afilan) y la letra como una mancha
 * al 25 % (y nada si mide menos de 0,3 px: el navegador ya no la pinta).
 *
 * Fuera quedan los grupos (marcos y carpetas), las imágenes y las fichas, y lo
 * de dentro de las páginas web: se pintan siempre enteros.
 */
export const PIZARRA_DIMINUTO_PX = 8;
/** Letra (en pantalla) por debajo de la cual un texto ya no se lee. */
const PIZARRA_LETRA_ILEGIBLE_PX = 3;
/** Puntos de una línea o un trazo que bastan a ese tamaño. */
const PIZARRA_DIMINUTO_PUNTOS = 16;
/** Cuánto del hueco tapa cada relleno (las rayas dejan ver el fondo). */
const COBERTURA_RELLENO: Record<string, number> = {
  solid: 1,
  "cross-hatch": 0.75,
  hachure: 0.5,
  zigzag: 0.5,
};
/** Cuánto de su caja tapa un texto (la letra no la llena). */
const COBERTURA_TEXTO = 0.25;
/** Letra (en pantalla) que el navegador ya no pinta. */
const PIZARRA_LETRA_INVISIBLE_PX = 0.3;
/** Un borde más fino que un píxel se ve como × 1,5 (medido; ver arriba). */
const GANANCIA_BORDE = 1.5;
/** El trazo a mano se ve más fino que `strokeWidth × 4,25` (medido). */
const ANCHO_TRAZO_A_MANO = 4.25 * 0.75;

/** El grosor de un borde: si en pantalla no llega a 1 px, como se ve. */
const grosorBorde = (grosor: number, zoom: number) =>
  grosor * zoom < 1 ? Math.min(grosor * GANANCIA_BORDE, 1 / zoom) : grosor;

/**
 * PIZARRA (2026-09-28): rehacer los dibujos guardados POR TURNOS.
 *
 * Excalidraw guarda el dibujo de cada cosa al zoom de ese momento y, al parar
 * la rueda, los rehace TODOS al zoom nuevo de una vez: con 2.000 a la vista,
 * medio segundo de página congelada (medido: 540 ms al 10 %, 680 al 15 %). Con
 * el zoom hasta el 1 % eso pasa mucho más. Ahora se rehacen dibujos hasta
 * gastar `PIZARRA_TURNO_MS` REHACIENDO en cada pintado (solo cuenta ese
 * tiempo: así siempre avanza, por llena que esté la pantalla); lo demás se ve
 * como estaba (o con su silueta, si es la primera vez) y se vuelve a pintar en
 * el siguiente fotograma, hasta terminar. Al acabar, todo queda rehecho a su
 * zoom, tan nítido como antes (reaprovechar el dibujo de un zoom mayor al
 * alejarse ahorraba más, pero el texto quedaba un poco borroso: descartado).
 * Nunca se aplaza lo elegido (se está tocando) ni nada fuera del pintado de la
 * pizarra (lo que se está dibujando, exportar, la miniatura).
 */
export const PIZARRA_TURNO_MS = 12;
let pintando = false;
let gastado = 0;
let pendiente = false;
let aplazado: NonDeletedExcalidrawElement | null = null;

export const pizarraEmpezarPintado = () => {
  pintando = true;
  pendiente = false;
  gastado = 0;
};

/** Lo que ha tardado en rehacer un dibujo. */
export const pizarraGastado = (ms: number) => {
  gastado += ms;
};

/** true si algo se quedó para el siguiente fotograma. */
export const pizarraAcabarPintado = () => {
  pintando = false;
  aplazado = null;
  return pendiente;
};

const PIZARRA_CON_SILUETA = new Set([
  "rectangle",
  "ellipse",
  "diamond",
  "line",
  "arrow",
  "freedraw",
  "text",
]);

/** ¿Se deja este dibujo para el siguiente fotograma? (y lo apunta) */
export const pizarraAplazar = (
  element: NonDeletedExcalidrawElement,
  appState: StaticCanvasAppState,
) => {
  if (
    !pintando ||
    gastado < PIZARRA_TURNO_MS ||
    appState.selectedElementIds[element.id] ||
    !PIZARRA_CON_SILUETA.has(element.type) ||
    // PIZARRA (Plan 13): las piezas no se aplazan (su silueta sería un
    // rectángulo que parpadea); son pocas
    esPizarraPieza(element)
  ) {
    return false;
  }
  pendiente = true;
  aplazado = element;
  return true;
};

/** ¿Se aplazó justo este (y no tiene dibujo que enseñar)? */
export const pizarraFueAplazado = (element: NonDeletedExcalidrawElement) =>
  aplazado === element;

/**
 * true si lo ha pintado (y el pintado normal ya no hace falta). Con `forzar`,
 * aunque no sea diminuto: la silueta mientras llega su dibujo.
 */
export const pizarraPintarDiminuto = (
  element: NonDeletedExcalidrawElement,
  context: CanvasRenderingContext2D,
  appState: StaticCanvasAppState,
  renderConfig: StaticCanvasRenderConfig,
  forzar = false,
): boolean => {
  const { type } = element;
  if (
    type !== "rectangle" &&
    type !== "ellipse" &&
    type !== "diamond" &&
    type !== "line" &&
    type !== "arrow" &&
    type !== "freedraw" &&
    type !== "text"
  ) {
    return false;
  }
  const zoom = appState.zoom.value;
  const lado = Math.max(Math.abs(element.width), Math.abs(element.height));
  if (
    !forzar &&
    (lado * zoom > PIZARRA_DIMINUTO_PX ||
      // un texto, solo si su letra ya no se lee (un «Sí» grande sí se lee)
      (type === "text" && element.fontSize * zoom > PIZARRA_LETRA_ILEGIBLE_PX))
  ) {
    return false;
  }
  let alfa = element.opacity / 100;
  if (renderConfig.elementsPendingErasure.has(element.id)) {
    alfa *= ELEMENT_READY_TO_ERASE_OPACITY / 100;
  }
  if (alfa <= 0) {
    return true;
  }

  const x = element.x + appState.scrollX;
  const y = element.y + appState.scrollY;
  const { width: w, height: h } = element;
  context.save();
  context.beginPath();

  if (type === "line" || type === "arrow" || type === "freedraw") {
    const puntos = element.points;
    const paso = Math.max(
      1,
      Math.ceil(puntos.length / PIZARRA_DIMINUTO_PUNTOS),
    );
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    const usados: (readonly [number, number])[] = [];
    for (let i = 0; i < puntos.length; i += paso) {
      usados.push(puntos[i]);
    }
    if (usados[usados.length - 1] !== puntos[puntos.length - 1]) {
      usados.push(puntos[puntos.length - 1]);
    }
    for (const [px, py] of usados) {
      minX = Math.min(minX, px);
      minY = Math.min(minY, py);
      maxX = Math.max(maxX, px);
      maxY = Math.max(maxY, py);
    }
    if (element.angle) {
      const cx = x + (minX + maxX) / 2;
      const cy = y + (minY + maxY) / 2;
      context.translate(cx, cy);
      context.rotate(element.angle);
      context.translate(-cx, -cy);
    }
    usados.forEach(([px, py], i) =>
      i ? context.lineTo(x + px, y + py) : context.moveTo(x + px, y + py),
    );
    if (
      type === "line" &&
      !isTransparent(element.backgroundColor) &&
      isPathALoop(element.points)
    ) {
      context.closePath();
      context.fillStyle = element.backgroundColor;
      context.globalAlpha = alfa * (COBERTURA_RELLENO[element.fillStyle] ?? 1);
      context.fill();
    }
    if (!isTransparent(element.strokeColor)) {
      const lapiz = type === "freedraw" ? getPizarraTipoLapiz(element) : null;
      if (lapiz === "subrayador") {
        context.globalCompositeOperation = "multiply";
      }
      context.globalAlpha = alfa;
      context.strokeStyle = element.strokeColor;
      context.lineWidth =
        type === "freedraw"
          ? element.strokeWidth * ANCHO_TRAZO_A_MANO
          : grosorBorde(element.strokeWidth, zoom);
      context.lineCap = lapiz === "subrayador" ? "butt" : "round";
      context.lineJoin = "round";
      context.stroke();
    }
    context.restore();
    return true;
  }

  if (element.angle) {
    context.translate(x + w / 2, y + h / 2);
    context.rotate(element.angle);
    context.translate(-(x + w / 2), -(y + h / 2));
  }

  if (type === "text") {
    if (element.fontSize * zoom >= PIZARRA_LETRA_INVISIBLE_PX) {
      context.globalAlpha = alfa * COBERTURA_TEXTO;
      context.fillStyle = element.strokeColor;
      context.fillRect(x, y, w, h);
    }
    context.restore();
    return true;
  }

  // PIZARRA (Plan 13): una pieza diminuta: un icono, un borrón de su color;
  // un gráfico o una tabla, un recuadro gris claro
  const pieza = type === "rectangle" ? pizarraPiezaDe(element) : null;
  if (pieza) {
    context.globalAlpha = alfa * (pieza === "icono" ? 0.6 : 1);
    context.fillStyle = pieza === "icono" ? element.strokeColor : "#e9ecef";
    context.fillRect(x, y, w, h);
    context.restore();
    return true;
  }
  // PIZARRA (Plan 13): una forma de silueta, con su silueta (si no, al
  // aplazarse su dibujo se vería un momento como un rectángulo)
  const silueta = type === "rectangle" ? pizarraSiluetaDe(element) : null;
  if (silueta) {
    pizarraSiluetaPoligono(
      silueta,
      w,
      h,
      pizarraVolteoDe(element),
      4,
    ).forEach(([px, py], i) =>
      i ? context.lineTo(x + px, y + py) : context.moveTo(x + px, y + py),
    );
    context.closePath();
  } else if (type === "rectangle") {
    const radio = element.roundness
      ? getCornerRadius(Math.min(w, h), element)
      : 0;
    if (radio && context.roundRect) {
      context.roundRect(x, y, w, h, radio);
    } else {
      context.rect(x, y, w, h);
    }
  } else if (type === "ellipse") {
    context.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
  } else {
    context.moveTo(x + w / 2, y);
    context.lineTo(x + w, y + h / 2);
    context.lineTo(x + w / 2, y + h);
    context.lineTo(x, y + h / 2);
    context.closePath();
  }
  if (!isTransparent(element.backgroundColor)) {
    context.globalAlpha = alfa * (COBERTURA_RELLENO[element.fillStyle] ?? 1);
    context.fillStyle = element.backgroundColor;
    context.fill();
  }
  if (!isTransparent(element.strokeColor)) {
    context.globalAlpha = alfa;
    context.strokeStyle = element.strokeColor;
    context.lineWidth = grosorBorde(element.strokeWidth, zoom);
    context.stroke();
  }
  context.restore();
  return true;
};
