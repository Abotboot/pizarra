"use client";

import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import type { Leyendo } from "./usePasarATexto";

/**
 * «Leyendo…» debajo de lo escrito a mano mientras Gemini lo lee. Dentro del
 * contenedor de Excalidraw (para tener sus colores, también en tema oscuro) y
 * recolocado si se mueve el tablero o cambia el zoom.
 */
export function AvisoLeyendo({ api, leyendo }: { api: ExcalidrawImperativeAPI | null; leyendo: Leyendo[] }) {
  const [, setVista] = useState("");
  const hay = leyendo.length > 0;
  useEffect(() => {
    if (!api || !hay) return;
    return api.onChange((_, s) => setVista(`${s.scrollX}|${s.scrollY}|${s.zoom.value}`));
  }, [api, hay]);

  const contenedor = typeof document === "undefined" ? null : document.querySelector<HTMLElement>(".excalidraw");
  if (!api || !hay || !contenedor) return null;
  const { scrollX, scrollY, zoom } = api.getAppState();
  return createPortal(
    leyendo.map((l) => (
      <div
        key={l.numero}
        className="pizarra-leyendo"
        role="status"
        style={{ left: (l.caja[0] + scrollX) * zoom.value, top: (l.caja[3] + scrollY) * zoom.value + 6 }}
      >
        Leyendo…
      </div>
    )),
    contenedor,
  );
}
