import { getFontString, arrayToMap } from "../utils";
import type {
  ElementsMap,
  ExcalidrawElement,
  ExcalidrawElementType,
  ExcalidrawTextContainer,
  ExcalidrawTextElement,
  ExcalidrawTextElementWithContainer,
  NonDeletedExcalidrawElement,
} from "./types";
import { mutateElement } from "./mutateElement";
import {
  ARROW_LABEL_FONT_SIZE_TO_MIN_WIDTH_RATIO,
  ARROW_LABEL_WIDTH_FRACTION,
  BOUND_TEXT_PADDING,
  DEFAULT_FONT_SIZE,
  TEXT_ALIGN,
  VERTICAL_ALIGN,
} from "../constants";
import type { MaybeTransformHandleType } from "./transformHandles";
import { isTextElement } from ".";
import { wrapText } from "./textWrapping";
import { isBoundToContainer, isArrowElement } from "./typeChecks";
import { LinearElementEditor } from "./linearElementEditor";
import {
  pizarraFraccionGuardada,
  pizarraPuntoEnFraccion,
} from "./pizarraRecorrido";
import type { AppState } from "../types";
import {
  resetOriginalContainerCache,
  updateOriginalContainerCache,
} from "./containerCache";
import type { ExtractSetType } from "../utility-types";
import { measureText } from "./textMeasurements";
import { measureTextElementText, wrapTextElementText } from "./richText";
// PIZARRA: las notas adhesivas (ver pizarraNota.ts)
import {
  esPizarraNota,
  pizarraLetraMaximaDeNota,
  pizarraMargenNota,
  PIZARRA_NOTA_LETRA_MINIMA,
  PIZARRA_NOTA_PASOS,
} from "./pizarraNota";
import { esPizarraPieza } from "./pizarraPiezas";
// PIZARRA (Plan 13): las formas de silueta (su texto, en su caja interior)
import {
  pizarraSiluetaCrecer,
  pizarraSiluetaDe,
  pizarraSiluetaInterior,
  pizarraVolteoDe,
} from "./pizarraSilueta";

/** PIZARRA (Plan 13): la caja interior de una forma de silueta, o `null`. */
const pizarraInteriorDe = (container: ExcalidrawElement) => {
  const silueta = pizarraSiluetaDe(container);
  return silueta
    ? pizarraSiluetaInterior(
        silueta,
        container.width,
        container.height,
        pizarraVolteoDe(container),
      )
    : null;
};

/**
 * PIZARRA: la LETRA que cabe en una nota: el tope (el tamaño elegido en la
 * barra o, en «Auto», el 12 % del lado) si cabe; si no, la más grande por
 * debajo (en pasos del lado ÷ 400) con la que el texto, partido y medido como
 * siempre (también con formato), cabe en la nota sin agrandarla y sin cortar
 * ninguna palabra por la mitad (si una sola palabra no cabe ni con la letra más
 * pequeña, entonces sí se corta). Solo depende
 * del texto, de su letra, del tope y del tamaño de la nota, NUNCA del tamaño que
 * tenía: así deshacer, rehacer y volver a medir dan siempre lo mismo y no
 * cambian la versión. Si ni con la más pequeña cabe, la más pequeña (el texto
 * se sale por abajo: la nota no crece).
 */
export const pizarraLetraDeNota = (
  textElement: ExcalidrawTextElement,
  container: ExcalidrawElement,
  originalText = textElement.originalText,
) => {
  const unidad =
    Math.min(container.width, container.height) / PIZARRA_NOTA_PASOS;
  const minima = Math.round(PIZARRA_NOTA_LETRA_MINIMA * PIZARRA_NOTA_PASOS);
  // el tope: el tamaño elegido en la barra o, en «Auto», el 12 % del lado
  const tope = pizarraLetraMaximaDeNota(container);
  const anchoMax = getBoundTextMaxWidth(container, textElement);
  const altoMax = getBoundTextMaxHeight(
    container,
    textElement as ExcalidrawTextElementWithContainer,
  );
  // cuántas palabras tiene (partido sin límite de ancho: igual con formato y
  // listas). Si al partirlo salen más, se ha cortado una palabra por la mitad
  const contar = (texto: string) => texto.split(/\s+/).filter(Boolean).length;
  const palabras = contar(
    wrapTextElementText({ ...textElement, fontSize: tope }, originalText, 1e9),
  );
  // ¿cabe con esta letra? Con `enteras`, además sin cortar ninguna palabra
  // («Segun-da» a 64 px no cabe: mejor bajar la letra)
  const cabeLetra = (letra: number, enteras: boolean) => {
    const conLetra = { ...textElement, fontSize: letra };
    const texto = wrapTextElementText(conLetra, originalText, anchoMax);
    if (enteras && contar(texto) !== palabras) {
      return false;
    }
    const medida = measureTextElementText(conLetra, texto);
    return medida.height <= altoMax + 0.01 && medida.width <= anchoMax + 0.01;
  };
  // por debajo del tope, en pasos del lado ÷ 400 (el más grande que sea menor)
  const pasosTope = Math.ceil(tope / unidad - 1e-9) - 1;
  const buscar = (enteras: boolean): number | null => {
    if (cabeLetra(tope, enteras)) {
      return tope;
    }
    if (pasosTope < minima || !cabeLetra(minima * unidad, enteras)) {
      return null;
    }
    let mejor = minima;
    let bajo = minima + 1;
    let alto = pasosTope;
    while (bajo <= alto) {
      const medio = Math.floor((bajo + alto) / 2);
      if (cabeLetra(medio * unidad, enteras)) {
        mejor = medio;
        bajo = medio + 1;
      } else {
        alto = medio - 1;
      }
    }
    return mejor * unidad;
  };
  // sin cortar palabras; si ni así (una palabra enorme), cortándolas; si ni
  // así, la más pequeña (o la elegida, si es aún más pequeña)
  return (
    buscar(true) ?? buscar(false) ?? Math.min(tope, minima * unidad)
  );
};

export const redrawTextBoundingBox = (
  textElementIn: ExcalidrawTextElement,
  container: ExcalidrawElement | null,
  elementsMap: ElementsMap,
  informMutation = true,
) => {
  // PIZARRA: en una nota, la letra que cabe (y la caja no crece: ver abajo)
  const esNota = !!container && esPizarraNota(container);
  const textElement =
    esNota && container
      ? {
          ...textElementIn,
          fontSize: pizarraLetraDeNota(textElementIn, container),
        }
      : textElementIn;
  let maxWidth = undefined;
  const boundTextUpdates = {
    x: textElement.x,
    y: textElement.y,
    text: textElement.text,
    width: textElement.width,
    height: textElement.height,
    angle: container?.angle ?? textElement.angle,
    // PIZARRA: el tamaño de la letra de una nota (el de siempre si no lo es)
    fontSize: textElement.fontSize,
  };

  boundTextUpdates.text = textElement.text;

  if (container || !textElement.autoResize) {
    maxWidth = container
      ? getBoundTextMaxWidth(container, textElement)
      : textElement.width;
    // PIZARRA: con su formato, si lo tiene (una negrita es más ancha)
    boundTextUpdates.text = wrapTextElementText(
      textElement,
      textElement.originalText,
      maxWidth,
    );
  }

  const metrics = measureTextElementText(textElement, boundTextUpdates.text);

  // Note: only update width for unwrapped text and bound texts (which always have autoResize set to true)
  if (textElement.autoResize) {
    boundTextUpdates.width = metrics.width;
  }
  boundTextUpdates.height = metrics.height;

  if (container) {
    const maxContainerHeight = getBoundTextMaxHeight(
      container,
      textElement as ExcalidrawTextElementWithContainer,
    );
    const maxContainerWidth = getBoundTextMaxWidth(container, textElement);

    // PIZARRA: una nota no crece (la letra ya se ha encogido)
    if (
      !esNota &&
      !isArrowElement(container) &&
      metrics.height > maxContainerHeight
    ) {
      const nextHeight = computeContainerDimensionForBoundText(
        metrics.height,
        container.type,
        { contenedor: container, eje: "alto" },
      );
      mutateElement(container, { height: nextHeight }, informMutation);
      updateOriginalContainerCache(container.id, nextHeight);
    }
    if (!esNota && metrics.width > maxContainerWidth) {
      const nextWidth = computeContainerDimensionForBoundText(
        metrics.width,
        container.type,
        { contenedor: container, eje: "ancho" },
      );
      mutateElement(container, { width: nextWidth }, informMutation);
    }
    const updatedTextElement = {
      ...textElement,
      ...boundTextUpdates,
    } as ExcalidrawTextElementWithContainer;
    const { x, y } = computeBoundTextPosition(
      container,
      updatedTextElement,
      elementsMap,
    );
    boundTextUpdates.x = x;
    boundTextUpdates.y = y;
  }

  mutateElement(textElementIn, boundTextUpdates, informMutation);
};

export const bindTextToShapeAfterDuplication = (
  newElements: ExcalidrawElement[],
  oldElements: ExcalidrawElement[],
  oldIdToDuplicatedId: Map<ExcalidrawElement["id"], ExcalidrawElement["id"]>,
): void => {
  const newElementsMap = arrayToMap(newElements) as Map<
    ExcalidrawElement["id"],
    ExcalidrawElement
  >;
  oldElements.forEach((element) => {
    const newElementId = oldIdToDuplicatedId.get(element.id) as string;
    const boundTextElementId = getBoundTextElementId(element);

    if (boundTextElementId) {
      const newTextElementId = oldIdToDuplicatedId.get(boundTextElementId);
      if (newTextElementId) {
        const newContainer = newElementsMap.get(newElementId);
        if (newContainer) {
          mutateElement(newContainer, {
            boundElements: (element.boundElements || [])
              .filter(
                (boundElement) =>
                  boundElement.id !== newTextElementId &&
                  boundElement.id !== boundTextElementId,
              )
              .concat({
                type: "text",
                id: newTextElementId,
              }),
          });
        }
        const newTextElement = newElementsMap.get(newTextElementId);
        if (newTextElement && isTextElement(newTextElement)) {
          mutateElement(newTextElement, {
            containerId: newContainer ? newElementId : null,
          });
        }
      }
    }
  });
};

export const handleBindTextResize = (
  container: NonDeletedExcalidrawElement,
  elementsMap: ElementsMap,
  transformHandleType: MaybeTransformHandleType,
  shouldMaintainAspectRatio = false,
) => {
  const boundTextElementId = getBoundTextElementId(container);
  if (!boundTextElementId) {
    return;
  }
  resetOriginalContainerCache(container.id);
  const textElementIn = getBoundTextElement(container, elementsMap);
  if (textElementIn && textElementIn.text) {
    if (!container) {
      return;
    }
    // PIZARRA: al estirar una nota, la letra que cabe en su tamaño nuevo
    const esNota = esPizarraNota(container);
    const fontSize = esNota
      ? pizarraLetraDeNota(textElementIn, container)
      : textElementIn.fontSize;
    const textElement = esNota ? { ...textElementIn, fontSize } : textElementIn;

    let text = textElement.text;
    let nextHeight = textElement.height;
    let nextWidth = textElement.width;
    const maxWidth = getBoundTextMaxWidth(container, textElement);
    const maxHeight = getBoundTextMaxHeight(container, textElement);
    let containerHeight = container.height;
    if (
      esNota ||
      shouldMaintainAspectRatio ||
      (transformHandleType !== "n" && transformHandleType !== "s")
    ) {
      // PIZARRA: con su formato, si lo tiene
      if (text) {
        text = wrapTextElementText(
          textElement,
          textElement.originalText,
          maxWidth,
        );
      }
      const metrics = measureTextElementText(textElement, text);
      nextHeight = metrics.height;
      nextWidth = metrics.width;
    }
    // increase height in case text element height exceeds
    // PIZARRA: salvo en una nota (no crece: la letra se ajusta)
    if (!esNota && nextHeight > maxHeight) {
      containerHeight = computeContainerDimensionForBoundText(
        nextHeight,
        container.type,
        { contenedor: container, eje: "alto" },
      );

      const diff = containerHeight - container.height;
      // fix the y coord when resizing from ne/nw/n
      const updatedY =
        !isArrowElement(container) &&
        (transformHandleType === "ne" ||
          transformHandleType === "nw" ||
          transformHandleType === "n")
          ? container.y - diff
          : container.y;
      mutateElement(container, {
        height: containerHeight,
        y: updatedY,
      });
    }

    mutateElement(textElementIn, {
      text,
      width: nextWidth,
      height: nextHeight,
      fontSize,
    });

    if (!isArrowElement(container)) {
      mutateElement(
        textElementIn,
        computeBoundTextPosition(container, textElementIn, elementsMap),
      );
    }
  }
};

export const computeBoundTextPosition = (
  container: ExcalidrawElement,
  boundTextElement: ExcalidrawTextElementWithContainer,
  elementsMap: ElementsMap,
) => {
  if (isArrowElement(container)) {
    return LinearElementEditor.getBoundTextElementPosition(
      container,
      boundTextElement,
      elementsMap,
    );
  }
  const containerCoords = getContainerCoords(container);
  const maxContainerHeight = getBoundTextMaxHeight(container, boundTextElement);
  const maxContainerWidth = getBoundTextMaxWidth(container, boundTextElement);

  let x;
  let y;
  if (boundTextElement.verticalAlign === VERTICAL_ALIGN.TOP) {
    y = containerCoords.y;
  } else if (boundTextElement.verticalAlign === VERTICAL_ALIGN.BOTTOM) {
    y = containerCoords.y + (maxContainerHeight - boundTextElement.height);
  } else {
    y =
      containerCoords.y +
      (maxContainerHeight / 2 - boundTextElement.height / 2);
  }
  if (boundTextElement.textAlign === TEXT_ALIGN.LEFT) {
    x = containerCoords.x;
  } else if (boundTextElement.textAlign === TEXT_ALIGN.RIGHT) {
    x = containerCoords.x + (maxContainerWidth - boundTextElement.width);
  } else {
    x =
      containerCoords.x + (maxContainerWidth / 2 - boundTextElement.width / 2);
  }
  return { x, y };
};

export const getBoundTextElementId = (container: ExcalidrawElement | null) => {
  return container?.boundElements?.length
    ? container?.boundElements?.find((ele) => ele.type === "text")?.id || null
    : null;
};

export const getBoundTextElement = (
  element: ExcalidrawElement | null,
  elementsMap: ElementsMap,
) => {
  if (!element) {
    return null;
  }
  const boundTextElementId = getBoundTextElementId(element);

  if (boundTextElementId) {
    return (elementsMap.get(boundTextElementId) ||
      null) as ExcalidrawTextElementWithContainer | null;
  }
  return null;
};

export const getContainerElement = (
  element: ExcalidrawTextElement | null,
  elementsMap: ElementsMap,
): ExcalidrawTextContainer | null => {
  if (!element) {
    return null;
  }
  if (element.containerId) {
    return (elementsMap.get(element.containerId) ||
      null) as ExcalidrawTextContainer | null;
  }
  return null;
};

export const getContainerCenter = (
  container: ExcalidrawElement,
  appState: AppState,
  elementsMap: ElementsMap,
) => {
  if (!isArrowElement(container)) {
    return {
      x: container.x + container.width / 2,
      y: container.y + container.height / 2,
    };
  }
  // PIZARRA (Plan 7): el texto deslizado se edita donde está (Enter, doble
  // clic, «Texto en la flecha»)
  const fraccion = pizarraFraccionGuardada(
    getBoundTextElement(container, elementsMap)?.customData,
  );
  if (fraccion !== null) {
    const [x, y] = pizarraPuntoEnFraccion(
      LinearElementEditor.pizarraRecorrido(container, elementsMap),
      fraccion,
    );
    return { x, y };
  }
  const points = LinearElementEditor.getPointsGlobalCoordinates(
    container,
    elementsMap,
  );
  if (points.length % 2 === 1) {
    const index = Math.floor(container.points.length / 2);
    const midPoint = LinearElementEditor.getPointGlobalCoordinates(
      container,
      container.points[index],
      elementsMap,
    );
    return { x: midPoint[0], y: midPoint[1] };
  }
  const index = container.points.length / 2 - 1;
  let midSegmentMidpoint = LinearElementEditor.getEditorMidPoints(
    container,
    elementsMap,
    appState,
  )[index];
  if (!midSegmentMidpoint) {
    midSegmentMidpoint = LinearElementEditor.getSegmentMidPoint(
      container,
      points[index],
      points[index + 1],
      index + 1,
      elementsMap,
    );
  }
  return { x: midSegmentMidpoint[0], y: midSegmentMidpoint[1] };
};

export const getContainerCoords = (container: NonDeletedExcalidrawElement) => {
  // PIZARRA: el margen de una nota (el mismo que en getBoundTextMax*)
  let offsetX = esPizarraNota(container)
    ? pizarraMargenNota(container)
    : BOUND_TEXT_PADDING;
  let offsetY = offsetX;
  // PIZARRA (Plan 13): en una forma de silueta, dentro de su caja interior
  const interior = pizarraInteriorDe(container);
  if (interior) {
    offsetX += interior.x;
    offsetY += interior.y;
  }

  if (container.type === "ellipse") {
    // The derivation of coordinates is explained in https://github.com/excalidraw/excalidraw/pull/6172
    offsetX += (container.width / 2) * (1 - Math.sqrt(2) / 2);
    offsetY += (container.height / 2) * (1 - Math.sqrt(2) / 2);
  }
  // The derivation of coordinates is explained in https://github.com/excalidraw/excalidraw/pull/6265
  if (container.type === "diamond") {
    offsetX += container.width / 4;
    offsetY += container.height / 4;
  }
  return {
    x: container.x + offsetX,
    y: container.y + offsetY,
  };
};

export const getTextElementAngle = (
  textElement: ExcalidrawTextElement,
  container: ExcalidrawTextContainer | null,
) => {
  if (!container || isArrowElement(container)) {
    return textElement.angle;
  }
  return container.angle;
};

export const getBoundTextElementPosition = (
  container: ExcalidrawElement,
  boundTextElement: ExcalidrawTextElementWithContainer,
  elementsMap: ElementsMap,
) => {
  if (isArrowElement(container)) {
    return LinearElementEditor.getBoundTextElementPosition(
      container,
      boundTextElement,
      elementsMap,
    );
  }
};

export const shouldAllowVerticalAlign = (
  selectedElements: NonDeletedExcalidrawElement[],
  elementsMap: ElementsMap,
) => {
  return selectedElements.some((element) => {
    if (isBoundToContainer(element)) {
      const container = getContainerElement(element, elementsMap);
      if (isArrowElement(container)) {
        return false;
      }
      return true;
    }
    return false;
  });
};

export const suppportsHorizontalAlign = (
  selectedElements: NonDeletedExcalidrawElement[],
  elementsMap: ElementsMap,
) => {
  return selectedElements.some((element) => {
    if (isBoundToContainer(element)) {
      const container = getContainerElement(element, elementsMap);
      if (isArrowElement(container)) {
        return false;
      }
      return true;
    }

    return isTextElement(element);
  });
};

const VALID_CONTAINER_TYPES = new Set([
  "rectangle",
  "ellipse",
  "diamond",
  "arrow",
]);

export const isValidTextContainer = (element: {
  type: ExcalidrawElementType;
  customData?: Record<string, any>;
}) =>
  VALID_CONTAINER_TYPES.has(element.type) &&
  // PIZARRA (Plan 13): un icono, un gráfico o una tabla no llevan texto dentro
  !esPizarraPieza(element);

export const computeContainerDimensionForBoundText = (
  dimension: number,
  containerType: ExtractSetType<typeof VALID_CONTAINER_TYPES>,
  // PIZARRA (Plan 13): la forma y el lado que crece, si es de silueta
  pizarra?: { contenedor: ExcalidrawElement; eje: "ancho" | "alto" },
) => {
  dimension = Math.ceil(dimension);
  const padding = BOUND_TEXT_PADDING * 2;
  const silueta = pizarra && pizarraSiluetaDe(pizarra.contenedor);
  if (pizarra && silueta) {
    return pizarraSiluetaCrecer(
      silueta,
      pizarra.eje,
      dimension + padding,
      pizarra.contenedor.width,
      pizarra.contenedor.height,
    );
  }

  if (containerType === "ellipse") {
    return Math.round(((dimension + padding) / Math.sqrt(2)) * 2);
  }
  if (containerType === "arrow") {
    return dimension + padding * 8;
  }
  if (containerType === "diamond") {
    return 2 * (dimension + padding);
  }
  return dimension + padding;
};

export const getBoundTextMaxWidth = (
  container: ExcalidrawElement,
  boundTextElement: ExcalidrawTextElement | null,
) => {
  const { width } = container;
  if (isArrowElement(container)) {
    const minWidth =
      (boundTextElement?.fontSize ?? DEFAULT_FONT_SIZE) *
      ARROW_LABEL_FONT_SIZE_TO_MIN_WIDTH_RATIO;
    return Math.max(ARROW_LABEL_WIDTH_FRACTION * width, minWidth);
  }
  if (container.type === "ellipse") {
    // The width of the largest rectangle inscribed inside an ellipse is
    // Math.round((ellipse.width / 2) * Math.sqrt(2)) which is derived from
    // equation of an ellipse -https://github.com/excalidraw/excalidraw/pull/6172
    return Math.round((width / 2) * Math.sqrt(2)) - BOUND_TEXT_PADDING * 2;
  }
  if (container.type === "diamond") {
    // The width of the largest rectangle inscribed inside a rhombus is
    // Math.round(width / 2) - https://github.com/excalidraw/excalidraw/pull/6265
    return Math.round(width / 2) - BOUND_TEXT_PADDING * 2;
  }
  // PIZARRA: el margen de una nota
  if (esPizarraNota(container)) {
    return width - pizarraMargenNota(container) * 2;
  }
  // PIZARRA (Plan 13): una forma de silueta, su caja interior
  const interior = pizarraInteriorDe(container);
  if (interior) {
    return interior.ancho - BOUND_TEXT_PADDING * 2;
  }
  return width - BOUND_TEXT_PADDING * 2;
};

export const getBoundTextMaxHeight = (
  container: ExcalidrawElement,
  boundTextElement: ExcalidrawTextElementWithContainer,
) => {
  const { height } = container;
  if (isArrowElement(container)) {
    const containerHeight = height - BOUND_TEXT_PADDING * 8 * 2;
    if (containerHeight <= 0) {
      return boundTextElement.height;
    }
    return height;
  }
  if (container.type === "ellipse") {
    // The height of the largest rectangle inscribed inside an ellipse is
    // Math.round((ellipse.height / 2) * Math.sqrt(2)) which is derived from
    // equation of an ellipse - https://github.com/excalidraw/excalidraw/pull/6172
    return Math.round((height / 2) * Math.sqrt(2)) - BOUND_TEXT_PADDING * 2;
  }
  if (container.type === "diamond") {
    // The height of the largest rectangle inscribed inside a rhombus is
    // Math.round(height / 2) - https://github.com/excalidraw/excalidraw/pull/6265
    return Math.round(height / 2) - BOUND_TEXT_PADDING * 2;
  }
  // PIZARRA: el margen de una nota
  if (esPizarraNota(container)) {
    return height - pizarraMargenNota(container) * 2;
  }
  // PIZARRA (Plan 13): una forma de silueta, su caja interior
  const interior = pizarraInteriorDe(container);
  if (interior) {
    return interior.alto - BOUND_TEXT_PADDING * 2;
  }
  return height - BOUND_TEXT_PADDING * 2;
};

/** retrieves text from text elements and concatenates to a single string */
export const getTextFromElements = (
  elements: readonly ExcalidrawElement[],
  separator = "\n\n",
) => {
  const text = elements
    .reduce((acc: string[], element) => {
      if (isTextElement(element)) {
        acc.push(element.text);
      }
      return acc;
    }, [])
    .join(separator);
  return text;
};
