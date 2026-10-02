"use client";

import { useEffect, useLayoutEffect, useRef } from "react";

/**
 * EL campo de texto de la Pizarra para escribir texto PLANO (Plan 23, 2026-10-02).
 *
 * Por qué una pieza nueva en `comunes/` (regla de coherencia, Plan 15): es la
 * PRIMERA casilla de varias líneas de la Pizarra. Los Apuntes escriben con TipTap
 * (texto con formato) y el resto de casillas son de una línea (`pizarra-casilla`).
 * El Contexto guarda texto plano (apartados y textos de fuentes) y necesitaba una
 * que CREZCA con lo escrito, hasta un alto máximo, y luego se desplace por dentro.
 *
 * - `corta`: una sola línea (un `<input>` con la clase `pizarra-casilla`, la de
 *   siempre). Sin `corta`: un `<textarea>` que crece.
 * - Escape (la regla de `escape.ts`): en una casilla CORTA deshace lo tecleado
 *   desde que se entró y sale de ella; en un campo LARGO sale SIN borrar nada (un
 *   Escape de más no tiene que tirar minutos de escritura). Sale = el foco pasa al
 *   panel (`[role=dialog]`), donde un segundo Escape lo cierra.
 *   Va con un escuchador NATIVO en el propio campo: los paneles de la Pizarra
 *   paran en su caja las teclas (`stopPropagation`, para que no lleguen a los
 *   atajos de Excalidraw) y así nunca llegarían a un `onKeyDown` de React.
 */

export function CampoTexto({
  valor,
  alCambiar,
  nombre,
  corta = false,
  maxLength,
  placeholder,
  deshabilitado,
  minFilas = 3,
  maxAlto = 240,
}: {
  valor: string;
  alCambiar: (valor: string) => void;
  /** para los lectores de pantalla */
  nombre: string;
  corta?: boolean;
  maxLength?: number;
  placeholder?: string;
  deshabilitado?: boolean;
  /** filas mínimas de un campo largo */
  minFilas?: number;
  /** alto máximo (px) de un campo largo: más, y se desplaza por dentro */
  maxAlto?: number;
}) {
  const campo = useRef<HTMLTextAreaElement & HTMLInputElement>(null);
  const alEntrar = useRef(valor);
  // lo último que pidió el padre, para el escuchador nativo (no se vuelve a crear)
  const cambiar = useRef(alCambiar);
  useEffect(() => {
    cambiar.current = alCambiar;
  });

  useEffect(() => {
    const el = campo.current;
    if (!el) return;
    const entrar = () => {
      alEntrar.current = el.value;
    };
    const tecla = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      e.stopPropagation();
      if (corta && el.value !== alEntrar.current) cambiar.current(alEntrar.current);
      const panel = el.closest<HTMLElement>("[role=dialog]");
      if (panel) panel.focus({ preventScroll: true });
      else el.blur();
    };
    el.addEventListener("focus", entrar);
    el.addEventListener("keydown", tecla);
    return () => {
      el.removeEventListener("focus", entrar);
      el.removeEventListener("keydown", tecla);
    };
  }, [corta]);

  // crecer con lo escrito, hasta `maxAlto`
  useLayoutEffect(() => {
    const el = campo.current;
    if (!el || corta) return;
    el.style.height = "auto";
    const alto = Math.min(el.scrollHeight, maxAlto);
    el.style.height = `${alto}px`;
    el.style.overflowY = el.scrollHeight > maxAlto ? "auto" : "hidden";
  }, [valor, corta, maxAlto]);

  if (corta) {
    return (
      <input
        ref={campo}
        type="text"
        className="pizarra-casilla pizarra-campo-texto pizarra-campo-texto--corta"
        value={valor}
        maxLength={maxLength}
        placeholder={placeholder}
        disabled={deshabilitado}
        aria-label={nombre}
        spellCheck={false}
        onChange={(e) => alCambiar(e.target.value)}
      />
    );
  }
  return (
    <textarea
      ref={campo}
      className="pizarra-campo-texto"
      value={valor}
      rows={minFilas}
      maxLength={maxLength}
      placeholder={placeholder}
      disabled={deshabilitado}
      aria-label={nombre}
      onChange={(e) => alCambiar(e.target.value)}
    />
  );
}
