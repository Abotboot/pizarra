import type { ExcalidrawElement, ExcalidrawTextElement, RichText } from "./types";
import type App from "../components/App";
export declare const textWysiwyg: ({ id, onChange, onSubmit, getViewportCoords, element, canvas, excalidrawContainer, app, autoSelect, }: {
    id: ExcalidrawElement["id"];
    /**
     * textWysiwyg only deals with `originalText`
     *
     * Note: `text`, which can be wrapped and therefore different from `originalText`,
     *       is derived from `originalText`
     *
     * PIZARRA: + el formato (`null` si el texto no lleva ninguno)
     */
    onChange?: ((nextOriginalText: string, nextRichText: RichText | null) => void) | undefined;
    onSubmit: (data: {
        viaKeyboard: boolean;
        nextOriginalText: string;
        nextRichText: RichText | null;
    }) => void;
    getViewportCoords: (x: number, y: number) => [number, number];
    element: ExcalidrawTextElement;
    canvas: HTMLCanvasElement;
    excalidrawContainer: HTMLDivElement | null;
    app: App;
    autoSelect?: boolean | undefined;
}) => void;
