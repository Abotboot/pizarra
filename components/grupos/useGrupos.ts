"use client";

import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { useEffect } from "react";
import { estaEscribiendo } from "../comunes/escribiendo";
import { esGrupo } from "./catalogo";

/**
 * Las teclas de los GRUPOS (Plan 8; 3 B: Ctrl+G crea un grupo de los que se ven):
 *
 * - **Ctrl+G** con algo elegido: un grupo con lo elegido (el «Agrupar» de la
 *   barra de encima). Sustituye al Ctrl+G de Excalidraw, que hacía un grupo
 *   invisible. Con grupos entre lo elegido (2026-11-10, grupos dentro de
 *   grupos), quedan DENTRO del nuevo; si pasaría de 5 niveles, no se agrupa y
 *   sale el aviso con el motivo (lo da la acción de vendor).
 * - **Ctrl+Mayús+G** con un grupo elegido: desagrupar (fuera el recuadro, lo de
 *   dentro se queda). Con un grupo invisible de los de antes, sigue su camino
 *   hasta Excalidraw, que lo deshace como siempre.
 *
 * - **Ctrl+Alt+G** (2026-11-10, punto 3 A): «Juntar», el grupo INVISIBLE de
 *   Excalidraw (el «Agrupar objetos» de Miro); **Ctrl+Alt+Mayús+G**: «Separar».
 *   Los mismos que el botón de la barra.
 *
 * En CAPTURA en `window`, como `useNotas`: llega antes que Excalidraw (escucha
 * en `document`).
 */
export function useGrupos(api: ExcalidrawImperativeAPI | null) {
  useEffect(() => {
    if (!api) return;

    const alTeclear = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.code !== "KeyG" || e.isComposing) return;
      // en la pizarra (o sin foco en nada) y sin estar escribiendo en una casilla
      const enPizarra =
        e.target === document.body ||
        (e.target instanceof Node && !!document.querySelector(".excalidraw")?.contains(e.target));
      if (!enPizarra || estaEscribiendo(e.target)) return;
      const s = api.getAppState();
      if (s.viewModeEnabled || s.editingTextElement || s.editingFrame) return;
      const ids = Object.keys(s.selectedElementIds).filter((id) => s.selectedElementIds[id]);
      if (!ids.length) return;
      const elegidos = api.getSceneElements().filter((el) => ids.includes(el.id));
      const grupos = elegidos.filter(esGrupo);

      // «Juntar» / «Separar» (Ctrl+Alt+G / Ctrl+Alt+Mayús+G)
      if (e.altKey) {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (grupos.length) return;
        if (e.shiftKey) api.pizarraEjecutarAccion("ungroup");
        else if (elegidos.length >= 2) api.pizarraEjecutarAccion("group");
        return;
      }

      if (e.shiftKey) {
        if (!grupos.length) return; // un grupo invisible: que lo deshaga Excalidraw
        e.preventDefault();
        e.stopImmediatePropagation();
        api.pizarraDesagrupar(grupos.map((g) => g.id));
        return;
      }
      e.preventDefault();
      e.stopImmediatePropagation();
      // con un grupo SOLO, nada (Agrupar es con dos o más, como en la barra)
      if (grupos.length && elegidos.length < 2) return;
      api.pizarraEjecutarAccion("wrapSelectionInFrame");
    };

    window.addEventListener("keydown", alTeclear, true);
    return () => window.removeEventListener("keydown", alTeclear, true);
  }, [api]);
}
