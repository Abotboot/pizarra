"use client";

import { useCallback, useSyncExternalStore } from "react";
import { colorFijable, MAX_RECIENTES, type Familia } from "../../lib/colores";

/**
 * Los últimos colores ELEGIDOS con «Otro color…» (Plan 26), para que salgan en
 * «Recientes» al momento, aunque aún no se hayan usado en el dibujo. Solo en este
 * aparato (`localStorage`): en cuanto se usan en el dibujo, se ven en todos.
 *
 * Plan 27: uno por FAMILIA (lib/colores.ts, `familiaDe`): los pálidos
 * (resaltado, grupos, fondo) los suyos y todo lo demás los de siempre. La clave de
 * `comun` es la del Plan 26, así que lo ya elegido se conserva.
 */

const CLAVES: Record<Familia, string> = {
  comun: "pizarra-colores-elegidos",
  palidos: "pizarra-colores-elegidos:palidos",
};
const VACIO: readonly string[] = [];
const listas: Partial<Record<Familia, readonly string[]>> = {};
const oyentes = new Set<() => void>();

const leer = (familia: Familia): readonly string[] => {
  try {
    const g = JSON.parse(localStorage.getItem(CLAVES[familia]) ?? "null");
    if (Array.isArray(g)) {
      const limpios = g.map((c) => colorFijable(c)).filter((c): c is string => !!c);
      return [...new Set(limpios)].slice(0, MAX_RECIENTES);
    }
  } catch {
    // sin almacenamiento o con algo roto: ninguno
  }
  return VACIO;
};

export const getElegidos = (familia: Familia): readonly string[] => (listas[familia] ??= leer(familia));

/** Apunta un color elegido (el último, el primero de la lista de su familia). */
export function anotarElegido(familia: Familia, color: string) {
  const k = colorFijable(color);
  if (!k) return;
  const nueva = [k, ...getElegidos(familia).filter((c) => c !== k)].slice(0, MAX_RECIENTES);
  listas[familia] = nueva;
  try {
    localStorage.setItem(CLAVES[familia], JSON.stringify(nueva));
  } catch {
    // sin almacenamiento: dura lo que la pestaña
  }
  oyentes.forEach((o) => o());
}

const suscribir = (oyente: () => void) => {
  oyentes.add(oyente);
  return () => {
    oyentes.delete(oyente);
  };
};

export const useElegidos = (familia: Familia): readonly string[] => {
  const dar = useCallback(() => getElegidos(familia), [familia]);
  return useSyncExternalStore(suscribir, dar, () => VACIO);
};
