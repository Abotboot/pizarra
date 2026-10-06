"use client";

import { CaptureUpdateAction } from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { IconX } from "@tabler/icons-react";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { Colores, useColoresUsados } from "../formas/Colores";
import { temaElegido } from "../temas/eleccion";
import { fondosDe } from "../temas/paletas";
import "./fondo.css";

/**
 * «Fondo del lienzo» (Plan 27, opción 5A de Alejandro sobre maqueta): la misma
 * paleta de todas las demás (Fijos, Recientes, «Otro color…»), en un panel al lado
 * del menú ☰, como «Estilo». Antes era el selector de fábrica de Excalidraw, el
 * único sitio con colores que no llevaba el sistema.
 *
 * Es de los PÁLIDOS (lista `palidos`, como el Resaltado y el Color del grupo): un
 * fondo ha de ser claro para que se lea lo dibujado. Sus «de siempre» son el fondo
 * del Estilo y los de los grupos (components/temas/paletas.ts, `fondosDe`).
 *
 * Poner un fondo es lo de siempre de Excalidraw: cambia el de ESTA página (cada
 * página guarda el suyo) y es UN paso de deshacer. «Otro color…» se ve en directo
 * al moverse por el selector y cuenta un solo paso al soltar (AU-54).
 */

let abierto = false;
const oyentes = new Set<() => void>();
export const abrirFondo = (valor: boolean) => {
  abierto = valor;
  oyentes.forEach((o) => o());
};
const suscribir = (o: () => void) => {
  oyentes.add(o);
  return () => {
    oyentes.delete(o);
  };
};

/** El fondo de la página que se ve, al día (y si es solo lectura: no se cambia). */
export function useFondo(api: ExcalidrawImperativeAPI | null) {
  const [vista, setVista] = useState<{ fondo: string; soloVista: boolean }>(() => leer(api));
  useEffect(() => {
    if (!api) return;
    const ahora = () => {
      const n = leer(api);
      setVista((v) => (v.fondo === n.fondo && v.soloVista === n.soloVista ? v : n));
    };
    ahora();
    return api.onChange(ahora);
  }, [api]);
  return vista;
}
const leer = (api: ExcalidrawImperativeAPI | null) => {
  const s = api?.getAppState();
  return { fondo: s?.viewBackgroundColor ?? "#ffffff", soloVista: !!s?.viewModeEnabled };
};

export function PanelFondo({ api }: { api: ExcalidrawImperativeAPI | null }) {
  const visible = useSyncExternalStore(suscribir, () => abierto, () => false);
  // cada vez que se abre, de cero
  return visible && api ? <Abierto api={api} /> : null;
}

function Abierto({ api }: { api: ExcalidrawImperativeAPI }) {
  const caja = useRef<HTMLDivElement>(null);
  const { fondo, soloVista } = useFondo(api);
  const usados = useColoresUsados(api);
  // el fondo puesto, aunque no sea de los fijos ni se haya elegido aquí, sale en «Recientes»
  const conFondo = useMemo(() => ({ ...usados, palidos: [fondo, ...usados.palidos] }), [usados, fondo]);

  // se cierra con Escape, con un clic fuera o si la página pasa a solo lectura (bloqueada)
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") abrirFondo(false);
    };
    const fuera = (e: PointerEvent) => {
      if (caja.current && !caja.current.contains(e.target as Node)) abrirFondo(false);
    };
    document.addEventListener("keydown", tecla);
    window.addEventListener("pointerdown", fuera, true);
    return () => {
      document.removeEventListener("keydown", tecla);
      window.removeEventListener("pointerdown", fuera, true);
    };
  }, []);
  useEffect(() => {
    if (soloVista) abrirFondo(false);
  }, [soloVista]);

  const contenedor = document.querySelector<HTMLElement>(".excalidraw");
  if (!contenedor) return null;

  const poner = (color: string, provisional: boolean) =>
    api.updateScene({
      appState: { viewBackgroundColor: color },
      // lo provisional se ve sin paso de deshacer; el definitivo guarda UNO desde antes de empezar
      captureUpdate: provisional ? CaptureUpdateAction.EVENTUALLY : CaptureUpdateAction.IMMEDIATELY,
    });

  return createPortal(
    <div ref={caja} className="pizarra-estuche pizarra-fondo" role="dialog" aria-label="Fondo del lienzo">
      <div className="pizarra-fondo__cabecera">
        <span className="pizarra-panel__titulo">Fondo del lienzo</span>
        <button type="button" className="pizarra-boton-icono" aria-label="Cerrar" onClick={() => abrirFondo(false)}>
          <IconX />
        </button>
      </div>
      <Colores
        colores={fondosDe(temaElegido())}
        elegido={fondo}
        lista="palidos"
        usados={conFondo}
        alElegir={(color) => poner(color, false)}
        alPrevisualizar={(color) => poner(color, true)}
      />
    </div>,
    contenedor,
  );
}
