"use client";

import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { FORMAS, type IdForma } from "./catalogo";
import { getFormaElegida, suscribirFormaElegida } from "./eleccion";
import { formaDeHerramienta, ponerForma } from "./herramienta";
import { IconoForma } from "./IconoForma";
import { useSitioPanel } from "../panelesIzquierda";

/**
 * La cuadrícula de las 12 formas (Plan 6, maqueta aprobada: opción B), sin
 * textos: el nombre sale al pasar el ratón. La usan el botón «Formas» de la
 * barra (para elegir cuál poner) y «Cambiar forma» de la barra de encima de la
 * forma (para cambiarla).
 */
export function CuadriculaFormas({
  elegida,
  alElegir,
  desactivada,
}: {
  elegida: IdForma | null;
  alElegir: (id: IdForma) => void;
  /** Por qué no se puede elegir una forma (o `null` si se puede). */
  desactivada?: (id: IdForma) => string | null;
}) {
  const [nombre, setNombre] = useState<{ texto: string; left: number; top: number } | null>(null);
  const caja = useRef<HTMLDivElement>(null);
  return (
    <div ref={caja} className="pizarra-formas__cuadricula" role="group" aria-label="Formas">
      {FORMAS.map((forma) => {
        const motivo = desactivada?.(forma.id) ?? null;
        return (
          <button
            key={forma.id}
            type="button"
            className="pizarra-formas__forma"
            aria-label={forma.nombre}
            aria-pressed={forma.id === elegida}
            aria-disabled={motivo ? true : undefined}
            onMouseDown={(e) => e.preventDefault()}
            onPointerEnter={(e) => {
              // con el dedo, no (se quedaría puesto: Plan 12)
              if (e.pointerType !== "mouse") return;
              const c = caja.current?.getBoundingClientRect();
              const b = e.currentTarget.getBoundingClientRect();
              if (!c) return;
              setNombre({
                texto: motivo ? `${forma.nombre}: ${motivo}` : forma.nombre,
                // encima del botón, como en todas partes (la etiqueta común)
                left: b.left - c.left + b.width / 2,
                top: b.top - c.top,
              });
            }}
            onPointerLeave={() => setNombre(null)}
            onClick={() => {
              if (!motivo) alElegir(forma.id);
            }}
          >
            <IconoForma id={forma.id} />
          </button>
        );
      })}
      {nombre && (
        <span className="pizarra-nombre-flotante" style={{ left: nombre.left, top: nombre.top }} aria-hidden="true">
          {nombre.texto}
        </span>
      )}
    </div>
  );
}

/**
 * La cuadrícula junto a la barra nueva, mientras la herramienta puesta sea una
 * forma (se elija en esta barra o con R, O o D). Como el
 * estuche de Dibujo: a la derecha de la barra, a la altura de «Formas», y sin
 * bajar hasta el zoom. Debajo, lo que se le pase (`children`: los
 * interruptores «Relleno» y «Borde», `PanelEstilo.tsx`); con ellos el panel
 * mide lo que el estuche (226 px), para que quepan los colores.
 */
export function PanelFormas({
  api,
  contenedor,
  barra,
  children,
}: {
  api: ExcalidrawImperativeAPI;
  contenedor: HTMLElement;
  barra: HTMLElement;
  children?: ReactNode;
}) {
  const caja = useRef<HTMLDivElement>(null);
  // se vuelve a pintar al elegir otra (también desde fuera)
  useSyncExternalStore(suscribirFormaElegida, getFormaElegida, getFormaElegida);
  const elegida = formaDeHerramienta(api.getAppState().activeTool);

  // Como todos (components/panelesIzquierda.ts); en el móvil, una hoja
  const { estilo, hoja } = useSitioPanel(contenedor, barra, "Formas", caja);

  return (
    <div
      ref={caja}
      className={children ? "pizarra-formas pizarra-formas--con-estilo" : "pizarra-formas"}
      data-hoja={hoja || undefined}
      style={estilo}
    >
      {/* el título de todos los paneles (2026-09-29) */}
      <div className="pizarra-panel__titulo">Formas</div>
      <CuadriculaFormas
        elegida={elegida}
        alElegir={(id) => {
          ponerForma(api, id);
          contenedor.focus({ preventScroll: true });
        }}
      />
      {children}
    </div>
  );
}
