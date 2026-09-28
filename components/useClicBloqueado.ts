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
 * Y los GRUPOS (Plan 8), con el mismo gesto: un clic en un HUECO de un grupo lo
 * elige, y un clic en la barra de un grupo PLEGADO lo despliega
 * (`pizarraElegirGrupoEn`, de nuestra copia de Excalidraw).
 *
 * Solo un CLIC, no un arrastre: arrastrar encima de lo bloqueado (o desde un
 * hueco de un grupo) sigue moviendo el tablero (`useMoverTablero`), que es lo
 * que se quiere con un fondo bloqueado. Por eso se decide aquí, y no dentro de
 * Excalidraw: a él no le llegan los movimientos de ese arrastre y no sabría
 * distinguirlo de un clic.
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
      const t = e.target;
      // el lienzo, o el nombre de un grupo (el de uno plegado va DENTRO de su barra)
      const enLienzo = t instanceof HTMLCanvasElement && !!t.closest(".excalidraw");
      const enNombre =
        t instanceof Element && !!t.closest(".pizarra-grupo-nombre") && !t.closest(".pizarra-grupo-nombre__lapiz");
      if (!enLienzo && !enNombre) return;
      // Terminar de escribir con un clic fuera no elige el grupo de al lado
      if (api.getAppState().editingTextElement) return;
      inicio = { x: e.clientX, y: e.clientY, id: e.pointerId };
    };

    const alSoltar = (e: PointerEvent) => {
      const i = inicio;
      inicio = null;
      if (!i || e.pointerId !== i.id || e.button !== 0) return;
      if (Math.hypot(e.clientX - i.x, e.clientY - i.y) >= UMBRAL_CLIC) return;
      const { clientX, clientY } = e;
      // Después de que Excalidraw cierre SU clic
      setTimeout(() => {
        const s = api.getAppState();
        const { x, y } = viewportCoordsToSceneCoords({ clientX, clientY }, s);
        // un grupo: desplegarlo (en su barra plegada) o elegirlo (en un hueco)
        if (api.pizarraElegirGrupoEn(x, y)) return;
        // si Excalidraw eligió algo (había algo sin bloquear), no se toca
        if (Object.values(s.selectedElementIds).some(Boolean)) return;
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
