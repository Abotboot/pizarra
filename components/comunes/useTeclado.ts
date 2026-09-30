"use client";

import { useEffect } from "react";

/**
 * Plan 21: en el MÓVIL, dónde está el lienzo y lo que tapa el TECLADO, en
 * variables del contenedor de Excalidraw, para la barra de la pieza (abajo) y
 * sus hojas:
 * - `--pizarra-teclado`: lo que el teclado tapa del lienzo. Chrome del móvil, al
 *   sacarlo, solo encoge la vista (`visualViewport`): la página no cambia de alto
 *   y lo de abajo se quedaría debajo del teclado.
 * - `--pizarra-fijo-abajo`, `-izquierda`, `-derecha` y `--pizarra-fijo-alto`: el
 *   lienzo visto desde la ventana. Las hojas van con `position: fixed` (dentro
 *   de una barra que se desliza, con `absolute` se recortarían), y lo fijo se
 *   mide desde la VENTANA, no desde el lienzo (debajo va la franja de las páginas).
 */
export function useTeclado(movil: boolean, contenedor: HTMLElement | null) {
  useEffect(() => {
    if (!contenedor) return;
    const variables = ["--pizarra-teclado", "--pizarra-fijo-abajo", "--pizarra-fijo-izquierda", "--pizarra-fijo-derecha", "--pizarra-fijo-alto"];
    const quitar = () => variables.forEach((v) => contenedor.style.removeProperty(v));
    if (!movil) {
      quitar();
      return;
    }
    const vista = window.visualViewport;
    const medir = () => {
      const c = contenedor.getBoundingClientRect();
      const tapa = vista ? Math.max(0, c.bottom - (vista.offsetTop + vista.height)) : 0;
      const poner = (v: string, px: number) => contenedor.style.setProperty(v, `${Math.round(px)}px`);
      poner("--pizarra-teclado", tapa);
      poner("--pizarra-fijo-abajo", window.innerHeight - c.bottom);
      poner("--pizarra-fijo-izquierda", c.left);
      poner("--pizarra-fijo-derecha", window.innerWidth - c.right);
      poner("--pizarra-fijo-alto", c.height - tapa);
    };
    medir();
    vista?.addEventListener("resize", medir);
    vista?.addEventListener("scroll", medir);
    window.addEventListener("resize", medir);
    const tamano = new ResizeObserver(medir);
    tamano.observe(contenedor);
    return () => {
      vista?.removeEventListener("resize", medir);
      vista?.removeEventListener("scroll", medir);
      window.removeEventListener("resize", medir);
      tamano.disconnect();
      quitar();
    };
  }, [movil, contenedor]);
}
