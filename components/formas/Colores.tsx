"use client";

import type { AppState, ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { nombreColor } from "./nombresColor";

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

type ConColor = { strokeColor: string; backgroundColor: string; updated: number; isDeleted: boolean };

/** Los colores de la pizarra, del último usado al primero (sin transparencia). */
export function coloresUsados(elementos: readonly ConColor[]) {
  const ultimo = new Map<string, number>();
  for (const e of elementos) {
    if (e.isDeleted) continue;
    for (const c of [e.strokeColor, e.backgroundColor]) {
      if (!COLOR.test(c)) continue; // fuera «transparent» y los de 3 cifras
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

/** Los usados, al día: se miran al terminar cada cambio (no mientras se dibuja). */
export function useColoresUsados(api: ExcalidrawImperativeAPI) {
  const [usados, setUsados] = useState<string[]>(() => coloresUsados(api.getSceneElements()));
  useEffect(
    () =>
      api.onChange((elementos, s: AppState) => {
        if (s.newElement) return;
        const nuevos = coloresUsados(elementos);
        setUsados((antes) => (antes.join() === nuevos.join() ? antes : nuevos));
      }),
    [api],
  );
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
}: {
  colores: readonly string[];
  elegido: string | null;
  alElegir: (color: string) => void;
  sinColor?: string;
}) {
  const actual = elegido === null ? null : elegido === "transparent" ? "transparent" : colorBase(elegido);
  return (
    <div className="pizarra-estuche__colores">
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
      {colores.map((c) => (
        <button
          key={c}
          type="button"
          className="pizarra-estuche__color"
          // El color va en una variable: en tema oscuro se invierte como en el
          // lienzo (CSS), pero el aro de «elegido» no.
          style={{ "--pizarra-color": c } as CSSProperties}
          data-nombre={nombreColor(c)}
          aria-label={nombreColor(c)}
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
  usados,
  sinColor,
}: {
  colores: readonly string[];
  elegido: string | null;
  alElegir: (color: string) => void;
  alElegirPropio?: (color: string) => void;
  usados?: readonly string[];
  sinColor?: string;
}) {
  const selector = useRef<HTMLInputElement>(null);
  const actual = elegido && elegido !== "transparent" ? colorBase(elegido) : null;
  return (
    <>
      <FilaMuestras colores={colores} elegido={elegido} alElegir={alElegir} sinColor={sinColor} />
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
        onChange={(e) => alElegirPropio(e.target.value)}
      />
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
