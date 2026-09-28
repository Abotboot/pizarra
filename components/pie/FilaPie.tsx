"use client";

import type { AppState, ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

/**
 * LA FILA DE ABAJO (Plan 10, 2026-09-28): a la derecha del zoom y de
 * deshacer/rehacer, los botones de la Pizarra en fila («Apuntes» y, detrás,
 * «Grupos»), con su alto. Antes la lista de grupos se colocaba sola; ahora se
 * mide aquí UNA vez y los botones van dentro: cuando lleguen las páginas, la
 * fila entera se podrá mover a su franja de abajo de una vez.
 *
 * Se MIDE en el pie de Excalidraw (el bloque del zoom y deshacer). No sale en
 * el móvil, ni en modo zen, ni en solo lectura; pero lo de dentro sigue MONTADO
 * (escondido): los apuntes no pierden lo que se está guardando.
 */

type Sitio = { contenedor: HTMLElement; left: number; top: number; alto: number; visible: boolean };

/** Como entre el zoom y deshacer/rehacer (medido: 10 px). */
const HUECO = 10;

const oculta = (s: AppState) => s.zenModeEnabled || s.viewModeEnabled;

export function FilaPie({ api, children }: { api: ExcalidrawImperativeAPI | null; children: ReactNode }) {
  const [sitio, setSitio] = useState<Sitio | null>(null);
  const [escondida, setEscondida] = useState(false);

  useEffect(() => {
    if (!api) return;
    const leer = (s: AppState) => setEscondida(oculta(s));
    leer(api.getAppState());
    return api.onChange((_, s) => leer(s));
  }, [api]);

  useEffect(() => {
    let temporizador = 0;
    let observado: Element | null = null;
    const observador = new ResizeObserver(() => medir());
    function medir() {
      const contenedor = document.querySelector<HTMLElement>(".excalidraw");
      const pie = contenedor?.querySelector<HTMLElement>(".layer-ui__wrapper__footer-left");
      // en el móvil no hay pie a la izquierda: nada que medir (si la ventana
      // crece, el «resize» vuelve a mirar)
      if (contenedor?.classList.contains("excalidraw--mobile")) {
        setSitio((antes) => (antes ? { ...antes, visible: false } : antes));
        return;
      }
      if (!contenedor || !pie) {
        // aún cargando: se vuelve a mirar en un momento
        temporizador = window.setTimeout(medir, 500);
        return;
      }
      const bloque = pie.querySelector("section") ?? pie;
      if (observado !== bloque) {
        if (observado) observador.unobserve(observado);
        observador.observe(bloque);
        observado = bloque;
      }
      const c = contenedor.getBoundingClientRect();
      const r = bloque.getBoundingClientRect();
      const zoom = pie.querySelector(".zoom-actions")?.getBoundingClientRect();
      const nuevo: Sitio = {
        contenedor,
        left: Math.round(r.right - c.left + HUECO),
        top: Math.round((zoom?.top ?? r.top) - c.top),
        alto: Math.round(zoom?.height ?? r.height),
        visible: true,
      };
      setSitio((antes) =>
        antes &&
        antes.contenedor === nuevo.contenedor &&
        antes.left === nuevo.left &&
        antes.top === nuevo.top &&
        antes.alto === nuevo.alto &&
        antes.visible === nuevo.visible
          ? antes
          : nuevo,
      );
    }
    temporizador = window.setTimeout(medir, 0);
    window.addEventListener("resize", medir);
    return () => {
      window.clearTimeout(temporizador);
      window.removeEventListener("resize", medir);
      observador.disconnect();
    };
  }, []);

  if (!sitio) return null;
  return createPortal(
    <div
      className="pizarra-pie"
      style={{
        left: sitio.left,
        top: sitio.top,
        height: sitio.alto,
        display: sitio.visible && !escondida ? undefined : "none",
      }}
    >
      {children}
    </div>,
    sitio.contenedor,
  );
}
