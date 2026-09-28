"use client";

import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { IconDragDrop, IconFileText, IconMovie, IconMusic, IconPhoto } from "@tabler/icons-react";
import { useParams } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState, type ComponentType } from "react";
import { aceptarPara, formatosDe, type TipoAdjunto } from "@/lib/adjuntos";
import "./adjuntar.css";
import { adjuntar } from "./insertar";
import { useBordeApuntes } from "../apuntes/abierto";
import { bordePaneles } from "../panelesIzquierda";

/**
 * El panel de «Adjuntar» (maqueta aprobada: opción A, «como el estuche»): sale
 * a la derecha de la barra nueva, a la altura del botón y sin bajar hasta el
 * zoom, como el estuche de Dibujo y el panel de Formas.
 *
 * - IMAGEN: la herramienta de Excalidraw de siempre (reduce las imágenes, las
 *   limpia, 4 MB como mucho), con la imagen en el CENTRO de lo que se ve, como
 *   las otras tres.
 * - VÍDEO, AUDIO y DOCUMENTO: la ventana de elegir archivos de Windows, solo
 *   con los de ese tipo y varios a la vez → fichas (components/adjuntar/insertar.ts).
 *
 * Se cierra con Escape, al pinchar fuera, al elegir otra herramienta y al
 * elegir archivos (si cancelas la ventana de Windows, sigue abierto).
 */

type Fila = { tipo: TipoAdjunto | "imagen"; nombre: string; Icono: ComponentType<{ stroke?: number }>; formatos: string };

const FILAS: readonly Fila[] = [
  { tipo: "imagen", nombre: "Imagen", Icono: IconPhoto, formatos: "JPG, PNG, GIF, WebP, SVG" },
  { tipo: "video", nombre: "Vídeo", Icono: IconMovie, formatos: formatosDe("video") },
  { tipo: "audio", nombre: "Audio", Icono: IconMusic, formatos: formatosDe("audio") },
  { tipo: "documento", nombre: "Documento", Icono: IconFileText, formatos: formatosDe("documento") },
];

/** «MP4, MOV…»: los dos primeros, como en la maqueta; todos, al pasar el ratón. */
const corto = (formatos: string) => {
  const lista = formatos.split(", ");
  return lista.length > 2 ? `${lista.slice(0, 2).join(", ")}…` : formatos;
};

const HUECO = 8;

export function PanelAdjuntar({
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
  const { id: pizarraId } = useParams<{ id: string }>();
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  const caja = useRef<HTMLDivElement>(null);
  const selector = useRef<HTMLInputElement>(null);

  // Dónde va: como el panel de Formas (components/formas/CuadriculaFormas.tsx)
  // con los «Apuntes» abiertos, a su derecha (Plan 10)
  const apuntes = useBordeApuntes();
  useLayoutEffect(() => {
    const colocar = () => {
      const boton = barra.querySelector<HTMLElement>('[aria-label="Adjuntar"]');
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

  // Se cierra con Escape, pinchando fuera (el botón «Adjuntar» lo cierra él) y
  // al elegir otra herramienta (una tecla, la barra de Excalidraw…)
  useEffect(() => {
    const alTeclear = (e: KeyboardEvent) => {
      if (e.key === "Escape") alCerrar();
    };
    const alPulsar = (e: PointerEvent) => {
      const t = e.target as Node | null;
      if (!t || caja.current?.contains(t)) return;
      if (barra.querySelector('[aria-label="Adjuntar"]')?.contains(t)) return;
      alCerrar();
    };
    const dejar = api.onChange((_, s) => {
      const t = s.activeTool.type;
      if (t !== "selection" && t !== "hand" && t !== "image") alCerrar();
    });
    document.addEventListener("keydown", alTeclear);
    window.addEventListener("pointerdown", alPulsar, true);
    return () => {
      document.removeEventListener("keydown", alTeclear);
      window.removeEventListener("pointerdown", alPulsar, true);
      dejar();
    };
  }, [api, barra, alCerrar]);

  const elegir = (fila: Fila) => {
    if (fila.tipo === "imagen") {
      // La de Excalidraw, en el centro (como las demás) y ya elegida
      api.setActiveTool({ type: "image", insertOnCanvasDirectly: true });
      alCerrar();
      return;
    }
    const input = selector.current;
    if (!input) return;
    input.accept = aceptarPara(fila.tipo);
    input.value = "";
    input.click();
  };

  return (
    <div
      ref={caja}
      className="pizarra-adjuntar"
      role="group"
      aria-label="Adjuntar"
      style={pos ? { left: pos.left, top: pos.top } : { visibility: "hidden" }}
    >
      <div className="pizarra-adjuntar__titulo">Adjuntar</div>
      {FILAS.map((fila) => (
        <button
          key={fila.tipo}
          type="button"
          className="pizarra-adjuntar__fila"
          title={fila.formatos}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => elegir(fila)}
        >
          <fila.Icono stroke={1.5} />
          <span>{fila.nombre}</span>
          <span className="pizarra-adjuntar__formatos">{corto(fila.formatos)}</span>
        </button>
      ))}
      <div className="pizarra-adjuntar__soltar">
        <IconDragDrop stroke={1.5} />
        O suéltalos en la pizarra
      </div>
      <input
        ref={selector}
        type="file"
        multiple
        className="pizarra-adjuntar__selector"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => {
          const ficheros = [...(e.currentTarget.files ?? [])];
          if (!ficheros.length) return;
          alCerrar();
          contenedor.focus({ preventScroll: true });
          void adjuntar(api, pizarraId, ficheros);
        }}
      />
    </div>
  );
}
