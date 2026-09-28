"use client";

import { useSyncExternalStore } from "react";

/**
 * ¿Se ve el MINIMAPA? Un interruptor, como el de AI Studio: sale apagado, su
 * botón (en la fila 2 de la franja de las páginas, junto al zoom) lo enciende
 * y se queda puesto hasta volver a pulsarlo. Se recuerda en el navegador
 * (`pizarra-minimapa`), como «Páginas»; en AI Studio no se recordaba.
 * Un valor del módulo (como `apuntes/abierto.ts`): lo leen el botón y el mapa.
 */

const CLAVE = "pizarra-minimapa";

let visible: boolean | null = null;
const oyentes = new Set<() => void>();

const leer = () => {
  if (visible === null) {
    try {
      visible = localStorage.getItem(CLAVE) === "si";
    } catch {
      visible = false;
    }
  }
  return visible;
};

export const setMinimapaVisible = (valor: boolean) => {
  if (valor === leer()) return;
  visible = valor;
  try {
    localStorage.setItem(CLAVE, valor ? "si" : "no");
  } catch {
    // sin almacenamiento: vale para esta vez
  }
  oyentes.forEach((oyente) => oyente());
};

const suscribir = (oyente: () => void) => {
  oyentes.add(oyente);
  return () => {
    oyentes.delete(oyente);
  };
};

export const useMinimapaVisible = () => useSyncExternalStore(suscribir, leer, () => false);
