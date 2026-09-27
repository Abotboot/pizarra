/** El relleno de las formas seleccionadas (no el de su texto), liso. */
export declare const actionPizarraRelleno: {
    name: "pizarraRelleno";
    label: string;
    trackEvent: false;
    perform: (elements: readonly import("../element/types").OrderedExcalidrawElement[], appState: Readonly<import("../types").AppState>, value: any) => false | {
        elements: import("../element/types").ExcalidrawElement[];
        captureUpdate: "IMMEDIATELY";
    };
} & {
    keyTest?: undefined;
};
/** El color del borde, sin tocar el del texto de dentro. */
export declare const actionPizarraColorBorde: {
    name: "pizarraColorBorde";
    label: string;
    trackEvent: false;
    perform: (elements: readonly import("../element/types").OrderedExcalidrawElement[], appState: Readonly<import("../types").AppState>, value: any) => false | {
        elements: import("../element/types").ExcalidrawElement[];
        captureUpdate: "IMMEDIATELY";
    };
} & {
    keyTest?: undefined;
};
/**
 * El color del texto de dentro (sin tocar el borde). Escribiendo con palabras
 * seleccionadas, solo esas palabras; si no, todo el texto, y se quita el color
 * que tuviera cada palabra (como el «Trazo» de Excalidraw).
 */
export declare const actionPizarraColorTexto: {
    name: "pizarraColorTexto";
    label: string;
    trackEvent: false;
    perform: (elements: readonly import("../element/types").OrderedExcalidrawElement[], appState: Readonly<import("../types").AppState>, value: any) => false | {
        captureUpdate: "EVENTUALLY";
        elements?: undefined;
    } | {
        elements: import("../element/types").ExcalidrawElement[];
        captureUpdate: "IMMEDIATELY";
    };
} & {
    keyTest?: undefined;
};
/** Cambia entre sí las puntas del principio y del final. */
export declare const actionPizarraInvertirPuntas: {
    name: "pizarraInvertirPuntas";
    label: string;
    trackEvent: false;
    perform: (elements: readonly import("../element/types").OrderedExcalidrawElement[], appState: Readonly<import("../types").AppState>) => {
        elements: import("../element/types").ExcalidrawElement[];
        captureUpdate: "IMMEDIATELY";
    };
} & {
    keyTest?: undefined;
};
