"use client";

import { useSyncExternalStore } from "react";

/**
 * ¿Está abierto el panel de «Apuntes» (Plan 10)? Un valor del módulo, como la
 * forma elegida: lo cambia su botón. Y dónde acaba (`useBordeApuntes`), que lo
 * miran los paneles de las herramientas (estuche, formas, flechas, adjuntar,
 * notas, láser): con él abierto salen a su derecha
 * (`components/panelesIzquierda.ts`).
 */

let abierto = false;
const oyentes = new Set<() => void>();

export const apuntesAbiertos = () => abierto;

export const setApuntesAbiertos = (valor: boolean) => {
  if (valor === abierto) return;
  abierto = valor;
  oyentes.forEach((oyente) => oyente());
};

export const suscribirApuntes = (oyente: () => void) => {
  oyentes.add(oyente);
  return () => {
    oyentes.delete(oyente);
  };
};

/** Para el botón: ¿abierto o cerrado? */
export const useApuntesAbiertos = () => useSyncExternalStore(suscribirApuntes, apuntesAbiertos, () => false);

/**
 * Dónde acaba el panel YA PUESTO (su borde derecho, o `null` si no se ve). Lo
 * pone `Apuntes.tsx` después de colocarlo: la primera vez que se abre, el panel
 * aún no está en la página cuando cambia `abierto`, y un panel de herramientas
 * que se recolocara entonces no lo encontraría (medido: el del láser se quedaba
 * debajo).
 */
let borde: number | null = null;

export const setBordeApuntes = (valor: number | null) => {
  if (valor === borde) return;
  borde = valor;
  oyentes.forEach((oyente) => oyente());
};

/** Para los paneles de las herramientas: se vuelven a colocar cuando cambia. */
export const useBordeApuntes = () => useSyncExternalStore(suscribirApuntes, () => borde, () => null);
