"use client";

import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { BarraYCasilla } from "../formas/BarraForma";
import { useNombreAlPasar } from "../formas/NombreAlPasar";
import { useSitioPanel } from "../panelesIzquierda";
import { getAjustesBorrador, GOMA_TAMANO, setAjustesBorrador, suscribirAjustesBorrador } from "./ajustesBorrador";

/**
 * El panel de «Borrador» (Plan 17, 2026-09-30, maqueta A: una lista como la de
 * «Flecha»). Sale mientras el borrador es la herramienta puesta, junto a la
 * barra y a la altura de su botón (components/panelesIzquierda.ts; en el móvil,
 * una hoja):
 *
 * - «Entero» (elegido de fábrica): lo de siempre, lo que toca se borra entero.
 * - «A trozos»: una goma que solo se lleva el trozo de un dibujo a mano por donde
 *   pasa (vendor element/pizarraGoma.ts). Con ella, «Tamaño de la goma»: 4
 *   botones y la barra con su casilla, como el grosor del láser, y un círculo de
 *   ese tamaño que sigue al ratón (`AnilloGoma`).
 */

const MODOS = [
  { id: "entero", nombre: "Entero" },
  { id: "trozos", nombre: "A trozos" },
] as const;

const TAMANOS = [8, 16, 32, 64];
/** El punto de cada botón de tamaño, en px (como los del estuche). */
const PUNTOS = [4, 7, 10, 14];

const sinFoco = (e: { preventDefault: () => void }) => e.preventDefault();

/** «Entero»: un trazo que desaparece entero (en gris, con rayitas). */
function IconoEntero() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none">
      <path
        d="M3 15c3-6 6-6 9 0s6 6 9 0"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeDasharray="1.5 3"
        opacity="0.55"
      />
    </svg>
  );
}

/** «A trozos»: un trazo cortado por la goma (el círculo). */
function IconoTrozos() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none">
      <path d="M3 15c1.5-3 3-4.5 4.5-4.5M16.5 13.5c1.5 3 3 3 4.5 1.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="12" cy="12" r="3.6" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

export function PanelBorrador({ contenedor, barra }: { contenedor: HTMLElement; barra: HTMLElement }) {
  const ajustes = useSyncExternalStore(suscribirAjustesBorrador, getAjustesBorrador, getAjustesBorrador);
  const nombres = useNombreAlPasar();
  const caja = useRef<HTMLDivElement>(null);
  const { estilo, hoja } = useSitioPanel(contenedor, barra, "Borrador", caja);

  return (
    <div
      ref={caja}
      // `pizarra-formas`: la misma isla que «Flecha» (y en el móvil se pliega)
      className="pizarra-formas pizarra-flechas pizarra-borrador"
      data-hoja={hoja || undefined}
      style={estilo}
      {...nombres.props}
    >
      <div className="pizarra-panel__titulo">Borrador</div>
      <div className="pizarra-flechas__lista" role="group" aria-label="Borrador">
        {MODOS.map((modo) => (
          <button
            key={modo.id}
            type="button"
            className="pizarra-flechas__tipo"
            aria-pressed={ajustes.modo === modo.id}
            onMouseDown={sinFoco}
            onClick={() => {
              setAjustesBorrador({ modo: modo.id });
              contenedor.focus({ preventScroll: true });
            }}
          >
            {modo.id === "entero" ? <IconoEntero /> : <IconoTrozos />}
            <span>{modo.nombre}</span>
          </button>
        ))}
      </div>
      {ajustes.modo === "trozos" && (
        <>
          <div className="pizarra-estuche__titulo">Tamaño de la goma</div>
          <div className="pizarra-estuche__grosores">
            {TAMANOS.map((t, i) => (
              <button
                key={t}
                type="button"
                className="pizarra-estuche__grosor"
                aria-label={`Goma de ${t}`}
                data-nombre={`Goma de ${t}`}
                aria-pressed={ajustes.tamano === t}
                onMouseDown={sinFoco}
                onClick={() => setAjustesBorrador({ tamano: t })}
              >
                <i style={{ width: PUNTOS[i], height: PUNTOS[i], backgroundColor: "#1b1b1f" }} />
              </button>
            ))}
          </div>
          <BarraYCasilla
            valor={ajustes.tamano}
            min={GOMA_TAMANO.min}
            max={GOMA_TAMANO.max}
            etiqueta="Tamaño de la goma"
            alCambiar={(tamano) => setAjustesBorrador({ tamano })}
          />
        </>
      )}
      {nombres.etiqueta}
    </div>
  );
}

/**
 * El círculo del tamaño de la goma que sigue al RATÓN por el lienzo (como el del
 * estuche de Dibujo), con el borrador «A trozos» puesto. Con el dedo, no.
 */
export function AnilloGoma({ api, contenedor }: { api: ExcalidrawImperativeAPI; contenedor: HTMLElement }) {
  const ajustes = useSyncExternalStore(suscribirAjustesBorrador, getAjustesBorrador, getAjustesBorrador);
  const anillo = useRef<HTMLDivElement>(null);
  const tamano = useRef(ajustes.tamano);
  useEffect(() => {
    tamano.current = ajustes.tamano;
  }, [ajustes.tamano]);

  useEffect(() => {
    const mover = (e: PointerEvent) => {
      const a = anillo.current;
      if (!a) return;
      const sobreLienzo =
        e.target instanceof HTMLCanvasElement &&
        e.target.classList.contains("interactive") &&
        e.pointerType === "mouse" &&
        !document.body.classList.contains("pizarra-moviendo");
      if (!sobreLienzo) {
        a.style.display = "none";
        return;
      }
      const c = contenedor.getBoundingClientRect();
      a.style.display = "block";
      a.style.width = `${tamano.current}px`;
      a.style.height = `${tamano.current}px`;
      a.style.left = `${e.clientX - c.left}px`;
      a.style.top = `${e.clientY - c.top}px`;
    };
    const esconder = () => {
      if (anillo.current) anillo.current.style.display = "none";
    };
    contenedor.addEventListener("pointermove", mover);
    contenedor.addEventListener("pointerleave", esconder);
    return () => {
      contenedor.removeEventListener("pointermove", mover);
      contenedor.removeEventListener("pointerleave", esconder);
    };
  }, [api, contenedor]);

  if (ajustes.modo !== "trozos") return null;
  return createPortal(<div ref={anillo} className="pizarra-estuche__anillo" aria-hidden="true" />, contenedor);
}
