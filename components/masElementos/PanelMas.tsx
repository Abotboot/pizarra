"use client";

import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { useEffect, useRef, useState, type ReactNode } from "react";
import "../adjuntar/adjuntar.css";
import "./masElementos.css";
import { insertarGrafico } from "../graficos/insertar";
import { PanelIconos } from "../iconos/PanelIconos";
import { useSitioPanel } from "../panelesIzquierda";
import { insertarTabla } from "../tabla/insertar";

/**
 * El panel del «+» de la barra, «Más elementos» (Plan 13, maqueta aprobada
 * 1 B). CALCADO del de «Adjuntar» (sus mismas clases: 226 de ancho, relleno
 * 10, título gris, filas de 34), a la altura del «+» y en el móvil como hoja.
 *
 * - TABLA: una tabla de 3 × 3 en el centro de lo que se ve (components/tabla/).
 * - GRÁFICO: uno de barras con datos de ejemplo (components/graficos/).
 * - ICONOS: el panel pasa a ser el de los iconos (components/iconos/), con
 *   «‹ Más elementos» para volver.
 *
 * Aquí solo va lo NUEVO (Alejandro): Adjuntar, Redes, Grupo y Láser se quedan
 * en la barra. Se cierra con Escape, al pinchar fuera, con otra herramienta y
 * al poner algo.
 */

type Fila = {
  id: "tabla" | "grafico" | "iconos";
  nombre: string;
  detalle: string;
  dibujo: ReactNode;
};

/** Los dibujos (los de la maqueta, hechos aquí). */
const trazo = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.5,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};
export const DibujoTabla = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" {...trazo}>
    <path d="M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM4 10h16M10 10v9" />
  </svg>
);
export const DibujoGrafico = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" {...trazo}>
    <path d="M4.5 19.5h15M7.5 16.5v-5M12 16.5V7M16.5 16.5v-8" />
  </svg>
);
export const DibujoIconos = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" {...trazo}>
    <path d="M12 4.5l2.3 4.7 5.2.8-3.8 3.6.9 5.1L12 16.3l-4.6 2.4.9-5.1-3.8-3.6 5.2-.8z" />
  </svg>
);

const FILAS: readonly Fila[] = [
  { id: "tabla", nombre: "Tabla", detalle: "Con o sin datos", dibujo: <DibujoTabla /> },
  { id: "grafico", nombre: "Gráfico", detalle: "6 tipos", dibujo: <DibujoGrafico /> },
  { id: "iconos", nombre: "Iconos", detalle: "Phosphor", dibujo: <DibujoIconos /> },
];

export function PanelMas({
  api,
  contenedor,
  barra,
  alCerrar,
}: {
  api: ExcalidrawImperativeAPI;
  contenedor: HTMLElement;
  barra: HTMLElement;
  alCerrar: () => void;
}) {
  const caja = useRef<HTMLDivElement>(null);
  const [vista, setVista] = useState<"lista" | "iconos">("lista");
  const { estilo, hoja } = useSitioPanel(contenedor, barra, "Más elementos", caja);

  // Se cierra con Escape, pinchando fuera (la barra lo cierra ella) y al elegir
  // otra herramienta (una tecla…)
  useEffect(() => {
    const alTeclear = (e: KeyboardEvent) => {
      if (e.key === "Escape") alCerrar();
    };
    const alPulsar = (e: PointerEvent) => {
      const t = e.target as Node | null;
      if (!t || caja.current?.contains(t) || barra.contains(t)) return;
      alCerrar();
    };
    const dejar = api.onChange((_, s) => {
      const t = s.activeTool.type;
      if (t !== "selection" && t !== "hand") alCerrar();
    });
    document.addEventListener("keydown", alTeclear);
    window.addEventListener("pointerdown", alPulsar, true);
    return () => {
      document.removeEventListener("keydown", alTeclear);
      window.removeEventListener("pointerdown", alPulsar, true);
      dejar();
    };
  }, [api, barra, alCerrar]);

  const elegir = (fila: Fila) => {
    if (fila.id === "iconos") {
      setVista("iconos");
      return;
    }
    alCerrar();
    contenedor.focus({ preventScroll: true });
    if (fila.id === "tabla") insertarTabla(api);
    else insertarGrafico(api);
  };

  return (
    <div
      ref={caja}
      className="pizarra-adjuntar pizarra-mas"
      role="group"
      aria-label="Más elementos"
      data-vista={vista}
      data-hoja={hoja || undefined}
      style={estilo}
    >
      {vista === "iconos" ? (
        <PanelIconos api={api} contenedor={contenedor} alVolver={() => setVista("lista")} alCerrar={alCerrar} />
      ) : (
        <>
          <div className="pizarra-panel__titulo">Más elementos</div>
          {FILAS.map((fila) => (
            <button
              key={fila.id}
              type="button"
              className="pizarra-adjuntar__fila"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => elegir(fila)}
            >
              {fila.dibujo}
              <span>{fila.nombre}</span>
              <span className="pizarra-adjuntar__formatos">{fila.detalle}</span>
            </button>
          ))}
        </>
      )}
    </div>
  );
}
