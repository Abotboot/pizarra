"use client";

import type { AppState, ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { useEffect } from "react";
import { estaEscribiendo } from "../comunes/escribiendo";
import { getAjustesLaser } from "./ajustesLaser";

/**
 * El atajo del puntero láser (2026-09-28, aprobado por Alejandro): MIENTRAS se
 * mantiene pulsada la L, el ratón dibuja con el láser; al soltarla se vuelve a
 * la herramienta que había. Y la L de siempre (Excalidraw: la «Línea») sigue
 * valiendo: pulsar y soltar la L SIN usar el ratón pone la Línea, al soltar.
 *
 * Por eso la L se coge antes que Excalidraw (en captura, en `window`) y no se
 * le deja pasar; si al final fue un toque, se le manda a Excalidraw una L
 * propia (marcada, para no volver a cogerla). Mientras dura el atajo, el panel
 * del láser no sale (`atajoLaserActivo`, lo mira la barra nueva).
 *
 * Al montarse, además, pasa a Excalidraw los ajustes guardados del láser: la
 * estela sale a su gusto aunque no se abra el panel (la K, el atajo).
 */

let activo = false;
const oyentes = new Set<() => void>();

export const atajoLaserActivo = () => activo;
export const suscribirAtajoLaser = (oyente: () => void) => {
  oyentes.add(oyente);
  return () => {
    oyentes.delete(oyente);
  };
};
const ponerActivo = (valor: boolean) => {
  activo = valor;
  oyentes.forEach((oyente) => oyente());
};

type Antes = AppState["activeTool"];

const esL = (e: KeyboardEvent) => e.key === "l" || e.key === "L";

export function useAtajoLaser(api: ExcalidrawImperativeAPI | null) {
  useEffect(() => {
    if (!api) return;
    getAjustesLaser();

    let atajo: { antes: Antes; usado: boolean; donde: EventTarget | null } | null = null;
    let ratonAbajo = false;
    let soltarAlLevantar = false;
    const propias = new WeakSet<Event>();

    const volver = (antes: Antes) => {
      if (antes.type === "custom") {
        api.setActiveTool({ type: "custom", customType: antes.customType, locked: antes.locked });
      } else {
        api.setActiveTool({ type: antes.type, locked: antes.locked });
      }
    };

    const terminar = () => {
      if (!atajo) return;
      const { antes, usado, donde } = atajo;
      atajo = null;
      soltarAlLevantar = false;
      ponerActivo(false);
      if (usado) {
        volver(antes);
        return;
      }
      // un toque: lo de siempre de la L en Excalidraw (la Línea), mandada donde
      // llegó la de verdad (Excalidraw la escucha en su caja, no en `document`)
      const l = new KeyboardEvent("keydown", { key: "l", code: "KeyL", bubbles: true, cancelable: true });
      propias.add(l);
      const caja = document.querySelector(".excalidraw");
      (donde instanceof Node && donde.isConnected ? donde : (caja ?? document)).dispatchEvent(l);
      // Si Excalidraw no la atendió (la tecla llegó a algo que no es suyo), el
      // láser NO se queda puesto: se vuelve a la herramienta de antes
      window.setTimeout(() => {
        if (api.getAppState().activeTool.type === "laser" && antes.type !== "laser") volver(antes);
      }, 0);
    };

    const alPulsar = (e: KeyboardEvent) => {
      if (propias.has(e) || !esL(e) || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
      if (estaEscribiendo(e.target) || api.getAppState().editingTextElement) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (e.repeat || atajo) return;
      const s = api.getAppState();
      atajo = { antes: s.activeTool, usado: false, donde: e.target };
      // con el láser ya puesto (su panel abierto), el panel se queda
      if (s.activeTool.type !== "laser") {
        ponerActivo(true);
        api.setActiveTool({ type: "laser" });
      }
    };

    const alSoltar = (e: KeyboardEvent) => {
      if (!atajo || !esL(e)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      // con el ratón aún pulsado, la estela termina primero (al levantarlo)
      if (ratonAbajo) soltarAlLevantar = true;
      else terminar();
    };

    // si la ventana pierde el foco con la L pulsada, no llega su «soltar»
    const alPerderFoco = () => {
      if (atajo) {
        atajo.usado = true;
        terminar();
      }
    };

    const dejarDown = api.onPointerDown(() => {
      ratonAbajo = true;
      if (atajo) atajo.usado = true;
    });
    const dejarUp = api.onPointerUp(() => {
      ratonAbajo = false;
      if (soltarAlLevantar) terminar();
    });

    window.addEventListener("keydown", alPulsar, true);
    window.addEventListener("keyup", alSoltar, true);
    window.addEventListener("blur", alPerderFoco);
    return () => {
      window.removeEventListener("keydown", alPulsar, true);
      window.removeEventListener("keyup", alSoltar, true);
      window.removeEventListener("blur", alPerderFoco);
      dejarDown();
      dejarUp();
      if (atajo) ponerActivo(false);
    };
  }, [api]);
}
