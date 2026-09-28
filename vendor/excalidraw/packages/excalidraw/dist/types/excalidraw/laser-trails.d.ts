import type { Trail } from "./animated-trail";
import { AnimatedTrail } from "./animated-trail";
import type { AnimationFrameHandler } from "./animation-frame-handler";
import type App from "./components/App";
export declare class LaserTrails implements Trail {
    private animationFrameHandler;
    private app;
    localTrail: AnimatedTrail;
    private collabTrails;
    private container?;
    constructor(animationFrameHandler: AnimationFrameHandler, app: App);
    /**
     * PIZARRA: las opciones de una estela nueva. Con los ajustes de fábrica (4
     * px, 1 s) es la cuenta de Excalidraw: se apaga por el tiempo (1 s) y por el
     * largo (50 puntos). Con otra duración, las dos cosas en proporción. En modo
     * «mientras», nada se apaga hasta soltar (`PIZARRA_LASER_VIVO`) y al soltar
     * se desvanece entera en medio segundo.
     */
    private pizarraOpciones;
    private getTrailOptions;
    startPath(x: number, y: number): void;
    addPointToPath(x: number, y: number): void;
    endPath(): void;
    start(container: SVGSVGElement): void;
    stop(): void;
    onFrame(): void;
    private updateCollabTrails;
}
