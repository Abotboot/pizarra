import type { LaserPointerOptions } from "@excalidraw/laser-pointer";
import type { AnimationFrameHandler } from "./animation-frame-handler";
import type App from "./components/App";
export interface Trail {
    start(container: SVGSVGElement): void;
    stop(): void;
    startPath(x: number, y: number): void;
    addPointToPath(x: number, y: number): void;
    endPath(): void;
}
export interface AnimatedTrailOptions {
    fill: (trail: AnimatedTrail) => string;
    /**
     * PIZARRA (2026-09-28): opciones propias de CADA estela, al empezarla (las
     * del panel del láser). Con `vivo`, sus puntos no se apagan hasta soltar.
     */
    pizarraAlEmpezar?: () => Partial<LaserPointerOptions> & {
        vivo?: boolean;
    };
}
export declare class AnimatedTrail implements Trail {
    private animationFrameHandler;
    private app;
    private options;
    private currentTrail?;
    private pastTrails;
    private container?;
    private trailElement;
    /** PIZARRA: la estela de ahora no se apaga hasta soltar (modo «mientras»). */
    private pizarraVivo;
    constructor(animationFrameHandler: AnimationFrameHandler, app: App, options: Partial<LaserPointerOptions> & Partial<AnimatedTrailOptions>);
    get hasCurrentTrail(): boolean;
    hasLastPoint(x: number, y: number): boolean;
    start(container?: SVGSVGElement): void;
    stop(): void;
    startPath(x: number, y: number): void;
    addPointToPath(x: number, y: number): void;
    /** PIZARRA: la «hora» de un punto: la de ahora, o «viva» hasta soltar. */
    private pizarraHora;
    endPath(): void;
    private update;
    private onFrame;
    private drawTrail;
}
