/**
 * Lo que se elige en «Pasar a texto» del estuche de Dibujo, al alcance del
 * recolector (`usePasarATexto`). El estuche lo pone al cambiar; el recolector
 * lo mira al cerrarse cada trazo (¿encendido?) y al convertir (letra y tamaño).
 *
 * Vive aparte porque el recolector está en `Pizarra.tsx`, no en el estuche: si
 * escribes una palabra y pulsas Escape (el estuche se cierra), la palabra se
 * tiene que leer igual.
 */

/**
 * «escrito» = como lo escribes: del tamaño de tu letra y con la letra a mano de
 * la Pizarra (Excalifont). «gusto» = a tu gusto: la letra y el tamaño elegidos.
 * Aprobado por Alejandro sobre maqueta (opción A + «primero eliges cómo sale»).
 */
export type ModoTexto = "escrito" | "gusto";

export type AjustesTexto = {
  activo: boolean;
  modo: ModoTexto;
  /** El número de la fuente de Excalidraw (`FONT_FAMILY`). */
  letra: number;
  tamano: number;
};

let ajustes: AjustesTexto = { activo: false, modo: "escrito", letra: 5, tamano: 24 };

export const setPasarATexto = (nuevos: AjustesTexto) => {
  ajustes = nuevos;
};

export const getPasarATexto = (): AjustesTexto => ajustes;
