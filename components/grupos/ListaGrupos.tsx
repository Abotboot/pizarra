"use client";

import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import type { AppState, ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { IconoGrupo } from "../iconosBarra";
import { esGrupo, esPlegado, nombreGrupo } from "./catalogo";

/**
 * LA LISTA DE GRUPOS (Plan 8, extra D; junto al zoom, opción A): abajo a la
 * izquierda, al lado de deshacer/rehacer, un botón con una carpeta y cuántos
 * grupos hay. Al pulsarlo, sus nombres (por orden de la pizarra); un clic en uno
 * lleva la pizarra hasta él y lo elige (`pizarraIrAGrupo`). Para pizarras
 * grandes: «¿dónde estaba el grupo de Ideas?».
 *
 * Sin grupos, no sale. Ni en el móvil, ni en modo zen, ni en solo lectura. Su
 * sitio se MIDE en el pie de Excalidraw (como la barra nueva mide la suya).
 */

type Grupo = { id: string; nombre: string; cosas: number; plegado: boolean };
type Sitio = { contenedor: HTMLElement; left: number; top: number; alto: number };

/** Como entre el zoom y deshacer/rehacer (medido: 10 px). */
const HUECO = 10;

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

const oculta = (s: AppState) => s.zenModeEnabled || s.viewModeEnabled;

export function ListaGrupos({ api }: { api: ExcalidrawImperativeAPI | null }) {
  const [grupos, setGrupos] = useState<Grupo[]>([]);
  const [escondida, setEscondida] = useState(false);
  const [sitio, setSitio] = useState<Sitio | null>(null);
  const [abierta, setAbierta] = useState(false);
  const caja = useRef<HTMLDivElement>(null);

  // Los grupos de la pizarra, en cada cambio (solo si cambian)
  useEffect(() => {
    if (!api) return;
    let ultima = "";
    const leer = (elementos: readonly ExcalidrawElement[], s: AppState) => {
      const lista = leerGrupos(elementos);
      const clave = JSON.stringify(lista);
      if (clave !== ultima) {
        ultima = clave;
        setGrupos(lista);
      }
      setEscondida(oculta(s));
    };
    leer(api.getSceneElements(), api.getAppState());
    return api.onChange((elementos, s) => leer(elementos, s));
  }, [api]);

  // Dónde va: a la derecha del zoom y de deshacer/rehacer, midiéndolos
  const hayGrupos = grupos.length > 0;
  useEffect(() => {
    if (!hayGrupos) return;
    let temporizador = 0;
    let observado: Element | null = null;
    const observador = new ResizeObserver(() => medir());
    function medir() {
      const contenedor = document.querySelector<HTMLElement>(".excalidraw");
      const pie = contenedor?.querySelector<HTMLElement>(".layer-ui__wrapper__footer-left");
      if (!contenedor || !pie) {
        // aún cargando: se vuelve a mirar en un momento
        setSitio(null);
        temporizador = window.setTimeout(medir, 500);
        return;
      }
      if (contenedor.classList.contains("excalidraw--mobile")) {
        setSitio(null);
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
      };
      setSitio((antes) =>
        antes &&
        antes.contenedor === nuevo.contenedor &&
        antes.left === nuevo.left &&
        antes.top === nuevo.top &&
        antes.alto === nuevo.alto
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
  }, [hayGrupos]);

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

  if (!api || !hayGrupos || escondida || !sitio) return null;

  const ir = (id: string) => {
    setAbierta(false);
    api.pizarraIrAGrupo(id);
    sitio.contenedor.focus({ preventScroll: true });
  };

  return createPortal(
    <div
      ref={caja}
      className="pizarra-grupos"
      style={{ left: sitio.left, top: sitio.top, height: sitio.alto }}
    >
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
    </div>,
    sitio.contenedor,
  );
}
