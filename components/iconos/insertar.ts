import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { meterPieza } from "../piezas/insertar";
import { coloresDelTema } from "../temas/eleccion";
import type { Trazos } from "./datos";

/**
 * Poner un ICONO (Plan 13): en el centro de lo que se ve, 48 px en pantalla con
 * cualquier zoom, elegido, en UN paso de deshacer. Lleva sus trazos DENTRO
 * (`customData.pizarraIcono`): se ve nítido con cualquier zoom y no necesita
 * pedir nada para dibujarse. Su color es el del elemento (`strokeColor`).
 */
export const LADO_ICONO = 48;

export const insertarIcono = (api: ExcalidrawImperativeAPI, nombre: string, peso: string, trazos: Trazos) =>
  meterPieza(api, {
    ancho: LADO_ICONO,
    alto: LADO_ICONO,
    strokeColor: coloresDelTema()?.tinta ?? "#1b1b1f",
    customData: { pizarraIcono: { nombre, peso, trazos } },
  });
