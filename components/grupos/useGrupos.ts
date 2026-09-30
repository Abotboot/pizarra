"use client";

import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { useEffect } from "react";
import { esGrupo } from "./catalogo";

/** ¿Se está escribiendo en una casilla (el nombre de un grupo, el tamaño…) o leyendo un PDF (Plan 22)? */
const escribiendo = (objetivo: EventTarget | null) =>
  objetivo instanceof HTMLElement &&
  (objetivo.isContentEditable ||
    objetivo.tagName === "INPUT" ||
    objetivo.tagName === "TEXTAREA" ||
    !!objetivo.closest("[data-pizarra-visor-pdf]"));

/**
 * Las teclas de los GRUPOS (Plan 8; 3 B: Ctrl+G crea un grupo de los que se ven):
 *
 * - **Ctrl+G** con algo elegido: un grupo con lo elegido (el «Agrupar» de la
 *   barra de encima). Sustituye al Ctrl+G de Excalidraw, que hacía un grupo
 *   invisible. Con un grupo entre lo elegido, nada (no hay grupos dentro de
 *   grupos).
 * - **Ctrl+Mayús+G** con un grupo elegido: desagrupar (fuera el recuadro, lo de
 *   dentro se queda). Con un grupo invisible de los de antes, sigue su camino
 *   hasta Excalidraw, que lo deshace como siempre.
 *
 * En CAPTURA en `window`, como `useNotas`: llega antes que Excalidraw (escucha
 * en `document`).
 */
export function useGrupos(api: ExcalidrawImperativeAPI | null) {
  useEffect(() => {
    if (!api) return;

    const alTeclear = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey || e.code !== "KeyG" || e.isComposing) return;
      // en la pizarra (o sin foco en nada) y sin estar escribiendo en una casilla
      const enPizarra =
        e.target === document.body ||
        (e.target instanceof Node && !!document.querySelector(".excalidraw")?.contains(e.target));
      if (!enPizarra || escribiendo(e.target)) return;
      const s = api.getAppState();
      if (s.viewModeEnabled || s.editingTextElement || s.editingFrame) return;
      const ids = Object.keys(s.selectedElementIds).filter((id) => s.selectedElementIds[id]);
      if (!ids.length) return;
      const elegidos = api.getSceneElements().filter((el) => ids.includes(el.id));
      const grupos = elegidos.filter(esGrupo);

      if (e.shiftKey) {
        if (!grupos.length) return; // un grupo invisible: que lo deshaga Excalidraw
        e.preventDefault();
        e.stopImmediatePropagation();
        api.pizarraDesagrupar(grupos.map((g) => g.id));
        return;
      }
      e.preventDefault();
      e.stopImmediatePropagation();
      if (grupos.length) return;
      api.pizarraEjecutarAccion("wrapSelectionInFrame");
    };

    window.addEventListener("keydown", alTeclear, true);
    return () => window.removeEventListener("keydown", alTeclear, true);
  }, [api]);
}
