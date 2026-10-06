"use client";

import { useSyncExternalStore } from "react";
import { colorFijable, MAX_RECIENTES } from "../../lib/colores";

/**
 * Los últimos colores ELEGIDOS con «Otro color…» (Plan 26), para que salgan en
 * «Recientes» al momento, aunque aún no se hayan usado en el dibujo. Solo en este
 * aparato (`localStorage`): en cuanto se usan en el dibujo, se ven en todos.
 */

const CLAVE = "pizarra-colores-elegidos";
const VACIO: readonly string[] = [];
let lista: readonly string[] | null = null;
const oyentes = new Set<() => void>();

const leer = (): readonly string[] => {
  try {
    const g = JSON.parse(localStorage.getItem(CLAVE) ?? "null");
    if (Array.isArray(g)) {
      const limpios = g.map((c) => colorFijable(c)).filter((c): c is string => !!c);
      return [...new Set(limpios)].slice(0, MAX_RECIENTES);
    }
  } catch {
    // sin almacenamiento o con algo roto: ninguno
  }
  return VACIO;
};

export const getElegidos = (): readonly string[] => (lista ??= leer());

/** Apunta un color elegido (el último, el primero de la lista). */
export function anotarElegido(color: string) {
  const k = colorFijable(color);
  if (!k) return;
  lista = [k, ...getElegidos().filter((c) => c !== k)].slice(0, MAX_RECIENTES);
  try {
    localStorage.setItem(CLAVE, JSON.stringify(lista));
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

export const useElegidos = (): readonly string[] => useSyncExternalStore(suscribir, getElegidos, () => VACIO);
