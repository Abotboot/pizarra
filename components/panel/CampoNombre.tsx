"use client";

import { useRef } from "react";

/**
 * Campo para poner o cambiar un nombre (pizarra o carpeta). Enter o salir del
 * campo lo confirman; Escape lo descarta.
 *
 * ⚠️ Todo termina en UN solo sitio, `onBlur`. Si Enter guardara por su cuenta
 * y luego cerrara el campo, Chrome puede lanzar además un «blur» al quitarlo de
 * la página: se guardaría dos veces (dos carpetas iguales). Y si Escape solo
 * cerrara, ese mismo «blur» guardaría lo que se quería descartar.
 */
export function CampoNombre({
  inicial = "",
  etiqueta,
  placeholder,
  className,
  alTerminar,
}: {
  inicial?: string;
  etiqueta: string;
  placeholder?: string;
  className?: string;
  /** El nombre limpio, o `null` si se descartó o quedó vacío. */
  alTerminar: (nombre: string | null) => void;
}) {
  const descartar = useRef(false);
  return (
    <input
      autoFocus
      className={className}
      defaultValue={inicial}
      placeholder={placeholder}
      aria-label={etiqueta}
      maxLength={120}
      onClick={(e) => e.preventDefault()}
      onFocus={(e) => e.currentTarget.select()}
      onBlur={(e) => alTerminar(descartar.current ? null : e.target.value.trim() || null)}
      onKeyDown={(e) => {
        if (e.key === "Enter") e.currentTarget.blur();
        if (e.key === "Escape") {
          descartar.current = true;
          e.currentTarget.blur();
        }
      }}
    />
  );
}
