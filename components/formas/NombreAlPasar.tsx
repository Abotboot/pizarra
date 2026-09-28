"use client";

import { useState, type PointerEvent } from "react";

/**
 * El nombre de lo que hay debajo del ratón («Rojo claro», «Discontinuo»…), en
 * la misma etiqueta negra que la barra. Se pone en una caja con `position`
 * (una ventanita, el estuche) y enseña el `data-nombre` del elemento que se
 * pisa, justo encima de él.
 */
export function useNombreAlPasar() {
  const [nombre, setNombre] = useState<{ texto: string; left: number; top: number } | null>(null);
  const alPasar = (e: PointerEvent<HTMLElement>) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>("[data-nombre]");
    // con el dedo, no: se quedaría puesto al levantarlo (Plan 12, el móvil)
    if (!el || !e.currentTarget.contains(el) || e.pointerType !== "mouse") {
      setNombre(null);
      return;
    }
    const c = e.currentTarget.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    const texto = el.dataset.nombre ?? "";
    const left = Math.round(r.left - c.left + r.width / 2);
    const top = Math.round(r.top - c.top);
    setNombre((antes) =>
      antes && antes.texto === texto && antes.left === left && antes.top === top ? antes : { texto, left, top },
    );
  };
  return {
    /** Para la caja: `<div {...props}>` */
    props: { onPointerOver: alPasar, onPointerLeave: () => setNombre(null) },
    /** La etiqueta: va DENTRO de la caja. */
    etiqueta: nombre ? (
      <span className="pizarra-nombre-flotante" style={{ left: nombre.left, top: nombre.top }} aria-hidden="true">
        {nombre.texto}
      </span>
    ) : null,
  };
}
