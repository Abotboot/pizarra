"use client";

import type { AppState, ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { nombresDeFila } from "./nombresColor";

/**
 * Los colores del estuche de Dibujo y de la barra de las formas (Plan 6), con
 * EL MISMO aspecto en los dos sitios: las muestras redondas, el botón «Otro
 * color…» y «Ya usados en esta pizarra». Cada muestra lleva su nombre en
 * `data-nombre` («Rojo claro»): lo enseña `useNombreAlPasar` de la caja que
 * las contiene.
 */

const MAX_USADOS = 8;
/** Un color de 6 cifras, o de 8 (con transparencia, el relleno de las formas). */
const COLOR = /^#[0-9a-f]{6}([0-9a-f]{2})?$/i;

/** El color sin su transparencia (`#rrggbbaa` → `#rrggbb`), en minúsculas. */
export const colorBase = (color: string) => color.slice(0, 7).toLowerCase();

type ConColor = {
  strokeColor: string;
  backgroundColor: string;
  updated: number;
  isDeleted: boolean;
  customData?: Record<string, unknown> | null;
  richText?: unknown;
};

/**
 * Los colores de DENTRO de un elemento, además de su raya y su relleno
 * (2026-09-29, auditoría de coherencia): el color y el resaltado de cada
 * palabra de un texto, los de cada casilla de una tabla (letra, relleno y
 * rayas) y los de cada dato y cada línea de un gráfico. Antes, un color puesto
 * ahí no salía en «Ya usados».
 */
const coloresDeDentro = (e: ConColor): unknown[] => {
  const cd = e.customData as
    | {
        pizarraTabla?: { celdas?: { color?: unknown; relleno?: unknown; bordes?: Record<string, { color?: unknown }> }[][] };
        pizarraGrafico?: { tipo?: unknown; datos?: unknown[]; colores?: unknown[]; series?: { color?: unknown }[] };
      }
    | null
    | undefined;
  const lista: unknown[] = [];
  const texto = e.richText as { paragraphs?: { runs?: { color?: unknown; highlight?: unknown }[] }[] } | undefined;
  for (const p of texto?.paragraphs ?? []) for (const r of p.runs ?? []) lista.push(r.color, r.highlight);
  for (const fila of cd?.pizarraTabla?.celdas ?? [])
    for (const c of fila ?? []) {
      lista.push(c?.color, c?.relleno);
      for (const r of Object.values(c?.bordes ?? {})) lista.push(r?.color);
    }
  // de un gráfico, solo los que se VEN: los de sus líneas o los de sus datos
  // (guarda más de los que usa: los de fábrica son 8)
  const g = cd?.pizarraGrafico;
  if (g) {
    const series = g.series ?? [];
    const colores = g.colores ?? [];
    if (series.length >= 2) for (const x of series) lista.push(x?.color);
    else lista.push(...(g.tipo === "lineas" ? colores.slice(0, 1) : colores.slice(0, Math.max(1, g.datos?.length ?? 0))));
  }
  return lista;
};

/** Los colores de la pizarra, del último usado al primero (sin transparencia). */
export function coloresUsados(elementos: readonly ConColor[]) {
  const ultimo = new Map<string, number>();
  for (const e of elementos) {
    if (e.isDeleted) continue;
    for (const c of [e.strokeColor, e.backgroundColor, ...coloresDeDentro(e)]) {
      if (typeof c !== "string" || !COLOR.test(c)) continue; // fuera «transparent» y los de 3 cifras
      const clave = colorBase(c);
      ultimo.set(clave, Math.max(ultimo.get(clave) ?? 0, e.updated));
    }
  }
  // Dos colores que a la vista son el mismo (el negro del texto de Excalidraw,
  // #1e1e1e, y el nuestro, #1b1b1f) cuentan como uno: el más reciente.
  const quedan: string[] = [];
  for (const [c] of [...ultimo.entries()].sort((a, b) => b[1] - a[1])) {
    if (!quedan.some((otro) => casiIguales(otro, c))) quedan.push(c);
    if (quedan.length === MAX_USADOS) break;
  }
  return quedan;
}

/** ¿Se ven igual? Cada canal a menos de 8 de 255. */
const casiIguales = (a: string, b: string) =>
  [1, 3, 5].every((i) => Math.abs(parseInt(a.slice(i, i + 2), 16) - parseInt(b.slice(i, i + 2), 16)) < 8);

/**
 * Los usados, al día: se miran al terminar cada cambio (no mientras se dibuja).
 *
 * `activo` (AU-31, auditoría 3): recorrer TODA la pizarra (cada texto, casilla
 * y dato) en cada cambio congelaba una pizarra grande segundos con algo
 * elegido. Ahora solo mientras se ven (una ventanita de colores abierta) y
 * solo si algo cambió de verdad (la suma de las versiones: barata).
 */
export function useColoresUsados(api: ExcalidrawImperativeAPI, activo = true) {
  const [usados, setUsados] = useState<string[]>([]);
  useEffect(() => {
    if (!activo) return;
    let firma = -1;
    const mirar = (elementos: readonly (ConColor & { version: number })[]) => {
      let suma = 0;
      for (const e of elementos) suma += e.version;
      if (suma === firma) return;
      firma = suma;
      const nuevos = coloresUsados(elementos);
      setUsados((antes) => (antes.join() === nuevos.join() ? antes : nuevos));
    };
    mirar(api.getSceneElementsIncludingDeleted());
    return api.onChange((elementos, s: AppState) => {
      if (!s.newElement) mirar(elementos);
    });
  }, [api, activo]);
  return usados;
}

const sinFoco = (e: { preventDefault: () => void }) => e.preventDefault();

/**
 * Una fila de muestras. `elegido` se compara sin la transparencia. Con
 * `sinColor` (su nombre: «Sin relleno», «Sin borde»…), la primera muestra es
 * la de quitar el color (`transparent`).
 */
export function FilaMuestras({
  colores,
  elegido,
  alElegir,
  sinColor,
  automatico,
}: {
  colores: readonly string[];
  elegido: string | null;
  alElegir: (color: string) => void;
  sinColor?: string;
  /**
   * «Automático» (2026-09-29, decisión 3 A): la primera muestra, la «A» mitad
   * negra y mitad blanca. `marcado`: si lo que hay es «automático» (la tabla:
   * una casilla sin color propio).
   */
  automatico?: { nombre: string; marcado: boolean; alElegir: () => void };
}) {
  const actual = elegido === null ? null : elegido === "transparent" ? "transparent" : colorBase(elegido);
  // sin dos nombres iguales en la misma fila
  const nombres = nombresDeFila(colores);
  return (
    <div className="pizarra-estuche__colores">
      {automatico && (
        <button
          type="button"
          className="pizarra-estuche__color pizarra-estuche__color--auto"
          data-nombre={automatico.nombre}
          aria-label={automatico.nombre}
          aria-pressed={automatico.marcado}
          onMouseDown={sinFoco}
          onClick={automatico.alElegir}
        >
          <span aria-hidden="true">A</span>
        </button>
      )}
      {sinColor && (
        <button
          type="button"
          className="pizarra-estuche__color pizarra-estuche__color--sin"
          data-nombre={sinColor}
          aria-label={sinColor}
          aria-pressed={actual === "transparent"}
          onMouseDown={sinFoco}
          onClick={() => alElegir("transparent")}
        />
      )}
      {colores.map((c, i) => (
        <button
          key={c}
          type="button"
          className="pizarra-estuche__color"
          // El color va en una variable: en tema oscuro se invierte como en el
          // lienzo (CSS), pero el aro de «elegido» no.
          style={{ "--pizarra-color": c } as CSSProperties}
          data-nombre={nombres[i]}
          aria-label={nombres[i]}
          aria-pressed={c.toLowerCase() === actual}
          onMouseDown={sinFoco}
          onClick={() => alElegir(c)}
        />
      ))}
    </div>
  );
}

/**
 * Muestras + «Otro color…» + «Ya usados en esta pizarra» (sin `usados`, no:
 * el láser, que no deja nada en la pizarra).
 */
export function Colores({
  colores,
  elegido,
  alElegir,
  alElegirPropio = alElegir,
  alPrevisualizar,
  usados,
  sinColor,
  automatico,
  despuesDeOtro,
}: {
  colores: readonly string[];
  elegido: string | null;
  alElegir: (color: string) => void;
  alElegirPropio?: (color: string) => void;
  /**
   * «Otro color…» mientras se mueve por el selector: se VE sin paso de
   * deshacer; al soltarlo, `alElegirPropio` y UN paso (AU-54). Sin esto, solo
   * cuenta al soltar.
   */
  alPrevisualizar?: (color: string) => void;
  usados?: readonly string[];
  sinColor?: string;
  automatico?: { nombre: string; marcado: boolean; alElegir: () => void };
  /** Lo que va justo debajo de «Otro color…» (Plan 13: «Hueco para foto»). */
  despuesDeOtro?: ReactNode;
}) {
  const selector = useRef<HTMLInputElement>(null);
  const actual = elegido && elegido !== "transparent" ? colorBase(elegido) : null;
  // AU-54 (auditoría 3): el selector de color avisa en CADA movimiento
  // (`input`: en React, `onChange`) y al soltarlo (`change`). Antes, cada
  // movimiento era un paso de deshacer; ahora se ve en directo y cuenta UNO
  const avisos = useRef({ alElegirPropio, alPrevisualizar });
  useEffect(() => {
    avisos.current = { alElegirPropio, alPrevisualizar };
  });
  useEffect(() => {
    const el = selector.current;
    if (!el) return;
    const alMover = () => avisos.current.alPrevisualizar?.(el.value);
    const alSoltar = () => avisos.current.alElegirPropio(el.value);
    el.addEventListener("input", alMover);
    el.addEventListener("change", alSoltar);
    return () => {
      el.removeEventListener("input", alMover);
      el.removeEventListener("change", alSoltar);
    };
  }, []);
  return (
    <>
      <FilaMuestras
        colores={colores}
        elegido={elegido}
        alElegir={alElegir}
        sinColor={sinColor}
        automatico={automatico}
      />
      <button
        type="button"
        className="pizarra-colores__otro"
        data-nombre="Elige cualquier color"
        onMouseDown={sinFoco}
        onClick={() => {
          if (!selector.current) return;
          selector.current.value = actual ?? "#000000";
          selector.current.click();
        }}
      >
        <span className="pizarra-colores__arco" aria-hidden="true" />
        Otro color…
      </button>
      <input
        ref={selector}
        type="color"
        className="pizarra-estuche__selector"
        tabIndex={-1}
        aria-hidden="true"
      />
      {despuesDeOtro}
      {usados && (
        <>
          <div className="pizarra-estuche__subtitulo">Ya usados en esta pizarra</div>
          {usados.length ? (
            <FilaMuestras colores={usados} elegido={elegido} alElegir={alElegir} />
          ) : (
            <div className="pizarra-estuche__colores">
              <span className="pizarra-estuche__vacio">Aparecerán aquí los que uses</span>
            </div>
          )}
        </>
      )}
    </>
  );
}
