import type { GlobalPoint, Radians } from "@excalidraw/math";
import type { AppState } from "../types";
import type { ElementsMap, ExcalidrawBindableElement, ExcalidrawElement } from "./types";
export type PizarraLado = "up" | "right" | "down" | "left";
/** Lo que separa la punta de la flecha del borde (como `createBindingArrow`). */
export declare const PIZARRA_SEPARACION_FLECHA = 6;
/**
 * El punto medio de un lado (el de la caja, girado con el elemento), apartado
 * `separacion` hacia fuera. En el rectángulo, el óvalo y el rombo cae en su
 * borde; en las formas de dibujo, en su CONTORNO (el lado inclinado del
 * triángulo).
 */
export declare const pizarraPuntoDeLado: (elemento: ExcalidrawElement, lado: PizarraLado, separacion?: number) => GlobalPoint;
/**
 * Una flecha en codo de `origen` (por `ladoOrigen`) a `destino` (por
 * `ladoDestino`), enganchada a las dos. ⚠️ Cambia `boundElements` de las dos
 * formas que recibe: hay que pasarle COPIAS y meter esas copias en la escena
 * (con la flecha) en el mismo paso de deshacer. `mapa` tiene que llevar ya las
 * copias (lo necesita el cálculo del codo, que no mira la escena).
 */
export declare const pizarraFlechaEntre: (origen: ExcalidrawBindableElement, ladoOrigen: PizarraLado, destino: ExcalidrawBindableElement, ladoDestino: PizarraLado, mapa: ElementsMap, appState: AppState) => {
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
    angle: Radians;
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
    points: readonly import("@excalidraw/math").LocalPoint[];
    lastCommittedPoint: import("@excalidraw/math").LocalPoint | null;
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
/**
 * Tras cambiar una forma por otra en su sitio («Cambiar forma»), las flechas en
 * CODO enganchadas a ella se recolocan en su borde NUEVO. Las flechas normales
 * ya lo hacen solas (se vuelven a cortar con el borde); las de codo guardan un
 * punto fijo relativo a la CAJA, que con otro contorno puede quedar flotando
 * (de la estrella al triángulo, la punta se quedaba en el aire). Cada punta se
 * lleva por la recta que va del centro a donde estaba hasta el borde nuevo,
 * más la separación de siempre. Hay que llamarla con la forma nueva YA en la
 * escena: la flecha se vuelve a trazar mirándola.
 */
export declare const pizarraRecolocarFlechasEnCodo: (elemento: ExcalidrawBindableElement, mapa: ElementsMap) => void;
