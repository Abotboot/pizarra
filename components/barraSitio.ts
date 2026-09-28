"use client";

import { useSyncExternalStore } from "react";

/**
 * Aviso de que la barra de herramientas (components/BarraHerramientas.tsx) ha
 * aparecido o ha cambiado de forma (Plan 12). Lo miran los que se colocan a su
 * lado y no son hijos suyos (los «Apuntes» y el minimapa): al abrir una
 * pizarra el minimapa se colocaba antes de que existiera la barra, y encima
 * de ella. Un número que sube: basta con ponerlo en las dependencias.
 */

let version = 0;
const oyentes = new Set<() => void>();

export const avisarBarra = () => {
  version++;
  oyentes.forEach((oyente) => oyente());
};

const suscribir = (oyente: () => void) => {
  oyentes.add(oyente);
  return () => {
    oyentes.delete(oyente);
  };
};

export const useVersionBarra = () => useSyncExternalStore(suscribir, () => version, () => 0);
