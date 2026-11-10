"use client";

import {
  pizarraCuentasDeGrupos,
  pizarraHijosPorGrupo,
  pizarraPadreGrupo,
  pizarraTextoCuentaGrupo,
} from "@excalidraw/excalidraw";
import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { IconChevronRight } from "@tabler/icons-react";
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
 *
 * Con grupos dentro de grupos (2026-11-10) es un ÁRBOL, como el de las carpetas
 * del panel (components/panel/ArbolCarpetas.tsx): cada grupo con los suyos
 * debajo, sangrados y con una línea guía, y una flecha para plegar la rama (solo
 * en la lista: la pizarra no cambia). El árbol sale de vendor
 * (element/pizarraGruposArbol.ts), el mismo que usa todo lo demás. Ir a un grupo
 * que está dentro de uno plegado despliega los de fuera (`pizarraIrAGrupo`).
 */

type Grupo = {
  id: string;
  nombre: string;
  /** «3 cosas», «2 grupos · 1 cosa» (vacío si no tiene nada) */
  cuenta: string;
  plegado: boolean;
  hijos: Grupo[];
};

function leerGrupos(todos: readonly ExcalidrawElement[]): Grupo[] {
  // `onChange` los da TODOS, también los borrados
  const elementos = todos.filter((e) => !e.isDeleted);
  const porId = new Map(elementos.map((e) => [e.id, e] as const));
  const cuentas = pizarraCuentasDeGrupos(elementos);
  const hijos = pizarraHijosPorGrupo(elementos);
  const vistos = new Set<string>();
  const armar = (g: ExcalidrawElement): Grupo => {
    vistos.add(g.id);
    const cuenta = cuentas.get(g.id);
    return {
      id: g.id,
      nombre: nombreGrupo(g),
      cuenta: cuenta && (cuenta.grupos || cuenta.cosas) ? pizarraTextoCuentaGrupo(cuenta) : "",
      plegado: esPlegado(g),
      hijos: (hijos.get(g.id) ?? []).filter((h: ExcalidrawElement) => esGrupo(h) && !vistos.has(h.id)).map(armar),
    };
  };
  // por orden de la pizarra: los sueltos y, dentro de cada uno, los suyos
  const raiz = elementos.filter((e) => esGrupo(e) && !pizarraPadreGrupo(e, porId)).map(armar);
  // por si acaso (un bucle, que no debería existir): que no desaparezca ninguno
  for (const e of elementos) if (esGrupo(e) && !vistos.has(e.id)) raiz.push(armar(e));
  return raiz;
}

/** Cuántos grupos hay en el árbol (a cualquier profundidad). */
const contar = (grupos: readonly Grupo[]): number => grupos.reduce((n, g) => n + 1 + contar(g.hijos), 0);

export function ListaGrupos({ api }: { api: ExcalidrawImperativeAPI | null }) {
  const [grupos, setGrupos] = useState<Grupo[]>([]);
  const [abierta, setAbierta] = useState(false);
  /** Las ramas plegadas EN LA LISTA (de fábrica, todas abiertas) */
  const [cerradas, setCerradas] = useState<ReadonlySet<string>>(() => new Set());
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

  const total = contar(grupos);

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

  if (!api || !total) return null;

  const ir = (id: string) => {
    setAbierta(false);
    api.pizarraIrAGrupo(id);
    document.querySelector<HTMLElement>(".excalidraw")?.focus({ preventScroll: true });
  };
  const alternar = (id: string) =>
    setCerradas((antes) => {
      const despues = new Set(antes);
      if (despues.has(id)) despues.delete(id);
      else despues.add(id);
      return despues;
    });

  const nodo = (g: Grupo) => {
    const conHijos = g.hijos.length > 0;
    const abierto = !cerradas.has(g.id);
    return (
      <div key={g.id} className="pizarra-grupos__nodo">
        <div className={`pizarra-grupos__rama${conHijos ? " pizarra-grupos__rama--con-hijos" : ""}`}>
          <button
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
            {g.cuenta && <span className="pizarra-grupos__cosas">{g.cuenta}</span>}
          </button>
          {conHijos && (
            <button
              type="button"
              className="pizarra-grupos__flecha"
              aria-label={abierto ? `Plegar «${g.nombre}» en la lista` : `Desplegar «${g.nombre}» en la lista`}
              aria-expanded={abierto}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => alternar(g.id)}
            >
              <IconChevronRight size={14} stroke={2} style={{ transform: abierto ? "rotate(90deg)" : undefined }} />
            </button>
          )}
        </div>
        {conHijos && abierto && <div className="pizarra-grupos__hijos">{g.hijos.map(nodo)}</div>}
      </div>
    );
  };

  return (
    <div ref={caja} className="pizarra-grupos">
      <button
        type="button"
        className="pizarra-grupos__boton"
        aria-label={`Grupos (${total})`}
        aria-expanded={abierta}
        title="Grupos de esta pizarra"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => setAbierta((a) => !a)}
      >
        <IconoGrupo />
        <span>{total}</span>
      </button>
      {abierta && (
        <div className="pizarra-grupos__lista" role="menu" aria-label="Grupos">
          <div className="pizarra-estuche__titulo">Grupos</div>
          {grupos.map(nodo)}
        </div>
      )}
    </div>
  );
}
