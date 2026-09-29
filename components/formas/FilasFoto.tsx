"use client";

import { useRef } from "react";

/**
 * «Hueco para foto» (Plan 13, maqueta aprobada 3 B): dentro de la ventanita
 * «Relleno» de la barra de encima, justo debajo de «Otro color…» y con su mismo
 * aspecto. Según cómo esté la forma:
 *
 * - SIN foto: «Una foto: «Suelta aquí tu foto»» la convierte en un hueco gris
 *   que dice eso (solo en pantalla).
 * - HUECO vacío: «Elegir foto…» (la ventana de elegir archivo; también se puede
 *   soltar una imagen encima de la forma).
 * - CON foto: «Cambiar foto…» y «Quitar foto» (vuelve a ser un hueco vacío).
 *
 * Elegir un color de relleno quita la foto (vendor `pizarraRelleno`).
 */

export type EstadoFoto = "no" | "hueco" | "foto";

/** El dibujo de una foto (el del letrero del hueco, vendor pizarraFoto.ts). */
export function IconoFoto() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="pizarra-foto__icono"
    >
      <path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v11a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 17.5zM4.5 16.5l4.5-4.5 4 4 2.5-2.5 4 4" />
      <circle cx="15.5" cy="8.5" r="1.5" />
    </svg>
  );
}

export function FilasFoto({
  estado,
  alHueco,
  alElegir,
  alQuitar,
}: {
  estado: EstadoFoto;
  alHueco: () => void;
  alElegir: (archivo: File) => void;
  alQuitar: () => void;
}) {
  const selector = useRef<HTMLInputElement>(null);
  const elegir = () => {
    if (!selector.current) return;
    selector.current.value = "";
    selector.current.click();
  };
  // (escritos uno a uno: pasar `elegir`, que mira el selector, a un ayudante
  // que se llama al pintar, lo marca el lint de React)
  const clase = "pizarra-colores__otro pizarra-foto__fila";
  const sinFoco = (e: { preventDefault: () => void }) => e.preventDefault();
  return (
    <>
      {estado === "no" && (
        <button type="button" className={clase} onMouseDown={sinFoco} onClick={alHueco}>
          <IconoFoto />
          Una foto: «Suelta aquí tu foto»
        </button>
      )}
      {estado === "hueco" && (
        <button type="button" className={clase} onMouseDown={sinFoco} onClick={elegir}>
          <IconoFoto />
          Elegir foto…
        </button>
      )}
      {estado === "foto" && (
        <>
          <button type="button" className={clase} onMouseDown={sinFoco} onClick={elegir}>
            <IconoFoto />
            Cambiar foto…
          </button>
          <button type="button" className={clase} onMouseDown={sinFoco} onClick={alQuitar}>
            <IconoFoto />
            Quitar foto
          </button>
        </>
      )}
      <input
        ref={selector}
        type="file"
        accept="image/png, image/jpeg, image/gif, image/webp, image/svg+xml"
        className="pizarra-estuche__selector"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => {
          const archivo = e.currentTarget.files?.[0];
          if (archivo) alElegir(archivo);
        }}
      />
    </>
  );
}
