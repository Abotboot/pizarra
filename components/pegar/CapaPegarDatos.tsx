"use client";

import { convertToExcalidrawElements, pizarraAltoProgreso, viewportCoordsToSceneCoords } from "@excalidraw/excalidraw";
import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { IconLetterT, IconTable } from "@tabler/icons-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { leerPegado, type Pegado } from "@/lib/pegarDatos";
import { encajar } from "../comunes/encajar";
import { conNuevos } from "../grupos/meter";
import { registrarPegadorDelMenu } from "../comunes/pegarMenu";
import { IconoGrafico, TIPOS_GRAFICO } from "../graficos/IconosGrafico";
import { graficoListo, tablaLista } from "../mcp/construir";
import { paginaBloqueada } from "../paginas/eventos";
import { meterPieza } from "../piezas/insertar";
import { coloresDelTema } from "../temas/eleccion";

/**
 * Plan 21: lo que se PEGA desde Excel o Google Sheets sale como una pieza de la
 * Pizarra (y no como el gráfico a mano de Excalidraw):
 * - si encaja en un gráfico, antes se pregunta cuál (decisión de Alejandro): la
 *   ventanita «Elige el gráfico» en el sitio del pegado, con los 6 tipos (los
 *   mismos dibujos que «Tipo de gráfico» de su barra) y «Como tabla»;
 * - si no, una TABLA, con la primera fila de cabecera.
 * Y «Como texto» (revisor aparte): una lista de números suelta (años, cifras)
 * también parece un gráfico; así no se pierde lo pegado.
 * Cómo se lee lo pegado: lib/pegarDatos.ts. Con Ctrl+V (se coge en `window`
 * antes que Excalidraw, con sus mismas condiciones: el foco en la pizarra, no en
 * una casilla, y el ratón encima del lienzo; Ctrl+Mayús+V sigue pegando texto) y
 * con «Pegar» del clic derecho (components/comunes/pegarMenu.ts). Excel pone
 * además una IMAGEN en el portapapeles: manda el texto.
 */

type Punto = { x: number; y: number };
type Eleccion = { pegado: Extract<Pegado, { tipo: "grafico" }>; punto: Punto; texto: string };

const editable = (t: EventTarget | null) =>
  t instanceof HTMLElement && !!t.closest("input, textarea, select, [contenteditable='true']");

/** El nombre del MCP de cada tipo (el de la Pizarra, salvo «barrasH»). */
const tipoMcp = (tipo: string) => (tipo === "barrasH" ? "barrasTumbadas" : tipo);

/** Ancho de una columna pegada (px de pantalla): lo que pide su texto más largo, entre 80 y 240. */
const anchoColumna = (filas: string[][], c: number) =>
  Math.min(240, Math.max(80, Math.max(...filas.map((f) => (f[c] ?? "").length)) * 8.5 + 24));

export function CapaPegarDatos({ api }: { api: ExcalidrawImperativeAPI | null }) {
  const [eleccion, setEleccion] = useState<Eleccion | null>(null);

  useEffect(() => {
    if (!api) return;
    let puntero: Punto | null = null;
    let pegarTexto = false;

    const escena = (p: Punto) => viewportCoordsToSceneCoords({ clientX: p.x, clientY: p.y }, api.getAppState());
    const avisar = (message: string) => api.setToast({ message, closable: true, duration: 5000 });

    /** Lo pegado, a la pizarra: `true` si era de una hoja de cálculo. */
    const pegar = (texto: string, punto: Punto): boolean => {
      const pegado = leerPegado(texto);
      if (!pegado) return false;
      if (paginaBloqueada()) {
        avisar("Esta página está bloqueada: desbloquéala para añadir cosas");
        return true;
      }
      if (pegado.tipo === "tabla") {
        meterTabla(api, pegado.filas, escena(punto));
        if (pegado.recortada) avisar("Solo caben 30 filas y 30 columnas: se han pegado las primeras");
      } else {
        // sin nada elegido, para que en el móvil no salga la barra de otra cosa
        api.updateScene({ appState: { selectedElementIds: {}, contextMenu: null } });
        setEleccion({ pegado, punto, texto });
      }
      return true;
    };

    const alTeclear = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.code === "KeyV") pegarTexto = true;
    };
    const alSoltarTecla = (e: KeyboardEvent) => {
      if (e.code === "KeyV" || e.key === "Shift") window.setTimeout(() => (pegarTexto = false), 0);
    };
    const alMover = (e: PointerEvent) => {
      puntero = { x: e.clientX, y: e.clientY };
    };
    const alPegar = (e: ClipboardEvent) => {
      const plano = pegarTexto;
      pegarTexto = false;
      if (plano) return; // Ctrl+Mayús+V: texto, como siempre
      // las mismas condiciones que Excalidraw: foco en la pizarra, ratón encima
      const c = document.querySelector<HTMLElement>(".excalidraw");
      if (!c || !c.contains(document.activeElement) || editable(document.activeElement)) return;
      if (!puntero || !(document.elementFromPoint(puntero.x, puntero.y) instanceof HTMLCanvasElement)) return;
      const texto = e.clipboardData?.getData("text/plain") ?? "";
      if (!leerPegado(texto)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      pegar(texto, puntero);
    };

    const quitarDelMenu = registrarPegadorDelMenu((texto, punto) => {
      if (!leerPegado(texto)) return false;
      api.updateScene({ appState: { contextMenu: null } });
      return pegar(texto, punto);
    });
    window.addEventListener("keydown", alTeclear, true);
    window.addEventListener("keyup", alSoltarTecla, true);
    window.addEventListener("paste", alPegar, true);
    window.addEventListener("pointermove", alMover, { capture: true, passive: true });
    return () => {
      quitarDelMenu();
      window.removeEventListener("keydown", alTeclear, true);
      window.removeEventListener("keyup", alSoltarTecla, true);
      window.removeEventListener("paste", alPegar, true);
      window.removeEventListener("pointermove", alMover, true);
    };
  }, [api]);

  if (!api || !eleccion) return null;
  const contenedor = document.querySelector<HTMLElement>(".excalidraw");
  if (!contenedor) return null;
  return createPortal(
    <ElegirGrafico api={api} eleccion={eleccion} contenedor={contenedor} alCerrar={() => setEleccion(null)} />,
    contenedor,
  );
}

/** Una tabla con lo pegado, centrada en `donde` (la primera fila, de cabecera). */
function meterTabla(api: ExcalidrawImperativeAPI, filas: string[][], donde: Punto) {
  const zoom = api.getAppState().zoom.value;
  const columnas = Math.max(...filas.map((f) => f.length));
  // la letra y los anchos, de pantalla (como «Más elementos» → Tabla): igual de legible con cualquier zoom
  const anchos = Array.from({ length: columnas }, (_, c) => anchoColumna(filas, c) / zoom);
  const t = tablaLista({ filas, tamano: 16 / zoom, anchos });
  if (!t) return;
  const tema = coloresDelTema();
  meterPieza(api, {
    ancho: t.ancho * zoom,
    alto: t.alto * zoom,
    donde,
    strokeColor: tema?.tinta ?? "#1b1b1f",
    backgroundColor: "#ffffff",
    customData: { pizarraTabla: t.tabla },
  });
}

/** Lo pegado TAL CUAL, como un texto suelto centrado en `donde` (24 en pantalla, como el botón «Texto»). */
function meterTexto(api: ExcalidrawImperativeAPI, texto: string, donde: Punto) {
  const s = api.getAppState();
  const [t] = convertToExcalidrawElements([
    {
      type: "text",
      x: donde.x,
      y: donde.y,
      text: texto.replace(/\r\n?/g, "\n").replace(/\n$/, ""),
      fontSize: 24 / s.zoom.value,
      fontFamily: s.currentItemFontFamily,
      strokeColor: coloresDelTema()?.tinta ?? s.currentItemStrokeColor,
    },
  ]);
  const centrado = { ...t, x: donde.x - t.width / 2, y: donde.y - t.height / 2 } as ExcalidrawElement;
  api.pizarraReemplazarConHistorial(conNuevos(api.getSceneElementsIncludingDeleted(), [centrado]));
  api.updateScene({ appState: { selectedElementIds: { [centrado.id]: true }, selectedGroupIds: {} } });
}

/** Un gráfico con lo pegado, del tipo elegido, centrado en `donde`. */
function meterGrafico(api: ExcalidrawImperativeAPI, pegado: Eleccion["pegado"], tipo: string, donde: Punto) {
  const zoom = api.getAppState().zoom.value;
  const g = graficoListo({
    grafico: tipoMcp(tipo) as Parameters<typeof graficoListo>[0]["grafico"],
    datos: pegado.datos,
    ...(pegado.series ? { series: pegado.series.map((nombre) => ({ nombre })) } : {}),
  });
  if (!g) return;
  const ancho = 360;
  // «progreso»: una barra por dato, crece lo que pidan (como en su barra de encima)
  const alto = g.tipo === "progreso" ? Math.max(240, pizarraAltoProgreso(g, ancho / zoom) * zoom) : 240;
  const tema = coloresDelTema();
  meterPieza(api, { ancho, alto, donde, strokeColor: tema?.tinta ?? "#1b1b1f", customData: { pizarraGrafico: g } });
}

/**
 * «Elige el gráfico»: en el sitio del pegado (siempre a la vista: `encajar`) o,
 * en el móvil, como hoja abajo (`data-hoja`, como los paneles). Escape o un
 * clic fuera: no se pega nada.
 */
function ElegirGrafico({
  api,
  eleccion,
  contenedor,
  alCerrar,
}: {
  api: ExcalidrawImperativeAPI;
  eleccion: Eleccion;
  contenedor: HTMLElement;
  alCerrar: () => void;
}) {
  const caja = useRef<HTMLDivElement>(null);
  const movil = contenedor.classList.contains("excalidraw--mobile");
  const c = contenedor.getBoundingClientRect();
  const sitio = movil ? undefined : { left: eleccion.punto.x - c.left, top: eleccion.punto.y - c.top };

  useLayoutEffect(() => {
    if (caja.current && !movil) encajar(caja.current);
  }, [movil]);

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      e.stopImmediatePropagation();
      alCerrar();
    };
    const fuera = (e: PointerEvent) => {
      if (caja.current && !caja.current.contains(e.target as Node)) alCerrar();
    };
    document.addEventListener("keydown", tecla, true);
    document.addEventListener("pointerdown", fuera, true);
    return () => {
      document.removeEventListener("keydown", tecla, true);
      document.removeEventListener("pointerdown", fuera, true);
    };
  }, [alCerrar]);

  const donde = viewportCoordsToSceneCoords({ clientX: eleccion.punto.x, clientY: eleccion.punto.y }, api.getAppState());
  const elegir = (tipo: string | "tabla" | "texto") => {
    alCerrar();
    if (tipo === "tabla") meterTabla(api, eleccion.pegado.filas, donde);
    else if (tipo === "texto") meterTexto(api, eleccion.texto, donde);
    else meterGrafico(api, eleccion.pegado, tipo, donde);
    contenedor.focus({ preventScroll: true });
  };

  return (
    <div
      ref={caja}
      className="pizarra-elegir-grafico pizarra-barra-forma__ventanita"
      role="dialog"
      aria-label="Elige el gráfico"
      data-hoja={movil || undefined}
      style={sitio}
    >
      <div className="pizarra-panel__titulo">Elige el gráfico</div>
      <div className="pizarra-barra-forma__menu" role="menu">
        {TIPOS_GRAFICO.map((t) => (
          <button key={t.id} type="button" role="menuitem" onMouseDown={(e) => e.preventDefault()} onClick={() => elegir(t.id)}>
            <IconoGrafico tipo={t.id} />
            <span>{t.nombre}</span>
          </button>
        ))}
        <div className="pizarra-menu__raya" />
        <button type="button" role="menuitem" onMouseDown={(e) => e.preventDefault()} onClick={() => elegir("tabla")}>
          <IconTable />
          <span>Como tabla</span>
        </button>
        <button type="button" role="menuitem" onMouseDown={(e) => e.preventDefault()} onClick={() => elegir("texto")}>
          <IconLetterT />
          <span>Como texto</span>
        </button>
      </div>
    </div>
  );
}
