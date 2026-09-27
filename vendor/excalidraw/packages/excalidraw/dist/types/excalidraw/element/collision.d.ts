import type { ElementsMap, ExcalidrawElement } from "./types";
import type { FrameNameBounds } from "../types";
import type { GeometricShape } from "@excalidraw/utils/geometry/shape";
import type { GlobalPoint, LineSegment, LocalPoint } from "@excalidraw/math";
/**
 * PIZARRA (Plan 6): ¿se agarra por dentro SOLO por nuestra regla? Una forma
 * vacía (sin relleno ni texto): antes solo se agarraba por el borde. La usa App
 * para que lo que haya debajo (un texto dentro de una caja dibujada después)
 * siga ganando si no se toca el borde.
 */
export declare const pizarraAgarreSoloInterior: (element: ExcalidrawElement) => boolean;
export declare const shouldTestInside: (element: ExcalidrawElement) => boolean;
export type HitTestArgs<Point extends GlobalPoint | LocalPoint> = {
    x: number;
    y: number;
    element: ExcalidrawElement;
    shape: GeometricShape<Point>;
    threshold?: number;
    frameNameBound?: FrameNameBounds | null;
};
export declare const hitElementItself: <Point extends GlobalPoint | LocalPoint>({ x, y, element, shape, threshold, frameNameBound, }: HitTestArgs<Point>) => boolean;
export declare const hitElementBoundingBox: (x: number, y: number, element: ExcalidrawElement, elementsMap: ElementsMap, tolerance?: number) => boolean;
export declare const hitElementBoundingBoxOnly: <Point extends GlobalPoint | LocalPoint>(hitArgs: HitTestArgs<Point>, elementsMap: ElementsMap) => boolean;
export declare const hitElementBoundText: <Point extends GlobalPoint | LocalPoint>(x: number, y: number, textShape: GeometricShape<Point> | null) => boolean;
/**
 * Intersect a line with an element for binding test
 *
 * @param element
 * @param line
 * @param offset
 * @returns
 */
export declare const intersectElementWithLineSegment: (element: ExcalidrawElement, line: LineSegment<GlobalPoint>, offset?: number) => GlobalPoint[];
