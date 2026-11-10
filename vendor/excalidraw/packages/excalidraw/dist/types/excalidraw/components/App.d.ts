import React from "react";
import type { RoughCanvas } from "roughjs/bin/canvas";
import { ActionManager } from "../actions/manager";
import type { ActionName, ActionResult } from "../actions/types";
import { type EXPORT_IMAGE_TYPES } from "../constants";
import type { ExportedElements } from "../data";
import { LinearElementEditor } from "../element/linearElementEditor";
import type { ExcalidrawBindableElement, ExcalidrawElement, RichText, NonDeleted, FontFamilyValues, OrderedExcalidrawElement, InitializedExcalidrawImageElement, ExcalidrawImageElement, FileId, NonDeletedExcalidrawElement, ExcalidrawFrameLikeElement, ExcalidrawIframeElement, ExcalidrawEmbeddableElement, Ordered, MagicGenerationData } from "../element/types";
import { History } from "../history";
import Scene from "../scene/Scene";
import type { AppClassProperties, AppProps, AppState, BinaryFileData, ExcalidrawImperativeAPI, BinaryFiles, LibraryItems, SceneData, Device, FrameNameBoundsCache, SidebarName, SidebarTabName, ToolType, OnUserFollowedPayload, UnsubscribeCallback, GenerateDiagramToCode, NullableGridSize, Offsets } from "../types";
import type { FileSystemHandle } from "../data/filesystem";
import { Fonts } from "../fonts";
import { Renderer } from "../scene/Renderer";
import { Emitter } from "../emitter";
import { Store } from "../store";
import { AnimationFrameHandler } from "../animation-frame-handler";
import { AnimatedTrail } from "../animated-trail";
import { LaserTrails } from "../laser-trails";
import type { PizarraSiluetaId } from "../element/pizarraSilueta";
import { FlowChartCreator, getLinkDirectionFromKey } from "../element/flowchart";
import { type PizarraLado } from "../element/pizarraUnir";
import type { LocalPoint, Radians } from "@excalidraw/math";
export declare const ExcalidrawContainerContext: React.Context<{
    container: HTMLDivElement | null;
    id: string | null;
}>;
export declare const useApp: () => AppClassProperties;
export declare const useAppProps: () => AppProps;
export declare const useDevice: () => Readonly<{
    viewport: {
        isMobile: boolean;
        isLandscape: boolean;
    };
    editor: {
        isMobile: boolean;
        canFitSidebar: boolean;
    };
    isTouchScreen: boolean;
}>;
export declare const useExcalidrawContainer: () => {
    container: HTMLDivElement | null;
    id: string | null;
};
export declare const useExcalidrawElements: () => readonly NonDeletedExcalidrawElement[];
export declare const useExcalidrawAppState: () => AppState;
export declare const useExcalidrawSetAppState: () => <K extends keyof AppState>(state: AppState | ((prevState: Readonly<AppState>, props: Readonly<any>) => AppState | Pick<AppState, K> | null) | Pick<AppState, K> | null, callback?: (() => void) | undefined) => void;
export declare const useExcalidrawActionManager: () => ActionManager;
declare class App extends React.Component<AppProps, AppState> {
    canvas: AppClassProperties["canvas"];
    interactiveCanvas: AppClassProperties["interactiveCanvas"];
    rc: RoughCanvas;
    unmounted: boolean;
    actionManager: ActionManager;
    device: Device;
    private excalidrawContainerRef;
    scene: Scene;
    fonts: Fonts;
    renderer: Renderer;
    visibleElements: readonly NonDeletedExcalidrawElement[];
    private resizeObserver;
    private nearestScrollableContainer;
    library: AppClassProperties["library"];
    libraryItemsFromStorage: LibraryItems | undefined;
    id: string;
    private store;
    private history;
    excalidrawContainerValue: {
        container: HTMLDivElement | null;
        id: string;
    };
    files: BinaryFiles;
    imageCache: AppClassProperties["imageCache"];
    private iFrameRefs;
    /**
     * Indicates whether the embeddable's url has been validated for rendering.
     * If value not set, indicates that the validation is pending.
     * Initially or on url change the flag is not reset so that we can guarantee
     * the validation came from a trusted source (the editor).
     **/
    private embedsValidationStatus;
    /** embeds that have been inserted to DOM (as a perf optim, we don't want to
     * insert to DOM before user initially scrolls to them) */
    private initializedEmbeds;
    private elementsPendingErasure;
    flowChartCreator: FlowChartCreator;
    private flowChartNavigator;
    hitLinkElement?: NonDeletedExcalidrawElement;
    lastPointerDownEvent: React.PointerEvent<HTMLElement> | null;
    lastPointerUpEvent: React.PointerEvent<HTMLElement> | PointerEvent | null;
    lastPointerMoveEvent: PointerEvent | null;
    lastPointerMoveCoords: {
        x: number;
        y: number;
    } | null;
    lastViewportPosition: {
        x: number;
        y: number;
    };
    animationFrameHandler: AnimationFrameHandler;
    laserTrails: LaserTrails;
    eraserTrail: AnimatedTrail;
    onChangeEmitter: Emitter<[elements: readonly ExcalidrawElement[], appState: AppState, files: BinaryFiles]>;
    onPointerDownEmitter: Emitter<[activeTool: {
        lastActiveTool: import("../types").ActiveTool | null;
        locked: boolean;
    } & import("../types").ActiveTool, pointerDownState: Readonly<{
        origin: Readonly<{
            x: number;
            y: number;
        }>;
        originInGrid: Readonly<{
            x: number;
            y: number;
        }>;
        scrollbars: {
            isOverEither: boolean;
            isOverHorizontal: boolean;
            isOverVertical: boolean;
        };
        lastCoords: {
            x: number;
            y: number;
        };
        originalElements: Map<string, NonDeleted<ExcalidrawElement>>;
        resize: {
            handleType: import("../element/transformHandles").MaybeTransformHandleType;
            isResizing: boolean;
            offset: {
                x: number;
                y: number;
            };
            arrowDirection: "end" | "origin";
            center: {
                x: number;
                y: number;
            };
        };
        hit: {
            element: NonDeleted<ExcalidrawElement> | null;
            allHitElements: NonDeleted<ExcalidrawElement>[];
            wasAddedToSelection: boolean;
            hasBeenDuplicated: boolean;
            hasHitCommonBoundingBoxOfSelectedElements: boolean;
        };
        withCmdOrCtrl: boolean;
        drag: {
            hasOccurred: boolean;
            offset: {
                x: number;
                y: number;
            } | null;
        };
        eventListeners: {
            onMove: {
                (...args: any[]): void;
                flush(): void;
                cancel(): void;
            } | null;
            onUp: ((event: PointerEvent) => void) | null;
            onKeyDown: ((event: KeyboardEvent) => void) | null;
            onKeyUp: ((event: KeyboardEvent) => void) | null;
        };
        boxSelection: {
            hasOccurred: boolean;
        };
    }>, event: React.PointerEvent<HTMLElement>]>;
    onPointerUpEmitter: Emitter<[activeTool: {
        lastActiveTool: import("../types").ActiveTool | null;
        locked: boolean;
    } & import("../types").ActiveTool, pointerDownState: Readonly<{
        origin: Readonly<{
            x: number;
            y: number;
        }>;
        originInGrid: Readonly<{
            x: number;
            y: number;
        }>;
        scrollbars: {
            isOverEither: boolean;
            isOverHorizontal: boolean;
            isOverVertical: boolean;
        };
        lastCoords: {
            x: number;
            y: number;
        };
        originalElements: Map<string, NonDeleted<ExcalidrawElement>>;
        resize: {
            handleType: import("../element/transformHandles").MaybeTransformHandleType;
            isResizing: boolean;
            offset: {
                x: number;
                y: number;
            };
            arrowDirection: "end" | "origin";
            center: {
                x: number;
                y: number;
            };
        };
        hit: {
            element: NonDeleted<ExcalidrawElement> | null;
            allHitElements: NonDeleted<ExcalidrawElement>[];
            wasAddedToSelection: boolean;
            hasBeenDuplicated: boolean;
            hasHitCommonBoundingBoxOfSelectedElements: boolean;
        };
        withCmdOrCtrl: boolean;
        drag: {
            hasOccurred: boolean;
            offset: {
                x: number;
                y: number;
            } | null;
        };
        eventListeners: {
            onMove: {
                (...args: any[]): void;
                flush(): void;
                cancel(): void;
            } | null;
            onUp: ((event: PointerEvent) => void) | null;
            onKeyDown: ((event: KeyboardEvent) => void) | null;
            onKeyUp: ((event: KeyboardEvent) => void) | null;
        };
        boxSelection: {
            hasOccurred: boolean;
        };
    }>, event: PointerEvent]>;
    onUserFollowEmitter: Emitter<[payload: OnUserFollowedPayload]>;
    onScrollChangeEmitter: Emitter<[scrollX: number, scrollY: number, zoom: Readonly<{
        value: import("../types").NormalizedZoomValue;
    }>]>;
    missingPointerEventCleanupEmitter: Emitter<[event: PointerEvent | null]>;
    onRemoveEventListenersEmitter: Emitter<[]>;
    constructor(props: AppProps);
    private onWindowMessage;
    private cacheEmbeddableRef;
    /**
     * Returns gridSize taking into account `gridModeEnabled`.
     * If disabled, returns null.
     */
    getEffectiveGridSize: () => NullableGridSize;
    private getHTMLIFrameElement;
    private handleEmbeddableCenterClick;
    private isIframeLikeElementCenter;
    private updateEmbedValidationStatus;
    private updateEmbeddables;
    private renderEmbeddables;
    /** PIZARRA (Plan 8): las cosas de cada grupo la última vez que se pintó su nombre. */
    private pizarraCosasNombre;
    private getFrameNameDOMId;
    frameNameBoundsCache: FrameNameBoundsCache;
    private resetEditingFrame;
    private renderFrameNames;
    private toggleOverscrollBehavior;
    render(): import("react/jsx-runtime").JSX.Element;
    focusContainer: AppClassProperties["focusContainer"];
    getSceneElementsIncludingDeleted: () => readonly OrderedExcalidrawElement[];
    getSceneElements: () => readonly Ordered<NonDeletedExcalidrawElement>[];
    onInsertElements: (elements: readonly ExcalidrawElement[]) => void;
    onExportImage: (type: keyof typeof EXPORT_IMAGE_TYPES, elements: ExportedElements, opts: {
        exportingFrame: ExcalidrawFrameLikeElement | null;
    }) => Promise<void>;
    private magicGenerations;
    private updateMagicGeneration;
    plugins: {
        diagramToCode?: {
            generate: GenerateDiagramToCode;
        };
    };
    setPlugins(plugins: Partial<App["plugins"]>): void;
    private onMagicFrameGenerate;
    private onIframeSrcCopy;
    onMagicframeToolSelect: () => void;
    private openEyeDropper;
    dismissLinearEditor: () => void;
    syncActionResult: (actionResult: ActionResult) => void;
    private onBlur;
    private onUnload;
    private disableEvent;
    private resetHistory;
    private resetStore;
    /**
     * Resets scene & history.
     * ! Do not use to clear scene user action !
     */
    private resetScene;
    private initializeScene;
    /**
     * PIZARRA: vuelve a medir los textos con formato (al llegar sus letras). Si
     * la medida no cambia, el elemento no se toca (ni versión ni guardado).
     */
    private remeasureRichTexts;
    private isMobileBreakpoint;
    private refreshViewportBreakpoints;
    private refreshEditorBreakpoints;
    private clearImageShapeCache;
    componentDidMount(): Promise<void>;
    componentWillUnmount(): void;
    private onResize;
    /** generally invoked only if fullscreen was invoked programmatically */
    private onFullscreenChange;
    private removeEventListeners;
    private addEventListeners;
    componentDidUpdate(prevProps: AppProps, prevState: AppState): void;
    private renderInteractiveSceneCallback;
    private onScroll;
    private onCut;
    private onCopy;
    private static resetTapTwice;
    private onTouchStart;
    private onTouchEnd;
    pasteFromClipboard: (event: ClipboardEvent) => Promise<void>;
    addElementsFromPasteOrLibrary: (opts: {
        elements: readonly ExcalidrawElement[];
        files: BinaryFiles | null;
        position: {
            clientX: number;
            clientY: number;
        } | "cursor" | "center";
        retainSeed?: boolean;
        fitToContent?: boolean;
    }) => void;
    private addElementsFromMixedContentPaste;
    private addTextFromPaste;
    setAppState: React.Component<any, AppState>["setState"];
    removePointer: (event: React.PointerEvent<HTMLElement> | PointerEvent) => void;
    toggleLock: (source?: "keyboard" | "ui") => void;
    updateFrameRendering: (opts: Partial<{
        enabled: boolean;
        name: boolean;
        outline: boolean;
        clip: boolean;
    }> | ((prevState: AppState["frameRendering"]) => Partial<AppState["frameRendering"]>)) => void;
    togglePenMode: (force: boolean | null) => void;
    onHandToolToggle: () => void;
    /**
     * Zooms on canvas viewport center
     */
    zoomCanvas: (value: number) => void;
    private cancelInProgressAnimation;
    scrollToContent: (target?: string | ExcalidrawElement | readonly ExcalidrawElement[], opts?: ({
        fitToContent?: boolean;
        fitToViewport?: never;
        viewportZoomFactor?: number;
        animate?: boolean;
        duration?: number;
    } | {
        fitToContent?: never;
        fitToViewport?: boolean;
        /** when fitToViewport=true, how much screen should the content cover,
         * between 0.1 (10%) and 1 (100%)
         */
        viewportZoomFactor?: number;
        animate?: boolean;
        duration?: number;
    }) & {
        minZoom?: number;
        maxZoom?: number;
        canvasOffsets?: Offsets;
    }) => void;
    private maybeUnfollowRemoteUser;
    /** use when changing scrollX/scrollY/zoom based on user interaction */
    private translateCanvas;
    setToast: (toast: {
        message: string;
        closable?: boolean;
        duration?: number;
    } | null) => void;
    restoreFileFromShare: () => Promise<void>;
    /**
     * adds supplied files to existing files in the appState.
     * NOTE if file already exists in editor state, the file data is not updated
     * */
    addFiles: ExcalidrawImperativeAPI["addFiles"];
    private addMissingFiles;
    updateScene: <K extends keyof AppState>(sceneData: {
        elements?: SceneData["elements"];
        appState?: Pick<AppState, K> | null | undefined;
        collaborators?: SceneData["collaborators"];
        /**
         *  Controls which updates should be captured by the `Store`. Captured updates are emmitted and listened to by other components, such as `History` for undo / redo purposes.
         *
         *  - `CaptureUpdateAction.IMMEDIATELY`: Updates are immediately undoable. Use for most local updates.
         *  - `CaptureUpdateAction.NEVER`: Updates never make it to undo/redo stack. Use for remote updates or scene initialization.
         *  - `CaptureUpdateAction.EVENTUALLY`: Updates will be eventually be captured as part of a future increment.
         *
         * Check [API docs](https://docs.excalidraw.com/docs/@excalidraw/excalidraw/api/props/excalidraw-api#captureUpdate) for more details.
         *
         * @default CaptureUpdateAction.EVENTUALLY
         */
        captureUpdate?: SceneData["captureUpdate"];
    }) => void;
    /**
     * PIZARRA (Plan 5): cambia la escena y lo guarda como UN paso de deshacer,
     * igual que los botones de Excalidraw (la captura se hace al pintar, con la
     * escena tal cual). `updateScene` con `IMMEDIATELY` no sirve para esto: si un
     * elemento se había retocado solo sin pasar por el historial (p. ej. un texto
     * al cargar sus letras), descarta el cambio que se le hace y lo sustituye por
     * la copia vieja. Lo usan las «formas perfectas» y el subrayado inteligente.
     */
    pizarraReemplazarConHistorial: (elements: readonly ExcalidrawElement[], appState?: Pick<AppState, "viewBackgroundColor">) => void;
    /**
     * PIZARRA (Plan 6): lanzar una acción de Excalidraw desde fuera (la barra de
     * las formas), con TODA su lógica: deshacer, texto de dentro, flechas. Solo
     * las de la lista: son las que usa la barra.
     *
     * `ids`: sobre qué elementos (en vez de la selección). Hace falta mientras
     * se escribe dentro de una forma: al empezar a escribir, Excalidraw deja la
     * selección vacía (`handleTextWysiwyg` → `deselectElements`), y el relleno o
     * el borde no llegarían a la forma. La selección de verdad no se toca.
     *
     * `provisional`: se ve, pero aún no ocupa un paso de deshacer (el grosor
     * mientras se arrastra su barra). La llamada normal de después, al soltar,
     * guarda en UN paso todo el cambio desde antes de empezar: el historial
     * compara con su última foto, y lo provisional no la mueve.
     */
    pizarraEjecutarAccion: (name: ActionName, value?: unknown, ids?: readonly string[], opciones?: {
        provisional?: boolean;
    }) => boolean;
    /**
     * PIZARRA (candado): lo BLOQUEADO que hay en ese punto, si no hay nada sin
     * bloquear encima (para Excalidraw, ahí «no hay nada»). También lo usa la
     * Pizarra: arrastrar encima de algo bloqueado no mueve el tablero.
     */
    pizarraBloqueadoEn: (sceneX: number, sceneY: number) => (Readonly<{
        id: string;
        x: number;
        y: number;
        strokeColor: string;
        backgroundColor: string;
        fillStyle: import("../element/types").FillStyle;
        strokeWidth: number;
        strokeStyle: import("../element/types").StrokeStyle;
        roundness: {
            type: import("../element/types").RoundnessType;
            value?: number | undefined;
        } | null;
        roughness: number;
        opacity: number;
        width: number;
        height: number;
        angle: Radians;
        seed: number;
        version: number;
        versionNonce: number;
        index: import("../element/types").FractionalIndex | null;
        isDeleted: boolean;
        groupIds: readonly string[];
        frameId: string | null;
        boundElements: readonly Readonly<{
            id: string;
            type: "text" | "arrow";
        }>[] | null;
        updated: number;
        link: string | null;
        locked: boolean;
        customData?: Record<string, any> | undefined;
    }> & {
        type: "rectangle";
    } & {
        isDeleted: boolean;
    }) | (Readonly<{
        id: string;
        x: number;
        y: number;
        strokeColor: string;
        backgroundColor: string;
        fillStyle: import("../element/types").FillStyle;
        strokeWidth: number;
        strokeStyle: import("../element/types").StrokeStyle;
        roundness: {
            type: import("../element/types").RoundnessType;
            value?: number | undefined;
        } | null;
        roughness: number;
        opacity: number;
        width: number;
        height: number;
        angle: Radians;
        seed: number;
        version: number;
        versionNonce: number;
        index: import("../element/types").FractionalIndex | null;
        isDeleted: boolean;
        groupIds: readonly string[];
        frameId: string | null;
        boundElements: readonly Readonly<{
            id: string;
            type: "text" | "arrow";
        }>[] | null;
        updated: number;
        link: string | null;
        locked: boolean;
        customData?: Record<string, any> | undefined;
    }> & {
        type: "diamond";
    } & {
        isDeleted: boolean;
    }) | (Readonly<{
        id: string;
        x: number;
        y: number;
        strokeColor: string;
        backgroundColor: string;
        fillStyle: import("../element/types").FillStyle;
        strokeWidth: number;
        strokeStyle: import("../element/types").StrokeStyle;
        roundness: {
            type: import("../element/types").RoundnessType;
            value?: number | undefined;
        } | null;
        roughness: number;
        opacity: number;
        width: number;
        height: number;
        angle: Radians;
        seed: number;
        version: number;
        versionNonce: number;
        index: import("../element/types").FractionalIndex | null;
        isDeleted: boolean;
        groupIds: readonly string[];
        frameId: string | null;
        boundElements: readonly Readonly<{
            id: string;
            type: "text" | "arrow";
        }>[] | null;
        updated: number;
        link: string | null;
        locked: boolean;
        customData?: Record<string, any> | undefined;
    }> & {
        type: "ellipse";
    } & {
        isDeleted: boolean;
    }) | (Readonly<{
        id: string;
        x: number;
        y: number;
        strokeColor: string;
        backgroundColor: string;
        fillStyle: import("../element/types").FillStyle;
        strokeWidth: number;
        strokeStyle: import("../element/types").StrokeStyle;
        roundness: {
            type: import("../element/types").RoundnessType;
            value?: number | undefined;
        } | null;
        roughness: number;
        opacity: number;
        width: number;
        height: number;
        angle: Radians;
        seed: number;
        version: number;
        versionNonce: number;
        index: import("../element/types").FractionalIndex | null;
        isDeleted: boolean;
        groupIds: readonly string[];
        frameId: string | null;
        boundElements: readonly Readonly<{
            id: string;
            type: "text" | "arrow";
        }>[] | null;
        updated: number;
        link: string | null;
        locked: boolean;
        customData?: Record<string, any> | undefined;
    }> & Readonly<{
        type: "text";
        fontSize: number;
        fontFamily: number;
        text: string;
        textAlign: string;
        verticalAlign: string;
        containerId: string | null;
        originalText: string;
        autoResize: boolean;
        lineHeight: number & {
            _brand: "unitlessLineHeight";
        };
        richText?: RichText | null | undefined;
    }> & {
        isDeleted: boolean;
    }) | (Readonly<{
        id: string;
        x: number;
        y: number;
        strokeColor: string;
        backgroundColor: string;
        fillStyle: import("../element/types").FillStyle;
        strokeWidth: number;
        strokeStyle: import("../element/types").StrokeStyle;
        roundness: {
            type: import("../element/types").RoundnessType;
            value?: number | undefined;
        } | null;
        roughness: number;
        opacity: number;
        width: number;
        height: number;
        angle: Radians;
        seed: number;
        version: number;
        versionNonce: number;
        index: import("../element/types").FractionalIndex | null;
        isDeleted: boolean;
        groupIds: readonly string[];
        frameId: string | null;
        boundElements: readonly Readonly<{
            id: string;
            type: "text" | "arrow";
        }>[] | null;
        updated: number;
        link: string | null;
        locked: boolean;
        customData?: Record<string, any> | undefined;
    }> & Readonly<{
        type: "line" | "arrow";
        points: readonly LocalPoint[];
        lastCommittedPoint: LocalPoint | null;
        startBinding: import("../element/types").PointBinding | null;
        endBinding: import("../element/types").PointBinding | null;
        startArrowhead: import("../element/types").Arrowhead | null;
        endArrowhead: import("../element/types").Arrowhead | null;
    }> & {
        isDeleted: boolean;
    }) | (Readonly<{
        id: string;
        x: number;
        y: number;
        strokeColor: string;
        backgroundColor: string;
        fillStyle: import("../element/types").FillStyle;
        strokeWidth: number;
        strokeStyle: import("../element/types").StrokeStyle;
        roundness: {
            type: import("../element/types").RoundnessType;
            value?: number | undefined;
        } | null;
        roughness: number;
        opacity: number;
        width: number;
        height: number;
        angle: Radians;
        seed: number;
        version: number;
        versionNonce: number;
        index: import("../element/types").FractionalIndex | null;
        isDeleted: boolean;
        groupIds: readonly string[];
        frameId: string | null;
        boundElements: readonly Readonly<{
            id: string;
            type: "text" | "arrow";
        }>[] | null;
        updated: number;
        link: string | null;
        locked: boolean;
        customData?: Record<string, any> | undefined;
    }> & Readonly<{
        type: "freedraw";
        points: readonly LocalPoint[];
        pressures: readonly number[];
        simulatePressure: boolean;
        lastCommittedPoint: LocalPoint | null;
    }> & {
        isDeleted: boolean;
    }) | (Readonly<{
        id: string;
        x: number;
        y: number;
        strokeColor: string;
        backgroundColor: string;
        fillStyle: import("../element/types").FillStyle;
        strokeWidth: number;
        strokeStyle: import("../element/types").StrokeStyle;
        roundness: {
            type: import("../element/types").RoundnessType;
            value?: number | undefined;
        } | null;
        roughness: number;
        opacity: number;
        width: number;
        height: number;
        angle: Radians;
        seed: number;
        version: number;
        versionNonce: number;
        index: import("../element/types").FractionalIndex | null;
        isDeleted: boolean;
        groupIds: readonly string[];
        frameId: string | null;
        boundElements: readonly Readonly<{
            id: string;
            type: "text" | "arrow";
        }>[] | null;
        updated: number;
        link: string | null;
        locked: boolean;
        customData?: Record<string, any> | undefined;
    }> & Readonly<{
        type: "image";
        fileId: FileId | null;
        status: "error" | "pending" | "saved";
        scale: [number, number];
        crop: import("../element/types").ImageCrop | null;
    }> & {
        isDeleted: boolean;
    }) | (Readonly<{
        id: string;
        x: number;
        y: number;
        strokeColor: string;
        backgroundColor: string;
        fillStyle: import("../element/types").FillStyle;
        strokeWidth: number;
        strokeStyle: import("../element/types").StrokeStyle;
        roundness: {
            type: import("../element/types").RoundnessType;
            value?: number | undefined;
        } | null;
        roughness: number;
        opacity: number;
        width: number;
        height: number;
        angle: Radians;
        seed: number;
        version: number;
        versionNonce: number;
        index: import("../element/types").FractionalIndex | null;
        isDeleted: boolean;
        groupIds: readonly string[];
        frameId: string | null;
        boundElements: readonly Readonly<{
            id: string;
            type: "text" | "arrow";
        }>[] | null;
        updated: number;
        link: string | null;
        locked: boolean;
        customData?: Record<string, any> | undefined;
    }> & {
        type: "frame";
        name: string | null;
    } & {
        isDeleted: boolean;
    }) | (Readonly<{
        id: string;
        x: number;
        y: number;
        strokeColor: string;
        backgroundColor: string;
        fillStyle: import("../element/types").FillStyle;
        strokeWidth: number;
        strokeStyle: import("../element/types").StrokeStyle;
        roundness: {
            type: import("../element/types").RoundnessType;
            value?: number | undefined;
        } | null;
        roughness: number;
        opacity: number;
        width: number;
        height: number;
        angle: Radians;
        seed: number;
        version: number;
        versionNonce: number;
        index: import("../element/types").FractionalIndex | null;
        isDeleted: boolean;
        groupIds: readonly string[];
        frameId: string | null;
        boundElements: readonly Readonly<{
            id: string;
            type: "text" | "arrow";
        }>[] | null;
        updated: number;
        link: string | null;
        locked: boolean;
        customData?: Record<string, any> | undefined;
    }> & {
        type: "magicframe";
        name: string | null;
    } & {
        isDeleted: boolean;
    }) | (Readonly<{
        id: string;
        x: number;
        y: number;
        strokeColor: string;
        backgroundColor: string;
        fillStyle: import("../element/types").FillStyle;
        strokeWidth: number;
        strokeStyle: import("../element/types").StrokeStyle;
        roundness: {
            type: import("../element/types").RoundnessType;
            value?: number | undefined;
        } | null;
        roughness: number;
        opacity: number;
        width: number;
        height: number;
        angle: Radians;
        seed: number;
        version: number;
        versionNonce: number;
        index: import("../element/types").FractionalIndex | null;
        isDeleted: boolean;
        groupIds: readonly string[];
        frameId: string | null;
        boundElements: readonly Readonly<{
            id: string;
            type: "text" | "arrow";
        }>[] | null;
        updated: number;
        link: string | null;
        locked: boolean;
        customData?: Record<string, any> | undefined;
    }> & Readonly<{
        type: "iframe";
        customData?: {
            generationData?: MagicGenerationData | undefined;
        } | undefined;
    }> & {
        isDeleted: boolean;
    }) | (Readonly<{
        id: string;
        x: number;
        y: number;
        strokeColor: string;
        backgroundColor: string;
        fillStyle: import("../element/types").FillStyle;
        strokeWidth: number;
        strokeStyle: import("../element/types").StrokeStyle;
        roundness: {
            type: import("../element/types").RoundnessType;
            value?: number | undefined;
        } | null;
        roughness: number;
        opacity: number;
        width: number;
        height: number;
        angle: Radians;
        seed: number;
        version: number;
        versionNonce: number;
        index: import("../element/types").FractionalIndex | null;
        isDeleted: boolean;
        groupIds: readonly string[];
        frameId: string | null;
        boundElements: readonly Readonly<{
            id: string;
            type: "text" | "arrow";
        }>[] | null;
        updated: number;
        link: string | null;
        locked: boolean;
        customData?: Record<string, any> | undefined;
    }> & Readonly<{
        type: "embeddable";
    }> & {
        isDeleted: boolean;
    }) | (Readonly<{
        id: string;
        x: number;
        y: number;
        strokeColor: string;
        backgroundColor: string;
        fillStyle: import("../element/types").FillStyle;
        strokeWidth: number;
        strokeStyle: import("../element/types").StrokeStyle;
        roundness: {
            type: import("../element/types").RoundnessType;
            value?: number | undefined;
        } | null;
        roughness: number;
        opacity: number;
        width: number;
        height: number;
        angle: Radians;
        seed: number;
        version: number;
        versionNonce: number;
        index: import("../element/types").FractionalIndex | null;
        isDeleted: boolean;
        groupIds: readonly string[];
        frameId: string | null;
        boundElements: readonly Readonly<{
            id: string;
            type: "text" | "arrow";
        }>[] | null;
        updated: number;
        link: string | null;
        locked: boolean;
        customData?: Record<string, any> | undefined;
    }> & {
        type: "selection";
    } & {
        isDeleted: boolean;
    }) | null;
    /**
     * PIZARRA (candado, como Miro): un CLIC en algo bloqueado lo elige, para que
     * la barra de encima enseñe el candado y se pueda desbloquear. Lo llama la
     * Pizarra al soltar un clic (no un arrastre: arrastrar encima de lo
     * bloqueado sigue moviendo el tablero, que es lo que se quiere con un fondo
     * bloqueado). Elegido no se mueve ni se estira (eso ya lo impide
     * Excalidraw), ni se cambia con el teclado (`pizarraBloqueo.ts`).
     */
    pizarraElegirBloqueado: (sceneX: number, sceneY: number) => boolean;
    /**
     * PIZARRA (Plan 8): «crece solo». El grupo (marco) de cada uno de esos
     * elementos se estira si algo de lo que tiene dentro sobresale, hasta que
     * quepa entero con 16 de margen. Solo crece, nunca encoge. Sin paso propio
     * de deshacer: va en el de lo que lo provocó (se llama antes de guardarlo).
     * `excluir`: grupos que no (los que se están estirando a mano: si se encoge
     * uno, lo que queda cortado no lo vuelve a estirar).
     */
    pizarraCrecerGrupos: (ids: Iterable<string>, excluir?: ReadonlySet<string>) => boolean;
    /** PIZARRA (Plan 8): el «soltar» de Excalidraw y, justo después, «crece solo». */
    private pizarraSoltarConGrupos;
    /** PIZARRA (Plan 8): escribir el nombre de un grupo (el lápiz, su barra). */
    pizarraEditarNombreGrupo: (id: string) => boolean;
    /**
     * PIZARRA (Plan 8): desagrupar: fuera el recuadro; lo de dentro se queda en
     * su sitio y elegido. En UN paso de deshacer. Sin `ids`, los grupos elegidos.
     */
    pizarraDesagrupar: (ids?: readonly string[]) => boolean;
    /**
     * PIZARRA (Plan 8): plegar (una barra de 240 × 40; lo de dentro no se ve, no
     * se toca y no sale al exportar) o desplegar (vuelve a su tamaño exacto). Lo
     * de dentro no se mueve ni cambia: solo se esconde. UN paso de deshacer; el
     * grupo queda elegido.
     */
    pizarraPlegarGrupo: (id: string, plegar: boolean) => boolean;
    /** PIZARRA (Plan 8): el grupo plegado (una carpeta) o desplegado, sin guardarlo. */
    private pizarraGrupoPlegadoONo;
    /**
     * PIZARRA (Plan 8): la lista de grupos: lleva la pizarra hasta el grupo (sin
     * pasar del 100 %) y lo elige.
     */
    /**
     * PIZARRA (Plan 23): qué letras del nombre de un grupo cubre una raya del
     * subrayador (`puntos`, en coordenadas de la escena). Con el grupo plegado, el
     * nombre va en la carpeta (lo mide la Pizarra con la letra de su dibujo, en
     * element/pizarraGrupo.ts); desplegado, lo pinta el DOM y se mide como lo dejó
     * el navegador. Devuelve el tramo sobre el nombre que se ve.
     */
    pizarraTramoDeNombreGrupo: (id: string, puntos: readonly (readonly [number, number])[]) => {
        desde: number;
        hasta: number;
    } | null;
    pizarraIrAGrupo: (id: string) => boolean;
    /**
     * PIZARRA (Plan 8): lo que hace un CLIC (no un arrastre) en un grupo. Lo
     * llama la Pizarra al soltar (components/useClicBloqueado.ts):
     * - en la barra de un grupo plegado: lo despliega;
     * - en un hueco de un grupo (Excalidraw no tocó nada): lo elige. Arrastrar
     *   desde un hueco sigue moviendo el tablero; por eso no es de Excalidraw,
     *   que no sabe distinguir ahí un clic de un arrastre.
     * `true` si hizo algo.
     */
    pizarraElegirGrupoEn: (sceneX: number, sceneY: number) => boolean;
    /**
     * PIZARRA (notas, Plan 17): terminar de escribir como con Escape (se guarda
     * el texto y queda elegida su caja), sin depender de que la tecla llegue: la
     * barra de las formas se come el Escape si tiene una ventanita abierta. Lo usa
     * el Tab de las formas (components/formas/useTabFormas.ts). `false` si no se
     * estaba escribiendo.
     */
    pizarraTerminarTexto: () => boolean;
    /**
     * PIZARRA (Plan 6): empezar a escribir dentro de una forma, como al pulsar
     * Enter con ella seleccionada (la rama de Enter de `onKeyDown`).
     */
    pizarraEditarTexto: (containerId: string) => boolean;
    /**
     * PIZARRA (Plan 6): el «+» de los lados de una forma, como Miro. Lo mismo que
     * Ctrl+flecha y soltar Ctrl (`onKeyDown` y `onKeyUp`), pero de una vez: otra
     * forma igual (sin su texto), seleccionada, en UN paso de deshacer. Desde
     * el Plan 17, SIN flecha que las una (la pone el usuario si la quiere).
     * Devuelve el id de la nueva, o `null`.
     */
    pizarraCrearNodoEnlazado: (direction: ReturnType<typeof getLinkDirectionFromKey>, desdeId?: string) => string | null;
    /**
     * PIZARRA (Plan 6): «Cambiar forma» entre rectángulo, óvalo y rombo, sin
     * perder el texto ni las flechas: el texto se vuelve a partir para su hueco
     * nuevo (distinto en cada forma) y las flechas enganchadas se recolocan en el
     * borde nuevo. En UN paso de deshacer.
     */
    pizarraCambiarTipo: (ids: readonly string[], type: "rectangle" | "ellipse" | "diamond", rounded: boolean, silueta?: PizarraSiluetaId | null) => boolean;
    /**
     * PIZARRA (Plan 13): ¿esta forma puede llevar foto dentro? Rectángulos
     * (también los de silueta), círculos, rombos y las formas de dibujo; no las
     * notas, las piezas (icono, gráfico, tabla) ni lo bloqueado.
     */
    pizarraAdmiteFoto: (element: ExcalidrawElement | null | undefined) => boolean;
    /**
     * PIZARRA (Plan 18): una imagen PREPARADA como las que se sueltan en la
     * pizarra (`initializeImage`: el SVG limpiado, su id por su contenido,
     * reducida a 1440 px y con el tope de 4 MB), SIN meterla todavía: la usan la
     * foto de una forma (abajo) y el MCP (components/mcp/, que la mete con su
     * tanda en UN paso de deshacer). Con su tamaño natural (el de la reducida).
     */
    pizarraPrepararImagen: (imageFile: File) => Promise<{
        archivo: BinaryFileData;
        ancho: number;
        alto: number;
    } | {
        error: string;
    }>;
    /**
     * PIZARRA (Plan 13): una FOTO dentro de esas formas (element/pizarraFoto.ts),
     * en UN paso de deshacer. Con `imageFile`, esa foto (reducida y con su id,
     * como una imagen normal: `initializeImage`); con `null`, el hueco vacío
     * («Una foto», «Quitar foto»). El relleno pasa a gris liso: así el hueco se
     * ve, se coge por dentro y sale en la miniatura aunque la foto no esté.
     */
    pizarraPonerFoto: (ids: readonly string[], imageFile: File | null) => Promise<boolean>;
    /**
     * PIZARRA (Plan 7): ¿el punto cae en el texto de esa flecha?
     */
    private pizarraEnSuTexto;
    /**
     * PIZARRA (Plan 7): dónde está de verdad un texto. El de una flecha lo
     * coloca Excalidraw al PINTARLO (`getBoundTextElementPosition`); su x/y
     * guardado se queda viejo al mover la flecha, así que no sirve para saber
     * si el ratón está encima.
     */
    private pizarraSitioTexto;
    /**
     * PIZARRA (Plan 7): el texto de flecha que se coge al pulsar ahí (el de más
     * arriba), o `null`: con teclas pulsadas, algo bloqueado, en un grupo que no
     * se está editando (se mueve el grupo entero) o junto a una punta de la
     * flecha (las puntas ganan).
     */
    private pizarraEtiquetaEn;
    /**
     * PIZARRA (Plan 7): llevar el texto de la flecha a la fracción del largo
     * que toca con el ratón (a partir de 4 px, y entre el 5 % y el 95 %). Se
     * guarda en `customData.pizarraPosicionTexto` del texto (un objeto NUEVO,
     * para que el deshacer lo vea) y se mueve su x/y.
     */
    private pizarraMoverEtiqueta;
    /**
     * PIZARRA (Plan 7): la caja donde saldría la forma nueva del «+» de ese lado
     * (sin crear nada), para la vista previa en gris. `null` si no tiene «+».
     */
    pizarraDondeNodoEnlazado: (id: string, direction: PizarraLado) => {
        x: number;
        y: number;
        width: number;
        height: number;
    } | null;
    /**
     * PIZARRA (Plan 7): a qué se uniría una flecha soltada en ese punto del
     * lienzo, con las mismas reglas con las que la herramienta Flecha se engancha
     * (cerca del borde o dentro; entre varias, la más pequeña). Sin `excluirId`
     * (la de origen), ni marcos, ni nada bloqueado.
     */
    pizarraFormaParaUnir: (sceneX: number, sceneY: number, excluirId?: string) => NonDeleted<ExcalidrawBindableElement> | null;
    /**
     * PIZARRA (Plan 7): une la forma `origenId` (por el lado de su «+») con otra
     * que ya está (`{ id, lado }`) o con una NUEVA (`{ elemento, lado }`, que se
     * mete en la escena), con una flecha en codo enganchada a las dos. Todo en UN
     * paso de deshacer, con la selección: la flecha si la otra ya estaba (como
     * Miro), la forma nueva si se ha creado. La nueva entra en el marco donde cae
     * su centro. Devuelve los ids, o `null` si no se puede.
     */
    pizarraConectar: (origenId: string, ladoOrigen: PizarraLado, destino: {
        id: string;
        lado: PizarraLado;
    } | {
        elemento: ExcalidrawElement;
        lado: PizarraLado;
    }, opciones?: {
        carril?: number;
        texto?: {
            texto: string;
            fontSize: number;
            fontFamily: FontFamilyValues;
            strokeColor: string;
            richText?: RichText | null;
        };
    }) => {
        flechaId: string;
        nuevoId: string | null;
    } | null;
    /**
     * PIZARRA (Plan 7): «Cambiar forma» cuando no se puede con
     * `pizarraCambiarTipo` (las de dibujo son líneas: de triángulo a estrella o
     * de estrella a rectángulo cambia el tipo de pieza). Cada pieza `nuevo` ocupa
     * el sitio de su `viejoId` CONSERVANDO su id, sus flechas, su grupo, su marco
     * y su capa; las flechas se recolocan en el borde nuevo. Todas en UN paso de
     * deshacer. No sirve si una vieja tiene texto y su nueva no lo admite.
     */
    pizarraSustituirForma: (cambios: readonly {
        viejoId: string;
        nuevo: ExcalidrawElement;
    }[]) => boolean;
    /**
     * PIZARRA (páginas): el deshacer, la «memoria» del almacén (su foto, que
     * nunca se modifica: se sustituye) y la huella de cada página que se ha
     * dejado en esta sesión. Al volver, se le devuelven solo si su dibujo es
     * EXACTAMENTE el que se dejó; si no, empieza con el deshacer vacío.
     */
    private pizarraPaginas;
    /** PIZARRA (páginas): cada cambio de página, para no medir letras tarde. */
    private pizarraToquePagina;
    /**
     * PIZARRA (páginas): cambia TODA la escena por la de otra página, sin paso
     * de deshacer y sin dejar nada de la anterior (selección, escritura, menús).
     * `dejar`: la página que se deja (su deshacer y su memoria se guardan aparte);
     * `elementos`: los de la nueva, ya restaurados (los de una página visitada, tal
     * cual se dejaron, borrados incluidos); `vista`: su zoom y su sitio (null =
     * encuadrar lo que hay). Devuelve `false` a mitad de un gesto (arrastrando,
     * dibujando, escribiendo, con una línea de varios puntos): quien llama termina
     * el texto o la línea (`pizarraTerminarTexto`, acción `finalize`) y reintenta.
     */
    pizarraCambiarPagina: (opciones: {
        dejar: string;
        poner: string;
        elementos: readonly ExcalidrawElement[];
        vista: {
            scrollX: number;
            scrollY: number;
            zoom: number;
        } | null;
        appState?: Partial<Pick<AppState, "viewBackgroundColor" | "gridModeEnabled" | "gridSize" | "gridStep">>;
    }) => boolean;
    /** PIZARRA (páginas): olvida el deshacer guardado de una página (borrada). */
    pizarraOlvidarPagina: (clave: string) => void;
    /** PIZARRA (páginas): si hay algo que deshacer y que rehacer (la franja). */
    pizarraHistorial: () => {
        deshacer: boolean;
        rehacer: boolean;
    };
    /** PIZARRA (páginas): avisa cuando cambian las pilas del deshacer. */
    onPizarraHistorial: (cb: (estado: {
        deshacer: boolean;
        rehacer: boolean;
    }) => void) => UnsubscribeCallback;
    /**
     * PIZARRA (Plan 7): donde sale (o llega) una flecha por ese lado de un
     * elemento, con la separación de las flechas del «+»: el medio del lado,
     * girado con él, y en las formas de dibujo, en su contorno. Para la guía que
     * sigue al ratón al arrastrar un «+» (la MISMA cuenta que la flecha de
     * verdad). `sinSeparacion`: justo en el borde (el punto azul).
     */
    pizarraPuntoDeLado: (id: string, lado: PizarraLado, sinSeparacion?: boolean) => {
        x: number;
        y: number;
    } | null;
    private triggerRender;
    /**
     * @returns whether the menu was toggled on or off
     */
    toggleSidebar: ({ name, tab, force, }: {
        name: SidebarName | null;
        tab?: string | undefined;
        force?: boolean | undefined;
    }) => boolean;
    private updateCurrentCursorPosition;
    getEditorUIOffsets: () => Offsets;
    /**
     * PIZARRA (2026-09-28): lo que tapa la interfaz por cada lado, para encajar
     * (Mayús+1, Mayús+2, el botón «Encajar todo»…) donde se ve de verdad:
     * - arriba: lo más bajo de la fila de arriba (el menú, «Guardado»);
     * - a la izquierda: el panel de estilo y lo que la Pizarra marca con
     *   `data-pizarra-izquierda` (su barra de herramientas y los «Apuntes»);
     * - abajo: lo que la Pizarra marca con `data-pizarra-abajo` (su barra en
     *   el móvil, en horizontal);
     * - a la derecha: la barra lateral (la biblioteca), si está abierta.
     * Y 16 px de aire, como Excalidraw. Medido desde el lienzo, no la ventana.
     * La barra de herramientas de Excalidraw (`.App-toolbar`) YA NO se mide
     * (Plan 12): la Pizarra la esconde con `visibility` (sigue midiendo) y en
     * el móvil hay otra `.App-toolbar`, la fila del menú.
     */
    pizarraMargenes: () => Offsets;
    /**
     * PIZARRA (2026-09-28): el botón «Encajar todo» de la franja (traído de AI
     * Studio): lo mismo que Mayús+1 (`zoomToFit`: todo lo de la página, sin
     * pasar del 100 % y sin lo escondido en un grupo plegado), pero animado,
     * como allí (200 ms). `false` si la página está vacía.
     */
    pizarraEncajarTodo: () => boolean;
    private onKeyDown;
    private onKeyUp;
    private isToolSupported;
    setActiveTool: (tool: (({
        type: Exclude<ToolType, "image">;
    } | {
        type: Extract<ToolType, "image">;
        insertOnCanvasDirectly?: boolean;
    }) | {
        type: "custom";
        customType: string;
    }) & {
        locked?: boolean;
    }) => void;
    setOpenDialog: (dialogType: AppState["openDialog"]) => void;
    private setCursor;
    private resetCursor;
    /**
     * returns whether user is making a gesture with >= 2 fingers (points)
     * on o touch screen (not on a trackpad). Currently only relates to Darwin
     * (iOS/iPadOS,MacOS), but may work on other devices in the future if
     * GestureEvent is standardized.
     */
    private isTouchScreenMultiTouchGesture;
    getName: () => string;
    private onGestureStart;
    private onGestureChange;
    private onGestureEnd;
    private handleTextWysiwyg;
    private deselectElements;
    private getTextElementAtPosition;
    private getElementAtPosition;
    private getElementsAtPosition;
    private getElementHitThreshold;
    private hitElement;
    private getTextBindableContainerAtPosition;
    private startTextEditing;
    private startImageCropping;
    private finishImageCropping;
    private handleCanvasDoubleClick;
    private getElementLinkAtPosition;
    private redirectToLink;
    private getTopLayerFrameAtSceneCoords;
    /**
     * PIZARRA (grupos dentro de grupos): el grupo donde caerá lo que se está
     * arrastrando: el más interior bajo el punto, sin contar los grupos que se
     * arrastran ni los de dentro de ellos, y donde quepan sin pasar de 5 niveles.
     * Un GRUPO arrastrado solo entra en otro si cabe ENTERO dentro (no basta con
     * que lo toque, como una forma): así, mover un grupo grande por encima de uno
     * pequeño no lo mete dentro sin querer.
     */
    private pizarraGrupoDestinoEn;
    private handleCanvasPointerMove;
    /**
     * PIZARRA (Plan 17): el borrador «A trozos» (pizarraBorrador.ts) en esta
     * pasada: los trazos a mano que ha tocado (su original, sus puntos absolutos
     * y densificados, lo que la goma ya se ha llevado y los trozos que hay ahora
     * en la pizarra en su lugar). Se hace todo sin paso de deshacer y al SOLTAR
     * se apunta como UNO (`pizarraGomaTerminar`).
     */
    private pizarraGoma;
    /** PIZARRA (Plan 17): la goma pasa por el tramo a-b (en la pizarra). */
    private pizarraGomaPasar;
    /**
     * PIZARRA (Plan 17): al soltar, lo borrado a trozos en UN paso de deshacer. La
     * foto de «antes» se pone aquí, a mano (cada trazo tocado, entero; sin
     * trozos): si algo la hubiera puesto a mitad de la pasada (un `updateScene`
     * que no se deshace), el paso de deshacer traería los trozos intermedios en
     * vez del trazo entero.
     */
    private pizarraGomaTerminar;
    private handleEraser;
    private handleTouchMove;
    handleHoverSelectedLinearElement(linearElementEditor: LinearElementEditor, scenePointerX: number, scenePointerY: number): void;
    /**
     * PIZARRA: si en ese punto hay una palabra con enlace (de un texto con
     * formato), la abre en una pestaña nueva y devuelve `true`.
     */
    private openRichTextLinkAt;
    /**
     * PIZARRA: la palabra con enlace que hay en un punto de la pizarra (de un
     * texto con formato; lo de encima primero, sin lo escondido en un grupo
     * plegado ni el texto que se está escribiendo), con su caja en coordenadas
     * del texto sin girar. La usan Ctrl + clic y `pizarraEnlaceEn`.
     */
    private pizarraEnlaceEnEscena;
    /**
     * PIZARRA (botón «Texto», opción A): la palabra con enlace que hay bajo el
     * ratón (coordenadas de la ventana), para el letrerito con «Abrir» que sale
     * al pasar por encima: su enlace, el punto más alto y el más bajo de la
     * palabra en la ventana (con el texto girado, de su caja girada; los dos en
     * el medio a lo ancho) y de qué texto es (`id`). `null` si no hay ninguna.
     */
    pizarraEnlaceEn: (clientX: number, clientY: number) => {
        id: string;
        link: string;
        arriba: {
            x: number;
            y: number;
        };
        abajo: {
            x: number;
            y: number;
        };
    } | null;
    private handleCanvasPointerDown;
    private handleCanvasPointerUp;
    private maybeOpenContextMenuAfterPointerDownOnTouchDevices;
    private resetContextMenuTimer;
    /**
     * pointerup may not fire in certian cases (user tabs away...), so in order
     * to properly cleanup pointerdown state, we need to fire any hanging
     * pointerup handlers manually
     */
    private maybeCleanupAfterMissingPointerUp;
    handleCanvasPanUsingWheelOrSpaceDrag: (event: React.PointerEvent<HTMLElement> | MouseEvent) => boolean;
    private updateGestureOnPointerDown;
    private initialPointerDownState;
    private handleDraggingScrollBar;
    private clearSelectionIfNotUsingSelection;
    /**
     * @returns whether the pointer event has been completely handled
     */
    private handleSelectionOnPointerDown;
    private isASelectedElement;
    private isHittingCommonBoundingBoxOfSelectedElements;
    private handleTextOnPointerDown;
    private handleFreeDrawElementOnPointerDown;
    insertIframeElement: ({ sceneX, sceneY, width, height, }: {
        sceneX: number;
        sceneY: number;
        width: number;
        height: number;
    }) => NonDeleted<ExcalidrawIframeElement>;
    insertEmbeddableElement: ({ sceneX, sceneY, link, }: {
        sceneX: number;
        sceneY: number;
        link: string;
    }) => NonDeleted<ExcalidrawEmbeddableElement> | undefined;
    private createImageElement;
    private handleLinearElementOnPointerDown;
    private getCurrentItemRoundness;
    private createGenericElementOnPointerDown;
    private createFrameElementOnPointerDown;
    private maybeCacheReferenceSnapPoints;
    private maybeCacheVisibleGaps;
    private onKeyDownFromPointerDownHandler;
    private onKeyUpFromPointerDownHandler;
    private onPointerMoveFromPointerDownHandler;
    private handlePointerMoveOverScrollbars;
    private onPointerUpFromPointerDownHandler;
    private restoreReadyToEraseElements;
    private eraseElements;
    private initializeImage;
    /**
     * inserts image into elements array and rerenders
     */
    insertImageElement: (imageElement: ExcalidrawImageElement, imageFile: File, showCursorImagePreview?: boolean) => Promise<NonDeleted<InitializedExcalidrawImageElement> | null | undefined>;
    private setImagePreviewCursor;
    private onImageAction;
    initializeImageDimensions: (imageElement: ExcalidrawImageElement, forceNaturalSize?: boolean) => void;
    /** updates image cache, refreshing updated elements and/or setting status
        to error for images that fail during <img> element creation */
    private updateImageCache;
    /** adds new images to imageCache and re-renders if needed */
    private addNewImagesToImageCache;
    /** generally you should use `addNewImagesToImageCache()` directly if you need
     *  to render new images. This is just a failsafe  */
    private scheduleImageRefresh;
    private updateBindingEnabledOnPointerMove;
    private maybeSuggestBindingAtCursor;
    private maybeSuggestBindingsForLinearElementAtCoords;
    private clearSelection;
    private handleInteractiveCanvasRef;
    private handleAppOnDrop;
    loadFileToCanvas: (file: File, fileHandle: FileSystemHandle | null) => Promise<void>;
    private handleCanvasContextMenu;
    private maybeDragNewGenericElement;
    private maybeHandleCrop;
    private maybeHandleResize;
    private getContextMenuItems;
    private handleWheel;
    private getTextWysiwygSnappedToCenterPosition;
    private savePointer;
    private resetShouldCacheIgnoreZoomDebounced;
    private updateDOMRect;
    refresh: () => void;
    private getCanvasOffsets;
    private updateLanguage;
}
declare global {
    interface Window {
        h: {
            scene: Scene;
            elements: readonly ExcalidrawElement[];
            state: AppState;
            setState: React.Component<any, AppState>["setState"];
            app: InstanceType<typeof App>;
            history: History;
            store: Store;
        };
    }
}
export declare const createTestHook: () => void;
export default App;
