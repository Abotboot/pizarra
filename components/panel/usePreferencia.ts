"use client";

import { useCallback, useSyncExternalStore } from "react";

/**
 * Una preferencia de ESTE navegador (tarjetas o lista, orden…), guardada en
 * localStorage. Con `useSyncExternalStore` para que el servidor pinte el valor
 * por defecto y el navegador el guardado, sin avisos de React por no coincidir.
 */

const EVENTO = "pizarra:preferencia";

function leer<T extends string>(clave: string, porDefecto: T, validas: readonly T[]): T {
  try {
    const valor = localStorage.getItem(clave) as T | null;
    return valor && validas.includes(valor) ? valor : porDefecto;
  } catch {
    return porDefecto;
  }
}

function suscribirse(avisar: () => void) {
  window.addEventListener("storage", avisar);
  window.addEventListener(EVENTO, avisar);
  return () => {
    window.removeEventListener("storage", avisar);
    window.removeEventListener(EVENTO, avisar);
  };
}

export function usePreferencia<T extends string>(clave: string, porDefecto: T, validas: readonly T[]) {
  const valor = useSyncExternalStore(
    suscribirse,
    () => leer(clave, porDefecto, validas),
    () => porDefecto,
  );
  const cambiar = useCallback(
    (nuevo: T) => {
      try {
        localStorage.setItem(clave, nuevo);
      } catch {
        // sin almacenamiento: dura lo que la pestaña
      }
      window.dispatchEvent(new Event(EVENTO));
    },
    [clave],
  );
  return [valor, cambiar] as const;
}
