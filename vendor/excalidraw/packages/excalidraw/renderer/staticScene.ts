import { FRAME_STYLE } from "../constants";
import { getElementAbsoluteCoords } from "../element";

import {
  elementOverlapsWithFrame,
  getTargetFrame,
  shouldApplyFrameClip,
} from "../frame";
import {
  isEmbeddableElement,
  isFrameLikeElement,
  isIframeLikeElement,
  isTextElement,
} from "../element/typeChecks";
import { isTransparent } from "../utils";
import {
  esGrupoPlegado,
  pizarraGruposDeFueraADentro,
} from "../element/pizarraGrupo";
import {
  pizarraAcabarPintado,
  pizarraEmpezarPintado,
  pizarraPintarDiminuto,
} from "./pizarraDiminuto";
import { renderElement } from "../renderer/renderElement";
import { createPlaceholderEmbeddableLabel } from "../element/embeddable";
import type { StaticCanvasAppState, Zoom } from "../types";
import type {
  ElementsMap,
  ExcalidrawFrameLikeElement,
  NonDeletedExcalidrawElement,
} from "../element/types";
import type {
  StaticCanvasRenderConfig,
  StaticSceneRenderConfig,
} from "../scene/types";
import {
  EXTERNAL_LINK_IMG,
  ELEMENT_LINK_IMG,
  getLinkHandleFromCoords,
} from "../components/hyperlink/helpers";
import { bootstrapCanvas, getNormalizedCanvasDimensions } from "./helpers";
import { throttleRAF } from "../utils";
import { getBoundTextElement } from "../element/textElement";
import { isElementLink } from "../element/elementLink";

const GridLineColor = {
  Bold: "#dddddd",
  Regular: "#e5e5e5",
} as const;

/**
 * PIZARRA (2026-09-28): el fondo de PUNTITOS, calcado de Canva (medido en la
 * captura de Alejandro: cuadraditos NÍTIDOS de 2 × 2 px, `#cad1da`, cada 16 px).
 * Los puntos están EN la pizarra (múltiplos de 16), así que se mueven con el
 * tablero y se juntan o se separan con el zoom; el punto mide siempre 2 px en
 * pantalla. Si al alejar quedaran a menos de 10 px, se toma uno de cada dos
 * (cada 32, 64…): si no, sería un borrón gris. En oscuro el lienzo se invierte.
 *
 * Cómo, para que salgan LIMPIOS y no cueste: UNA FILA de puntos se pinta una
 * vez por zoom en un lienzo aparte, cada punto en su píxel entero (todos
 * iguales), y en cada fotograma esa fila se copia una vez por cada fila de la
 * pantalla, a píxel entero. Con un azulejo repetido (patrón) un zoom que no es
 * redondo lo estiraba y unos puntos salían de 1 px, otros de 3 o corridos (lo
 * vio Alejandro al acercar y alejar); pintarlos uno a uno en cada fotograma
 * tardaba hasta 14 ms; y una hoja con la pantalla entera había que rehacerla
 * en CADA paso del zoom (la rueda multiplica: cada paso es un zoom nuevo), con
 * todos sus puntos y un lienzo nuevo del tamaño de la pantalla.
 */
const PIZARRA_PUNTOS_HUECO = 16;
const PIZARRA_PUNTOS_MINIMO = 10;
const PIZARRA_PUNTOS_TAMANO = 2;
const PIZARRA_PUNTOS_COLOR = "#cad1da";
let pizarraFilaPuntos: {
  clave: string;
  fila: HTMLCanvasElement;
  margen: number;
} | null = null;

const pizarraPintarPuntos = (
  context: CanvasRenderingContext2D,
  scrollX: number,
  scrollY: number,
  zoom: number,
  scale: number,
  ancho: number,
  alto: number,
) => {
  let hueco = PIZARRA_PUNTOS_HUECO;
  while (hueco * zoom < PIZARRA_PUNTOS_MINIMO) {
    hueco *= 2;
  }
  // todo en píxeles del lienzo (los de verdad de la pantalla)
  const periodo = hueco * zoom * scale;
  const punto = Math.max(1, Math.round(PIZARRA_PUNTOS_TAMANO * scale));
  const anchoReal = Math.ceil(ancho * scale);
  const altoReal = Math.ceil(alto * scale);
  const clave = `${periodo}:${punto}:${anchoReal}`;
  if (pizarraFilaPuntos?.clave !== clave) {
    // un periodo de más, para poder correrla al mover el tablero; el lienzo se
    // reutiliza (cambiarle el tamaño lo deja en blanco)
    const margen = punto;
    const fila = pizarraFilaPuntos?.fila ?? document.createElement("canvas");
    fila.width = anchoReal + Math.ceil(periodo) + margen * 2;
    fila.height = punto;
    const c = fila.getContext("2d")!;
    c.fillStyle = PIZARRA_PUNTOS_COLOR;
    c.beginPath();
    const columnas = Math.ceil(fila.width / periodo) + 1;
    for (let k = 0; k < columnas; k++) {
      c.rect(margen + Math.round(k * periodo - punto / 2), 0, punto, punto);
    }
    c.fill();
    pizarraFilaPuntos = { clave, fila, margen };
  }
  const { fila, margen } = pizarraFilaPuntos;
  // el primer punto cae en un múltiplo del hueco de la pizarra
  const resto = (v: number) =>
    (((v * zoom * scale) % periodo) + periodo) % periodo;
  const x = Math.round(resto(scrollX) - periodo) - margen;
  const y0 = Math.round(resto(scrollY) - periodo);
  const filas = Math.ceil((altoReal + periodo) / periodo) + 1;
  context.save();
  context.setTransform(1, 0, 0, 1, 0, 0);
  for (let f = 0; f < filas; f++) {
    context.drawImage(fila, x, y0 + Math.round(f * periodo - punto / 2));
  }
  context.restore();
};

const strokeGrid = (
  context: CanvasRenderingContext2D,
  /** grid cell pixel size */
  gridSize: number,
  /** setting to 1 will disble bold lines */
  gridStep: number,
  scrollX: number,
  scrollY: number,
  zoom: Zoom,
  width: number,
  height: number,
) => {
  const offsetX = (scrollX % gridSize) - gridSize;
  const offsetY = (scrollY % gridSize) - gridSize;

  const actualGridSize = gridSize * zoom.value;

  const spaceWidth = 1 / zoom.value;

  context.save();

  // Offset rendering by 0.5 to ensure that 1px wide lines are crisp.
  // We only do this when zoomed to 100% because otherwise the offset is
  // fractional, and also visibly offsets the elements.
  // We also do this per-axis, as each axis may already be offset by 0.5.
  if (zoom.value === 1) {
    context.translate(offsetX % 1 ? 0 : 0.5, offsetY % 1 ? 0 : 0.5);
  }

  // vertical lines
  for (let x = offsetX; x < offsetX + width + gridSize * 2; x += gridSize) {
    const isBold =
      gridStep > 1 && Math.round(x - scrollX) % (gridStep * gridSize) === 0;
    // don't render regular lines when zoomed out and they're barely visible
    if (!isBold && actualGridSize < 10) {
      continue;
    }

    const lineWidth = Math.min(1 / zoom.value, isBold ? 4 : 1);
    context.lineWidth = lineWidth;
    const lineDash = [lineWidth * 3, spaceWidth + (lineWidth + spaceWidth)];

    context.beginPath();
    context.setLineDash(isBold ? [] : lineDash);
    context.strokeStyle = isBold ? GridLineColor.Bold : GridLineColor.Regular;
    context.moveTo(x, offsetY - gridSize);
    context.lineTo(x, Math.ceil(offsetY + height + gridSize * 2));
    context.stroke();
  }

  for (let y = offsetY; y < offsetY + height + gridSize * 2; y += gridSize) {
    const isBold =
      gridStep > 1 && Math.round(y - scrollY) % (gridStep * gridSize) === 0;
    if (!isBold && actualGridSize < 10) {
      continue;
    }

    const lineWidth = Math.min(1 / zoom.value, isBold ? 4 : 1);
    context.lineWidth = lineWidth;
    const lineDash = [lineWidth * 3, spaceWidth + (lineWidth + spaceWidth)];

    context.beginPath();
    context.setLineDash(isBold ? [] : lineDash);
    context.strokeStyle = isBold ? GridLineColor.Bold : GridLineColor.Regular;
    context.moveTo(offsetX - gridSize, y);
    context.lineTo(Math.ceil(offsetX + width + gridSize * 2), y);
    context.stroke();
  }
  context.restore();
};

const frameClip = (
  frame: ExcalidrawFrameLikeElement,
  context: CanvasRenderingContext2D,
  renderConfig: StaticCanvasRenderConfig,
  appState: StaticCanvasAppState,
) => {
  context.translate(frame.x + appState.scrollX, frame.y + appState.scrollY);
  context.beginPath();
  if (context.roundRect) {
    context.roundRect(
      0,
      0,
      frame.width,
      frame.height,
      FRAME_STYLE.radius / appState.zoom.value,
    );
  } else {
    context.rect(0, 0, frame.width, frame.height);
  }
  context.clip();
  context.translate(
    -(frame.x + appState.scrollX),
    -(frame.y + appState.scrollY),
  );
};

type LinkIconCanvas = HTMLCanvasElement & { zoom: number };

const linkIconCanvasCache: {
  regularLink: LinkIconCanvas | null;
  elementLink: LinkIconCanvas | null;
} = {
  regularLink: null,
  elementLink: null,
};

const renderLinkIcon = (
  element: NonDeletedExcalidrawElement,
  context: CanvasRenderingContext2D,
  appState: StaticCanvasAppState,
  elementsMap: ElementsMap,
) => {
  if (element.link && !appState.selectedElementIds[element.id]) {
    const [x1, y1, x2, y2] = getElementAbsoluteCoords(element, elementsMap);
    const [x, y, width, height] = getLinkHandleFromCoords(
      [x1, y1, x2, y2],
      element.angle,
      appState,
    );
    const centerX = x + width / 2;
    const centerY = y + height / 2;
    context.save();
    context.translate(appState.scrollX + centerX, appState.scrollY + centerY);
    context.rotate(element.angle);

    const canvasKey = isElementLink(element.link)
      ? "elementLink"
      : "regularLink";

    let linkCanvas = linkIconCanvasCache[canvasKey];

    if (!linkCanvas || linkCanvas.zoom !== appState.zoom.value) {
      linkCanvas = Object.assign(document.createElement("canvas"), {
        zoom: appState.zoom.value,
      });
      linkCanvas.width = width * window.devicePixelRatio * appState.zoom.value;
      linkCanvas.height =
        height * window.devicePixelRatio * appState.zoom.value;
      linkIconCanvasCache[canvasKey] = linkCanvas;

      const linkCanvasCacheContext = linkCanvas.getContext("2d")!;
      linkCanvasCacheContext.scale(
        window.devicePixelRatio * appState.zoom.value,
        window.devicePixelRatio * appState.zoom.value,
      );
      linkCanvasCacheContext.fillStyle = "#fff";
      linkCanvasCacheContext.fillRect(0, 0, width, height);

      if (canvasKey === "elementLink") {
        linkCanvasCacheContext.drawImage(ELEMENT_LINK_IMG, 0, 0, width, height);
      } else {
        linkCanvasCacheContext.drawImage(
          EXTERNAL_LINK_IMG,
          0,
          0,
          width,
          height,
        );
      }

      linkCanvasCacheContext.restore();
    }
    context.drawImage(linkCanvas, x - centerX, y - centerY, width, height);
    context.restore();
  }
};
let pizarraUltimoPintado: StaticSceneRenderConfig | null = null;
let pizarraRepetir = false;

const _renderStaticScene = (pizarraPintado: StaticSceneRenderConfig) => {
  const {
    canvas,
    rc,
    elementsMap,
    allElementsMap,
    visibleElements,
    scale,
    appState,
    renderConfig,
  } = pizarraPintado;
  if (canvas === null) {
    return;
  }

  const { renderGrid = true, isExporting } = renderConfig;

  // PIZARRA (2026-09-28): los dibujos se rehacen por turnos
  // (renderer/pizarraDiminuto.ts); en pantalla, no al exportar
  if (!isExporting) {
    pizarraUltimoPintado = pizarraPintado;
    pizarraEmpezarPintado();
  }

  const [normalizedWidth, normalizedHeight] = getNormalizedCanvasDimensions(
    canvas,
    scale,
  );

  const context = bootstrapCanvas({
    canvas,
    scale,
    normalizedWidth,
    normalizedHeight,
    theme: appState.theme,
    isExporting,
    viewBackgroundColor: appState.viewBackgroundColor,
  });

  // PIZARRA (2026-09-28): el fondo de puntitos, solo en pantalla (ni al
  // exportar ni en la miniatura) y sin la cuadrícula de Excalidraw encendida
  if (!isExporting && !renderGrid) {
    pizarraPintarPuntos(
      context,
      appState.scrollX,
      appState.scrollY,
      appState.zoom.value,
      scale,
      normalizedWidth,
      normalizedHeight,
    );
  }

  // Apply zoom
  context.scale(appState.zoom.value, appState.zoom.value);

  // Grid
  if (renderGrid) {
    strokeGrid(
      context,
      appState.gridSize,
      appState.gridStep,
      appState.scrollX,
      appState.scrollY,
      appState.zoom,
      normalizedWidth / appState.zoom.value,
      normalizedHeight / appState.zoom.value,
    );
  }

  // PIZARRA (Plan 8): el FONDO de los grupos (marcos), antes que nada: así no
  // tapa lo de dentro (que va por debajo del marco en las capas) ni lo de al
  // lado. Su borde se pinta luego en su sitio (renderElement)
  if (appState.frameRendering.enabled) {
    // PIZARRA (grupos dentro de grupos): de fuera a dentro
    for (const grupo of pizarraGruposDeFueraADentro(
      visibleElements,
      elementsMap,
    )) {
      if (
        !isFrameLikeElement(grupo) ||
        isTransparent(grupo.backgroundColor) ||
        // PIZARRA (Plan 9): una carpeta pinta su propio fondo
        esGrupoPlegado(grupo)
      ) {
        continue;
      }
      context.save();
      context.globalAlpha = grupo.opacity / 100;
      context.fillStyle = grupo.backgroundColor;
      context.beginPath();
      const gx = grupo.x + appState.scrollX;
      const gy = grupo.y + appState.scrollY;
      if (context.roundRect) {
        context.roundRect(
          gx,
          gy,
          grupo.width,
          grupo.height,
          FRAME_STYLE.radius / appState.zoom.value,
        );
      } else {
        context.rect(gx, gy, grupo.width, grupo.height);
      }
      context.fill();
      context.restore();
    }
  }

  const groupsToBeAddedToFrame = new Set<string>();

  visibleElements.forEach((element) => {
    if (
      element.groupIds.length > 0 &&
      appState.frameToHighlight &&
      appState.selectedElementIds[element.id] &&
      (elementOverlapsWithFrame(
        element,
        appState.frameToHighlight,
        elementsMap,
      ) ||
        element.groupIds.find((groupId) => groupsToBeAddedToFrame.has(groupId)))
    ) {
      element.groupIds.forEach((groupId) =>
        groupsToBeAddedToFrame.add(groupId),
      );
    }
  });

  const inFrameGroupsMap = new Map<string, boolean>();

  // Paint visible elements
  visibleElements
    .filter((el) => !isIframeLikeElement(el))
    .forEach((element) => {
      try {
        const frameId = element.frameId || appState.frameToHighlight?.id;

        if (
          isTextElement(element) &&
          element.containerId &&
          elementsMap.has(element.containerId)
        ) {
          // will be rendered with the container
          return;
        }

        // PIZARRA (2026-09-28): lo que en pantalla es diminuto, en sencillo
        // (pizarraDiminuto.ts): con el zoom al 1 % puede haber miles a la vista
        if (
          !isExporting &&
          pizarraPintarDiminuto(element, context, appState, renderConfig)
        ) {
          // y su etiqueta (la letra de dentro), como una mancha
          const etiqueta = getBoundTextElement(element, elementsMap);
          if (etiqueta) {
            pizarraPintarDiminuto(
              etiqueta,
              context,
              appState,
              renderConfig,
              true,
            );
          }
          renderLinkIcon(element, context, appState, elementsMap);
          return;
        }

        context.save();

        if (
          frameId &&
          appState.frameRendering.enabled &&
          appState.frameRendering.clip
        ) {
          const frame = getTargetFrame(element, elementsMap, appState);
          if (
            frame &&
            shouldApplyFrameClip(
              element,
              frame,
              appState,
              elementsMap,
              inFrameGroupsMap,
            )
          ) {
            frameClip(frame, context, renderConfig, appState);
          }
          renderElement(
            element,
            elementsMap,
            allElementsMap,
            rc,
            context,
            renderConfig,
            appState,
          );
        } else {
          renderElement(
            element,
            elementsMap,
            allElementsMap,
            rc,
            context,
            renderConfig,
            appState,
          );
        }

        const boundTextElement = getBoundTextElement(element, elementsMap);
        if (boundTextElement) {
          renderElement(
            boundTextElement,
            elementsMap,
            allElementsMap,
            rc,
            context,
            renderConfig,
            appState,
          );
        }

        context.restore();

        if (!isExporting) {
          renderLinkIcon(element, context, appState, elementsMap);
        }
      } catch (error: any) {
        console.error(
          error,
          element.id,
          element.x,
          element.y,
          element.width,
          element.height,
        );
      }
    });

  // render embeddables on top
  visibleElements
    .filter((el) => isIframeLikeElement(el))
    .forEach((element) => {
      try {
        const render = () => {
          renderElement(
            element,
            elementsMap,
            allElementsMap,
            rc,
            context,
            renderConfig,
            appState,
          );

          if (
            isIframeLikeElement(element) &&
            (isExporting ||
              (isEmbeddableElement(element) &&
                renderConfig.embedsValidationStatus.get(element.id) !==
                  true)) &&
            element.width &&
            element.height
          ) {
            const label = createPlaceholderEmbeddableLabel(element);
            renderElement(
              label,
              elementsMap,
              allElementsMap,
              rc,
              context,
              renderConfig,
              appState,
            );
          }
          if (!isExporting) {
            renderLinkIcon(element, context, appState, elementsMap);
          }
        };
        // - when exporting the whole canvas, we DO NOT apply clipping
        // - when we are exporting a particular frame, apply clipping
        //   if the containing frame is not selected, apply clipping
        const frameId = element.frameId || appState.frameToHighlight?.id;

        if (
          frameId &&
          appState.frameRendering.enabled &&
          appState.frameRendering.clip
        ) {
          context.save();

          const frame = getTargetFrame(element, elementsMap, appState);

          if (
            frame &&
            shouldApplyFrameClip(
              element,
              frame,
              appState,
              elementsMap,
              inFrameGroupsMap,
            )
          ) {
            frameClip(frame, context, renderConfig, appState);
          }
          render();
          context.restore();
        } else {
          render();
        }
      } catch (error: any) {
        console.error(error);
      }
    });

  // PIZARRA: si quedaron dibujos por rehacer, otra vez en el siguiente
  // fotograma (con lo último que se pidió pintar)
  if (!isExporting && pizarraAcabarPintado() && !pizarraRepetir) {
    pizarraRepetir = true;
    requestAnimationFrame(() => {
      pizarraRepetir = false;
      if (pizarraUltimoPintado) {
        _renderStaticScene(pizarraUltimoPintado);
      }
    });
  }

  // render pending nodes for flowcharts
  renderConfig.pendingFlowchartNodes?.forEach((element) => {
    try {
      renderElement(
        element,
        elementsMap,
        allElementsMap,
        rc,
        context,
        renderConfig,
        appState,
      );
    } catch (error) {
      console.error(error);
    }
  });
};

/** throttled to animation framerate */
export const renderStaticSceneThrottled = throttleRAF(
  (config: StaticSceneRenderConfig) => {
    _renderStaticScene(config);
  },
  { trailing: true },
);

/**
 * Static scene is the non-ui canvas where we render elements.
 */
export const renderStaticScene = (
  renderConfig: StaticSceneRenderConfig,
  throttle?: boolean,
) => {
  if (throttle) {
    renderStaticSceneThrottled(renderConfig);
    return;
  }

  _renderStaticScene(renderConfig);
};
