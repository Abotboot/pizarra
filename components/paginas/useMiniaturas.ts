"use client";

import { exportToCanvas, hashElementsVersion } from "@excalidraw/excalidraw";
import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { useEffect, useRef, useState } from "react";
import type { PaginaResumen } from "@/lib/tipos-pizarra";

/**
 * Las MINIATURAS de la franja de páginas (2026-09-28): cada página dibujada de
 * verdad y en pequeño (`exportToCanvas` de Excalidraw, con sus imágenes), como
 * en Canva. La que está a la vista se rehace a los ~1,5 s de dejar de dibujar;
 * las demás, cuando cambia lo que se sabe de ellas. Se guarda cuál es de cada
 * huella para no repetir.
 */

const ANCHO = 96; // px en pantalla (el hueco de la miniatura)
const ALTO = 54;
const ESPERA_MS = 1500;

type Dibujo = { elementos: readonly ExcalidrawElement[]; fondo: string };

async function dibujar(api: ExcalidrawImperativeAPI, dibujo: Dibujo): Promise<string | null> {
  if (!dibujo.elementos.length) return null; // vacía: la miniatura es el fondo
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const lienzo = await exportToCanvas({
    elements: dibujo.elementos,
    appState: { exportBackground: true, exportWithDarkMode: false, viewBackgroundColor: dibujo.fondo },
    files: api.getFiles(),
    exportPadding: 8,
    getDimensions: (w: number, h: number) => {
      const escala = Math.min(ANCHO / w, ALTO / h) * dpr;
      return { width: Math.max(1, Math.ceil(w * escala)), height: Math.max(1, Math.ceil(h * escala)), scale: escala };
    },
  });
  return lienzo.toDataURL("image/png");
}

export function useMiniaturas({
  api,
  lista,
  actual,
  dibujoDe,
  versionDibujos,
  activa,
}: {
  api: ExcalidrawImperativeAPI | null;
  lista: readonly PaginaResumen[];
  actual: string;
  dibujoDe: (id: string) => Dibujo | null;
  /** Sube cuando cambia lo que se sabe de alguna página (llegó, se pegó, se dejó…). */
  versionDibujos: number;
  /** Con la franja escondida no se dibuja nada. */
  activa: boolean;
}) {
  const [miniaturas, setMiniaturas] = useState<Record<string, { url: string | null; fondo: string }>>({});
  const claves = useRef(new Map<string, string>());
  const dibujoDeRef = useRef(dibujoDe);
  useEffect(() => {
    dibujoDeRef.current = dibujoDe;
  }, [dibujoDe]);

  // Las páginas que no están a la vista: al cambiar lo que se sabe de ellas.
  // La de la vista NO (la lista cambia con cada guardado: sería rehacerla a
  // cada segundo mientras se dibuja); esa va abajo.
  useEffect(() => {
    if (!api || !activa) return;
    let cancelado = false;
    void (async () => {
      for (const p of lista) {
        if (cancelado) return;
        if (p.id === actual) continue;
        const dibujo = dibujoDeRef.current(p.id);
        if (!dibujo) continue;
        const clave = `${hashElementsVersion(dibujo.elementos)}|${dibujo.fondo}|${Object.keys(api.getFiles()).length}`;
        if (claves.current.get(p.id) === clave) continue;
        try {
          const url = await dibujar(api, dibujo);
          if (cancelado) return;
          claves.current.set(p.id, clave);
          setMiniaturas((m) => ({ ...m, [p.id]: { url, fondo: dibujo.fondo } }));
        } catch (error) {
          console.warn("[páginas] miniatura", error);
        }
      }
    })();
    return () => {
      cancelado = true;
    };
  }, [api, activa, lista, actual, versionDibujos]);

  // La que está a la vista: al dejar de dibujar un momento (y al llegar a ella o
  // al cargarse sus imágenes: `versionDibujos`).

  useEffect(() => {
    if (!api || !activa) return;
    let temporizador: ReturnType<typeof setTimeout> | null = null;
    let ultima = "";
    const rehacer = () => {
      temporizador = null;
      const dibujo = dibujoDeRef.current(actual);
      if (!dibujo) return;
      const clave = `${hashElementsVersion(dibujo.elementos)}|${dibujo.fondo}|${Object.keys(api.getFiles()).length}`;
      if (claves.current.get(actual) === clave) return;
      void dibujar(api, dibujo)
        .then((url) => {
          claves.current.set(actual, clave);
          setMiniaturas((m) => ({ ...m, [actual]: { url, fondo: dibujo.fondo } }));
        })
        .catch((error) => console.warn("[páginas] miniatura", error));
    };
    const dejar = api.onChange((elementos, appState) => {
      const huella = `${hashElementsVersion(elementos)}|${appState.viewBackgroundColor}`;
      if (huella === ultima) return;
      ultima = huella;
      if (temporizador) clearTimeout(temporizador);
      temporizador = setTimeout(rehacer, ESPERA_MS);
    });
    // una vez al empezar (solo se dibuja si su clave cambió)
    temporizador = setTimeout(rehacer, 300);
    return () => {
      dejar();
      if (temporizador) clearTimeout(temporizador);
    };
  }, [api, activa, actual, versionDibujos]);

  return miniaturas;
}
