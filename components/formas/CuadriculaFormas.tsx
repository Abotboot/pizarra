"use client";

import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { FORMAS, type IdForma } from "./catalogo";
import { getFormaElegida, suscribirFormaElegida } from "./eleccion";
import { formaDeHerramienta, ponerForma } from "./herramienta";
import { IconoForma } from "./IconoForma";
import { useBordeApuntes } from "../apuntes/abierto";
import { bordePaneles } from "../panelesIzquierda";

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
              const c = caja.current?.getBoundingClientRect();
              const b = e.currentTarget.getBoundingClientRect();
              if (!c) return;
              setNombre({
                texto: motivo ? `${forma.nombre}: ${motivo}` : forma.nombre,
                left: b.left - c.left + b.width / 2,
                top: b.bottom - c.top + 6,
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
        <span className="pizarra-formas__nombre" style={{ left: nombre.left, top: nombre.top }} aria-hidden="true">
          {nombre.texto}
        </span>
      )}
    </div>
  );
}

const HUECO = 8;

/**
 * La cuadrícula junto a la barra nueva, mientras la herramienta puesta sea una
 * forma (se elija en esta barra, en la de Excalidraw o con R, O o D). Como el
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
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  const caja = useRef<HTMLDivElement>(null);
  // se vuelve a pintar al elegir otra (también desde fuera)
  useSyncExternalStore(suscribirFormaElegida, getFormaElegida, getFormaElegida);
  const elegida = formaDeHerramienta(api.getAppState().activeTool);

  // con los «Apuntes» abiertos, a su derecha (Plan 10)
  const apuntes = useBordeApuntes();
  useLayoutEffect(() => {
    const colocar = () => {
      const boton = barra.querySelector<HTMLElement>('[aria-label="Formas"]');
      if (!caja.current || !boton) return;
      const c = contenedor.getBoundingClientRect();
      const b = barra.getBoundingClientRect();
      const f = boton.getBoundingClientRect();
      const pie = contenedor.querySelector<HTMLElement>(".layer-ui__wrapper__footer-left");
      const limite = (pie ? pie.getBoundingClientRect().top : c.bottom) - c.top - HUECO;
      const top = Math.round(Math.max(HUECO, Math.min(f.top - c.top, limite - caja.current.offsetHeight)));
      const left = Math.round(bordePaneles(contenedor, b) - c.left + HUECO);
      setPos((antes) => (antes && antes.left === left && antes.top === top ? antes : { left, top }));
    };
    colocar();
    const observador = new ResizeObserver(colocar);
    observador.observe(contenedor);
    if (caja.current) observador.observe(caja.current);
    return () => observador.disconnect();
  }, [barra, contenedor, apuntes]);

  return (
    <div
      ref={caja}
      className={children ? "pizarra-formas pizarra-formas--con-estilo" : "pizarra-formas"}
      style={pos ? { left: pos.left, top: pos.top } : { visibility: "hidden" }}
    >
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
