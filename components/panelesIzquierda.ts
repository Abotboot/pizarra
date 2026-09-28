"use client";

import { useLayoutEffect, useState, type CSSProperties, type RefObject } from "react";
import { useBordeApuntes } from "./apuntes/abierto";

/**
 * Dónde van los paneles de las herramientas (el estuche, la cuadrícula de
 * formas, las flechas, adjuntar, notas, redes y el láser), en UN sitio para
 * los siete (Plan 12, 2026-09-28):
 *
 * - Con la barra en VERTICAL (ordenador, portátil, tablet): a la derecha de la
 *   barra y, con el panel de «Apuntes» abierto (Plan 10), a la derecha de él,
 *   a la altura del botón que lo abre, y subido lo que haga falta para no
 *   pasar de 16 px del final de la pizarra.
 * - Con la barra en HORIZONTAL (móvil): una HOJA a todo el ancho, 8 px encima
 *   de la barra, con su alto máximo (el hueco hasta la fila de arriba, sin
 *   pasar del 60 % de la pizarra) y desplazamiento por dentro. El CSS de cada
 *   panel lo ensancha con `[data-hoja]`.
 *
 * Se recoloca al cambiar la pizarra, el panel o la barra (su tamaño, su
 * orientación y al DESLIZARLA: los botones se mueven sin cambiar de tamaño).
 */

const HUECO = 8;
/** Lo que queda libre al final de la pizarra (lo mismo que la barra). */
const MARGEN_ABAJO = 16;

/** Dónde empiezan (a la derecha de la barra o de los Apuntes), en px de la ventana. */
export const bordePaneles = (contenedor: HTMLElement, barra: DOMRect) => {
  const apuntes = contenedor.querySelector<HTMLElement>(".pizarra-apuntes");
  const r = apuntes && !apuntes.hidden ? apuntes.getBoundingClientRect() : null;
  return Math.max(barra.right, r && r.width > 0 ? r.right : 0);
};

/** Hasta dónde pueden bajar, en px de la ventana: 16 px antes del final de la pizarra. */
export const limiteAbajo = (contenedor: HTMLElement) =>
  contenedor.getBoundingClientRect().bottom - MARGEN_ABAJO;

/**
 * Dónde acaba la fila de arriba (el menú ☰; en el móvil, toda su fila), en px
 * de la ventana, con el hueco ya sumado.
 */
export const limiteArriba = (contenedor: HTMLElement) => {
  const c = contenedor.getBoundingClientRect();
  let abajo = c.top;
  for (const el of contenedor.querySelectorAll<HTMLElement>(
    '[data-testid="main-menu-trigger"], .excalidraw--mobile .App-bottom-bar .App-toolbar',
  )) {
    const r = el.getBoundingClientRect();
    if (r.height > 0) abajo = Math.max(abajo, r.bottom);
  }
  return abajo + HUECO;
};

/** ¿La barra va en horizontal (el móvil)? */
export const barraHorizontal = (barra: HTMLElement) => barra.dataset.orientacion === "horizontal";

type Sitio =
  | { hoja: false; left: number; top: number }
  | { hoja: true; bottom: number; maxAlto: number };

const iguales = (a: Sitio | null, b: Sitio) =>
  !!a &&
  (a.hoja && b.hoja
    ? a.bottom === b.bottom && a.maxAlto === b.maxAlto
    : !a.hoja && !b.hoja && a.left === b.left && a.top === b.top);

/**
 * El sitio de un panel: `estilo` para su `style` (escondido hasta colocarlo)
 * y `hoja` para su `data-hoja`.
 */
export function useSitioPanel(
  contenedor: HTMLElement,
  barra: HTMLElement,
  nombreBoton: string,
  caja: RefObject<HTMLElement | null>,
): { estilo: CSSProperties; hoja: boolean } {
  const [sitio, setSitio] = useState<Sitio | null>(null);
  // con los «Apuntes» abiertos, a su derecha (Plan 10)
  const apuntes = useBordeApuntes();

  useLayoutEffect(() => {
    const colocar = () => {
      const el = caja.current;
      if (!el) return;
      const c = contenedor.getBoundingClientRect();
      const b = barra.getBoundingClientRect();
      let nuevo: Sitio;
      if (barraHorizontal(barra)) {
        const arriba = limiteArriba(contenedor);
        nuevo = {
          hoja: true,
          bottom: Math.round(c.bottom - b.top + HUECO),
          maxAlto: Math.max(120, Math.round(Math.min(c.height * 0.6, b.top - HUECO - arriba))),
        };
      } else {
        const boton = barra.querySelector<HTMLElement>(`[aria-label="${nombreBoton}"]`);
        if (!boton) return;
        const f = boton.getBoundingClientRect();
        const limite = limiteAbajo(contenedor) - c.top;
        nuevo = {
          hoja: false,
          top: Math.round(Math.max(HUECO, Math.min(f.top - c.top, limite - el.offsetHeight))),
          left: Math.round(bordePaneles(contenedor, b) - c.left + HUECO),
        };
      }
      setSitio((antes) => (iguales(antes, nuevo) ? antes : nuevo));
    };
    colocar();
    const tamano = new ResizeObserver(colocar);
    tamano.observe(contenedor);
    tamano.observe(barra);
    if (caja.current) tamano.observe(caja.current);
    const orientacion = new MutationObserver(colocar);
    orientacion.observe(barra, { attributes: true, attributeFilter: ["data-orientacion"] });
    // lo que se desliza es su fila de botones
    const fila = barra.querySelector<HTMLElement>(".pizarra-barra__fila") ?? barra;
    fila.addEventListener("scroll", colocar, { passive: true });
    return () => {
      tamano.disconnect();
      orientacion.disconnect();
      fila.removeEventListener("scroll", colocar);
    };
  }, [barra, contenedor, apuntes, nombreBoton, caja]);

  if (!sitio) return { estilo: { visibility: "hidden" }, hoja: false };
  if (sitio.hoja) {
    return {
      estilo: { left: HUECO, right: HUECO, top: "auto", bottom: sitio.bottom, maxHeight: sitio.maxAlto },
      hoja: true,
    };
  }
  return { estilo: { left: sitio.left, top: sitio.top }, hoja: false };
}
