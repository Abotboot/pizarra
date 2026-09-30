"use client";

import {
  pizarraPiezaDe,
  pizarraTablaDe,
  pizarraTablaMedidas,
  viewportCoordsToSceneCoords,
} from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { useEffect } from "react";
import { fichaEnPunto } from "../adjuntar/geometria";
import { escribirEnLaElegida } from "../tabla/CapaTabla";
import { setTablaEditando } from "../tabla/editando";
import { setSeleccionTabla } from "../tabla/seleccion";
import { pedirVentanitaPieza } from "./pedido";

/**
 * El DOBLE CLIC y ENTER en las piezas de «Más elementos» (Plan 13). Excalidraw
 * haría lo suyo (un texto nuevo encima): se cogen antes, en `window` y en
 * captura, como las fichas de Adjuntar (CapaAdjuntos.tsx).
 *
 * - En una TABLA: a escribir, en la casilla del doble clic (con Enter, en la
 *   elegida o, sin ninguna, en la primera).
 * - En un GRÁFICO: su ventanita «Datos».
 * - En un ICONO: nada (ni un texto encima).
 *
 * Una pieza bloqueada, o una página bloqueada: nada.
 */

/**
 * La pieza que hay en un punto de la escena, si es lo de ARRIBA DEL TODO ahí
 * (2026-09-29, auditoría de coherencia: antes se saltaba lo que no era una
 * pieza, y una nota encima de una tabla abría la tabla). La misma búsqueda que
 * las fichas (`fichaEnPunto`: lo de encima tapa, las carpetas también).
 * `local`: el punto en px de la caja de la pieza, sin girar.
 */
const piezaEn = (api: ExcalidrawImperativeAPI, x: number, y: number) => {
  const hallada = fichaEnPunto(api.getSceneElements(), x, y, (e) => pizarraPiezaDe(e));
  if (!hallada) return null;
  const e = hallada.elemento;
  return { e, local: [hallada.u * e.width, hallada.v * e.height] as [number, number] };
};

export function CapaPiezas({ api }: { api: ExcalidrawImperativeAPI | null }) {
  useEffect(() => {
    if (!api) return;
    const contenedor = () => document.querySelector<HTMLElement>(".excalidraw");

    const alDobleClic = (ev: MouseEvent) => {
      const c = contenedor();
      if (!c || !(ev.target instanceof HTMLCanvasElement) || !c.contains(ev.target)) return;
      const s = api.getAppState();
      const { x, y } = viewportCoordsToSceneCoords({ clientX: ev.clientX, clientY: ev.clientY }, s);
      const hallada = piezaEn(api, x, y);
      if (!hallada) return;
      ev.preventDefault();
      ev.stopImmediatePropagation();
      const { e, local } = hallada;
      if (e.locked || s.viewModeEnabled) return;
      const tipo = pizarraPiezaDe(e);
      if (tipo === "tabla") {
        const tabla = pizarraTablaDe(e);
        if (!tabla) return;
        const { xs, ys } = pizarraTablaMedidas(tabla, e.width, e.height);
        const columna = Math.max(0, xs.findIndex((v, i) => i > 0 && local[0] <= v) - 1);
        const fila = Math.max(0, ys.findIndex((v, i) => i > 0 && local[1] <= v) - 1);
        api.updateScene({ appState: { selectedElementIds: { [e.id]: true } } });
        setSeleccionTabla(null);
        setTablaEditando({ id: e.id, fila, columna });
      } else if (tipo === "grafico") {
        api.updateScene({ appState: { selectedElementIds: { [e.id]: true } } });
        pedirVentanitaPieza({ id: e.id, ventanita: "datos" });
      }
    };

    const alTeclear = (ev: KeyboardEvent) => {
      if (ev.key !== "Enter" || ev.ctrlKey || ev.metaKey || ev.altKey || ev.shiftKey) return;
      const t = ev.target instanceof Element ? ev.target : null;
      if (t?.closest("input, textarea, select, [contenteditable], [data-pizarra-visor-pdf]")) return;
      const s = api.getAppState();
      if (s.editingTextElement || s.viewModeEnabled) return;
      const ids = Object.keys(s.selectedElementIds).filter((id) => s.selectedElementIds[id]);
      if (ids.length !== 1) return;
      const e = api.getSceneElements().find((x) => x.id === ids[0]);
      const tipo = e && !e.locked ? pizarraPiezaDe(e) : null;
      if (!e || !tipo) return;
      ev.preventDefault();
      ev.stopImmediatePropagation();
      // en la casilla elegida (components/tabla/CapaTabla.tsx), o en la primera
      if (tipo === "tabla") escribirEnLaElegida(e.id);
      else if (tipo === "grafico") pedirVentanitaPieza({ id: e.id, ventanita: "datos" });
    };

    window.addEventListener("dblclick", alDobleClic, true);
    window.addEventListener("keydown", alTeclear, true);
    return () => {
      window.removeEventListener("dblclick", alDobleClic, true);
      window.removeEventListener("keydown", alTeclear, true);
    };
  }, [api]);
  return null;
}
