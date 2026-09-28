"use client";

import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { useLayoutEffect, useRef, useState } from "react";
import { FLECHAS, type IdFlecha } from "./catalogo";
import { ponerFlecha } from "./herramienta";
import { IconoTipoFlecha } from "./IconosFlecha";
import { useBordeApuntes } from "../apuntes/abierto";
import { bordePaneles } from "../panelesIzquierda";

/**
 * El panel de «Flecha» (opción 1 B): Línea, Recta, Curva y En codo, cada una con
 * su dibujo y su nombre (como en la maqueta). Sale junto a la barra nueva
 * mientras la herramienta puesta sea la flecha (elegida aquí, en la barra de
 * Excalidraw o con A o L), a la altura del botón y sin bajar hasta el zoom,
 * como la cuadrícula de Formas.
 */

const HUECO = 8;

/** La lista de opciones: la usa el panel (poner) y la barra de encima (cambiar). */
export function ListaFlechas({
  opciones,
  elegida,
  alElegir,
  desactivada,
}: {
  opciones: readonly { id: IdFlecha; nombre: string }[];
  elegida: IdFlecha | null;
  alElegir: (id: IdFlecha) => void;
  /** Por qué no se puede elegir una (o `null` si se puede). */
  desactivada?: (id: IdFlecha) => string | null;
}) {
  return (
    <div className="pizarra-flechas__lista" role="group" aria-label="Flechas">
      {opciones.map((opcion) => {
        const motivo = desactivada?.(opcion.id) ?? null;
        return (
          <button
            key={opcion.id}
            type="button"
            className="pizarra-flechas__tipo"
            aria-pressed={opcion.id === elegida}
            aria-disabled={motivo ? true : undefined}
            title={motivo ?? undefined}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              if (!motivo) alElegir(opcion.id);
            }}
          >
            <IconoTipoFlecha id={opcion.id} />
            <span>{opcion.nombre}</span>
          </button>
        );
      })}
    </div>
  );
}

export function PanelFlechas({
  api,
  contenedor,
  barra,
  elegida,
}: {
  api: ExcalidrawImperativeAPI;
  contenedor: HTMLElement;
  barra: HTMLElement;
  elegida: IdFlecha | null;
}) {
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  const caja = useRef<HTMLDivElement>(null);

  // con los «Apuntes» abiertos, a su derecha (Plan 10)
  const apuntes = useBordeApuntes();
  useLayoutEffect(() => {
    const colocar = () => {
      const boton = barra.querySelector<HTMLElement>('[aria-label="Flecha"]');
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
      // `pizarra-formas`: la misma isla (y esconde el panel de Excalidraw)
      className="pizarra-formas pizarra-flechas"
      style={pos ? { left: pos.left, top: pos.top } : { visibility: "hidden" }}
    >
      <ListaFlechas
        opciones={FLECHAS}
        elegida={elegida}
        alElegir={(id) => {
          ponerFlecha(api, id);
          contenedor.focus({ preventScroll: true });
        }}
      />
    </div>
  );
}
