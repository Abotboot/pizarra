"use client";

import { useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { Interruptor } from "../EstucheDibujo";
import { BarraYCasilla } from "../formas/BarraForma";
import { Colores, colorBase } from "../formas/Colores";
import { useNombreAlPasar } from "../formas/NombreAlPasar";
import {
  getAjustesLaser,
  LASER_DURACION,
  LASER_GROSOR,
  setAjustesLaser,
  suscribirAjustesLaser,
} from "./ajustesLaser";
import { useBordeApuntes } from "../apuntes/abierto";
import { bordePaneles } from "../panelesIzquierda";

/**
 * El panel del puntero láser (2026-09-28, maqueta aprobada por Alejandro): se
 * abre con el láser puesto (su botón de la barra nueva, la K o «Más
 * herramientas» de Excalidraw), a la derecha de la barra y a la altura de su
 * botón, como el estuche de Dibujo (y con su aspecto: son sus piezas). Color,
 * grosor (botones, barra y casilla), cuánto dura la estela y «Mientras
 * mantengas pulsado», con el recordatorio del atajo de la L.
 */

const COLORES = ["#e03131", "#f76707", "#fab005", "#2f9e44", "#1971c2", "#ae3ec9"];
const GROSORES = [4, 8, 14, 22];
/** El punto de cada botón de grosor, en px (como los del estuche). */
const PUNTOS = [4, 7, 10, 14];
const HUECO = 8;

const sinFoco = (e: { preventDefault: () => void }) => e.preventDefault();
const segundos = (v: number) => `${String(v).replace(".", ",")} s`;

export function PanelLaser({ contenedor, barra }: { contenedor: HTMLElement; barra: HTMLElement }) {
  const ajustes = useSyncExternalStore(suscribirAjustesLaser, getAjustesLaser, getAjustesLaser);
  const nombres = useNombreAlPasar();
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  const caja = useRef<HTMLDivElement>(null);

  // A la altura de «Láser», sin bajar hasta el zoom (como el panel de Formas)
  // con los «Apuntes» abiertos, a su derecha (Plan 10)
  const apuntes = useBordeApuntes();
  useLayoutEffect(() => {
    const colocar = () => {
      const boton = barra.querySelector<HTMLElement>('[aria-label="Láser"]');
      if (!caja.current || !boton) return;
      const c = contenedor.getBoundingClientRect();
      const b = barra.getBoundingClientRect();
      const f = boton.getBoundingClientRect();
      const pie = contenedor.querySelector<HTMLElement>(".layer-ui__wrapper__footer-left");
      const limite = (pie ? pie.getBoundingClientRect().top : c.bottom) - c.top - HUECO;
      const top = Math.round(Math.max(HUECO, Math.min(f.top - c.top, limite - caja.current.offsetHeight)));
      const left = Math.round(bordePaneles(contenedor, b) - c.left + HUECO);
      setPos((antes) => (antes && antes.left === left && antes.top === top ? antes : { left, top }));
    };
    colocar();
    const observador = new ResizeObserver(colocar);
    observador.observe(contenedor);
    if (caja.current) observador.observe(caja.current);
    return () => observador.disconnect();
  }, [barra, contenedor, apuntes]);

  return (
    <div
      ref={caja}
      className="pizarra-estuche pizarra-laser"
      role="group"
      aria-label="Láser"
      style={pos ? { left: pos.left, top: pos.top } : { visibility: "hidden" }}
      {...nombres.props}
    >
      <div className="pizarra-estuche__titulo">Color</div>
      <Colores
        colores={COLORES}
        elegido={ajustes.color}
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
      />
      <input
        type="text"
        inputMode="decimal"
        className="pizarra-estuche__numero"
        disabled={apagada}
        aria-label="Segundos exactos"
        value={texto ?? segundos(valor)}
        onFocus={() => setTexto(String(valor).replace(".", ","))}
        onChange={(e) => setTexto(e.target.value)}
        onBlur={confirmar}
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.key === "Enter") e.currentTarget.blur();
          if (e.key === "Escape") {
            cancelar.current = true;
            e.currentTarget.blur();
          }
        }}
      />
    </div>
  );
}
