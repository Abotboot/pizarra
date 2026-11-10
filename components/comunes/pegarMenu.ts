"use client";

import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { useEffect } from "react";

/**
 * «Pegar» del menú del CLIC DERECHO = Ctrl+V, para TODO (2026-11-10, punto 1 de
 * Alejandro: «lo que se pega con Ctrl+V se tiene que poder pegar también así»).
 *
 * Antes había dos caminos: Ctrl+V llega como el evento `paste` del navegador, y el
 * menú leía el portapapeles por su cuenta (la acción `paste` de Excalidraw, más una
 * lista de capas que solo miraban el texto). Se separaron: el menú no hacía fichas
 * de los archivos, pegaba en otro sitio… y sin candado (http) reventaba.
 *
 * Ahora hay UNA puerta: se coge el clic en «Pegar» antes que Excalidraw, se lee el
 * portapapeles, se monta con él lo MISMO que trae Ctrl+V (un `DataTransfer` con el
 * texto, el HTML y las imágenes) y se lanza un `paste` a `document`. Las capas
 * (redes, datos de una hoja, adjuntos) y Excalidraw lo atienden con el MISMO
 * manejador que Ctrl+V (así ya lo hacía CapaAdjuntos con las imágenes: A-11).
 * Antes, el ratón «se pone» en el punto del clic derecho: allí pegan todos.
 *
 * Límites del navegador (no de la Pizarra): leer el portapapeles pide CANDADO
 * (https o tu ordenador; sin él, un aviso de usar Ctrl+V) y Chrome pide permiso la
 * primera vez. Y los archivos copiados en el Explorador (un vídeo, un PDF) no se
 * pueden leer así: solo texto, HTML e imágenes. Con Ctrl+V, sí.
 */

type Punto = { x: number; y: number };

const AVISO_SIN_CANDADO = "Para pegar desde aquí hace falta el enlace con candado: pulsa Ctrl+V";
const AVISO_SIN_LEER = "No se pudo leer lo copiado (¿sin permiso?): pulsa Ctrl+V";
const AVISO_NADA = "Desde aquí solo se pueden pegar textos e imágenes: para un archivo, pulsa Ctrl+V";

/** Lo copiado, como lo trae Ctrl+V; `null` si este navegador no deja leerlo desde aquí. */
function leerPortapapeles(): Promise<DataTransfer | null> | null {
  const cp = typeof navigator === "undefined" ? undefined : navigator.clipboard;
  if (!window.isSecureContext || !cp) return null;
  const soloTexto = () =>
    cp.readText().then((texto) => {
      const datos = new DataTransfer();
      datos.setData("text/plain", texto);
      return datos;
    });
  if (typeof cp.read !== "function") return soloTexto().catch(() => null);
  return cp
    .read()
    .then(async (items) => {
      const datos = new DataTransfer();
      for (const item of items) {
        for (const tipo of item.types) {
          const blob = await item.getType(tipo);
          if (tipo === "text/plain" || tipo === "text/html") datos.setData(tipo, await blob.text());
          else if (tipo.startsWith("image/")) datos.items.add(new File([blob], `imagen.${tipo.slice(6)}`, { type: tipo }));
        }
      }
      return datos;
    })
    .catch(() => soloTexto())
    .catch(() => null);
}

/** Hasta que el menú se haya ido (si no, lo que hay «debajo del ratón» es el menú). */
async function sinMenu() {
  for (let i = 0; i < 30 && document.querySelector(".context-menu"); i++) {
    await new Promise((r) => window.setTimeout(r, 16));
  }
}

/** La puerta única de «Pegar» del menú. Una vez, en Pizarra.tsx. */
export function usePegarDelMenu(api: ExcalidrawImperativeAPI | null) {
  useEffect(() => {
    if (!api) return;
    let menu: Punto | null = null;
    const alMenu = (e: MouseEvent) => {
      if (e.target instanceof HTMLCanvasElement && e.target.closest(".excalidraw")) menu = { x: e.clientX, y: e.clientY };
    };
    const alClic = (e: MouseEvent) => {
      const opcion = e.target instanceof Element ? e.target.closest('.context-menu li[data-testid="paste"]') : null;
      if (!opcion) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      const donde = menu ?? { x: window.innerWidth / 2, y: window.innerHeight / 2 };
      // Se lee YA, dentro del clic (Safari pierde el permiso tras un `await`)
      const lectura = leerPortapapeles();
      api.updateScene({ appState: { contextMenu: null } });
      const contenedor = document.querySelector<HTMLElement>(".excalidraw");
      contenedor?.focus({ preventScroll: true });
      const avisar = (message: string) => api.setToast({ message, closable: true, duration: 5000 });
      if (!lectura) return avisar(AVISO_SIN_CANDADO);
      void lectura.then(async (datos) => {
        if (!datos) return avisar(AVISO_SIN_LEER);
        // nada que se pueda pegar desde aquí (un archivo copiado en el Explorador:
        // el navegador solo deja leer texto e imágenes; revisor aparte)
        if (!datos.getData("text/plain") && !datos.getData("text/html") && !datos.files.length) {
          return avisar(AVISO_NADA);
        }
        await sinMenu();
        if (contenedor && !contenedor.contains(document.activeElement)) contenedor.focus({ preventScroll: true });
        // el ratón, en el punto del clic derecho (Excalidraw y las capas pegan donde está)
        document.dispatchEvent(
          new PointerEvent("pointermove", {
            bubbles: true,
            clientX: donde.x,
            clientY: donde.y,
            pointerId: 1,
            pointerType: "mouse",
            isPrimary: true,
          }),
        );
        document.dispatchEvent(new ClipboardEvent("paste", { clipboardData: datos, bubbles: true, cancelable: true }));
      });
    };
    window.addEventListener("contextmenu", alMenu, true);
    window.addEventListener("click", alClic, true);
    return () => {
      window.removeEventListener("contextmenu", alMenu, true);
      window.removeEventListener("click", alClic, true);
    };
  }, [api]);
}
