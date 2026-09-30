"use client";

import { useEffect, useState } from "react";

/**
 * El contenedor de Excalidraw y si está en MÓVIL (Plan 21: lo usan la barra de
 * herramientas y las barras de encima de las piezas). Excalidraw cambia su clase
 * `excalidraw--mobile` al cambiar el tamaño, en un render suyo posterior: se mira
 * la CLASE, no el tamaño (su regla: menos de 730 de ancho, o menos de 500 de alto
 * y menos de 1000 de ancho).
 */
export function useMovil(activo = true): { contenedor: HTMLElement | null; movil: boolean } {
  const [contenedor, setContenedor] = useState<HTMLElement | null>(null);
  const [movil, setMovil] = useState(false);

  useEffect(() => {
    if (!activo) return;
    let temporizador = 0;
    let intentos = 0;
    let clase: MutationObserver | null = null;
    const buscar = () => {
      const c = document.querySelector<HTMLElement>(".excalidraw");
      if (!c) {
        if (++intentos < 60) temporizador = window.setTimeout(buscar, 50);
        return;
      }
      const leer = () => setMovil(c.classList.contains("excalidraw--mobile"));
      leer();
      setContenedor(c);
      clase = new MutationObserver(leer);
      clase.observe(c, { attributes: true, attributeFilter: ["class"] });
    };
    buscar();
    return () => {
      window.clearTimeout(temporizador);
      clase?.disconnect();
    };
  }, [activo]);

  return { contenedor, movil };
}
