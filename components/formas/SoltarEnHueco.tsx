"use client";

import { viewportCoordsToSceneCoords } from "@excalidraw/excalidraw";
import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

/**
 * Soltar una IMAGEN encima de un hueco para foto (Plan 13): la foto va dentro
 * de esa forma, recortada con su silueta (vendor `pizarraPonerFoto`), en vez
 * de quedar como una imagen suelta. Mientras se arrastra la imagen por encima,
 * el hueco se RESALTA (un recuadro azul), para saber dónde caerá.
 *
 * Escucha en `window`, en captura y ANTES que la capa de los adjuntos y que
 * Excalidraw (se monta antes que ellos en Pizarra.tsx): si la imagen no cae en
 * un hueco, no hace nada y sigue lo de siempre.
 */

/** El hueco (una forma con `customData.pizarraFoto.hueco`) que hay en ese punto de la escena. */
export const huecoEn = (api: ExcalidrawImperativeAPI, x: number, y: number): ExcalidrawElement | null => {
  const elementos = api.getSceneElements();
  for (let i = elementos.length - 1; i >= 0; i--) {
    const e = elementos[i];
    if (e.isDeleted || e.locked || !e.customData?.pizarraFoto?.hueco || !api.pizarraAdmiteFoto(e)) continue;
    // la caja (en una forma de dibujo, la de sus puntos), sin girar
    let [x0, y0, ancho, alto] = [e.x, e.y, e.width, e.height];
    if (e.type === "line") {
      const puntos = (e as unknown as { points: [number, number][] }).points;
      const xs = puntos.map((p) => p[0]);
      const ys = puntos.map((p) => p[1]);
      x0 = e.x + Math.min(...xs);
      y0 = e.y + Math.min(...ys);
      ancho = Math.max(...xs) - Math.min(...xs);
      alto = Math.max(...ys) - Math.min(...ys);
    }
    const cx = x0 + ancho / 2;
    const cy = y0 + alto / 2;
    const cos = Math.cos(-e.angle);
    const sin = Math.sin(-e.angle);
    const px = cx + (x - cx) * cos - (y - cy) * sin;
    const py = cy + (x - cx) * sin + (y - cy) * cos;
    if (px >= x0 && px <= x0 + ancho && py >= y0 && py <= y0 + alto) return e;
  }
  return null;
};

const esImagen = (tipo: string) => /^image\/(png|jpeg|gif|webp|svg\+xml)$/.test(tipo);

/** ¿Lleva una imagen lo que se arrastra? (mientras se arrastra solo se ve el tipo) */
const llevaImagen = (dt: DataTransfer | null) =>
  !!dt && [...dt.items].some((item) => item.kind === "file" && esImagen(item.type));

export function SoltarEnHueco({ api }: { api: ExcalidrawImperativeAPI | null }) {
  const [resaltado, setResaltado] = useState<{ el: ExcalidrawElement } | null>(null);

  useEffect(() => {
    if (!api) return;
    const contenedor = () => document.querySelector<HTMLElement>(".excalidraw");
    const dentro = (e: DragEvent) => {
      const c = contenedor();
      return !!c && e.target instanceof Node && c.contains(e.target);
    };
    const encima = (e: DragEvent) => {
      const { x, y } = viewportCoordsToSceneCoords({ clientX: e.clientX, clientY: e.clientY }, api.getAppState());
      return huecoEn(api, x, y);
    };
    const alArrastrar = (e: DragEvent) => {
      if (!dentro(e) || !llevaImagen(e.dataTransfer) || api.getAppState().viewModeEnabled) {
        setResaltado(null);
        return;
      }
      const hueco = encima(e);
      setResaltado((antes) => (antes?.el.id === hueco?.id ? antes : hueco ? { el: hueco } : null));
    };
    const alSalir = (e: DragEvent) => {
      // al salir de la ventana (no al pasar de un elemento a otro)
      if (!e.relatedTarget) setResaltado(null);
    };
    const alSoltar = (e: DragEvent) => {
      setResaltado(null);
      if (!dentro(e) || api.getAppState().viewModeEnabled) return;
      const imagen = [...(e.dataTransfer?.files ?? [])].find((f) => esImagen(f.type));
      if (!imagen) return;
      const hueco = encima(e);
      if (!hueco) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      void api.pizarraPonerFoto([hueco.id], imagen);
    };
    window.addEventListener("dragover", alArrastrar, true);
    window.addEventListener("dragleave", alSalir, true);
    window.addEventListener("drop", alSoltar, true);
    return () => {
      window.removeEventListener("dragover", alArrastrar, true);
      window.removeEventListener("dragleave", alSalir, true);
      window.removeEventListener("drop", alSoltar, true);
    };
  }, [api]);

  if (!api || !resaltado) return null;
  const contenedor = document.querySelector<HTMLElement>(".excalidraw");
  if (!contenedor) return null;
  const s = api.getAppState();
  const e = resaltado.el;
  const z = s.zoom.value;
  let [x0, y0, ancho, alto] = [e.x, e.y, e.width, e.height];
  if (e.type === "line") {
    const puntos = (e as unknown as { points: [number, number][] }).points;
    const xs = puntos.map((p) => p[0]);
    const ys = puntos.map((p) => p[1]);
    x0 = e.x + Math.min(...xs);
    y0 = e.y + Math.min(...ys);
    ancho = Math.max(...xs) - Math.min(...xs);
    alto = Math.max(...ys) - Math.min(...ys);
  }
  return createPortal(
    <div
      className="pizarra-foto__resaltado"
      aria-hidden="true"
      style={{
        left: (x0 + s.scrollX) * z,
        top: (y0 + s.scrollY) * z,
        width: ancho * z,
        height: alto * z,
        transform: `rotate(${e.angle}rad)`,
      }}
    />,
    contenedor,
  );
}
