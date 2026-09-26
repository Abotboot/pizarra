"use client";

import type { EstadoGuardado } from "./useGuardado";

/**
 * El aviso de arriba a la derecha: si lo que ves ya está guardado.
 * Nunca en silencio (lección de sfmap): si algo falla, se dice aquí.
 *
 * `data-estado` es para MEDIR en las pruebas sin depender del texto.
 */

const TEXTOS: Record<EstadoGuardado, { texto: string; ayuda: string }> = {
  guardado: { texto: "Guardado", ayuda: "Todos los cambios están guardados" },
  pendiente: { texto: "Guardando…", ayuda: "Hay cambios que se van a guardar en un momento" },
  guardando: { texto: "Guardando…", ayuda: "Guardando los cambios" },
  "sin-conexion": {
    texto: "Sin conexión",
    ayuda: "No se pudo guardar. Tus cambios están a salvo en este navegador y se reintenta solo",
  },
  conflicto: {
    texto: "Cambiada en otra pestaña",
    ayuda: "Esta pizarra se guardó desde otra pestaña. Recarga para ver la última versión; aquí ya no se guarda nada",
  },
  papelera: {
    texto: "En la papelera",
    ayuda: "Esta pizarra está en la papelera: aquí ya no se guarda nada. Restáurala desde «Mis pizarras» para seguir",
  },
};

export function IndicadorGuardado({ estado }: { estado: EstadoGuardado }) {
  const { texto, ayuda } = TEXTOS[estado];
  return (
    <div className="pizarra-guardado" data-estado={estado} role="status" aria-live="polite" title={ayuda}>
      <span className="pizarra-guardado__punto" aria-hidden="true" />
      {texto}
    </div>
  );
}
