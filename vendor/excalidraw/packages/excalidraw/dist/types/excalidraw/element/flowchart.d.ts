import { type ElementsMap, type ExcalidrawBindableElement, type ExcalidrawElement, type ExcalidrawFlowchartNodeElement } from "./types";
import type { AppState, PendingExcalidrawElements } from "../types";
import { type LocalPoint } from "@excalidraw/math";
type LinkDirection = "up" | "right" | "down" | "left";
export declare const getLinkDirectionFromKey: (key: string) => LinkDirection;
export declare const getPredecessors: (node: ExcalidrawBindableElement, elementsMap: ElementsMap, direction: LinkDirection) => ExcalidrawBindableElement[];
/**
 * PIZARRA (Plan 7, rehecho en el Plan 17): la caja donde saldría la forma nueva
 * del «+» hacia ese lado (lo mismo que usa `addNewNode`, sin crear nada; la usa
 * también la vista previa en gris del «+»). Desde el Plan 17 el «+» ya no pone
 * flecha, así que los vecinos no se buscan por sus flechas (como Excalidraw)
 * sino por el SITIO: se prueban, en orden, el hueco de enfrente y los de los
 * lados (+1, −1, +2, −2…, con los mismos saltos de siempre) y sale el primero
 * que no pisa nada.
 */
export declare const pizarraPosicionNodoEnlazado: (element: ExcalidrawFlowchartNodeElement, elementsMap: ElementsMap, direction: LinkDirection) => {
    x: number;
    y: number;
    width: number;
    height: number;
};
export declare const addNewNodes: (startNode: ExcalidrawFlowchartNodeElement, elementsMap: ElementsMap, appState: AppState, direction: LinkDirection, numberOfNodes: number) => ExcalidrawElement[];
export declare const createBindingArrow: (startBindingElement: ExcalidrawFlowchartNodeElement, endBindingElement: ExcalidrawFlowchartNodeElement, elementsMap: ElementsMap, direction: LinkDirection, appState: AppState) => {
    x: number;
    y: number;
    link: string | null;
    strokeColor: string;
    backgroundColor: string;
    fillStyle: import("./types").FillStyle;
    strokeWidth: number;
    strokeStyle: import("./types").StrokeStyle;
    roundness: {
        type: import("./types").RoundnessType;
        value?: number | undefined;
    } | null;
    roughness: number;
    opacity: number;
    width: number;
    height: number;
    angle: import("@excalidraw/math").Radians;
    seed: number;
    index: import("./types").FractionalIndex | null;
    isDeleted: boolean;
    groupIds: readonly string[];
    frameId: string | null;
    boundElements: readonly Readonly<{
        id: string;
        type: "text" | "arrow";
    }>[] | null;
    locked: boolean;
    customData?: Record<string, any> | undefined;
    type: "arrow";
    points: readonly LocalPoint[];
    lastCommittedPoint: LocalPoint | null;
    startBinding: import("./types").FixedPointBinding | null;
    endBinding: import("./types").FixedPointBinding | null;
    startArrowhead: import("./types").Arrowhead | null;
    endArrowhead: import("./types").Arrowhead | null;
    elbowed: true;
    fixedSegments: readonly import("./types").FixedSegment[] | null;
    startIsSpecial: boolean | null;
    endIsSpecial: boolean | null;
    id: string;
    version: number;
    versionNonce: number;
    updated: number;
};
export declare class FlowChartNavigator {
    isExploring: boolean;
    private sameLevelNodes;
    private sameLevelIndex;
    private direction;
    private visitedNodes;
    clear(): void;
    exploreByDirection(element: ExcalidrawElement, elementsMap: ElementsMap, direction: LinkDirection): ExcalidrawElement["id"] | null;
}
export declare class FlowChartCreator {
    isCreatingChart: boolean;
    private numberOfNodes;
    private direction;
    pendingNodes: PendingExcalidrawElements | null;
    createNodes(startNode: ExcalidrawFlowchartNodeElement, elementsMap: ElementsMap, appState: AppState, direction: LinkDirection): void;
    clear(): void;
}
export declare const isNodeInFlowchart: (element: ExcalidrawFlowchartNodeElement, elementsMap: ElementsMap) => boolean;
export {};
