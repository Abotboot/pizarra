"use client";

import { CaptureUpdateAction, newElementWith } from "@excalidraw/excalidraw";
import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { useEffect } from "react";
import { datosAdjunto } from "@/lib/adjuntos";

/**
 * Las fichas que vienen de OTRA pizarra (2026-09-29, auditoría 3, AU-60): una
 * ficha pegada con Ctrl+C / Ctrl+V desde otra pizarra seguía apuntando al
 * archivo de aquella, y al eliminarla para siempre dejaba de abrirse. Ahora, en
 * cuanto aparece una, se COPIA su archivo aquí (el servidor) y la ficha pasa a
 * apuntar a esta pizarra (sin paso de deshacer: es la misma ficha). Lo mismo
 * que ya hacía «copiar la página» a otra pizarra (PG-10).
 *
 * Mientras se copia, se sigue viendo y abriendo desde la de origen. Sin
 * conexión, se vuelve a intentar con el siguiente cambio.
 */
export function useFichasAjenas(api: ExcalidrawImperativeAPI | null, pizarraId: string) {
  useEffect(() => {
    if (!api) return;
    // lo que ya se está copiando o no se puede (no existe): no se repite
    const pedidas = new Set<string>();
    const vistas = new WeakSet<readonly ExcalidrawElement[]>();
    let vivo = true;

    const copiar = async (desde: string, archivo: string) => {
      const clave = `${desde}/${archivo}`;
      pedidas.add(clave);
      let hecho = false;
      try {
        const r = await fetch(`/api/pizarras/${pizarraId}/adjuntos`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ copiarDe: { pizarra: desde, archivo } }),
        });
        hecho = r.ok;
        // la original ya no está: se deja como está (no hay nada que copiar)
        if (r.status === 404) return;
      } catch {
        // sin conexión: al siguiente cambio
      }
      if (!hecho) {
        pedidas.delete(clave);
        return;
      }
      if (!vivo) return;
      // todas las fichas de ese archivo, ahora de esta pizarra
      let alguna = false;
      const lista = api.getSceneElementsIncludingDeleted().map((e) => {
        const d = e.type === "image" ? datosAdjunto(e.customData) : null;
        if (!d || d.pizarra !== desde || d.archivo !== archivo) return e;
        alguna = true;
        return newElementWith(e, {
          customData: { ...e.customData, pizarraAdjunto: { ...d, pizarra: pizarraId } },
        } as Parameters<typeof newElementWith>[1]);
      });
      if (alguna) api.updateScene({ elements: lista, captureUpdate: CaptureUpdateAction.NEVER });
    };

    const mirar = (elementos: readonly ExcalidrawElement[]) => {
      if (vistas.has(elementos)) return;
      vistas.add(elementos);
      for (const e of elementos) {
        if (e.isDeleted || e.type !== "image") continue;
        const d = datosAdjunto(e.customData);
        if (!d || d.pizarra === pizarraId || pedidas.has(`${d.pizarra}/${d.archivo}`)) continue;
        void copiar(d.pizarra, d.archivo);
      }
    };
    mirar(api.getSceneElementsIncludingDeleted());
    const dejar = api.onChange((elementos) => mirar(elementos));
    return () => {
      vivo = false;
      dejar();
    };
  }, [api, pizarraId]);
}
