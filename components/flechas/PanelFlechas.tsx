"use client";

import { useNombreAlPasar } from "../formas/NombreAlPasar";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { useRef } from "react";
import { FLECHAS, type IdFlecha } from "./catalogo";
import { ponerFlecha } from "./herramienta";
import { IconoTipoFlecha } from "./IconosFlecha";
import { useSitioPanel } from "../panelesIzquierda";

/**
 * El panel de «Flecha» (opción 1 B): Línea, Recta, Curva y En codo, cada una con
 * su dibujo y su nombre (como en la maqueta). Sale junto a la barra nueva
 * mientras la herramienta puesta sea la flecha (elegida aquí, en la barra de
 * Excalidraw o con A o L), a la altura del botón y sin bajar hasta el zoom,
 * como la cuadrícula de Formas.
 */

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
            data-nombre={motivo ?? undefined}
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
  const caja = useRef<HTMLDivElement>(null);

  const nombres = useNombreAlPasar();
  // Como todos (components/panelesIzquierda.ts); en el móvil, una hoja
  const { estilo, hoja } = useSitioPanel(contenedor, barra, "Flecha", caja);

  return (
    <div
      ref={caja}
      // `pizarra-formas`: la misma isla (y esconde el panel de Excalidraw)
      className="pizarra-formas pizarra-flechas"
      data-hoja={hoja || undefined}
      style={estilo}
      {...nombres.props}
    >
      {/* el formato de todos los paneles (2026-09-29): 226, relleno 10, título y filas de 34 */}
      <div className="pizarra-panel__titulo">Flecha</div>
      <ListaFlechas
        opciones={FLECHAS}
        elegida={elegida}
        alElegir={(id) => {
          ponerFlecha(api, id);
          contenedor.focus({ preventScroll: true });
        }}
      />
      {nombres.etiqueta}
    </div>
  );
}
