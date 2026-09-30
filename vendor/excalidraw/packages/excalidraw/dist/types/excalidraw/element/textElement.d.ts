import type { ElementsMap, ExcalidrawElement, ExcalidrawElementType, ExcalidrawTextContainer, ExcalidrawTextElement, ExcalidrawTextElementWithContainer, NonDeletedExcalidrawElement } from "./types";
import type { MaybeTransformHandleType } from "./transformHandles";
import type { AppState } from "../types";
import type { ExtractSetType } from "../utility-types";
/**
 * PIZARRA (Plan 17; antes `pizarraLetraDeNota`, solo en las notas): la LETRA
 * que cabe en una forma: el tope (el tamaño elegido en «Tamaño» o, en «Auto»,
 * el 20 % del lado) si cabe; si no, la más grande por debajo (en pasos del lado
 * ÷ 400) con la que el texto, partido y medido como siempre (también con
 * formato y tamaños por palabra, que son proporciones), cabe en la forma sin
 * agrandarla y sin cortar ninguna palabra por la mitad (si una sola palabra no
 * cabe ni así, entonces sí se corta). SIN mínimo (Alejandro, 2026-09-30: «que
 * sea el propio usuario consciente»): el único suelo es un paso, para que la
 * búsqueda acabe. Solo depende del texto, de su letra, del tope y del tamaño de
 * la forma, NUNCA del tamaño que tenía: así deshacer, rehacer y volver a medir
 * dan siempre lo mismo y no cambian la versión.
 */
export declare const pizarraLetraQueCabe: (textElement: ExcalidrawTextElement, container: ExcalidrawElement, originalText?: string) => number;
export declare const redrawTextBoundingBox: (textElementIn: ExcalidrawTextElement, container: ExcalidrawElement | null, elementsMap: ElementsMap, informMutation?: boolean, pizarraCrecer?: boolean) => void;
/**
 * PIZARRA (Plan 17): las formas de estas piezas CRECEN hasta que su texto cabe
 * con la letra de su tope, como antes del Plan 17 (y no al revés). Solo para lo
 * que se coloca solo con una letra común: un diagrama Mermaid del MCP, donde
 * todas las cajas tienen que llevar la MISMA letra (MCP-14). Trabaja con
 * COPIAS: la lista que recibe no se toca.
 */
export declare const pizarraCrecerConSuTexto: <T extends ExcalidrawElement>(elementos: readonly T[]) => T[];
export declare const bindTextToShapeAfterDuplication: (newElements: ExcalidrawElement[], oldElements: ExcalidrawElement[], oldIdToDuplicatedId: Map<ExcalidrawElement["id"], ExcalidrawElement["id"]>) => void;
export declare const handleBindTextResize: (container: NonDeletedExcalidrawElement, elementsMap: ElementsMap, transformHandleType: MaybeTransformHandleType, shouldMaintainAspectRatio?: boolean) => void;
export declare const computeBoundTextPosition: (container: ExcalidrawElement, boundTextElement: ExcalidrawTextElementWithContainer, elementsMap: ElementsMap) => {
    x: number;
    y: number;
};
export declare const getBoundTextElementId: (container: ExcalidrawElement | null) => string | null;
export declare const getBoundTextElement: (element: ExcalidrawElement | null, elementsMap: ElementsMap) => ExcalidrawTextElementWithContainer | null;
export declare const getContainerElement: (element: ExcalidrawTextElement | null, elementsMap: ElementsMap) => ExcalidrawTextContainer | null;
export declare const getContainerCenter: (container: ExcalidrawElement, appState: AppState, elementsMap: ElementsMap) => {
    x: number;
    y: number;
};
export declare const getContainerCoords: (container: NonDeletedExcalidrawElement) => {
    x: number;
    y: number;
};
export declare const getTextElementAngle: (textElement: ExcalidrawTextElement, container: ExcalidrawTextContainer | null) => import("@excalidraw/math").Radians;
export declare const getBoundTextElementPosition: (container: ExcalidrawElement, boundTextElement: ExcalidrawTextElementWithContainer, elementsMap: ElementsMap) => {
    x: number;
    y: number;
} | undefined;
export declare const shouldAllowVerticalAlign: (selectedElements: NonDeletedExcalidrawElement[], elementsMap: ElementsMap) => boolean;
export declare const suppportsHorizontalAlign: (selectedElements: NonDeletedExcalidrawElement[], elementsMap: ElementsMap) => boolean;
declare const VALID_CONTAINER_TYPES: Set<string>;
export declare const isValidTextContainer: (element: {
    type: ExcalidrawElementType;
    customData?: Record<string, any>;
}) => boolean;
export declare const computeContainerDimensionForBoundText: (dimension: number, containerType: ExtractSetType<typeof VALID_CONTAINER_TYPES>, pizarra?: {
    contenedor: ExcalidrawElement;
    eje: "ancho" | "alto";
}) => number;
export declare const getBoundTextMaxWidth: (container: ExcalidrawElement, boundTextElement: ExcalidrawTextElement | null) => number;
export declare const getBoundTextMaxHeight: (container: ExcalidrawElement, boundTextElement: ExcalidrawTextElementWithContainer) => number;
/** retrieves text from text elements and concatenates to a single string */
export declare const getTextFromElements: (elements: readonly ExcalidrawElement[], separator?: string) => string;
export {};
