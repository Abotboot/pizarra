import type { ExcalidrawArrowElement, ExcalidrawElement } from "./types";
import type { AppState } from "../types";
/**
 * Engancha `flecha` (una COPIA que aún no está en la escena) a las cajas de
 * `elementos` (la escena). Devuelve la flecha enganchada y COPIAS de las cajas
 * con la flecha apuntada en sus `boundElements`: las de la escena no se tocan
 * (si se mutaran, el cambio se saldría del paso de deshacer). Vacío si no
 * engancha nada.
 */
export declare const pizarraEngancharFlecha: (flecha: ExcalidrawArrowElement, elementos: readonly ExcalidrawElement[], zoom: AppState["zoom"], fijos?: {
    inicio?: string | null;
    fin?: string | null;
}) => {
    flecha: ExcalidrawArrowElement;
    cajas: ExcalidrawElement[];
};
