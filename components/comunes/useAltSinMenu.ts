"use client";

import { useEffect } from "react";
import { estaEscribiendo } from "./escribiendo";

/**
 * Mantener ALT en la pizarra enseña la distancia entre lo elegido y la pieza que
 * hay bajo el ratón (2026-11-10, imán A, como Figma; vendor snapping.ts). En
 * Windows, pulsar y soltar Alt SOLO lleva el teclado al menú del navegador (Comet,
 * Chrome): con esto, en la pizarra no (fuera de ella, y escribiendo, como siempre).
 */
export function useAltSinMenu() {
  useEffect(() => {
    const alTeclear = (e: KeyboardEvent) => {
      if (e.key !== "Alt" || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const caja = document.querySelector(".excalidraw");
      const dentro = e.target === document.body || (e.target instanceof Node && !!caja?.contains(e.target));
      if (!dentro || estaEscribiendo(e.target)) return;
      e.preventDefault();
    };
    window.addEventListener("keydown", alTeclear, true);
    window.addEventListener("keyup", alTeclear, true);
    return () => {
      window.removeEventListener("keydown", alTeclear, true);
      window.removeEventListener("keyup", alTeclear, true);
    };
  }, []);
}
