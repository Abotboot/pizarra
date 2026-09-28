"use client";

import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { useEffect, useRef, useState } from "react";
import { IconoGrupo } from "../iconosBarra";
import { esGrupo, esPlegado, nombreGrupo } from "./catalogo";

/**
 * LA LISTA DE GRUPOS (Plan 8, extra D; junto al zoom, opción A): abajo a la
 * izquierda, al lado de deshacer/rehacer, un botón con una carpeta y cuántos
 * grupos hay. Al pulsarlo, sus nombres (por orden de la pizarra); un clic en uno
 * lleva la pizarra hasta él y lo elige (`pizarraIrAGrupo`). Para pizarras
 * grandes: «¿dónde estaba el grupo de Ideas?».
 *
 * Sin grupos, no sale. Va en la fila 2 de la franja de las páginas
 * (`components/paginas/FranjaPaginas.tsx`, prop `pie`), junto al zoom, que lo
 * esconde en el móvil y en modo zen (antes, en la fila de abajo del Plan 10, y
 * antes aún se medía y se colocaba él solo).
 */

type Grupo = { id: string; nombre: string; cosas: number; plegado: boolean };

function leerGrupos(todos: readonly ExcalidrawElement[]): Grupo[] {
  // `onChange` los da TODOS, también los borrados
  const elementos = todos.filter((e) => !e.isDeleted);
  const cuenta = new Map<string, number>();
  for (const e of elementos) {
    if (!e.frameId || (e.type === "text" && (e as ExcalidrawElement & { containerId?: string | null }).containerId)) {
      continue;
    }
    cuenta.set(e.frameId, (cuenta.get(e.frameId) ?? 0) + 1);
  }
  return elementos
    .filter(esGrupo)
    .map((g) => ({ id: g.id, nombre: nombreGrupo(g), cosas: cuenta.get(g.id) ?? 0, plegado: esPlegado(g) }));
}

export function ListaGrupos({ api }: { api: ExcalidrawImperativeAPI | null }) {
  const [grupos, setGrupos] = useState<Grupo[]>([]);
  const [abierta, setAbierta] = useState(false);
  const caja = useRef<HTMLDivElement>(null);

  // Los grupos de la pizarra, en cada cambio (solo si cambian)
  useEffect(() => {
    if (!api) return;
    let ultima = "";
    const leer = (elementos: readonly ExcalidrawElement[]) => {
      const lista = leerGrupos(elementos);
      const clave = JSON.stringify(lista);
      if (clave !== ultima) {
        ultima = clave;
        setGrupos(lista);
      }
    };
    leer(api.getSceneElements());
    return api.onChange((elementos) => leer(elementos));
  }, [api]);

  const hayGrupos = grupos.length > 0;

  // Escape o un clic fuera la cierran
  useEffect(() => {
    if (!abierta) return;
    const alTecla = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      e.stopPropagation();
      setAbierta(false);
    };
    const alPulsar = (e: PointerEvent) => {
      if (caja.current && !caja.current.contains(e.target as Node)) setAbierta(false);
    };
    document.addEventListener("keydown", alTecla, true);
    document.addEventListener("pointerdown", alPulsar, true);
    return () => {
      document.removeEventListener("keydown", alTecla, true);
      document.removeEventListener("pointerdown", alPulsar, true);
    };
  }, [abierta]);

  if (!api || !hayGrupos) return null;

  const ir = (id: string) => {
    setAbierta(false);
    api.pizarraIrAGrupo(id);
    document.querySelector<HTMLElement>(".excalidraw")?.focus({ preventScroll: true });
  };

  return (
    <div ref={caja} className="pizarra-grupos">
      <button
        type="button"
        className="pizarra-grupos__boton"
        aria-label={`Grupos (${grupos.length})`}
        aria-expanded={abierta}
        title="Grupos de esta pizarra"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => setAbierta((a) => !a)}
      >
        <IconoGrupo />
        <span>{grupos.length}</span>
      </button>
      {abierta && (
        <div className="pizarra-grupos__lista" role="menu" aria-label="Grupos">
          <div className="pizarra-estuche__titulo">Grupos</div>
          {grupos.map((g) => (
            <button
              key={g.id}
              type="button"
              role="menuitem"
              className="pizarra-grupos__fila"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => ir(g.id)}
            >
              <span className="pizarra-grupos__nombre">
                {g.plegado ? "▸ " : ""}
                {g.nombre}
              </span>
              {g.cosas > 0 && (
                <span className="pizarra-grupos__cosas">
                  {g.cosas} {g.cosas === 1 ? "cosa" : "cosas"}
                </span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
