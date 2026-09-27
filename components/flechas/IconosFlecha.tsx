import type { IdFlecha, Punta } from "./catalogo";

/**
 * Los dibujos del panel de «Flecha» y de su barra de encima: cada tipo y cada
 * punta dibujados como salen (como los de la cuadrícula de Formas), con el
 * color del texto (en oscuro se ven claros).
 */

const TRAZO = { fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round" } as const;

/** Línea, recta, curva o en codo. */
export function IconoTipoFlecha({ id }: { id: IdFlecha }) {
  return (
    <svg className="pizarra-flechas__dibujo" viewBox="0 0 28 16" width="28" height="16" aria-hidden="true">
      {id === "linea" && <path d="M3 13 L25 3" {...TRAZO} />}
      {id === "recta" && <path d="M3 13 L24 4 M17.5 3.5 L24 4 L21.5 10" {...TRAZO} />}
      {id === "curva" && <path d="M3 13 Q13 -2 24 7 M18.5 4.5 L24 7 L19 10.5" {...TRAZO} />}
      {id === "codo" && <path d="M3 13 H14 V4 H24 M20.5 1 L24 4 L20.5 7" {...TRAZO} />}
    </svg>
  );
}

/** Una punta, al final (a la derecha) o al principio (a la izquierda). */
export function IconoPunta({ valor, lado }: { valor: Punta; lado: "inicio" | "fin" }) {
  return (
    <svg className="pizarra-flechas__dibujo" viewBox="0 0 32 16" width="32" height="16" aria-hidden="true">
      <g transform={lado === "inicio" ? "translate(32 0) scale(-1 1)" : undefined}>
        {valor === null && <path d="M4 8 H28" {...TRAZO} />}
        {valor === "arrow" && <path d="M4 8 H27 M21 3 L27 8 L21 13" {...TRAZO} />}
        {valor === "triangle" && (
          <>
            <path d="M4 8 H22" {...TRAZO} />
            <path d="M21 3 L28 8 L21 13 Z" fill="currentColor" stroke="currentColor" strokeWidth={1} strokeLinejoin="round" />
          </>
        )}
        {(valor === "circle" || valor === "dot") && (
          <>
            <path d="M4 8 H22" {...TRAZO} />
            <circle cx="25" cy="8" r="3.2" fill="currentColor" />
          </>
        )}
        {valor === "bar" && <path d="M4 8 H28 M28 3 V13" {...TRAZO} />}
        {/* las demás de Excalidraw (huecas, rombos, pata de gallo): un círculo hueco */}
        {valor !== null && !["arrow", "triangle", "circle", "dot", "bar"].includes(valor) && (
          <>
            <path d="M4 8 H22" {...TRAZO} />
            <circle cx="25" cy="8" r="3" {...TRAZO} />
          </>
        )}
      </g>
    </svg>
  );
}
