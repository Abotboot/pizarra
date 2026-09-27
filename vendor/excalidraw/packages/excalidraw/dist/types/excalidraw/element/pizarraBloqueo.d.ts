import type { Action } from "../actions/types";
import type { AppState } from "../types";
import type { ExcalidrawElement } from "./types";
/** ¿Hay algo elegido y está TODO bloqueado? */
export declare const pizarraSeleccionBloqueada: (elements: readonly ExcalidrawElement[], appState: Pick<AppState, "selectedElementIds">) => boolean;
/**
 * ¿Este atajo cambia lo elegido? Las acciones «de elemento» de Excalidraw
 * (borrar, duplicar, cortar, girar, capas, estilo…), las del enlace y las del
 * texto con formato de la Pizarra (negrita, cursiva…).
 */
export declare const pizarraCambiaLoElegido: (action: Action) => boolean;
