"use client";

import { IconX } from "@tabler/icons-react";
import type { PizarraGrafico } from "@excalidraw/excalidraw";
import { useRef, useState, useSyncExternalStore, type KeyboardEvent } from "react";
import {
  guardarPaletaPropia,
  nombreLibre,
  paletasGrafico,
  paletasPropias,
  quitarPaletaPropia,
  suscribirPaletasPropias,
} from "./paletas";

/**
 * Las PALETAS de un gráfico, al final de su ventanita «Datos» (2026-09-29,
 * opción B de Alejandro: sin botón de colores en la barra; el color de cada
 * dato va en su fila, VentanitaDatos.tsx):
 * - «Guardar como paleta»: los colores del gráfico, con un nombre, a la lista.
 * - La lista: las tuyas primero (con su × para quitarla) y las de siempre.
 *   Pulsar una la aplica entera (UN paso de deshacer).
 */

const sinFoco = (e: { preventDefault: () => void }) => e.preventDefault();
const NINGUNA: never[] = [];

export function PaletasGrafico({
  grafico,
  alCambiar,
}: {
  grafico: PizarraGrafico;
  alCambiar: (cambio: Partial<PizarraGrafico>) => void;
}) {
  const propias = useSyncExternalStore(suscribirPaletasPropias, paletasPropias, () => NINGUNA);
  const [nombre, setNombre] = useState<string | null>(null);

  // con varias líneas, los colores son los de las series (2026-09-29)
  // (solo en los tipos que las dibujan: en progreso, circular y anillo, un color por dato)
  const usaSeries = grafico.tipo === "lineas" || grafico.tipo === "barras" || grafico.tipo === "barrasH";
  const conSeries = usaSeries && grafico.series && grafico.series.length >= 2 ? grafico.series : null;
  const colores = conSeries ? conSeries.map((s) => s.color) : grafico.colores.length ? grafico.colores : ["#1b1b1f"];
  const iguales = (a: readonly string[]) => JSON.stringify(a) === JSON.stringify(colores);
  /** Aplicar una paleta: a los datos y, con varias líneas, a cada serie en orden. */
  const conPaleta = (lista: string[]): Partial<PizarraGrafico> =>
    conSeries
      ? { colores: lista, series: conSeries.map((s, j) => ({ ...s, color: lista[j % lista.length] })) }
      : { colores: lista };
  const guardar = () => {
    if (nombre === null) return;
    guardarPaletaPropia(nombre, colores);
    setNombre(null);
  };
  const teclas = (e: KeyboardEvent<HTMLInputElement>) => {
    e.stopPropagation();
    if (e.key === "Enter") guardar();
    if (e.key === "Escape") {
      e.preventDefault();
      cancelado.current = true;
      setNombre(null);
    }
  };
  const cancelado = useRef(false);

  return (
    <div className="pizarra-colores-grafico">
      <div className="pizarra-estuche__titulo">Paletas</div>
      {nombre === null ? (
        <button
          type="button"
          className="pizarra-boton"
          onMouseDown={sinFoco}
          onClick={() => setNombre(nombreLibre())}
        >
          Guardar como paleta
        </button>
      ) : (
        <div className="pizarra-colores-grafico__guardar">
          <input
            className="pizarra-casilla pizarra-datos__casilla"
            aria-label="Nombre de la paleta"
            autoFocus
            maxLength={40}
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            onKeyDown={teclas}
            // salir de la casilla guarda, como en todas (Escape no: cierra sin guardar)
            onBlur={() => {
              if (cancelado.current) cancelado.current = false;
              else if (nombre !== null) guardar();
            }}
            onFocus={(e) => e.currentTarget.select()}
          />
          <button type="button" className="pizarra-boton pizarra-boton--principal" onMouseDown={sinFoco} onClick={guardar}>
            Guardar
          </button>
        </div>
      )}
      <div className="pizarra-paletas">
        {propias.map((p) => (
          <div key={`propia:${p.nombre}`} className="pizarra-paletas__propia">
            <button
              type="button"
              className="pizarra-paletas__fila"
              aria-pressed={iguales(p.colores)}
              onMouseDown={sinFoco}
              onClick={() => alCambiar(conPaleta(p.colores))}
            >
              <span className="pizarra-paletas__muestras">
                {p.colores.slice(0, 6).map((c, i) => (
                  <i key={i} style={{ backgroundColor: c }} />
                ))}
              </span>
              <span className="pizarra-paletas__nombre">{p.nombre}</span>
            </button>
            <button
              type="button"
              className="pizarra-boton-icono"
              aria-label={`Quitar la paleta ${p.nombre}`}
              data-nombre="Quitar la paleta"
              onMouseDown={sinFoco}
              onClick={() => quitarPaletaPropia(p.nombre)}
            >
              <IconX aria-hidden="true" />
            </button>
          </div>
        ))}
        {paletasGrafico().map((p) => (
          <button
            key={p.nombre}
            type="button"
            className="pizarra-paletas__fila"
            aria-pressed={iguales(p.colores)}
            onMouseDown={sinFoco}
            onClick={() => alCambiar(conPaleta(p.colores))}
          >
            <span className="pizarra-paletas__muestras">
              {p.colores.slice(0, 6).map((c, i) => (
                <i key={i} style={{ backgroundColor: c }} />
              ))}
            </span>
            {p.nombre}
          </button>
        ))}
      </div>
    </div>
  );
}
