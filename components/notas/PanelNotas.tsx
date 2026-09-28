"use client";

import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { useNombreAlPasar } from "../formas/NombreAlPasar";
import { COLORES_NOTA } from "./catalogo";
import { colorRecordado, crearNotaEnElCentro, recordarColor } from "./crearNota";
import "./notas.css";
import { useBordeApuntes } from "../apuntes/abierto";
import { bordePaneles } from "../panelesIzquierda";

/**
 * El panel de «Notas» (maqueta aprobada: opción B, solo los 12 colores): sale a
 * la derecha de la barra nueva, a la altura del botón y sin bajar hasta el zoom,
 * como el estuche de Dibujo y los paneles de Formas, Flecha y Adjuntar.
 *
 * Al elegir un color, la nota sale en el CENTRO de lo que se ve, ya escribiendo
 * (components/notas/crearNota.ts), y el panel se cierra. El último color queda
 * marcado (se recuerda en este navegador). Se cierra también con Escape, al
 * pinchar fuera y al elegir otra herramienta. El nombre de cada color sale al
 * pasar el ratón, en la etiqueta negra de la barra de las formas.
 */

const HUECO = 8;
const sinFoco = (e: { preventDefault: () => void }) => e.preventDefault();

export function PanelNotas({
  api,
  contenedor,
  barra,
  alCerrar,
}: {
  api: ExcalidrawImperativeAPI;
  contenedor: HTMLElement;
  barra: HTMLElement;
  alCerrar: () => void;
}) {
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  const [ultimo] = useState(colorRecordado);
  const caja = useRef<HTMLDivElement>(null);
  const nombres = useNombreAlPasar();

  // Dónde va: como el panel de Formas (components/formas/CuadriculaFormas.tsx)
  // con los «Apuntes» abiertos, a su derecha (Plan 10)
  const apuntes = useBordeApuntes();
  useLayoutEffect(() => {
    const colocar = () => {
      const boton = barra.querySelector<HTMLElement>('[aria-label="Notas"]');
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

  // Escape, un clic fuera (el botón «Notas» lo cierra él) u otra herramienta
  useEffect(() => {
    const alTeclear = (e: KeyboardEvent) => {
      if (e.key === "Escape") alCerrar();
    };
    const alPulsar = (e: PointerEvent) => {
      const t = e.target as Node | null;
      if (!t || caja.current?.contains(t)) return;
      if (barra.querySelector('[aria-label="Notas"]')?.contains(t)) return;
      alCerrar();
    };
    const dejar = api.onChange((_, s) => {
      const t = s.activeTool.type;
      if (t !== "selection" && t !== "hand") alCerrar();
    });
    document.addEventListener("keydown", alTeclear);
    window.addEventListener("pointerdown", alPulsar, true);
    return () => {
      document.removeEventListener("keydown", alTeclear);
      window.removeEventListener("pointerdown", alPulsar, true);
      dejar();
    };
  }, [api, barra, alCerrar]);

  return (
    <div
      ref={caja}
      className="pizarra-notas"
      role="group"
      aria-label="Notas"
      style={pos ? { left: pos.left, top: pos.top } : { visibility: "hidden" }}
      {...nombres.props}
    >
      <div className="pizarra-notas__titulo">Notas</div>
      <div className="pizarra-notas__colores">
        {COLORES_NOTA.map(({ color, nombre }) => (
          <button
            key={color}
            type="button"
            className="pizarra-notas__color"
            style={{ "--pizarra-color": color } as CSSProperties}
            data-nombre={nombre}
            aria-label={`Nota ${nombre.toLowerCase()}`}
            aria-pressed={color === ultimo}
            onMouseDown={sinFoco}
            onClick={() => {
              recordarColor(color);
              alCerrar();
              contenedor.focus({ preventScroll: true });
              crearNotaEnElCentro(api, color);
            }}
          />
        ))}
      </div>
      {nombres.etiqueta}
    </div>
  );
}
