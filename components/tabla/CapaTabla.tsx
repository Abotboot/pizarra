"use client";

import {
  CaptureUpdateAction,
  PIZARRA_TIPOS_COLUMNA,
  pizarraTablaDe,
  pizarraTablaMedidas,
  viewportCoordsToSceneCoords,
  type PizarraTabla,
  type PizarraTipoColumna,
} from "@excalidraw/excalidraw";
import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { IconArrowDown, IconArrowUp, IconChevronDown, IconCopy, IconPlus, IconTrash } from "@tabler/icons-react";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { useNombreAlPasar } from "../formas/NombreAlPasar";
import { cambiarTabla, enCasillas, insertarColumna, insertarFila, quitarColumna, quitarFila, variasAlFinal } from "./cambios";
import { filasApagadas, ordenarTabla } from "./datos";
import { getTablaEditando, setTablaEditando, suscribirTablaEditando } from "./editando";
import {
  bloque,
  clave,
  deClave,
  getSeleccionTabla,
  setSeleccionTabla,
  suscribirSeleccionTabla,
  type Casilla,
} from "./seleccion";
import "./tabla.css";
import { fichaEnPunto } from "../adjuntar/geometria";
import { useEncajarAbiertos } from "../comunes/encajar";

/**
 * Lo que sale ENCIMA de una tabla elegida (2026-09-29, propuesta aprobada por
 * Alejandro, como Notion y Miro). Solo en el ordenador, con la tabla sola
 * elegida y sin estar escribiendo en ella (entonces manda EditorTabla.tsx):
 *
 * - ELEGIR CASILLAS: el primer clic elige la tabla (Excalidraw); con ella ya
 *   elegida, un clic dentro elige una casilla, arrastrar elige un bloque,
 *   Mayúsculas + clic, de la elegida a esa, y Ctrl + clic suma o quita sueltas
 *   (Ctrl + arrastrar sigue moviendo el tablero). Pegado al borde (8 px) no se
 *   coge: ahí se sigue moviendo la tabla. Supr vacía las casillas elegidas (y
 *   no borra la tabla); Escape las suelta. Lo usa su barra
 *   (ControlesTabla.tsx): relleno y color del texto, a las elegidas.
 * - FILAS Y COLUMNAS: una franja con «+» a la derecha y otra abajo. Un clic
 *   añade una columna o una fila; arrastrar añade o quita varias (al soltar,
 *   UN paso de deshacer). Y el ASA ⋮⋮ de la fila y la columna que tiene el
 *   ratón encima, con su menú (añadir, duplicar, eliminar).
 * - MODO DATOS: una ▾ en cada casilla de la cabecera con el menú de su
 *   columna (tipo, ordenar, filtrar); el mismo que su asa.
 *
 * Todo gira con la tabla (como el editor) y sigue al zoom y al desplazamiento.
 */

const BORDE_LIBRE = 8; // px de pantalla pegados al borde: ahí se mueve la tabla
const UMBRAL = 4; // px: menos es un clic

const NOMBRE_TIPO: Record<PizarraTipoColumna, string> = {
  texto: "Texto",
  numero: "Número",
  estado: "Estado",
  fecha: "Fecha",
};
const MARCA_TIPO: Record<PizarraTipoColumna, string> = { texto: "Aa", numero: "#", estado: "●", fecha: "▦" };

type Info = { api: ExcalidrawImperativeAPI; pieza: ExcalidrawElement; tabla: PizarraTabla; contenedor: HTMLElement };

const sinFoco = (e: { preventDefault: () => void }) => e.preventDefault();

/** La tabla elegida a la que le toca la capa, o `null`. */
const tablaElegida = (api: ExcalidrawImperativeAPI): Info | null => {
  const contenedor = document.querySelector<HTMLElement>(".excalidraw");
  if (!contenedor || contenedor.classList.contains("excalidraw--mobile")) return null;
  const s = api.getAppState();
  if (
    s.viewModeEnabled ||
    s.zenModeEnabled ||
    s.newElement ||
    s.isResizing ||
    s.isRotating ||
    s.selectedElementsAreBeingDragged ||
    s.contextMenu ||
    s.editingTextElement ||
    s.activeTool.type !== "selection"
  ) {
    return null;
  }
  const ids = Object.keys(s.selectedElementIds).filter((id) => s.selectedElementIds[id]);
  if (ids.length !== 1) return null;
  const pieza = api.getSceneElements().find((e) => e.id === ids[0]);
  const tabla = pieza && !pieza.locked ? pizarraTablaDe(pieza) : null;
  if (!pieza || !tabla) return null;
  if (getTablaEditando()?.id === pieza.id) return null;
  return { api, pieza, tabla, contenedor };
};

/** Un punto de la pantalla en la caja de la tabla (sin girar), en px de la pizarra. */
const aLocal = (api: ExcalidrawImperativeAPI, e: ExcalidrawElement, clientX: number, clientY: number) => {
  const { x, y } = viewportCoordsToSceneCoords({ clientX, clientY }, api.getAppState());
  const cx = e.x + e.width / 2;
  const cy = e.y + e.height / 2;
  const cos = Math.cos(-e.angle);
  const sin = Math.sin(-e.angle);
  return [cx + (x - cx) * cos - (y - cy) * sin - e.x, cy + (x - cx) * sin + (y - cy) * cos - e.y] as const;
};

/** La casilla de un punto (en la caja), o `null` si cae fuera. */
const casillaEn = (tabla: PizarraTabla, e: ExcalidrawElement, lx: number, ly: number): Casilla | null => {
  if (lx < 0 || ly < 0 || lx > e.width || ly > e.height) return null;
  const { xs, ys } = pizarraTablaMedidas(tabla, e.width, e.height);
  const columna = Math.max(0, Math.min(tabla.columnas.length - 1, xs.findIndex((v, i) => i > 0 && lx <= v) - 1));
  const fila = Math.max(0, Math.min(tabla.celdas.length - 1, ys.findIndex((v, i) => i > 0 && ly <= v) - 1));
  return { fila, columna };
};

export function CapaTabla({ api }: { api: ExcalidrawImperativeAPI | null }) {
  const [, setTic] = useState(0);
  useSyncExternalStore(suscribirTablaEditando, getTablaEditando, () => null);
  const seleccion = useSyncExternalStore(suscribirSeleccionTabla, getSeleccionTabla, () => null);
  useEffect(() => {
    if (!api) return;
    return api.onChange(() => setTic((t) => t + 1));
  }, [api]);
  const info = api ? tablaElegida(api) : null;

  // otra cosa elegida (u otra tabla): las casillas se sueltan
  const idTabla = info?.pieza.id ?? null;
  useEffect(() => {
    const s = getSeleccionTabla();
    if (s && s.id !== idTabla) setSeleccionTabla(null);
  }, [idTabla, seleccion]);

  if (!info) return null;
  return createPortal(<Capa key={info.pieza.id} info={info} />, info.contenedor);
}

type Menu = { que: "fila" | "columna"; indice: number } | null;

function Capa({ info }: { info: Info }) {
  const nombres = useNombreAlPasar();
  const { api, pieza, tabla, contenedor } = info;
  const s = api.getAppState();
  const z = s.zoom.value;
  const { xs, ys } = pizarraTablaMedidas(tabla, pieza.width, pieza.height);
  const seleccion = useSyncExternalStore(suscribirSeleccionTabla, getSeleccionTabla, () => null);
  const casillas = seleccion?.id === pieza.id ? seleccion.casillas : null;
  const [encima, setEncima] = useState<{ fila: number | null; columna: number | null }>({ fila: null, columna: null });
  const [menu, setMenu] = useState<Menu>(null);
  const [arrastre, setArrastre] = useState<{ que: "filas" | "columnas"; k: number } | null>(null);
  const caja = useRef<HTMLDivElement>(null);
  // AU-1: los menús de fila y columna, siempre a la vista (la misma pieza que las barras)
  useEncajarAbiertos(caja);
  // lo último, para los oyentes de `window` (que no se vuelven a poner en cada pintado)
  const ahora = useRef(info);
  useLayoutEffect(() => {
    ahora.current = info;
  });

  // ── Elegir casillas, el ratón encima (asas) y las teclas ──
  useEffect(() => {
    let gesto: { x: number; y: number; desde: Casilla; control: boolean; movido: boolean } | null = null;

    const dentro = (ev: PointerEvent) => {
      const { pieza: e, tabla: t } = ahora.current;
      const [lx, ly] = aLocal(api, e, ev.clientX, ev.clientY);
      const margen = BORDE_LIBRE / api.getAppState().zoom.value;
      if (lx < margen || ly < margen || lx > e.width - margen || ly > e.height - margen) return null;
      return casillaEn(t, e, lx, ly);
    };

    const alPulsar = (ev: PointerEvent) => {
      if (ev.button !== 0 || ev.altKey || !(ev.target instanceof HTMLCanvasElement)) return;
      if (!contenedor.contains(ev.target)) return;
      const c = dentro(ev);
      if (!c) return;
      // AU-43 (auditoría 3): si ENCIMA de la tabla hay otra cosa (una nota), el
      // clic es suyo (antes elegía una casilla de la tabla de debajo). La misma
      // búsqueda que el doble clic en las piezas y las fichas
      const { x, y } = viewportCoordsToSceneCoords({ clientX: ev.clientX, clientY: ev.clientY }, api.getAppState());
      if (!fichaEnPunto(api.getSceneElements(), x, y, (e) => (e.id === pieza.id ? true : null))) return;
      const control = ev.ctrlKey || ev.metaKey;
      if (!control) {
        // que Excalidraw no mueva la tabla ni la suelte (Mayúsculas + clic la
        // quitaría de lo elegido)
        ev.preventDefault();
        ev.stopImmediatePropagation();
      }
      setMenu(null);
      const sel = getSeleccionTabla();
      const mia = sel?.id === pieza.id ? sel : null;
      if (ev.shiftKey && mia) {
        setSeleccionTabla({ id: pieza.id, casillas: bloque(mia.ancla, c), ancla: mia.ancla });
      } else if (!control) {
        setSeleccionTabla({ id: pieza.id, casillas: new Set([clave(c.fila, c.columna)]), ancla: c });
      }
      gesto = { x: ev.clientX, y: ev.clientY, desde: ev.shiftKey && mia ? mia.ancla : c, control, movido: false };
    };

    const alMover = (ev: PointerEvent) => {
      if (gesto && !gesto.control) {
        if (!gesto.movido && Math.hypot(ev.clientX - gesto.x, ev.clientY - gesto.y) < UMBRAL) return;
        gesto.movido = true;
        const { pieza: e, tabla: t } = ahora.current;
        const [lx, ly] = aLocal(api, e, ev.clientX, ev.clientY);
        const c = casillaEn(t, e, Math.max(0, Math.min(e.width, lx)), Math.max(0, Math.min(e.height, ly)));
        if (c) setSeleccionTabla({ id: pieza.id, casillas: bloque(gesto.desde, c), ancla: gesto.desde });
        return;
      }
      if (ev.buttons) return;
      // el asa ⋮⋮ de la fila y la columna que tiene el ratón (también un poco
      // por fuera, para poder llegar hasta ella)
      const { pieza: e, tabla: t } = ahora.current;
      const [lx, ly] = aLocal(api, e, ev.clientX, ev.clientY);
      const fuera = 44 / api.getAppState().zoom.value;
      const { xs: bx, ys: by } = pizarraTablaMedidas(t, e.width, e.height);
      const fila = lx >= -fuera && lx <= e.width && ly >= 0 && ly <= e.height ? by.findIndex((v, i) => i > 0 && ly <= v) - 1 : null;
      const columna = ly >= -fuera && ly <= e.height && lx >= 0 && lx <= e.width ? bx.findIndex((v, i) => i > 0 && lx <= v) - 1 : null;
      setEncima((a) => (a.fila === fila && a.columna === columna ? a : { fila, columna }));
    };

    const alSoltar = (ev: PointerEvent) => {
      const g = gesto;
      gesto = null;
      if (!g || !g.control) return;
      // Ctrl + clic sin mover: suma o quita esa casilla (Ctrl + arrastrar es
      // mover el tablero: useMoverTablero.ts)
      if (Math.hypot(ev.clientX - g.x, ev.clientY - g.y) >= UMBRAL) return;
      const sel = getSeleccionTabla();
      const siguientes = new Set(sel?.id === pieza.id ? sel.casillas : []);
      const k = clave(g.desde.fila, g.desde.columna);
      if (siguientes.has(k)) siguientes.delete(k);
      else siguientes.add(k);
      setSeleccionTabla(siguientes.size ? { id: pieza.id, casillas: siguientes, ancla: g.desde } : null);
      // Excalidraw también vio el clic: la tabla, elegida otra vez
      requestAnimationFrame(() =>
        api.updateScene({
          appState: { selectedElementIds: { [pieza.id]: true }, selectedGroupIds: {} },
          captureUpdate: CaptureUpdateAction.NEVER,
        }),
      );
    };

    const alTeclear = (ev: KeyboardEvent) => {
      const sel = getSeleccionTabla();
      if (!sel || sel.id !== pieza.id) return;
      const t = ev.target instanceof Element ? ev.target : null;
      if (t?.closest("input, textarea, select, [contenteditable], [data-pizarra-visor-pdf]")) return;
      if (ev.key === "Escape") {
        // primero lo de más arriba: una ventanita de la barra o el menú de una
        // fila o columna se cierran antes de soltar las casillas (ellos
        // atienden su Escape)
        // (y las listas de Letra y Tamaño de su barra, que también se cierran antes)
        if (
          document.querySelector(
            ".pizarra-barra-pieza [role=dialog], .pizarra-capa-tabla__menu, .pizarra-barra-pieza .pizarra-tamano__lista",
          )
        )
          return;
        ev.preventDefault();
        ev.stopImmediatePropagation();
        setSeleccionTabla(null);
      } else if (ev.key === "Delete" || ev.key === "Backspace") {
        // vaciar las casillas elegidas (no borrar la tabla entera)
        ev.preventDefault();
        ev.stopImmediatePropagation();
        cambiarTabla(api, pieza.id, (tab) => ({
          tabla: enCasillas(tab, sel.casillas, (c) => {
            // vacía: sin sus palabras con formato (2026-11-10, punto 5 B)
            const vacia = { ...c, texto: "" };
            delete vacia.rico;
            return vacia;
          }),
        }));
      }
    };

    window.addEventListener("pointerdown", alPulsar, true);
    window.addEventListener("pointermove", alMover, true);
    window.addEventListener("pointerup", alSoltar, true);
    window.addEventListener("keydown", alTeclear, true);
    return () => {
      window.removeEventListener("pointerdown", alPulsar, true);
      window.removeEventListener("pointermove", alMover, true);
      window.removeEventListener("pointerup", alSoltar, true);
      window.removeEventListener("keydown", alTeclear, true);
    };
  }, [api, contenedor, pieza.id]);

  // AU-24 (auditoría 3): si cambian las filas o las columnas (un Ctrl+Z, otra
  // pestaña, el MCP), el menú de una fila o columna se cierra: su número ya no
  // sería el mismo (antes, «Eliminar columna» rompía la tabla)
  const forma = `${tabla.celdas.length}x${tabla.columnas.length}`;
  const formaAntes = useRef(forma);
  useEffect(() => {
    if (formaAntes.current === forma) return;
    formaAntes.current = forma;
    setMenu(null);
  }, [forma]);

  // El menú se cierra con Escape o con un clic fuera
  useEffect(() => {
    if (!menu) return;
    const fuera = (e: PointerEvent) => {
      if (!(e.target instanceof Element) || !e.target.closest(".pizarra-capa-tabla__menu, .pizarra-capa-tabla__asa, .pizarra-capa-tabla__abrir")) {
        setMenu(null);
      }
    };
    const tecla = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      // en el filtro, Escape es suyo (deshace lo escrito); el siguiente cierra
      if (e.target instanceof Element && e.target.closest(".pizarra-capa-tabla__menu input")) return;
      e.stopImmediatePropagation();
      setMenu(null);
    };
    window.addEventListener("pointerdown", fuera, true);
    window.addEventListener("keydown", tecla, true);
    return () => {
      window.removeEventListener("pointerdown", fuera, true);
      window.removeEventListener("keydown", tecla, true);
    };
  }, [menu]);

  const hacer = (cambio: Parameters<typeof cambiarTabla>[2]) => {
    setMenu(null);
    setSeleccionTabla(null);
    cambiarTabla(api, pieza.id, cambio);
    contenedor.focus({ preventScroll: true });
  };

  /** Arrastrar un «+» del borde: añadir (o quitar) varias al soltar. */
  const alArrastrarMas = (ev: ReactPointerEvent<HTMLButtonElement>, que: "filas" | "columnas") => {
    ev.preventDefault();
    ev.stopPropagation();
    const inicio = { x: ev.clientX, y: ev.clientY };
    const cos = Math.cos(pieza.angle);
    const sin = Math.sin(pieza.angle);
    const n = que === "filas" ? tabla.celdas.length : tabla.columnas.length;
    // lo que mide una fila o columna nueva, en pantalla
    const paso = (que === "filas" ? Math.min(...ys.slice(1).map((v, i) => v - ys[i])) : pieza.width / n) * z;
    let k = 0;
    const mover = (e: PointerEvent) => {
      const dx = e.clientX - inicio.x;
      const dy = e.clientY - inicio.y;
      // a lo largo de la tabla (girada)
      const d = que === "columnas" ? dx * cos + dy * sin : -dx * sin + dy * cos;
      k = Math.abs(d) < UMBRAL ? 0 : Math.max(1 - n, Math.round(d / Math.max(8, paso)));
      setArrastre({ que, k });
    };
    const soltar = (e: PointerEvent) => {
      window.removeEventListener("pointermove", mover, true);
      window.removeEventListener("pointerup", soltar, true);
      setArrastre(null);
      const clic = Math.hypot(e.clientX - inicio.x, e.clientY - inicio.y) < UMBRAL;
      const cuantas = clic ? 1 : k;
      if (cuantas) hacer((t, el) => variasAlFinal(t, el, que, cuantas));
    };
    window.addEventListener("pointermove", mover, true);
    window.addEventListener("pointerup", soltar, true);
  };

  const cabecera = tabla.estilo.cabecera;
  const datos = tabla.datos;
  // la ▾ cabe en el hueco que deja el dibujo a la derecha de la cabecera
  // (vendor pizarraTabla.ts: 1,3 × la letra), sea cual sea el zoom
  const lado = Math.max(10, Math.min(18, tabla.tam * 1.1 * z));
  const alto = pieza.height * z;
  const ancho = pieza.width * z;

  // lo que no se puede, APAGADO y con su motivo al pasar el ratón (decisión 4 A;
  // antes se escondía)
  const opcion = (texto: string, icono: ReactNode, alPulsar: () => void, peligro = false, apagado?: string) => (
    <button
      key={texto}
      type="button"
      role="menuitem"
      className={peligro ? "pizarra-menu__peligro" : undefined}
      aria-disabled={apagado ? true : undefined}
      aria-label={apagado ? `${texto}: ${apagado}` : undefined}
      data-nombre={apagado}
      onMouseDown={sinFoco}
      onClick={apagado ? undefined : alPulsar}
    >
      {icono}
      <span>{texto}</span>
    </button>
  );

  // la CABECERA (la fila 0 de una tabla con cabecera) no se mueve de su sitio:
  // ni una fila encima (pasaría a ser ella la cabecera), ni se elimina (subiría
  // un dato a cabecera), ni se duplica (la copia sería un dato con su nombre)
  const menuFila = (f: number) => {
    const esCabecera = cabecera && f === 0;
    return (
      <>
        {opcion(
          "Añadir fila encima",
          <IconArrowUp />,
          () => hacer((t, e) => insertarFila(t, e, f)),
          false,
          esCabecera ? "la cabecera va siempre arriba" : undefined,
        )}
        {opcion("Añadir fila debajo", <IconArrowDown />, () => hacer((t, e) => insertarFila(t, e, f + 1)))}
        {opcion(
          "Duplicar fila",
          <IconCopy />,
          () => hacer((t, e) => insertarFila(t, e, f + 1, f)),
          false,
          esCabecera ? "la cabecera no se duplica" : undefined,
        )}
        {opcion(
          "Eliminar fila",
          <IconTrash />,
          () => hacer((t, e) => quitarFila(t, e, f)),
          true,
          esCabecera ? "la cabecera no se elimina" : tabla.celdas.length > 1 ? undefined : "es la única fila",
        )}
      </>
    );
  };

  const menuColumna = (c: number) => {
    const tipo = datos?.tipos[c] ?? "texto";
    const cambiarDatos = (nueva: (t: PizarraTabla) => PizarraTabla) =>
      hacer((t) => {
        const siguiente = nueva(t);
        return {
          tabla: siguiente.datos ? { ...siguiente, datos: { ...siguiente.datos, apagadas: filasApagadas(siguiente) } } : siguiente,
        };
      });
    return (
      <>
        {datos && (
          <>
            <div className="pizarra-menu__titulo">Tipo</div>
            {PIZARRA_TIPOS_COLUMNA.map((t) => (
              <button
                key={t}
                type="button"
                role="menuitemradio"
                aria-checked={tipo === t}
                onMouseDown={sinFoco}
                onClick={() =>
                  cambiarDatos((x) => {
                    const tipos = [...(x.datos?.tipos ?? [])];
                    tipos[c] = t;
                    return { ...x, datos: { ...(x.datos ?? { tipos: [] }), tipos } };
                  })
                }
              >
                <span className="pizarra-capa-tabla__marca">{MARCA_TIPO[t]}</span>
                <span>{NOMBRE_TIPO[t]}</span>
              </button>
            ))}
            <div className="pizarra-menu__raya" />
            {opcion(
              tipo === "texto" || tipo === "estado" ? "Ordenar de la A a la Z" : "Ordenar de menor a mayor",
              <IconArrowUp />,
              () => cambiarDatos((x) => ordenarTabla(x, c, true)),
            )}
            {opcion(
              tipo === "texto" || tipo === "estado" ? "Ordenar de la Z a la A" : "Ordenar de mayor a menor",
              <IconArrowDown />,
              () => cambiarDatos((x) => ordenarTabla(x, c, false)),
            )}
            <div className="pizarra-menu__titulo">Filtrar</div>
            <input
              key={`filtro-${c}`}
              className="pizarra-casilla pizarra-datos__casilla pizarra-capa-tabla__filtro"
              aria-label={`Filtrar la columna ${c + 1}`}
              placeholder={tipo === "numero" ? "Por ejemplo: >10" : "Lo que tenga que tener"}
              defaultValue={datos.filtros?.[String(c)] ?? ""}
              onKeyDown={(ev) => {
                ev.stopPropagation();
                if (ev.key === "Enter") ev.currentTarget.blur();
                // LA regla de Escape: deshace lo escrito y sale de la casilla
                if (ev.key === "Escape") {
                  ev.preventDefault();
                  ev.currentTarget.value = datos.filtros?.[String(c)] ?? "";
                  ev.currentTarget.blur();
                }
              }}
              onBlur={(ev) => {
                const valor = ev.currentTarget.value.trim();
                if (valor === (datos.filtros?.[String(c)] ?? "")) return;
                cambiarDatos((x) => {
                  const filtros = { ...(x.datos?.filtros ?? {}) };
                  if (valor) filtros[String(c)] = valor;
                  else delete filtros[String(c)];
                  return { ...x, datos: { ...(x.datos ?? { tipos: [] }), filtros } };
                });
              }}
            />
            <div className="pizarra-menu__raya" />
          </>
        )}
        {opcion("Añadir columna a la izquierda", <IconPlus />, () => hacer((t, e) => insertarColumna(t, e, c)))}
        {opcion("Añadir columna a la derecha", <IconPlus />, () => hacer((t, e) => insertarColumna(t, e, c + 1)))}
        {opcion("Duplicar columna", <IconCopy />, () => hacer((t, e) => insertarColumna(t, e, c + 1, c)))}
        {opcion(
          "Eliminar columna",
          <IconTrash />,
          () => hacer((t, e) => quitarColumna(t, e, c)),
          true,
          tabla.columnas.length > 1 ? undefined : "es la única columna",
        )}
      </>
    );
  };

  const filaAsa = menu?.que === "fila" ? menu.indice : encima.fila;
  const columnaAsa = menu?.que === "columna" ? menu.indice : encima.columna;

  return (
    <div
      ref={caja}
      className="pizarra-capa-tabla"
      {...nombres.props}
      style={{
        left: (pieza.x + s.scrollX) * z,
        top: (pieza.y + s.scrollY) * z,
        width: ancho,
        height: alto,
        transform: pieza.angle ? `rotate(${pieza.angle}rad)` : undefined,
      }}
    >
      {/* las casillas elegidas */}
      {casillas &&
        [...casillas].map((k) => {
          const { fila, columna } = deClave(k);
          if (fila >= tabla.celdas.length || columna >= tabla.columnas.length) return null;
          return (
            <div
              key={k}
              className="pizarra-capa-tabla__elegida"
              style={{ left: xs[columna] * z, top: ys[fila] * z, width: (xs[columna + 1] - xs[columna]) * z, height: (ys[fila + 1] - ys[fila]) * z }}
            />
          );
        })}

      {/* Modo datos: la ▾ de cada casilla de la cabecera */}
      {datos &&
        cabecera &&
        tabla.columnas.map((_, c) => (
          <button
            key={`abrir-${c}`}
            type="button"
            className="pizarra-capa-tabla__abrir"
            aria-label={`Tipo, ordenar y filtrar: columna ${c + 1}`}
            data-nombre="Tipo, ordenar y filtrar"
            aria-expanded={menu?.que === "columna" && menu.indice === c}
            style={{
              width: lado,
              height: lado,
              left: xs[c + 1] * z - lado - 3,
              top: ((ys[0] + ys[1]) / 2) * z - lado / 2,
            }}
            onPointerDown={(e) => e.stopPropagation()}
            onMouseDown={sinFoco}
            onClick={() => setMenu(menu?.que === "columna" && menu.indice === c ? null : { que: "columna", indice: c })}
          >
            <IconChevronDown />
          </button>
        ))}

      {/* el asa ⋮⋮ de la fila y de la columna que tiene el ratón */}
      {/* 2026-11-10 (punto 6 A): un clic en el asa ⋮⋮ ELIGE la fila o la columna
          entera (para su Relleno, su Borde, su Color del texto…); la ▾ de al lado
          abre el menú de añadir, duplicar o eliminar */}
      {filaAsa !== null && filaAsa >= 0 && filaAsa < tabla.celdas.length && (
        <>
          <button
            type="button"
            className="pizarra-capa-tabla__asa pizarra-capa-tabla__asa--fila"
            aria-label={`Elegir la fila ${filaAsa + 1} entera`}
            data-nombre="Elegir la fila entera"
            style={{ top: ((ys[filaAsa] + ys[filaAsa + 1]) / 2) * z - 10 }}
            onPointerDown={(e) => e.stopPropagation()}
            onMouseDown={sinFoco}
            onClick={() => {
              setMenu(null);
              const ultima = tabla.columnas.length - 1;
              setSeleccionTabla({
                id: pieza.id,
                casillas: bloque({ fila: filaAsa, columna: 0 }, { fila: filaAsa, columna: ultima }),
                ancla: { fila: filaAsa, columna: 0 },
              });
            }}
          >
            ⋮⋮
          </button>
          <button
            type="button"
            className="pizarra-capa-tabla__asa pizarra-capa-tabla__asa--menu pizarra-capa-tabla__asa--menu-fila"
            aria-label={`Fila ${filaAsa + 1}: añadir, duplicar o eliminar`}
            data-nombre="Fila: añadir, duplicar o eliminar"
            aria-expanded={menu?.que === "fila"}
            style={{ top: ((ys[filaAsa] + ys[filaAsa + 1]) / 2) * z - 10 }}
            onPointerDown={(e) => e.stopPropagation()}
            onMouseDown={sinFoco}
            onClick={() => setMenu(menu?.que === "fila" ? null : { que: "fila", indice: filaAsa })}
          >
            <IconChevronDown />
          </button>
        </>
      )}
      {columnaAsa !== null && columnaAsa >= 0 && columnaAsa < tabla.columnas.length && (
        <>
          <button
            type="button"
            className="pizarra-capa-tabla__asa pizarra-capa-tabla__asa--columna"
            aria-label={`Elegir la columna ${columnaAsa + 1} entera`}
            data-nombre="Elegir la columna entera"
            style={{ left: ((xs[columnaAsa] + xs[columnaAsa + 1]) / 2) * z - 10 }}
            onPointerDown={(e) => e.stopPropagation()}
            onMouseDown={sinFoco}
            onClick={() => {
              setMenu(null);
              const ultima = tabla.celdas.length - 1;
              setSeleccionTabla({
                id: pieza.id,
                casillas: bloque({ fila: 0, columna: columnaAsa }, { fila: ultima, columna: columnaAsa }),
                ancla: { fila: 0, columna: columnaAsa },
              });
            }}
          >
            ⋮⋮
          </button>
          <button
            type="button"
            className="pizarra-capa-tabla__asa pizarra-capa-tabla__asa--menu pizarra-capa-tabla__asa--menu-columna"
            aria-label={`Columna ${columnaAsa + 1}: añadir, duplicar o eliminar`}
            data-nombre="Columna: añadir, duplicar o eliminar"
            aria-expanded={menu?.que === "columna"}
            style={{ left: ((xs[columnaAsa] + xs[columnaAsa + 1]) / 2) * z + 12 }}
            onPointerDown={(e) => e.stopPropagation()}
            onMouseDown={sinFoco}
            onClick={() => setMenu(menu?.que === "columna" ? null : { que: "columna", indice: columnaAsa })}
          >
            <IconChevronDown />
          </button>
        </>
      )}

      {/* los «+» de los bordes, como Notion */}
      <button
        type="button"
        className="pizarra-capa-tabla__mas pizarra-capa-tabla__mas--columnas"
        aria-label="Añadir una columna (arrastra para añadir o quitar varias)"
        style={{ height: alto }}
        onPointerDown={(e) => alArrastrarMas(e, "columnas")}
      >
        <IconPlus />
        <span className="pizarra-capa-tabla__aviso">
          Clic: añadir una columna
          <br />
          Arrastra: añadir o quitar columnas
        </span>
      </button>
      <button
        type="button"
        className="pizarra-capa-tabla__mas pizarra-capa-tabla__mas--filas"
        aria-label="Añadir una fila (arrastra para añadir o quitar varias)"
        style={{ width: ancho }}
        onPointerDown={(e) => alArrastrarMas(e, "filas")}
      >
        <IconPlus />
        <span className="pizarra-capa-tabla__aviso">
          Clic: añadir una fila
          <br />
          Arrastra: añadir o quitar filas
        </span>
      </button>
      {arrastre && arrastre.k !== 0 && (
        <span
          className="pizarra-capa-tabla__cuantas"
          style={arrastre.que === "columnas" ? { left: ancho + 44, top: alto / 2 - 12 } : { left: ancho / 2, top: alto + 44 }}
        >
          {arrastre.k > 0 ? "+" : "−"}
          {Math.abs(arrastre.k)} {arrastre.que === "columnas" ? (Math.abs(arrastre.k) === 1 ? "columna" : "columnas") : Math.abs(arrastre.k) === 1 ? "fila" : "filas"}
        </span>
      )}

      {/* el menú de la fila o de la columna */}
      {menu && (
        <div
          className="pizarra-capa-tabla__menu"
          role="menu"
          style={
            menu.que === "fila"
              ? { left: -36, top: ys[menu.indice + 1] * z + 4 }
              : { left: Math.min(xs[menu.indice] * z, ancho - 40), top: (datos && cabecera ? ys[1] : 0) * z + 6 }
          }
          onPointerDown={(e) => e.stopPropagation()}
          onKeyDown={(e) => e.stopPropagation()}
        >
          {/* dentro, EL menú de la barra (las mismas filas, iconos y marcas) */}
          <div className="pizarra-barra-forma__menu">
            {menu.que === "fila" ? menuFila(menu.indice) : menuColumna(menu.indice)}
          </div>
        </div>
      )}
      {nombres.etiqueta}
    </div>
  );
}

/** Abrir el editor en la casilla elegida (Enter con casillas elegidas). */
export const escribirEnLaElegida = (id: string) => {
  const sel = getSeleccionTabla();
  const c = sel && sel.id === id ? sel.ancla : { fila: 0, columna: 0 };
  setSeleccionTabla(null);
  setTablaEditando({ id, fila: c.fila, columna: c.columna });
};
