"use client";

import { useEffect, useLayoutEffect, useRef, type RefObject } from "react";

/**
 * LO QUE SE ABRE, SIEMPRE A LA VISTA (2026-09-29, auditoría 3, AU-1, AU-10 y
 * AU-11). Antes, las ventanitas, listas, menús y letreros de las barras se
 * abrían siempre hacia abajo y hacia la derecha: con lo elegido cerca de un
 * borde se cortaban (el «⋯» con «Eliminar» fuera de la pantalla, «Datos» 257 px
 * por debajo, la lista de color de los Apuntes recortada por su panel).
 *
 * UNA pieza para todo lo que se abre, en cualquier barra o panel:
 * - si no cabe debajo de lo que la sostiene, se abre ENCIMA (y al revés, un
 *   letrero que no cabe encima va debajo);
 * - si no cabe ni encima ni debajo, en el lado con más sitio y con su barra de
 *   desplazar (alto máximo);
 * - de lado, se corre lo justo para no salirse.
 *
 * «No salirse» es de la ventana Y de cada caja de alrededor que recorte lo de
 * dentro (la pizarra, el panel de los Apuntes, un panel con desplazamiento), con
 * 8 px de margen. Se mueve con `translate` (se suma al `transform` que ya tenga,
 * como el `translateX(-50%)` de los letreros): su CSS de siempre no cambia.
 */

const MARGEN = 8;

/** Lo que se abre en las barras y los paneles. Algo nuevo que se abra: su clase, aquí. */
export const SELECTOR_ABIERTOS = [
  ".pizarra-barra-forma__ventanita",
  ".pizarra-barra-forma__menu",
  ".pizarra-barra-forma__nombre",
  ".pizarra-tamano__lista",
  ".pizarra-capa-tabla__menu",
  ".pizarra-apuntes__lista",
  ".pizarra-nombre-flotante",
  ".pizarra-colores__etiqueta",
].join(",");

type Limites = { left: number; top: number; right: number; bottom: number };

/** La ventana, recortada por cada caja de alrededor que no deja ver lo que se sale. */
function limitesDe(el: HTMLElement): Limites {
  const l: Limites = { left: 0, top: 0, right: window.innerWidth, bottom: window.innerHeight };
  for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
    const s = getComputedStyle(p);
    const recortaX = s.overflowX !== "visible";
    const recortaY = s.overflowY !== "visible";
    if (recortaX || recortaY) {
      const c = p.getBoundingClientRect();
      if (recortaX) {
        l.left = Math.max(l.left, c.left);
        l.right = Math.min(l.right, c.right);
      }
      if (recortaY) {
        l.top = Math.max(l.top, c.top);
        l.bottom = Math.min(l.bottom, c.bottom);
      }
    }
    // Plan 26: lo que cuelga de algo `position: fixed` (la hoja del móvil) no lo
    // recorta nada de más arriba (la barra que se desliza): ahí se acaba el recorte
    if (s.position === "fixed") break;
  }
  return l;
}

/** Coloca UNA cosa abierta para que se vea entera (o con su barra de desplazar). */
export function encajar(el: HTMLElement) {
  // se mide desde su sitio de siempre
  el.style.translate = "";
  if (el.dataset.pizarraAlto) {
    el.style.maxHeight = "";
    el.style.overflowY = "";
    delete el.dataset.pizarraAlto;
  }
  // Plan 21: en el MÓVIL, lo que se abre en la barra de una pieza es una HOJA
  // abajo a todo el ancho (su sitio lo pone el CSS); solo el nombre al pasar el
  // ratón se sigue colocando (y, Plan 26, la etiqueta de un color: cuelga de su muestra)
  if (el.closest("[data-movil]") && !el.matches(".pizarra-barra-forma__nombre, .pizarra-colores__etiqueta")) return;
  const caja = el.getBoundingClientRect();
  if (!caja.width && !caja.height) return;
  const l = limitesDe(el);
  const arriba = l.top + MARGEN;
  const abajo = l.bottom - MARGEN;

  // de lado: lo justo para no salirse (primero por la derecha, que es hacia donde se abre)
  let dx = 0;
  if (caja.right > l.right - MARGEN) dx = l.right - MARGEN - caja.right;
  if (caja.left + dx < l.left + MARGEN) dx = l.left + MARGEN - caja.left;

  // de alto: lo que la sostiene es su `offsetParent` (la barra, el botón de la lista)
  let dy = 0;
  let altoMax: number | null = null;
  const ancla = (el.offsetParent as HTMLElement | null)?.getBoundingClientRect();
  const cuelga = ancla && caja.top >= ancla.bottom - 1; // debajo de lo que la sostiene
  const encima = ancla && caja.bottom <= ancla.top + 1; // encima (un letrero)
  if (ancla && cuelga && caja.bottom > abajo) {
    const hueco = caja.top - ancla.bottom;
    const sitioArriba = ancla.top - hueco - arriba;
    const sitioAbajo = abajo - caja.top;
    if (caja.height <= sitioArriba) dy = ancla.top - hueco - caja.height - caja.top;
    else if (sitioArriba > sitioAbajo) {
      altoMax = sitioArriba;
      dy = ancla.top - hueco - sitioArriba - caja.top;
    } else altoMax = sitioAbajo;
  } else if (ancla && encima && caja.top < arriba) {
    const hueco = ancla.top - caja.bottom;
    if (ancla.bottom + hueco + caja.height <= abajo) dy = ancla.bottom + hueco - caja.top;
  } else if (caja.bottom > abajo || caja.top < arriba) {
    // puesta en un punto (el menú de una fila de la tabla): dentro, sin más
    if (caja.bottom > abajo) dy = abajo - caja.bottom;
    if (caja.top + dy < arriba) {
      dy = arriba - caja.top;
      altoMax = abajo - arriba;
    }
  }

  if (altoMax !== null && altoMax < caja.height) {
    el.style.maxHeight = `${Math.max(80, Math.floor(altoMax))}px`;
    el.style.overflowY = "auto";
    el.dataset.pizarraAlto = "1";
  }
  if (dx || dy) el.style.translate = `${Math.round(dx)}px ${Math.round(dy)}px`;
}

/** Coloca todo lo que haya abierto dentro de `raiz`. */
export function encajarAbiertos(raiz: HTMLElement | null) {
  raiz?.querySelectorAll<HTMLElement>(SELECTOR_ABIERTOS).forEach(encajar);
}

/**
 * En una barra o un panel: todo lo que se abra dentro, colocado al abrirse (la
 * barra vuelve a pintarse), cada vez que la barra se mueve (sigue a lo elegido
 * al mover el tablero o hacer zoom), al cambiar de tamaño (una fila más en
 * «Datos») y al cambiar el tamaño de la ventana. Las listas con su propio
 * estado (Letra, Tamaño) usan `useEncajar`.
 */
export function useEncajarAbiertos(raiz: RefObject<HTMLElement | null>) {
  const tamano = useRef<ResizeObserver | null>(null);
  const vistos = useRef(new WeakSet<Element>());

  useLayoutEffect(() => {
    const r = raiz.current;
    if (!r) return;
    tamano.current ??= new ResizeObserver((cambios) => {
      for (const c of cambios) if (c.target.isConnected) encajar(c.target as HTMLElement);
    });
    r.querySelectorAll<HTMLElement>(SELECTOR_ABIERTOS).forEach((el) => {
      encajar(el);
      if (!vistos.current.has(el)) {
        vistos.current.add(el);
        tamano.current!.observe(el);
      }
    });
  });

  useEffect(() => {
    const alCambiar = () => encajarAbiertos(raiz.current);
    window.addEventListener("resize", alCambiar);
    return () => {
      window.removeEventListener("resize", alCambiar);
      tamano.current?.disconnect();
      tamano.current = null;
      vistos.current = new WeakSet();
    };
  }, [raiz]);
}

/** Una sola cosa que se abre (una lista): colocada mientras está abierta. */
export function useEncajar(ref: RefObject<HTMLElement | null>, abierta: boolean) {
  useLayoutEffect(() => {
    if (!abierta || !ref.current) return;
    const el = ref.current;
    encajar(el);
    const tamano = new ResizeObserver(() => el.isConnected && encajar(el));
    tamano.observe(el);
    return () => tamano.disconnect();
  }, [abierta, ref]);
}
