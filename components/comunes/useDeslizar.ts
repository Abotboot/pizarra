"use client";

import { useEffect, useRef } from "react";

/** Por qué lado de una fila que se desliza hay más botones (el difuminado). */
export type LadoMas = "inicio" | "fin" | "ambos" | null;

/**
 * Una fila de botones que SE DESLIZA (Plan 21: la barra de herramientas y, en el
 * móvil, la barra de encima de las piezas): avisa de por qué lado hay más
 * (`alMas`, para el difuminado `data-mas`), en horizontal la rueda vertical del
 * ratón la desliza de lado, y `alDeslizar` se llama al deslizarla (quitar el
 * nombre que se enseña al pasar el ratón).
 */
export function useDeslizar(
  fila: HTMLElement | null,
  horizontal: boolean,
  alMas: (mas: LadoMas) => void,
  alDeslizar?: () => void,
) {
  // los avisos, siempre los últimos (sin volver a enganchar los eventos)
  const avisos = useRef({ alMas, alDeslizar });
  useEffect(() => {
    avisos.current = { alMas, alDeslizar };
  });

  useEffect(() => {
    if (!fila) return;
    const bordes = () => {
      const antes = horizontal ? fila.scrollLeft : fila.scrollTop;
      const visto = horizontal ? fila.clientWidth : fila.clientHeight;
      const total = horizontal ? fila.scrollWidth : fila.scrollHeight;
      const inicio = antes > 1;
      const fin = antes + visto < total - 1;
      avisos.current.alMas(inicio && fin ? "ambos" : inicio ? "inicio" : fin ? "fin" : null);
    };
    const deslizar = () => {
      bordes();
      avisos.current.alDeslizar?.();
    };
    const rueda = (e: WheelEvent) => {
      if (!horizontal || e.ctrlKey || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      e.preventDefault();
      fila.scrollLeft += e.deltaY;
    };
    // ya (el observador de tamaño avisa también al empezar, pero en el siguiente
    // pintado: en una pestaña oculta, tarde)
    bordes();
    fila.addEventListener("scroll", deslizar, { passive: true });
    fila.addEventListener("wheel", rueda, { passive: false });
    const tamano = new ResizeObserver(bordes);
    tamano.observe(fila);
    // lo de dentro cambia (otra variante de la barra) sin que la fila cambie de tamaño
    const hijos = new MutationObserver(bordes);
    hijos.observe(fila, { childList: true });
    return () => {
      fila.removeEventListener("scroll", deslizar);
      fila.removeEventListener("wheel", rueda);
      tamano.disconnect();
      hijos.disconnect();
    };
  }, [fila, horizontal]);
}
