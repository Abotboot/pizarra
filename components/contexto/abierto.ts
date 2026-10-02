"use client";

import { useSyncExternalStore } from "react";

/**
 * ¿Está abierto el panel de «Contexto» (Plan 23)? Un valor del módulo, como el
 * de los «Apuntes» (components/apuntes/abierto.ts): lo cambia su botón. Y dónde
 * acaba (`useBordeContexto`), que miran los paneles de las herramientas y el
 * minimapa: con él abierto salen a su derecha (`components/panelesIzquierda.ts`).
 *
 * Los dos paneles van en el MISMO sitio, así que no se ven a la vez: abrir uno
 * cierra el otro. Lo hace cada botón (`Contexto.tsx` y `Apuntes.tsx`) al abrirse,
 * no este módulo: así los dos módulos no se importan entre sí.
 */

let abierto = false;
const oyentes = new Set<() => void>();

export const contextoAbierto = () => abierto;

export const setContextoAbierto = (valor: boolean) => {
  if (valor === abierto) return;
  abierto = valor;
  oyentes.forEach((oyente) => oyente());
};

export const suscribirContexto = (oyente: () => void) => {
  oyentes.add(oyente);
  return () => {
    oyentes.delete(oyente);
  };
};

/** Para el botón: ¿abierto o cerrado? */
export const useContextoAbierto = () => useSyncExternalStore(suscribirContexto, contextoAbierto, () => false);

/** Dónde acaba el panel YA PUESTO (su borde derecho, o `null` si no se ve). Lo pone `Contexto.tsx`. */
let borde: number | null = null;

export const setBordeContexto = (valor: number | null) => {
  if (valor === borde) return;
  borde = valor;
  oyentes.forEach((oyente) => oyente());
};

/** Para los paneles de las herramientas y el minimapa: se vuelven a colocar cuando cambia. */
export const useBordeContexto = () => useSyncExternalStore(suscribirContexto, () => borde, () => null);
