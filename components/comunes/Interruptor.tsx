"use client";

import type { ReactNode } from "react";

/*
 * EL interruptor de la Pizarra (2026-09-29, auditoría de coherencia, decisión 1
 * A de Alejandro): la palanca del estuche de Dibujo, en todas partes. Tres
 * formas de ponerlo, con la misma palanca:
 * - `Interruptor`: la tarjeta del estuche (nombre, palanca y ayuda);
 * - `InterruptorFila`: una fila con su nombre y la palanca (en una ventanita);
 * - `Palanca`: la palanca sola, pequeña si hace falta (dentro de un botón de
 *   la barra, como «Modo datos»).
 */

/**
 * Un interruptor del estuche: nombre, palanca y una línea de ayuda (maqueta B).
 * Lo que va DENTRO (`children`, p. ej. las opciones de «Pasar a texto») queda en
 * la misma tarjeta pero fuera de la parte que se pulsa: tocarlo no lo apaga.
 */
export function Interruptor({
  nombre,
  ayuda,
  encendido,
  alCambiar,
  children,
}: {
  nombre: string;
  ayuda: string;
  encendido: boolean;
  alCambiar: () => void;
  children?: ReactNode;
}) {
  return (
    <div className="pizarra-estuche__interruptor">
      <div
        className="pizarra-estuche__interruptor-cabeza"
        role="switch"
        aria-checked={encendido}
        tabIndex={0}
        onMouseDown={(e) => e.preventDefault()}
        onClick={alCambiar}
        onKeyDown={(e) => {
          if (e.key === " " || e.key === "Enter") {
            e.preventDefault();
            alCambiar();
          }
        }}
      >
        <div className="pizarra-estuche__interruptor-fila">
          {nombre}
          <span className="pizarra-estuche__palanca" aria-hidden="true" />
        </div>
        <div className="pizarra-estuche__ayuda">{ayuda}</div>
      </div>
      {children}
    </div>
  );
}

/** La palanca sola (la del estuche). `pequena`: la de dentro de un botón de la barra. */
export function Palanca({ encendido, pequena = false }: { encendido: boolean; pequena?: boolean }) {
  return (
    <span
      className={`pizarra-estuche__palanca${pequena ? " pizarra-estuche__palanca--pequena" : ""}`}
      data-encendido={encendido ? true : undefined}
      aria-hidden="true"
    />
  );
}

/** Una fila con su nombre y la palanca, que se pulsa entera (en una ventanita). */
export function InterruptorFila({
  nombre,
  encendido,
  alCambiar,
}: {
  nombre: string;
  encendido: boolean;
  alCambiar: () => void;
}) {
  return (
    <div
      className="pizarra-interruptor-fila"
      role="switch"
      aria-checked={encendido}
      tabIndex={0}
      onMouseDown={(e) => e.preventDefault()}
      onClick={alCambiar}
      onKeyDown={(e) => {
        if (e.key === " " || e.key === "Enter") {
          e.preventDefault();
          alCambiar();
        }
      }}
    >
      {nombre}
      <Palanca encendido={encendido} />
    </div>
  );
}
