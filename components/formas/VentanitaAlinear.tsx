"use client";

import { ALINEAR, REPARTIR, type AccionAlinear, type PuedeAlinear } from "./alinear";

/**
 * La ventanita de «Alinear y repartir» (Plan 13, maqueta aprobada): 6 botones
 * para alinear y 2 para repartir con el mismo hueco. Va DENTRO de la ventanita
 * de la barra de encima (BarraForma.tsx), que la coloca y la cierra.
 *
 * Los dibujos, hechos aquí (los de la maqueta): una raya donde se alinea y dos
 * cajas; en repartir, las dos rayas de los lados y la caja del medio.
 */

const DIBUJOS: Record<AccionAlinear, string> = {
  alignLeft: "M5 4v16M8 7h10v3H8zM8 14h6v3H8z",
  alignHorizontallyCentered: "M12 4v16M7 7h10v3H7zM9 14h6v3H9z",
  alignRight: "M19 4v16M6 7h10v3H6zM10 14h6v3h-6z",
  alignTop: "M4 5h16M7 8h3v10H7zM14 8h3v6h-3z",
  alignVerticallyCentered: "M4 12h16M7 7h3v10H7zM14 9h3v6h-3z",
  alignBottom: "M4 19h16M7 6h3v10H7zM14 10h3v6h-3z",
  distributeHorizontally: "M4 5v14M20 5v14M10 8h4v8h-4z",
  distributeVertically: "M5 4h14M5 20h14M8 10h8v4H8z",
};

export function IconoAlinear({ accion = "alignLeft" }: { accion?: AccionAlinear }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="pizarra-alinear__icono"
    >
      <path d={DIBUJOS[accion]} />
    </svg>
  );
}

export function VentanitaAlinear({
  puede,
  alPulsar,
}: {
  puede: PuedeAlinear;
  alPulsar: (accion: AccionAlinear) => void;
}) {
  const fila = (lista: typeof ALINEAR, activa: boolean, motivo: string) => (
    <div className="pizarra-alinear__fila">
      {lista.map(([accion, nombre]) => (
        <button
          key={accion}
          type="button"
          className="pizarra-estuche__grosor"
          aria-label={nombre}
          data-nombre={activa ? nombre : `${nombre}: ${motivo}`}
          aria-disabled={activa ? undefined : true}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            if (activa) alPulsar(accion);
          }}
        >
          <IconoAlinear accion={accion} />
        </button>
      ))}
    </div>
  );
  return (
    <>
      <div className="pizarra-estuche__titulo">Alinear</div>
      {fila(ALINEAR, puede.alinear, "elige 2 o más")}
      <div className="pizarra-estuche__titulo">Repartir (mismo hueco)</div>
      {fila(REPARTIR, puede.repartir, "elige 3 o más")}
    </>
  );
}
