"use client";

import { viewportCoordsToSceneCoords } from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { useEffect } from "react";

/**
 * UN CLIC EN ALGO BLOQUEADO LO ELIGE (como en Miro), para poder desbloquearlo:
 * encima sale solo el candado (`formas/BarraForma.tsx`). Elegido no se mueve,
 * ni se estira, ni se escribe, ni se cambia con el teclado (vendor:
 * `pizarraBloqueo.ts`). Pedido por Alejandro el 2026-09-27: bloqueó una forma y
 * no encontraba cómo soltarla (solo se podía con el clic derecho).
 *
 * Solo un CLIC, no un arrastre: arrastrar encima de lo bloqueado sigue
 * moviendo el tablero (`useMoverTablero`), que es lo que se quiere con un fondo
 * bloqueado. Por eso se decide aquí, y no dentro de Excalidraw: a él no le
 * llegan los movimientos de ese arrastre y no sabría distinguirlo de un clic.
 *
 * Solo ratón, como `useMoverTablero`: en el móvil no hay barra encima.
 */

/** El mismo umbral que `useMoverTablero`: por debajo es un clic. */
const UMBRAL_CLIC = 4;

export function useClicBloqueado(api: ExcalidrawImperativeAPI | null) {
  useEffect(() => {
    if (!api) return;
    let inicio: { x: number; y: number; id: number } | null = null;

    const alPulsar = (e: PointerEvent) => {
      inicio = null;
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      if (e.shiftKey || e.ctrlKey || e.metaKey || e.altKey) return;
      if (!(e.target instanceof HTMLCanvasElement) || !e.target.closest(".excalidraw")) return;
      inicio = { x: e.clientX, y: e.clientY, id: e.pointerId };
    };

    const alSoltar = (e: PointerEvent) => {
      const i = inicio;
      inicio = null;
      if (!i || e.pointerId !== i.id || e.button !== 0) return;
      if (Math.hypot(e.clientX - i.x, e.clientY - i.y) >= UMBRAL_CLIC) return;
      const { clientX, clientY } = e;
      // Después de que Excalidraw cierre SU clic: si eligió algo (había algo
      // sin bloquear), no se toca.
      setTimeout(() => {
        const s = api.getAppState();
        if (Object.values(s.selectedElementIds).some(Boolean)) return;
        const { x, y } = viewportCoordsToSceneCoords({ clientX, clientY }, s);
        api.pizarraElegirBloqueado(x, y);
      }, 0);
    };

    window.addEventListener("pointerdown", alPulsar, true);
    window.addEventListener("pointerup", alSoltar, true);
    return () => {
      window.removeEventListener("pointerdown", alPulsar, true);
      window.removeEventListener("pointerup", alSoltar, true);
    };
  }, [api]);
}
