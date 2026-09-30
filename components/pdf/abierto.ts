"use client";

import { useSyncExternalStore } from "react";

/**
 * Qué PDF se está leyendo y dónde (Plan 22, 2026-10-01): «encima de la ficha»
 * (A) o «al lado», en el panel de la derecha (C). Uno a la vez. Lo leen la capa
 * de los adjuntos (la A y el contorno de la ficha), el panel (la C) y la barra
 * de encima de la ficha. Y la última página vista de cada uno: al pasar de A a
 * C, o al revés, se sigue en la misma.
 */

export type ModoPdf = "ficha" | "lado";
export type LecturaPdf = { id: string; modo: ModoPdf };

let actual: LecturaPdf | null = null;
const oyentes = new Set<() => void>();
const paginas = new Map<string, number>();

const avisar = () => oyentes.forEach((o) => o());
const suscribir = (o: () => void) => {
  oyentes.add(o);
  return () => oyentes.delete(o);
};

/** Abrir el PDF de esa ficha (su id de Excalidraw) en ese modo. */
export function leerPdf(id: string, modo: ModoPdf) {
  if (actual?.id === id && actual.modo === modo) return;
  actual = { id, modo };
  avisar();
}

export function cerrarPdf() {
  if (!actual) return;
  actual = null;
  avisar();
}

export const pdfAbierto = () => actual;

export function usePdfAbierto(): LecturaPdf | null {
  return useSyncExternalStore(suscribir, pdfAbierto, () => null);
}

/** La página (desde 1) en la que se dejó ese PDF. */
export const paginaDe = (id: string) => paginas.get(id) ?? 1;
export const recordarPagina = (id: string, n: number) => void paginas.set(id, n);
