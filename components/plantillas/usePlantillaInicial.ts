"use client";

import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { useEffect, useRef, useState } from "react";
import { PLANTILLAS_MCP, type IdPlantilla } from "@/lib/mcp/esquemas";
import { EJEMPLOS } from "@/lib/plantillas/ejemplos";
import { enCola } from "../mcp/cola";
import { ejecutar } from "../mcp/ejecutar";
import type { ControlPaginas } from "../paginas/usePaginas";

/**
 * Plan 20 (2 A): una pizarra recién creada desde la ventana de «Nueva pizarra»
 * llega con `?plantilla=fases&estilo=nico`. Al abrirla (con la página VACÍA y
 * escribible), la plantilla se monta sola con su contenido de ejemplo y ese
 * estilo, por el MISMO camino que el MCP (`ejecutar`: medido aquí, un paso de
 * deshacer, el guardado de siempre). Con solo `?estilo=`, la pizarra en blanco
 * toma ese estilo. Después se quita de la dirección (`replaceState`, como
 * usePaginas): al recargar no se vuelve a montar.
 *
 * Si no se pudo, un aviso (la pizarra se queda en blanco).
 */
export function usePlantillaInicial(api: ExcalidrawImperativeAPI | null, pizarraId: string, paginas: ControlPaginas) {
  const [pedido] = useState(() => {
    const url = new URL(window.location.href);
    const plantilla = url.searchParams.get("plantilla");
    return {
      plantilla: (PLANTILLAS_MCP as readonly string[]).includes(plantilla ?? "") ? (plantilla as IdPlantilla) : null,
      estilo: url.searchParams.get("estilo"),
    };
  });
  const control = useRef(paginas);
  useEffect(() => {
    control.current = paginas;
  }, [paginas]);
  const hecho = useRef(false);
  const lista = paginas.lista.length > 0;

  useEffect(() => {
    if (!api || !lista || hecho.current || (!pedido.plantilla && !pedido.estilo)) return;
    hecho.current = true;
    const quitar = () => {
      const url = new URL(window.location.href);
      url.searchParams.delete("plantilla");
      url.searchParams.delete("estilo");
      window.history.replaceState(window.history.state, "", url);
    };
    // solo en una pizarra vacía (si ya tiene algo, es que se montó antes)
    if (api.getSceneElements().some((e) => !e.isDeleted)) {
      quitar();
      return;
    }
    const ctx = { api, pizarraId, paginas: () => control.current };
    // en la cola de las órdenes del MCP: nunca a la vez que una de ellas
    void enCola(async () => {
      try {
        if (pedido.plantilla) {
          await ejecutar(ctx, {
            tipo: "plantilla",
            plantilla: pedido.plantilla,
            ...(pedido.estilo ? { estilo: pedido.estilo } : {}),
            contenido: EJEMPLOS[pedido.plantilla],
          });
          api.scrollToContent(undefined, { fitToViewport: true, viewportZoomFactor: 0.9 });
        } else if (pedido.estilo) {
          await ejecutar(ctx, { tipo: "estilo", estilo: pedido.estilo });
        }
      } catch (error) {
        const que = pedido.plantilla ? "montar la plantilla" : "poner el estilo";
        api.setToast({ message: `No se pudo ${que}: ${(error as Error).message}`, duration: 8000 });
      } finally {
        quitar();
      }
    });
  }, [api, lista, pedido, pizarraId]);
}
