import { pointFrom, type GlobalPoint, type LocalPoint } from "@excalidraw/math";
import { THEME } from "../constants";
import type {
  PizarraMedidaSnapLine,
  PointSnapLine,
  PointerSnapLine,
} from "../snapping";
import type { InteractiveCanvasAppState } from "../types";
import { getPizarraGiro, pizarraGradosGiro } from "../element/pizarraGiro";

// PIZARRA (2026-09-28): las guías como las de Miro (captura de Alejandro): azul
// `#3859ff` (medido en su captura) en los dos temas (en oscuro el lienzo se
// invierte y gira el tono: sigue saliendo azul), rayas DISCONTINUAS de 4 y 4 que
// se pasan 16 px de cada punta, sin las crucecitas, y los huecos iguales como
// un segmento con una patilla en cada punta (sin la doble raya del medio).
// Medidas en píxeles de PANTALLA (se dividen por el zoom).
const SNAP_COLOR_LIGHT = "#3859ff";
const SNAP_COLOR_DARK = "#3859ff";
const SNAP_WIDTH = 1;
const SNAP_CROSS_SIZE = 2;
const PIZARRA_GUIA_RAYA = 4;
const PIZARRA_GUIA_SOBRA = 16;
const PIZARRA_HUECO_PATILLA = 9;
/** A zoom 100 % en una pantalla normal, las rayas de 1 px se corren medio píxel. */
const pizarraNitida = (appState: InteractiveCanvasAppState) =>
  appState.zoom.value === 1 && window.devicePixelRatio === 1;

export const renderSnaps = (
  context: CanvasRenderingContext2D,
  appState: InteractiveCanvasAppState,
) => {
  if (!appState.snapLines.length) {
    return;
  }

  // in dark mode, we need to adjust the color to account for color inversion.
  // Don't change if zen mode, because we draw only crosses, we want the
  // colors to be more visible
  const snapColor =
    appState.theme === THEME.LIGHT || appState.zenModeEnabled
      ? SNAP_COLOR_LIGHT
      : SNAP_COLOR_DARK;
  // in zen mode make the cross more visible since we don't draw the lines
  const snapWidth =
    (appState.zenModeEnabled ? SNAP_WIDTH * 1.5 : SNAP_WIDTH) /
    appState.zoom.value;

  context.save();
  context.translate(appState.scrollX, appState.scrollY);

  for (const snapLine of appState.snapLines) {
    if (snapLine.type === "pointer") {
      context.lineWidth = snapWidth;
      context.strokeStyle = snapColor;

      drawPointerSnapLine(snapLine, context, appState);
    } else if (snapLine.type === "gap") {
      context.lineWidth = snapWidth;
      context.strokeStyle = snapColor;

      drawGapLine(
        snapLine.points[0],
        snapLine.points[1],
        snapLine.direction,
        appState,
        context,
      );
    } else if (snapLine.type === "points") {
      context.lineWidth = snapWidth;
      context.strokeStyle = snapColor;
      drawPointsSnapLine(snapLine, context, appState);
    }
  }

  context.restore();

  // PIZARRA (2026-11-10, punto 10): las MEDIDAS, encima de todo y en píxeles de
  // pantalla (su número siempre del mismo tamaño)
  if (!appState.zenModeEnabled) {
    for (const snapLine of appState.snapLines) {
      if (snapLine.type === "pizarraMedida") {
        pizarraPintarMedida(context, appState, snapLine);
      }
    }
  }
};

// PIZARRA (2026-11-10, maqueta del punto 10): una medida es una raya continua con
// una patilla en cada punta y, en medio, su número en una pastilla: roja la
// distancia (A), rosa los dos huecos iguales (B) y azul el tamaño igual (C, «= 140»)
const PIZARRA_MEDIDA_COLOR: Record<PizarraMedidaSnapLine["tono"], string> = {
  distancia: "#e03131",
  cruce: "#d6336c",
  tamano: "#3859ff",
};
const PIZARRA_MEDIDA_PATILLA = 8;
const PIZARRA_MEDIDA_ALTO = 18;
const PIZARRA_MEDIDA_LADO = 6;

const pizarraPintarMedida = (
  context: CanvasRenderingContext2D,
  appState: InteractiveCanvasAppState,
  linea: PizarraMedidaSnapLine,
) => {
  const zoom = appState.zoom.value;
  const color = PIZARRA_MEDIDA_COLOR[linea.tono];
  const [a, b] = linea.points.map(
    (p) => [(p[0] + appState.scrollX) * zoom, (p[1] + appState.scrollY) * zoom] as const,
  );
  const largo = Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (largo < 2) {
    return;
  }
  context.save();
  context.scale(1 / zoom, 1 / zoom);
  context.lineWidth = 1;
  context.strokeStyle = color;
  context.setLineDash([]);
  const nitida = window.devicePixelRatio === 1 ? 0.5 : 0;
  context.translate(nitida, nitida);
  const media = PIZARRA_MEDIDA_PATILLA / 2;
  const [dx, dy] = linea.direction === "horizontal" ? [0, media] : [media, 0];
  context.beginPath();
  context.moveTo(a[0], a[1]);
  context.lineTo(b[0], b[1]);
  context.moveTo(a[0] - dx, a[1] - dy);
  context.lineTo(a[0] + dx, a[1] + dy);
  context.moveTo(b[0] - dx, b[1] - dy);
  context.lineTo(b[0] + dx, b[1] + dy);
  context.stroke();
  context.translate(-nitida, -nitida);
  // el número, en una pastilla en medio de la raya
  const numero = Math.round(linea.valor);
  const texto = linea.tono === "tamano" ? `= ${numero}` : `${numero}`;
  context.font = "600 11px Assistant, system-ui, sans-serif";
  const ancho = Math.ceil(context.measureText(texto).width) + PIZARRA_MEDIDA_LADO * 2;
  const alto = PIZARRA_MEDIDA_ALTO;
  const cx = (a[0] + b[0]) / 2;
  const cy = (a[1] + b[1]) / 2;
  const x = Math.round(cx - ancho / 2);
  const y = Math.round(cy - alto / 2);
  const radio = 4;
  context.fillStyle = color;
  context.beginPath();
  context.moveTo(x + radio, y);
  context.arcTo(x + ancho, y, x + ancho, y + alto, radio);
  context.arcTo(x + ancho, y + alto, x, y + alto, radio);
  context.arcTo(x, y + alto, x, y, radio);
  context.arcTo(x, y, x + ancho, y, radio);
  context.closePath();
  context.fill();
  context.fillStyle = "#ffffff";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(texto, x + ancho / 2, y + alto / 2 + 0.5);
  context.restore();
};

const drawPointsSnapLine = (
  pointSnapLine: PointSnapLine,
  context: CanvasRenderingContext2D,
  appState: InteractiveCanvasAppState,
) => {
  if (!appState.zenModeEnabled) {
    const firstPoint = pointSnapLine.points[0];
    const lastPoint = pointSnapLine.points[pointSnapLine.points.length - 1];

    // PIZARRA: discontinua y pasándose de las dos puntas, sin crucecitas
    const largo = Math.hypot(
      lastPoint[0] - firstPoint[0],
      lastPoint[1] - firstPoint[1],
    );
    const sobra = PIZARRA_GUIA_SOBRA / appState.zoom.value;
    const ux = largo ? (lastPoint[0] - firstPoint[0]) / largo : 0;
    const uy = largo ? (lastPoint[1] - firstPoint[1]) / largo : 0;
    context.save();
    // a zoom 100 % en una pantalla normal, medio píxel de lado (solo de lado:
    // así las rayitas empiezan y acaban en píxel entero) para que la raya de
    // 1 px caiga en UN píxel, nítida, y no a medias entre dos (como hace la
    // cuadrícula de Excalidraw, `strokeGrid`)
    if (pizarraNitida(appState)) {
      context.translate(Math.abs(uy) > Math.abs(ux) ? 0.5 : 0, Math.abs(uy) > Math.abs(ux) ? 0 : 0.5);
    }
    context.setLineDash([
      PIZARRA_GUIA_RAYA / appState.zoom.value,
      PIZARRA_GUIA_RAYA / appState.zoom.value,
    ]);
    drawLine(
      pointFrom(firstPoint[0] - ux * sobra, firstPoint[1] - uy * sobra),
      pointFrom(lastPoint[0] + ux * sobra, lastPoint[1] + uy * sobra),
      context,
    );
    context.restore();
    return;
  }

  for (const point of pointSnapLine.points) {
    drawCross(point, appState, context);
  }
};

const drawPointerSnapLine = (
  pointerSnapLine: PointerSnapLine,
  context: CanvasRenderingContext2D,
  appState: InteractiveCanvasAppState,
) => {
  drawCross(pointerSnapLine.points[0], appState, context);
  if (!appState.zenModeEnabled) {
    drawLine(pointerSnapLine.points[0], pointerSnapLine.points[1], context);
  }
};

const drawCross = <Point extends LocalPoint | GlobalPoint>(
  [x, y]: Point,
  appState: InteractiveCanvasAppState,
  context: CanvasRenderingContext2D,
) => {
  context.save();
  const size =
    (appState.zenModeEnabled ? SNAP_CROSS_SIZE * 1.5 : SNAP_CROSS_SIZE) /
    appState.zoom.value;
  context.beginPath();

  context.moveTo(x - size, y - size);
  context.lineTo(x + size, y + size);

  context.moveTo(x + size, y - size);
  context.lineTo(x - size, y + size);

  context.stroke();
  context.restore();
};

const drawLine = <Point extends LocalPoint | GlobalPoint>(
  from: Point,
  to: Point,
  context: CanvasRenderingContext2D,
) => {
  context.beginPath();
  context.lineTo(from[0], from[1]);
  context.lineTo(to[0], to[1]);
  context.stroke();
};

const drawGapLine = <Point extends LocalPoint | GlobalPoint>(
  from: Point,
  to: Point,
  direction: "horizontal" | "vertical",
  appState: InteractiveCanvasAppState,
  context: CanvasRenderingContext2D,
) => {
  // a horizontal gap snap line
  // |–––––––||–––––––|
  // ^    ^   ^       ^
  // \    \   \       \
  // (1)  (2) (3)     (4)

  // PIZARRA: como Miro, el hueco es un segmento con una patilla en cada punta
  if (!appState.zenModeEnabled) {
    const patilla = PIZARRA_HUECO_PATILLA / 2 / appState.zoom.value;
    const [dx, dy] = direction === "horizontal" ? [0, patilla] : [patilla, 0];
    context.save();
    if (pizarraNitida(appState)) {
      context.translate(0.5, 0.5);
    }
    drawLine(from, to, context);
    drawLine(
      pointFrom(from[0] - dx, from[1] - dy),
      pointFrom(from[0] + dx, from[1] + dy),
      context,
    );
    drawLine(
      pointFrom(to[0] - dx, to[1] - dy),
      pointFrom(to[0] + dx, to[1] + dy),
      context,
    );
    context.restore();
    return;
  }

  const FULL = 8 / appState.zoom.value;
  const HALF = FULL / 2;
  const QUARTER = FULL / 4;

  if (direction === "horizontal") {
    const halfPoint = [(from[0] + to[0]) / 2, from[1]];
    // (1)
    if (!appState.zenModeEnabled) {
      drawLine(
        pointFrom(from[0], from[1] - FULL),
        pointFrom(from[0], from[1] + FULL),
        context,
      );
    }

    // (3)
    drawLine(
      pointFrom(halfPoint[0] - QUARTER, halfPoint[1] - HALF),
      pointFrom(halfPoint[0] - QUARTER, halfPoint[1] + HALF),
      context,
    );
    drawLine(
      pointFrom(halfPoint[0] + QUARTER, halfPoint[1] - HALF),
      pointFrom(halfPoint[0] + QUARTER, halfPoint[1] + HALF),
      context,
    );

    if (!appState.zenModeEnabled) {
      // (4)
      drawLine(
        pointFrom(to[0], to[1] - FULL),
        pointFrom(to[0], to[1] + FULL),
        context,
      );

      // (2)
      drawLine(from, to, context);
    }
  } else {
    const halfPoint = [from[0], (from[1] + to[1]) / 2];
    // (1)
    if (!appState.zenModeEnabled) {
      drawLine(
        pointFrom(from[0] - FULL, from[1]),
        pointFrom(from[0] + FULL, from[1]),
        context,
      );
    }

    // (3)
    drawLine(
      pointFrom(halfPoint[0] - HALF, halfPoint[1] - QUARTER),
      pointFrom(halfPoint[0] + HALF, halfPoint[1] - QUARTER),
      context,
    );
    drawLine(
      pointFrom(halfPoint[0] - HALF, halfPoint[1] + QUARTER),
      pointFrom(halfPoint[0] + HALF, halfPoint[1] + QUARTER),
      context,
    );

    if (!appState.zenModeEnabled) {
      // (4)
      drawLine(
        pointFrom(to[0] - FULL, to[1]),
        pointFrom(to[0] + FULL, to[1]),
        context,
      );

      // (2)
      drawLine(from, to, context);
    }
  }
};

// PIZARRA (2026-09-28): mientras se GIRA algo (ver element/pizarraGiro.ts), los
// grados junto al ratón y, si ha quedado recto, de lado, boca abajo o en
// diagonal (el imán), una cruz de rayas azules por su centro, a lo largo de sus
// lados y 40 px más allá: el mismo azul y las mismas rayitas de 4 y 4 que las
// guías de alinear. Todo en píxeles de PANTALLA.
const PIZARRA_GIRO_SOBRA = 40;
const PIZARRA_GIRO_ETIQUETA_ALTO = 22;
const PIZARRA_GIRO_ETIQUETA_LADO = 8;
const PIZARRA_GIRO_ETIQUETA_RATON = 16;
const PIZARRA_GIRO_ETIQUETA_FONDO = "#1b1b1f";

export const pizarraPintarGiro = (
  context: CanvasRenderingContext2D,
  appState: InteractiveCanvasAppState,
) => {
  const giro = getPizarraGiro();
  if (!appState.isRotating || !giro) {
    return;
  }
  const zoom = appState.zoom.value;
  const dpr = window.devicePixelRatio || 1;
  const anchoLienzo = context.canvas.width / dpr;
  const altoLienzo = context.canvas.height / dpr;
  const aPantalla = (x: number, y: number) => [
    (x + appState.scrollX) * zoom,
    (y + appState.scrollY) * zoom,
  ];

  context.save();
  // quita el zoom: desde aquí, píxeles de pantalla
  context.scale(1 / zoom, 1 / zoom);

  if (giro.pegado) {
    const [sx, sy] = aPantalla(giro.cx, giro.cy);
    const recto = Math.abs(Math.sin(2 * giro.angulo)) < 1e-6;
    context.save();
    // recta en una pantalla normal: la raya de 1 px, en UN píxel (nítida)
    if (recto && dpr === 1) {
      context.translate(Math.round(sx) + 0.5, Math.round(sy) + 0.5);
    } else {
      context.translate(sx, sy);
    }
    context.rotate(giro.angulo);
    const mediaX = (giro.ancho * zoom) / 2 + PIZARRA_GIRO_SOBRA;
    const mediaY = (giro.alto * zoom) / 2 + PIZARRA_GIRO_SOBRA;
    context.lineWidth = SNAP_WIDTH;
    context.strokeStyle =
      appState.theme === THEME.LIGHT ? SNAP_COLOR_LIGHT : SNAP_COLOR_DARK;
    context.setLineDash([PIZARRA_GUIA_RAYA, PIZARRA_GUIA_RAYA]);
    context.beginPath();
    context.moveTo(-mediaX, 0);
    context.lineTo(mediaX, 0);
    context.moveTo(0, -mediaY);
    context.lineTo(0, mediaY);
    context.stroke();
    context.restore();
  }

  // los grados: una etiqueta abajo a la derecha del ratón (a la izquierda o
  // encima si no cabe), negra; azul cuando se ha pegado
  const texto = `${pizarraGradosGiro(giro.angulo)}°`;
  context.font = "500 12px Assistant, system-ui, sans-serif";
  const ancho =
    Math.ceil(context.measureText(texto).width) + PIZARRA_GIRO_ETIQUETA_LADO * 2;
  const alto = PIZARRA_GIRO_ETIQUETA_ALTO;
  const [rx, ry] = aPantalla(giro.px, giro.py);
  let x = rx + PIZARRA_GIRO_ETIQUETA_RATON;
  let y = ry + PIZARRA_GIRO_ETIQUETA_RATON;
  if (x + ancho > anchoLienzo - 4) {
    x = rx - PIZARRA_GIRO_ETIQUETA_RATON - ancho;
  }
  if (y + alto > altoLienzo - 4) {
    y = ry - PIZARRA_GIRO_ETIQUETA_RATON - alto;
  }
  x = Math.round(x);
  y = Math.round(y);
  const radio = alto / 2;
  context.setLineDash([]);
  context.fillStyle = giro.pegado
    ? appState.theme === THEME.LIGHT
      ? SNAP_COLOR_LIGHT
      : SNAP_COLOR_DARK
    : PIZARRA_GIRO_ETIQUETA_FONDO;
  context.beginPath();
  context.moveTo(x + radio, y);
  context.lineTo(x + ancho - radio, y);
  context.arc(x + ancho - radio, y + radio, radio, -Math.PI / 2, Math.PI / 2);
  context.lineTo(x + radio, y + alto);
  context.arc(x + radio, y + radio, radio, Math.PI / 2, (3 * Math.PI) / 2);
  context.closePath();
  context.fill();
  context.fillStyle = "#ffffff";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(texto, x + ancho / 2, y + alto / 2 + 0.5);
  context.restore();
};
