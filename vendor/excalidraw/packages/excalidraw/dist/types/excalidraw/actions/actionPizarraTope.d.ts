import { getBoundTextElement } from "../element/textElement";
import type { ExcalidrawElement } from "../element/types";
/**
 * La forma con su tope nuevo (`null` = «Auto») y su texto vuelto a medir, en
 * `cambios`. La usan esta acción y `changeFontSize` (Ctrl+Mayús+&lt; y &gt;, y
 * «Tamaño» con formas y textos sueltos elegidos a la vez).
 */
export declare const pizarraPonerTope: (forma: ExcalidrawElement, tope: number | null, elementsMap: Parameters<typeof getBoundTextElement>[1], cambios: Map<string, ExcalidrawElement>, fijo?: boolean) => void;
export declare const actionPizarraTopeTexto: {
    name: "pizarraTopeTexto";
    label: string;
    trackEvent: false;
    perform: (elements: readonly import("../element/types").OrderedExcalidrawElement[], appState: Readonly<import("../types").AppState>, value: any, app: import("../types").AppClassProperties) => false | {
        elements: (import("../element/types").ExcalidrawSelectionElement | import("../element/types").ExcalidrawRectangleElement | import("../element/types").ExcalidrawDiamondElement | import("../element/types").ExcalidrawEllipseElement | import("../element/types").ExcalidrawTextElement | import("../element/types").ExcalidrawLinearElement | import("../element/types").ExcalidrawFreeDrawElement | import("../element/types").ExcalidrawImageElement | import("../element/types").ExcalidrawFrameElement | import("../element/types").ExcalidrawMagicFrameElement | import("../element/types").ExcalidrawIframeElement | import("../element/types").ExcalidrawEmbeddableElement)[];
        captureUpdate: "IMMEDIATELY";
    };
} & {
    keyTest?: undefined;
};
