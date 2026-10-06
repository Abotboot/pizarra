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

/** `padreId`: la carpeta de la que cuelga (`null` = en la raíz; el árbol, en lib/carpetas.ts). */
export type Carpeta = { id: string; nombre: string; padreId: string | null };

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

/**
 * Una PÁGINA de una pizarra (2026-09-28, como Canva): lo que se ve en la
 * franja de abajo. El `orden` decide la posición (empate: el id); la versión,
 * como la de la pizarra, es para no pisar otra pestaña.
 */
export type PaginaResumen = {
  id: string;
  orden: number;
  titulo: string;
  bloqueada: boolean;
  version: number;
};

/** Una página entera: su dibujo y dónde se dejó (cada página, su zoom). */
export type Pagina = PaginaResumen & { documento: Documento; vista: Vista | null };

/** Lo que el lienzo recibe al abrir una pizarra: todas sus páginas, en orden. */
export type PizarraConPaginas = { id: string; nombre: string; paginas: Pagina[] };
