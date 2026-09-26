"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Un botón que abre un menú flotante. Se cierra al pulsar fuera, con Escape o
 * al elegir algo (`cerrar`).
 */
export function Desplegable({
  etiqueta,
  icono,
  clase = "icono-boton",
  lado = "derecha",
  children,
}: {
  etiqueta: string;
  icono: React.ReactNode;
  clase?: string;
  lado?: "derecha" | "izquierda";
  children: (cerrar: () => void) => React.ReactNode;
}) {
  const [abierto, setAbierto] = useState(false);
  const caja = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!abierto) return;
    const alPulsar = (e: MouseEvent) => {
      if (!caja.current?.contains(e.target as Node)) setAbierto(false);
    };
    const alTeclear = (e: KeyboardEvent) => {
      if (e.key === "Escape") setAbierto(false);
    };
    window.addEventListener("mousedown", alPulsar);
    window.addEventListener("keydown", alTeclear);
    return () => {
      window.removeEventListener("mousedown", alPulsar);
      window.removeEventListener("keydown", alTeclear);
    };
  }, [abierto]);

  return (
    <span ref={caja} style={{ position: "relative", display: "inline-flex" }} data-abierto={abierto}>
      <button
        type="button"
        className={clase}
        aria-label={etiqueta}
        title={etiqueta}
        aria-haspopup="menu"
        aria-expanded={abierto}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setAbierto((a) => !a);
        }}
      >
        {icono}
      </button>
      {abierto && (
        <div
          className="menu-flotante"
          role="menu"
          style={{ top: "calc(100% + 4px)", [lado === "derecha" ? "right" : "left"]: 0 }}
          onClick={(e) => e.stopPropagation()}
        >
          {children(() => setAbierto(false))}
        </div>
      )}
    </span>
  );
}
