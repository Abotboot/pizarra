"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";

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

// ── Un conjunto de ids (Plan 28: qué carpetas están desplegadas) ─────────────

function leerConjunto(clave: string): Set<string> {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(clave) ?? "[]");
    return new Set(Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);
  } catch {
    return new Set();
  }
}

/**
 * Un CONJUNTO de ids recordado en este navegador (JSON en localStorage), con la misma
 * técnica que `usePreferencia`. `alternar` mete o saca uno; `anadir` mete varios y no
 * avisa a nadie si ya estaban todos (se llama desde un efecto: así no da vueltas).
 * Siempre parten de lo guardado AHORA, no de lo que se vio al pintar.
 */
export function usePreferenciaConjunto(clave: string) {
  // El snapshot es el TEXTO guardado (estable entre lecturas); el conjunto sale de él.
  const crudo = useSyncExternalStore(
    suscribirse,
    () => {
      try {
        return localStorage.getItem(clave) ?? "";
      } catch {
        return "";
      }
    },
    () => "",
  );
  const conjunto = useMemo(() => {
    try {
      const v: unknown = JSON.parse(crudo || "[]");
      return new Set(Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);
    } catch {
      return new Set<string>();
    }
  }, [crudo]);

  const guardar = useCallback(
    (nuevo: Set<string>) => {
      try {
        localStorage.setItem(clave, JSON.stringify([...nuevo]));
      } catch {
        // sin almacenamiento: no se recuerda
      }
      window.dispatchEvent(new Event(EVENTO));
    },
    [clave],
  );
  const alternar = useCallback(
    (id: string) => {
      const actual = leerConjunto(clave);
      if (!actual.delete(id)) actual.add(id);
      guardar(actual);
    },
    [clave, guardar],
  );
  const anadir = useCallback(
    (ids: readonly string[]) => {
      const actual = leerConjunto(clave);
      const antes = actual.size;
      for (const id of ids) actual.add(id);
      if (actual.size !== antes) guardar(actual);
    },
    [clave, guardar],
  );
  return [conjunto, alternar, anadir] as const;
}
