"use client";

import { pizarraEncoge } from "@excalidraw/excalidraw";
import type { ExcalidrawTextElement } from "@excalidraw/excalidraw/element/types";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { useEffect } from "react";
import { escribirDentro } from "./escribirDentro";

const FLECHAS = new Set(["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"]);

/**
 * Las teclas que eran de las notas y desde el Plan 17 (2026-09-30) son de TODAS
 * las formas con texto (rectángulo, cuadrado, círculo, rombo, siluetas):
 *
 * - **Tab** escribiendo DENTRO de una forma y sin Mayúsculas, Ctrl ni Alt: otra
 *   igual a su derecha, y sigues escribiendo en ella. En un texto suelto, Tab
 *   sigue como siempre (cuatro espacios). Termina el texto con
 *   `pizarraTerminarTexto` (como un Escape, pero sin depender de que la tecla
 *   llegue) y pone la siguiente con lo mismo que el «+» de la derecha
 *   (`pizarraCrearNodoEnlazado`: sin flecha, en el primer hueco libre). Cada
 *   Tab son dos pasos de deshacer: el texto escrito y la forma nueva.
 * - **Ctrl + flecha** con una forma elegida: la nueva que Excalidraw pone al
 *   soltar Ctrl (sin flecha desde el Plan 17) queda escribiendo, como tras los
 *   «+» de la barra de encima.
 *
 * En CAPTURA en `window`: llega antes que el editor (ProseMirror escucha en su
 * propio elemento) y que Excalidraw (escucha en `document`).
 */
export function useTabFormas(api: ExcalidrawImperativeAPI | null) {
  useEffect(() => {
    if (!api) return;
    // La forma desde la que se está creando con Ctrl + flecha (hasta soltar Ctrl)
    let desde: string | null = null;

    const alTeclear = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && FLECHAS.has(e.key) && !e.shiftKey && !e.altKey) {
        const estado = api.getAppState();
        const elegidos = Object.keys(estado.selectedElementIds);
        if (!estado.editingTextElement && elegidos.length === 1) {
          const forma = api.getSceneElements().find((el) => el.id === elegidos[0]);
          if (forma && pizarraEncoge(forma)) desde = forma.id;
        }
        return;
      }
      if (e.key !== "Tab" || e.shiftKey || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
      const texto = api.getAppState().editingTextElement as ExcalidrawTextElement | null;
      if (!texto?.containerId) return;
      const forma = api.getSceneElements().find((el) => el.id === texto.containerId);
      if (!forma || !pizarraEncoge(forma)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (!api.pizarraTerminarTexto()) return;
      // Lo mismo que su «+» de la derecha
      const nueva = api.pizarraCrearNodoEnlazado("right", forma.id);
      if (nueva) escribirDentro(api, nueva);
    };

    const alSoltar = (e: KeyboardEvent) => {
      if (!desde || e.ctrlKey || e.metaKey) return;
      const origen = desde;
      desde = null;
      // Después de que Excalidraw meta la forma nueva y la elija (su `onKeyUp`)
      setTimeout(() => {
        const estado = api.getAppState();
        const elegidos = Object.keys(estado.selectedElementIds);
        if (estado.editingTextElement || elegidos.length !== 1 || elegidos[0] === origen) return;
        const nueva = api.getSceneElements().find((el) => el.id === elegidos[0]);
        if (nueva && pizarraEncoge(nueva)) api.pizarraEditarTexto(nueva.id);
      }, 0);
    };

    window.addEventListener("keydown", alTeclear, true);
    window.addEventListener("keyup", alSoltar, true);
    return () => {
      window.removeEventListener("keydown", alTeclear, true);
      window.removeEventListener("keyup", alSoltar, true);
    };
  }, [api]);
}
