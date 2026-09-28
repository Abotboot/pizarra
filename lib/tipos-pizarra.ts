/**
 * Tipos compartidos entre el servidor (lib/pizarras.ts) y el lienzo. Aquí NO
 * hay código de Supabase, así que el navegador puede importarlos sin riesgo.
 */

import type { Notas } from "./apuntes";

/**
 * El documento TAL CUAL lo prepara Excalidraw para base de datos
 * (`serializeAsJSON(…, "database")`): se guarda y se devuelve entero, sin
 * pasar por una estructura cerrada (Golden Rule #3).
 */
export type Documento = { elements: unknown[]; appState: Record<string, unknown> } & Record<string, unknown>;

/** Dónde lo dejaste. Excalidraw no guarda esto en base de datos: va aparte. */
export type Vista = { scrollX: number; scrollY: number; zoom: number };

/** Lo que se necesita para LISTAR: nada del documento (Golden Rule #8). */
export type PizarraResumen = {
  id: string;
  nombre: string;
  carpetaId: string | null;
  favorita: boolean;
  version: number;
  creadaEn: string;
  actualizadaEn: string;
  borradaEn: string | null;
};

export type Carpeta = { id: string; nombre: string };

export type Filtro =
  | { tipo: "todas" }
  | { tipo: "favoritas" }
  | { tipo: "carpeta"; id: string }
  | { tipo: "papelera" };

/** Lo que el lienzo necesita para abrir una pizarra. */
export type PizarraInicial = {
  id: string;
  nombre: string;
  documento: Documento;
  vista: Vista | null;
  version: number;
  actualizadaEn: string;
  /** Sus «Apuntes» (Plan 10); `null` si nunca se escribió nada. */
  notas: Notas | null;
};
