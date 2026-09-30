"use client";

import { useEffect, useRef, useState } from "react";

/**
 * «¿Con cuál te quedas?» (2026-09-29, auditoría 3, AU-41: la opción B de
 * Alejandro). Sale al abrir la pizarra cuando lo que hiciste en ESTA pestaña
 * (guardado en el navegador) va por detrás de lo que otra pestaña guardó
 * después. Antes, lo de aquí se tiraba sin avisar (el dibujo) o pisaba lo de
 * la otra (los apuntes).
 *
 * La MISMA para una página del dibujo (`FranjaPaginas`) y para los Apuntes
 * (`apuntes/Apuntes.tsx`): cambian solo las palabras.
 * - «La de la otra pestaña»: lo de aquí se tira.
 * - «La mía»: lo de aquí se pone y se sube ENCIMA (lo de la otra se pierde).
 *
 * Tapa la pizarra hasta que se elige: si se siguiera trabajando mientras, «la
 * mía» lo pisaría.
 */
export function PreguntaCopia({
  titulo,
  texto,
  otra,
  mia,
  hora,
  clave,
  alElegir,
}: {
  titulo: string;
  texto: (hace: string) => string;
  otra: string;
  mia: string;
  /** cuándo se hizo lo de aquí */
  hora: number;
  /** cambia con cada pregunta (el foco vuelve al botón principal) */
  clave: string;
  alElegir: (mia: boolean) => void;
}) {
  const boton = useRef<HTMLButtonElement>(null);
  // la hora de ahora, al salir la pregunta (cada pregunta, con su `key`)
  const [ahora] = useState(() => Date.now());
  useEffect(() => {
    boton.current?.focus({ preventScroll: true });
  }, [clave]);

  const hace = (() => {
    const minutos = Math.round((ahora - hora) / 60_000);
    if (minutos < 1) return "hace un momento";
    if (minutos < 60) return `hace ${minutos} min`;
    const horas = Math.round(minutos / 60);
    if (horas < 24) return `hace ${horas} h`;
    const dias = Math.round(horas / 24);
    return `hace ${dias} ${dias === 1 ? "día" : "días"}`;
  })();

  return (
    <div className="pizarra-pregunta-copia" role="dialog" aria-modal="true" aria-labelledby={`pizarra-pregunta-${clave}`}>
      <div className="pizarra-pregunta-copia__caja">
        <p id={`pizarra-pregunta-${clave}`} className="pizarra-pregunta-copia__titulo">
          {titulo}
        </p>
        <p className="pizarra-pregunta-copia__texto">{texto(hace)}</p>
        <div className="pizarra-pregunta-copia__botones">
          <button type="button" className="pizarra-pregunta-copia__boton" onClick={() => alElegir(false)}>
            {otra}
          </button>
          <button
            ref={boton}
            type="button"
            className="pizarra-pregunta-copia__boton pizarra-pregunta-copia__boton--principal"
            onClick={() => alElegir(true)}
          >
            {mia}
          </button>
        </div>
      </div>
    </div>
  );
}
