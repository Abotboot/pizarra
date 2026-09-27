"use client";

import type { ExcalidrawTextElement } from "@excalidraw/excalidraw/element/types";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { useEffect } from "react";
import { esNota } from "./catalogo";
import { crearNotaAlLado } from "./crearNota";

const FLECHAS = new Set(["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"]);

/**
 * Las teclas de las notas (maqueta aprobada):
 *
 * - **Tab** escribiendo DENTRO de una nota y sin Mayúsculas, Ctrl ni Alt: otra al
 *   lado, del mismo color, y sigues escribiendo. En cualquier otro texto, Tab
 *   sigue como siempre (cuatro espacios). Termina la nota con
 *   `pizarraTerminarTexto` (de nuestra copia de Excalidraw: como un Escape, pero
 *   sin depender de que la tecla llegue) y pone la siguiente a la derecha, ya
 *   escribiendo (components/notas/crearNota.ts). Cada Tab son dos pasos de
 *   deshacer: el texto escrito y la nota nueva.
 * - **Ctrl + flecha** con una nota elegida: la nota nueva que Excalidraw pone al
 *   soltar Ctrl (su «flowchart», que ya copia la nota: element/flowchart.ts en
 *   vendor/) queda escribiendo, como tras los «+» de la barra de encima.
 *
 * En CAPTURA en `window`: llega antes que el editor (ProseMirror escucha en su
 * propio elemento) y que Excalidraw (escucha en `document`).
 */
export function useNotas(api: ExcalidrawImperativeAPI | null) {
  useEffect(() => {
    if (!api) return;
    // La nota desde la que se está creando con Ctrl + flecha (hasta soltar Ctrl)
    let desdeNota: string | null = null;

    const alTeclear = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && FLECHAS.has(e.key) && !e.shiftKey && !e.altKey) {
        const estado = api.getAppState();
        const elegidos = Object.keys(estado.selectedElementIds);
        if (!estado.editingTextElement && elegidos.length === 1) {
          const nota = api.getSceneElements().find((el) => el.id === elegidos[0]);
          if (nota && esNota(nota)) desdeNota = nota.id;
        }
        return;
      }
      if (e.key !== "Tab" || e.shiftKey || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
      const texto = api.getAppState().editingTextElement as ExcalidrawTextElement | null;
      if (!texto?.containerId) return;
      const nota = api.getSceneElements().find((el) => el.id === texto.containerId);
      if (!nota || !esNota(nota)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (!api.pizarraTerminarTexto()) return;
      crearNotaAlLado(api, api.getSceneElements().find((el) => el.id === nota.id) ?? nota);
    };

    const alSoltar = (e: KeyboardEvent) => {
      if (!desdeNota || e.ctrlKey || e.metaKey) return;
      const origen = desdeNota;
      desdeNota = null;
      // Después de que Excalidraw meta la nota nueva y la elija (su `onKeyUp`)
      setTimeout(() => {
        const estado = api.getAppState();
        const elegidos = Object.keys(estado.selectedElementIds);
        if (estado.editingTextElement || elegidos.length !== 1 || elegidos[0] === origen) return;
        const nueva = api.getSceneElements().find((el) => el.id === elegidos[0]);
        if (nueva && esNota(nueva)) api.pizarraEditarTexto(nueva.id);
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
