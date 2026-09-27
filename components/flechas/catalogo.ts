import type { AppState } from "@excalidraw/excalidraw/types";

/**
 * Las flechas del botón «Flecha» de la barra nueva (2026-09-27, como Formas;
 * elegido por Alejandro sobre maqueta: 1 B panel de tipos, 2 C un clic pone una
 * flecha normal, 3 A barra encima completa, 4 A cinco puntas). La «Línea» es
 * una flecha SIN puntas: el botón «Línea» de la barra se quitó (opción A).
 */

/** Recta, curva o en codo: el `arrowType` de Excalidraw. */
export type TipoFlecha = AppState["currentItemArrowType"];
/** Una punta de Excalidraw, o `null` (sin punta). */
export type Punta = AppState["currentItemEndArrowhead"];

export type IdFlecha = "linea" | "recta" | "curva" | "codo";

type Flecha = { id: IdFlecha; nombre: string; tipo: TipoFlecha; conPunta: boolean };

/** En el orden del panel. */
export const FLECHAS: readonly Flecha[] = [
  { id: "linea", nombre: "Línea", tipo: "sharp", conPunta: false },
  { id: "recta", nombre: "Recta", tipo: "sharp", conPunta: true },
  { id: "curva", nombre: "Curva", tipo: "round", conPunta: true },
  { id: "codo", nombre: "En codo", tipo: "elbow", conPunta: true },
];

export const FLECHA_POR_ID: ReadonlyMap<IdFlecha, Flecha> = new Map(FLECHAS.map((f) => [f.id, f]));

export const esIdFlecha = (valor: unknown): valor is IdFlecha => FLECHAS.some((f) => f.id === valor);

/** Los tipos que se pueden cambiar en una flecha ya puesta (la barra de encima). */
export const TIPOS: readonly { tipo: TipoFlecha; nombre: string; id: IdFlecha }[] = [
  { tipo: "sharp", nombre: "Recta", id: "recta" },
  { tipo: "round", nombre: "Curva", id: "curva" },
  { tipo: "elbow", nombre: "En codo", id: "codo" },
];

/** Las 5 puntas (opción 4 A: las que se usan de verdad). */
export const PUNTAS: readonly { valor: Punta; nombre: string }[] = [
  { valor: null, nombre: "Sin punta" },
  { valor: "arrow", nombre: "Flecha" },
  { valor: "triangle", nombre: "Triángulo" },
  { valor: "circle", nombre: "Punto" },
  { valor: "bar", nombre: "Raya" },
];
