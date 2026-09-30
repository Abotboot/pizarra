"use client";

import type { EstadoGuardado } from "./paginas/guardado";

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
  // AU-57 (auditoría 3): la copia del navegador no cabe: no se puede decir «a salvo»
  "sin-copia": {
    texto: "Sin conexión: no cierres",
    ayuda:
      "No se pudo guardar ni en este navegador (no le queda sitio). No cierres la pestaña hasta que vuelva la conexión: se reintenta solo",
  },
  // AU-12 (auditoría 3): el servidor dijo que no (no es la red)
  error: {
    texto: "No se pudo guardar",
    ayuda: "El servidor no aceptó el último cambio de una página: se vuelve a intentar solo. Lo demás se sigue guardando",
  },
  conflicto: {
    texto: "Cambiada en otra pestaña",
    // AU-41 (opción B de Alejandro): al recargar se pregunta con cuál quedarse
    ayuda:
      "Una página de esta pizarra se guardó desde otra pestaña. Lo que hagas aquí no se guarda, pero no se pierde: al recargar te preguntará con cuál te quedas (la de la otra pestaña o la de aquí)",
  },
  borrada: {
    texto: "Página borrada",
    ayuda: "Esta página se borró en otra pestaña: lo que hagas aquí no se guarda. Abajo, «Recuperarla» para seguir con ella",
  },
  papelera: {
    texto: "En la papelera",
    ayuda:
      "Esta pizarra está en la papelera. Restáurala desde «Mis pizarras»: lo que hagas aquí mientras tanto se guardará solo al restaurarla",
  },
};

export function IndicadorGuardado({ estado }: { estado: EstadoGuardado }) {
  const { texto, ayuda } = TEXTOS[estado];
  return (
    <div className="pizarra-guardado" data-estado={estado} role="status" aria-live="polite" title={ayuda}>
      <span className="pizarra-guardado__punto" aria-hidden="true" />
      {/* en el móvil, solo el punto; el texto, si algo va mal (Plan 12) */}
      <span className="pizarra-guardado__texto">{texto}</span>
    </div>
  );
}
