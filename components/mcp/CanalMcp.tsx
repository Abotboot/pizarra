"use client";

import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { useEffect, useRef } from "react";
import { Orden } from "@/lib/mcp/esquemas";
import type { ControlPaginas } from "../paginas/usePaginas";
import { ejecutar, ErrorMcp } from "./ejecutar";

/**
 * El CANAL del MCP en la pestaña (Plan 14): escucha las órdenes que Claude Code
 * o Codex mandan a ESTA pizarra (`/api/mcp/canal/:id`, en directo), las hace una
 * detrás de otra con las funciones de siempre (components/mcp/ejecutar.ts) y
 * contesta (`/api/mcp/respuesta`). No pinta nada.
 *
 * El `EventSource` se reconecta solo si se corta (servidor reiniciado, sin
 * conexión un momento). Las órdenes llegan también con la pestaña oculta.
 */
export function CanalMcp({
  api,
  pizarraId,
  paginas,
}: {
  api: ExcalidrawImperativeAPI | null;
  pizarraId: string;
  paginas: ControlPaginas;
}) {
  // el control de páginas cambia en cada pintado: la orden lee siempre el último
  const control = useRef(paginas);
  useEffect(() => {
    control.current = paginas;
  }, [paginas]);

  useEffect(() => {
    if (!api) return;
    const fuente = new EventSource(`/api/mcp/canal/${pizarraId}`);
    let cola = Promise.resolve();

    const contestar = (cuerpo: Record<string, unknown>) =>
      fetch("/api/mcp/respuesta", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ pizarra: pizarraId, ...cuerpo }),
      }).catch(() => {
        // sin conexión: el MCP verá que se pasa de tiempo
      });

    const alRecibir = (evento: MessageEvent<string>) => {
      let id = "";
      let orden: Orden;
      try {
        const datos = JSON.parse(evento.data) as { id: string; orden: unknown };
        id = datos.id;
        orden = Orden.parse(datos.orden);
      } catch {
        if (id) void contestar({ orden: id, ok: false, motivo: "orden que no se entiende" });
        return;
      }
      // de una en una, en el orden en que llegan
      cola = cola.then(async () => {
        try {
          const resultado = await ejecutar({ api, pizarraId, paginas: () => control.current }, orden);
          await contestar({ orden: id, ok: true, resultado });
        } catch (error) {
          const motivo =
            error instanceof ErrorMcp ? error.message : `fallo en la pestaña: ${error instanceof Error ? error.message : String(error)}`;
          if (!(error instanceof ErrorMcp)) console.warn("[mcp]", error);
          await contestar({ orden: id, ok: false, motivo });
        }
      });
    };

    fuente.addEventListener("orden", alRecibir as EventListener);
    return () => {
      fuente.removeEventListener("orden", alRecibir as EventListener);
      fuente.close();
    };
  }, [api, pizarraId]);

  return null;
}
