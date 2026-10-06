"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import { Interruptor } from "../comunes/Interruptor";
import { devolverFocoALaPizarra } from "../comunes/foco";
import { BarraYCasilla } from "../formas/BarraForma";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { Colores, colorBase, useColoresUsados } from "../formas/Colores";
import { useNombreAlPasar } from "../formas/NombreAlPasar";
import {
  getAjustesLaser,
  LASER_DURACION,
  LASER_GROSOR,
  setAjustesLaser,
  suscribirAjustesLaser,
} from "./ajustesLaser";
import { useSitioPanel } from "../panelesIzquierda";

/**
 * El panel del puntero láser (2026-09-28, maqueta aprobada por Alejandro): se
 * abre con el láser puesto (su botón de la barra o la K), a la derecha de la barra y a la altura de su
 * botón, como el estuche de Dibujo (y con su aspecto: son sus piezas). Color,
 * grosor (botones, barra y casilla), cuánto dura la estela y «Mientras
 * mantengas pulsado», con el recordatorio del atajo de la L.
 */

const COLORES = ["#e03131", "#f76707", "#fab005", "#2f9e44", "#1971c2", "#ae3ec9"];
const GROSORES = [4, 8, 14, 22];
/** El punto de cada botón de grosor, en px (como los del estuche). */
const PUNTOS = [4, 7, 10, 14];

const sinFoco = (e: { preventDefault: () => void }) => e.preventDefault();
const segundos = (v: number) => `${String(v).replace(".", ",")} s`;

export function PanelLaser({
  api,
  contenedor,
  barra,
}: {
  api: ExcalidrawImperativeAPI;
  contenedor: HTMLElement;
  barra: HTMLElement;
}) {
  const ajustes = useSyncExternalStore(suscribirAjustesLaser, getAjustesLaser, getAjustesLaser);
  // Plan 27: como todas las paletas, con «Fijos» y «Recientes» (los usados en el dibujo)
  const usados = useColoresUsados(api);
  const nombres = useNombreAlPasar();
  const caja = useRef<HTMLDivElement>(null);

  // A la altura de «Láser», como todos (components/panelesIzquierda.ts); en el
  // móvil, una hoja
  const { estilo, hoja } = useSitioPanel(contenedor, barra, "Láser", caja);

  return (
    <div
      ref={caja}
      className="pizarra-estuche pizarra-laser"
      role="group"
      aria-label="Láser"
      data-hoja={hoja || undefined}
      style={estilo}
      {...nombres.props}
    >
      <div className="pizarra-panel__titulo">Láser</div>
      <div className="pizarra-estuche__titulo">Color</div>
      <Colores
        colores={COLORES}
        elegido={ajustes.color}
        lista="comun"
        usados={usados}
        alElegir={(color) => setAjustesLaser({ color: colorBase(color) })}
      />

      <div className="pizarra-estuche__titulo">Grosor</div>
      <div className="pizarra-estuche__grosores">
        {GROSORES.map((g, i) => (
          <button
            key={g}
            type="button"
            className="pizarra-estuche__grosor"
            aria-label={`Grosor ${g}`}
            data-nombre={`Grosor ${g}`}
            aria-pressed={ajustes.grosor === g}
            onMouseDown={sinFoco}
            onClick={() => setAjustesLaser({ grosor: g })}
          >
            <i style={{ width: PUNTOS[i], height: PUNTOS[i], backgroundColor: ajustes.color }} />
          </button>
        ))}
      </div>
      <BarraYCasilla
        valor={ajustes.grosor}
        min={LASER_GROSOR.min}
        max={LASER_GROSOR.max}
        etiqueta="Grosor"
        alCambiar={(grosor) => setAjustesLaser({ grosor })}
      />

      <div className="pizarra-estuche__titulo">Cuánto dura la estela</div>
      <BarraSegundos
        valor={ajustes.duracion}
        apagada={ajustes.mientras}
        alCambiar={(duracion) => setAjustesLaser({ duracion })}
      />
      <Interruptor
        nombre="Mientras mantengas pulsado"
        ayuda="La estela se queda entera hasta que sueltas"
        encendido={ajustes.mientras}
        alCambiar={() => setAjustesLaser({ mientras: !ajustes.mientras })}
      />
      <div className="pizarra-estuche__ayuda pizarra-laser__atajo">Atajo: mantén la L y pulsa el ratón</div>
      {nombres.etiqueta}
    </div>
  );
}

/**
 * Los segundos de la estela: una barra de 0,5 en 0,5 y una casilla que los
 * enseña con su coma y su «s» («1,5 s»); se escribe «2,5» o «2.5» y se pone al
 * pulsar Enter o salir (Escape la deja como estaba). Apagada con «Mientras
 * mantengas pulsado» (entonces no cuenta).
 */
function BarraSegundos({
  valor,
  apagada,
  alCambiar,
}: {
  valor: number;
  apagada: boolean;
  alCambiar: (valor: number) => void;
}) {
  const [texto, setTexto] = useState<string | null>(null);
  const cancelar = useRef(false);
  const confirmar = () => {
    const escrito = texto;
    setTexto(null);
    if (cancelar.current) {
      cancelar.current = false;
      return;
    }
    if (escrito === null) return;
    const n = Number(escrito.replace(",", ".").replace(/s/i, "").trim());
    if (escrito.trim() === "" || !Number.isFinite(n)) return;
    alCambiar(n);
  };
  return (
    <div className="pizarra-estuche__barra" data-apagada={apagada || undefined}>
      <input
        type="range"
        min={LASER_DURACION.min}
        max={LASER_DURACION.max}
        step={LASER_DURACION.paso}
        value={valor}
        disabled={apagada}
        aria-label="Cuánto dura la estela"
        onChange={(e) => alCambiar(Number(e.target.value))}
        // AU-26: al soltarla, el foco vuelve a la pizarra (como las demás barras)
        onPointerDown={() => window.addEventListener("pointerup", devolverFocoALaPizarra, { once: true })}
      />
      <input
        type="text"
        inputMode="decimal"
        className="pizarra-casilla pizarra-estuche__numero"
        disabled={apagada}
        aria-label="Segundos exactos"
        value={texto ?? segundos(valor)}
        onFocus={() => setTexto(String(valor).replace(".", ","))}
        onChange={(e) => setTexto(e.target.value)}
        onBlur={confirmar}
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.key === "Enter") {
            e.currentTarget.blur();
            devolverFocoALaPizarra();
          }
          if (e.key === "Escape") {
            cancelar.current = true;
            e.currentTarget.blur();
            devolverFocoALaPizarra();
          }
        }}
      />
    </div>
  );
}
