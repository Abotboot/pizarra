"use client";

import {
  pizarraCeldaConMarca,
  pizarraCeldaSinMarcasDeTrozo,
  pizarraTamVistoDeCelda,
  type PizarraCelda,
  type PizarraTabla,
} from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import type { Editor } from "@tiptap/core";
import { IconBold } from "@tabler/icons-react";
import {
  useEffect,
  useLayoutEffect,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type RefObject,
} from "react";
import { BotonesFormato, type Marca } from "../comunes/Formato";
import { useEncajarAbiertos } from "../comunes/encajar";
import { Colores, useColoresUsados } from "../formas/Colores";
import { useNombreAlPasar } from "../formas/NombreAlPasar";
import { SelectorTamano } from "../formas/SelectorTamano";
import { temaElegido } from "../temas/eleccion";
import { textosDe } from "../temas/paletas";
import { MARCA_DE_TROZO } from "./ControlesTabla";
import { MARCA_PM, tamanosElegidos } from "./rico";

/**
 * La barra de ENCIMA de una tabla MIENTRAS SE ESCRIBE en una casilla
 * (2026-11-10, punto 5 B): Tamaño, Formato (B I U S) y Color del texto, los
 * mismos controles que la barra de la tabla (components/tabla/ControlesTabla.tsx).
 *
 * - Con unas palabras elegidas dentro de la casilla, van a ESAS palabras (como
 *   en un texto: formato por palabra).
 * - Sin nada elegido (solo el cursor), a la casilla ENTERA.
 * - Ctrl+B / I / U siguen funcionando escribiendo (los del editor).
 *
 * Mismo aspecto y sitio que la barra de una pieza: 48 px encima de la tabla y
 * centrada; si no cabe, debajo. Tocarla no cierra el editor (EditorTabla.tsx
 * no cuenta sus clics como «fuera») ni le quita el cursor (`sinFoco`).
 */

const HUECO_ARRIBA = 48;
const HUECO_ABAJO = 64;
const MARGEN = 8;

const sinFoco = (e: { preventDefault: () => void }) => e.preventDefault();

type Ventanita = "formato" | "color";

export function BarraEscribiendo({
  api,
  editor,
  tabla,
  celda,
  enCabecera,
  caja,
  contenedor,
  barra,
  alCeldaEntera,
  alQuitarMarcaDeCelda,
}: {
  api: ExcalidrawImperativeAPI;
  editor: Editor;
  tabla: PizarraTabla;
  celda: PizarraCelda;
  enCabecera: boolean;
  /** la tabla en la pantalla (dentro de la pizarra): su centro, arriba y abajo */
  caja: { centro: number; arriba: number; abajo: number };
  contenedor: HTMLElement;
  barra: RefObject<HTMLDivElement | null>;
  /** cambiar la casilla ENTERA (sin palabras elegidas) */
  alCeldaEntera: (cambio: (c: PizarraCelda) => PizarraCelda) => void;
  /** quitar una marca de la casilla entera, sin tocar lo escrito (para dejarla en sus palabras) */
  alQuitarMarcaDeCelda: (marca: Marca) => void;
}) {
  const [abierta, setAbierta] = useState<Ventanita | null>(null);
  const [pos, setPos] = useState<{ left: number; top: number; encima: boolean } | null>(null);
  const [nombre, setNombre] = useState<{ texto: string; left: number } | null>(null);
  const nombres = useNombreAlPasar();
  const usados = useColoresUsados(api, abierta === "color");
  // lo que se abre, siempre a la vista (la misma pieza que las otras barras)
  useEncajarAbiertos(barra);

  // Escape con una ventanita abierta: la cierra (y no llega al editor, que cerraría la tabla)
  useEffect(() => {
    if (!abierta) return;
    const tecla = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if ((e.target as Element | null)?.closest?.("input")) return;
      e.preventDefault();
      e.stopPropagation();
      setAbierta(null);
    };
    window.addEventListener("keydown", tecla, true);
    return () => window.removeEventListener("keydown", tecla, true);
  }, [abierta]);

  // Dónde va: como la barra de las piezas
  const { centro, arriba, abajo } = caja;
  useLayoutEffect(() => {
    const b = barra.current;
    if (!b) return;
    const alto = b.offsetHeight;
    const ancho = b.offsetWidth;
    const encima = arriba - HUECO_ARRIBA - alto >= MARGEN;
    const top = Math.round(
      encima
        ? arriba - HUECO_ARRIBA - alto
        : Math.min(abajo + HUECO_ABAJO, Math.max(MARGEN, contenedor.clientHeight - alto - MARGEN)),
    );
    const maximo = contenedor.clientWidth - MARGEN - ancho;
    const left = Math.round(Math.min(Math.max(centro - ancho / 2, MARGEN), Math.max(MARGEN, maximo)) + ancho / 2);
    setPos((p) => (p && p.left === left && p.top === top && p.encima === encima ? p : { left, top, encima }));
  }, [centro, arriba, abajo, contenedor, barra]);

  const { from, to, empty } = editor.state.selection;
  const tc = celda.tam ?? tabla.tam;

  // ── Formato ──
  const marcas: Record<Marca, boolean> = {
    negrita: false,
    cursiva: false,
    subrayado: false,
    tachado: false,
  };
  for (const m of Object.keys(marcas) as Marca[]) {
    marcas[m] =
      (m === "negrita" && enCabecera) ||
      (empty ? pizarraCeldaConMarca(celda, MARCA_DE_TROZO[m]) : !!celda[m] || editor.isActive(MARCA_PM[m]));
  }
  const alternar = (m: Marca) => {
    const trozo = MARCA_DE_TROZO[m];
    if (empty) {
      // a la casilla entera (y sus palabras dejan de llevar la suya)
      const poner = !pizarraCeldaConMarca(celda, trozo);
      alCeldaEntera((c) => {
        const siguiente = pizarraCeldaSinMarcasDeTrozo(c, [trozo]);
        if (poner) siguiente[m] = true;
        else delete siguiente[m];
        return siguiente;
      });
      return;
    }
    if (celda[m]) {
      // la lleva la casilla entera: pasa a sus palabras, todas menos las elegidas
      alQuitarMarcaDeCelda(m);
      editor.chain().focus().selectAll().setMark(MARCA_PM[m]).setTextSelection({ from, to }).unsetMark(MARCA_PM[m]).run();
      return;
    }
    editor.chain().focus().toggleMark(MARCA_PM[m]).run();
  };

  // ── Tamaño ──
  let tam: number | null;
  if (empty) {
    tam = pizarraTamVistoDeCelda(tabla, celda);
  } else {
    const lista = tamanosElegidos(editor);
    tam = lista.length === 1 ? Math.round(tc * lista[0] * 100) / 100 : lista.length ? null : tc;
  }
  const cambiarTam = (px: number) => {
    if (empty) {
      alCeldaEntera((c) => ({ ...pizarraCeldaSinMarcasDeTrozo(c, ["size"]), tam: px }));
      return;
    }
    const s = Math.round((px / tc) * 10000) / 10000;
    if (Math.abs(s - 1) < 1e-4) editor.chain().focus().unsetFontSize().run();
    else editor.chain().focus().setFontSize(`${s}em`).run();
  };

  // ── Color del texto ──
  const colorElegido: string | null = empty
    ? (celda.color ?? null)
    : ((editor.getAttributes("textStyle").color as string | undefined) ?? celda.color ?? null);
  const ponerColor = (color: string) => {
    if (empty) {
      alCeldaEntera((c) => {
        const siguiente = pizarraCeldaSinMarcasDeTrozo(c, ["color"]);
        if (color === "transparent") delete siguiente.color;
        else siguiente.color = color;
        return siguiente;
      });
      return;
    }
    if (color === "transparent") editor.chain().focus().unsetColor().run();
    else editor.chain().focus().setColor(color).run();
  };

  const mostrarNombre = (e: ReactPointerEvent<HTMLElement>, texto: string) => {
    const b = barra.current?.getBoundingClientRect();
    const r = e.currentTarget.getBoundingClientRect();
    if (!b || e.pointerType !== "mouse") return;
    setNombre({ texto, left: r.left - b.left + r.width / 2 });
  };
  const deQue = empty ? "de la casilla" : "de lo elegido";
  const boton = (cual: Ventanita, etiqueta: string, icono: ReactNode) => (
    <button
      type="button"
      className="pizarra-barra-forma__boton"
      aria-label={etiqueta}
      aria-pressed={abierta === cual}
      aria-expanded={abierta === cual}
      onMouseDown={sinFoco}
      onPointerEnter={(e) => mostrarNombre(e, etiqueta)}
      onPointerLeave={() => setNombre(null)}
      onClick={() => {
        setNombre(null);
        setAbierta(abierta === cual ? null : cual);
      }}
    >
      {icono}
    </button>
  );

  return (
    <div
      ref={barra}
      className="pizarra-barra-forma pizarra-barra-pieza pizarra-tabla-escribiendo"
      role="toolbar"
      aria-label="Formato de la casilla"
      data-debajo={pos && !pos.encima ? true : undefined}
      style={pos ? { left: pos.left, top: pos.top } : { left: centro, top: arriba, visibility: "hidden" }}
    >
      <SelectorTamano
        valor={Math.round(tam ?? tc)}
        mezclado={tam === null}
        nombre={`Tamaño ${deQue}`}
        alCambiar={cambiarTam}
        alTerminar={() => editor.commands.focus()}
        alPasar={mostrarNombre}
        alSalir={() => setNombre(null)}
      />
      {boton("formato", `Formato ${deQue}`, <IconBold />)}
      {boton(
        "color",
        `Color del texto ${deQue}`,
        <span className="pizarra-barra-forma__letra" style={{ "--pizarra-color": colorElegido ?? "#1b1b1f" } as CSSProperties}>
          A
        </span>,
      )}
      {abierta && (
        <div
          className="pizarra-barra-forma__ventanita"
          role="dialog"
          aria-label={abierta === "formato" ? "Formato" : "Color del texto"}
          data-ancha={abierta === "color" || undefined}
          {...nombres.props}
        >
          {abierta === "formato" ? (
            <BotonesFormato marcas={marcas} alPulsar={alternar} />
          ) : (
            <>
              <div className="pizarra-estuche__titulo">Color del texto</div>
              <Colores
                colores={textosDe(temaElegido())}
                elegido={colorElegido}
                lista="comun"
                automatico={{
                  nombre: "Automático (blanco sobre un fondo oscuro)",
                  marcado: colorElegido === null,
                  alElegir: () => ponerColor("transparent"),
                }}
                usados={usados}
                alElegir={ponerColor}
              />
            </>
          )}
          {nombres.etiqueta}
        </div>
      )}
      {nombre && !abierta && (
        <span className="pizarra-barra-forma__nombre" style={{ left: nombre.left }} aria-hidden="true">
          {nombre.texto}
        </span>
      )}
    </div>
  );
}

/** Para saber, desde el editor, si un clic cae en esta barra (no cierra la tabla). */
export const esDeLaBarraEscribiendo = (objetivo: EventTarget | null) =>
  objetivo instanceof Element && !!objetivo.closest(".pizarra-tabla-escribiendo");
