import type { InclusiveRange } from "@excalidraw/math";
import { type GlobalPoint } from "@excalidraw/math";
import type { Bounds } from "./element/bounds";
import type { MaybeTransformHandleType } from "./element/transformHandles";
import type { ElementsMap, ExcalidrawElement, NonDeletedExcalidrawElement } from "./element/types";
import { type PizarraCaja, type PizarraMedida } from "./element/pizarraImanes";
import type { AppClassProperties, AppState, KeyboardModifiersObject, NullableGridSize } from "./types";
export declare const getSnapDistance: (zoomValue: number) => number;
type Vector2D = {
    x: number;
    y: number;
};
type PointPair = [GlobalPoint, GlobalPoint];
export type PointSnap = {
    type: "point";
    points: PointPair;
    offset: number;
};
export type Gap = {
    startBounds: Bounds;
    endBounds: Bounds;
    startSide: [GlobalPoint, GlobalPoint];
    endSide: [GlobalPoint, GlobalPoint];
    overlap: InclusiveRange;
    length: number;
};
export type GapSnap = {
    type: "gap";
    direction: "center_horizontal" | "center_vertical" | "side_left" | "side_right" | "side_top" | "side_bottom";
    gap: Gap;
    offset: number;
};
export type GapSnaps = GapSnap[];
/**
 * PIZARRA (2026-11-10, imán B): el hueco de lo que se mueve con su vecina, pegado a
 * un hueco ya hecho en la OTRA dirección (element/pizarraImanes.ts).
 */
export type PizarraCruceSnap = {
    type: "pizarraCruce";
    offset: number;
    medidas: PizarraMedida[];
};
export type Snap = GapSnap | PointSnap | PizarraCruceSnap;
export type Snaps = Snap[];
export type PointSnapLine = {
    type: "points";
    points: GlobalPoint[];
};
export type PointerSnapLine = {
    type: "pointer";
    points: PointPair;
    direction: "horizontal" | "vertical";
};
export type GapSnapLine = {
    type: "gap";
    direction: "horizontal" | "vertical";
    points: PointPair;
};
/**
 * PIZARRA (2026-11-10, punto 10): una MEDIDA, una raya con su número. `tono`:
 * «distancia» (A, roja), «cruce» (B, rosa: los dos huecos iguales) o «tamano» (C,
 * azul: «= 140»). La pinta renderer/renderSnaps.ts.
 */
export type PizarraMedidaSnapLine = {
    type: "pizarraMedida";
    points: PointPair;
    direction: "horizontal" | "vertical";
    valor: number;
    tono: "distancia" | "cruce" | "tamano";
};
export type SnapLine = PointSnapLine | GapSnapLine | PointerSnapLine | PizarraMedidaSnapLine;
export declare class SnapCache {
    private static referenceSnapPoints;
    private static visibleGaps;
    private static referenceBounds;
    static setReferenceBounds: (bounds: PizarraCaja[] | null) => void;
    static getReferenceBounds: () => PizarraCaja[] | null;
    static setReferenceSnapPoints: (snapPoints: GlobalPoint[] | null) => void;
    static getReferenceSnapPoints: () => GlobalPoint[] | null;
    static setVisibleGaps: (gaps: {
        verticalGaps: Gap[];
        horizontalGaps: Gap[];
    } | null) => void;
    static getVisibleGaps: () => {
        verticalGaps: Gap[];
        horizontalGaps: Gap[];
    } | null;
    static destroy: () => void;
}
export declare const isGridModeEnabled: (app: AppClassProperties) => boolean;
export declare const isSnappingEnabled: ({ event, app, selectedElements, }: {
    app: AppClassProperties;
    event: KeyboardModifiersObject;
    selectedElements: NonDeletedExcalidrawElement[];
}) => boolean;
export declare const areRoughlyEqual: (a: number, b: number, precision?: number) => boolean;
export declare const getElementsCorners: (elements: ExcalidrawElement[], elementsMap: ElementsMap, { omitCenter, boundingBoxCorners, dragOffset, }?: {
    omitCenter?: boolean | undefined;
    boundingBoxCorners?: boolean | undefined;
    dragOffset?: Vector2D | undefined;
}) => GlobalPoint[];
/**
 * PIZARRA (2026-11-10): las cajas de las piezas de alrededor (las mismas que miran
 * los huecos), para los imanes nuevos. Las guarda `SnapCache` al empezar a mover.
 */
export declare const getReferenceBounds: (elements: readonly NonDeletedExcalidrawElement[], selectedElements: ExcalidrawElement[], appState: AppState, elementsMap: ElementsMap) => PizarraCaja[];
export declare const getVisibleGaps: (elements: readonly NonDeletedExcalidrawElement[], selectedElements: ExcalidrawElement[], appState: AppState, elementsMap: ElementsMap) => {
    horizontalGaps: Gap[];
    verticalGaps: Gap[];
};
export declare const getReferenceSnapPoints: (elements: readonly NonDeletedExcalidrawElement[], selectedElements: ExcalidrawElement[], appState: AppState, elementsMap: ElementsMap) => GlobalPoint[];
/**
 * PIZARRA (2026-11-10, imán A con Alt, como Figma): con algo elegido, mantener Alt
 * y pasar el ratón por otra pieza enseña la distancia entre las dos.
 */
export declare const pizarraLineasConAlt: (elegido: PizarraCaja, otra: PizarraCaja) => PizarraMedidaSnapLine[];
export declare const snapDraggedElements: (elements: ExcalidrawElement[], dragOffset: Vector2D, app: AppClassProperties, event: KeyboardModifiersObject, elementsMap: ElementsMap) => {
    snapOffset: {
        x: number;
        y: number;
    };
    snapLines: SnapLine[];
};
export declare const snapResizingElements: (selectedElements: ExcalidrawElement[], selectedOriginalElements: ExcalidrawElement[], app: AppClassProperties, event: KeyboardModifiersObject, dragOffset: Vector2D, transformHandle: MaybeTransformHandleType) => {
    snapOffset: {
        x: number;
        y: number;
    };
    snapLines: (PointSnapLine | PizarraMedidaSnapLine)[];
};
export declare const snapNewElement: (newElement: ExcalidrawElement, app: AppClassProperties, event: KeyboardModifiersObject, origin: Vector2D, dragOffset: Vector2D, elementsMap: ElementsMap) => {
    snapOffset: {
        x: number;
        y: number;
    };
    snapLines: PointSnapLine[];
};
export declare const getSnapLinesAtPointer: (elements: readonly ExcalidrawElement[], app: AppClassProperties, pointer: Vector2D, event: KeyboardModifiersObject, elementsMap: ElementsMap) => {
    originOffset: {
        x: number;
        y: number;
    };
    snapLines: PointerSnapLine[];
};
export declare const isActiveToolNonLinearSnappable: (activeToolType: AppState["activeTool"]["type"]) => boolean;
export declare const getGridPoint: (x: number, y: number, gridSize: NullableGridSize) => [number, number];
export {};
