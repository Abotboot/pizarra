"use client";

import type { AppState, ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import {
  useCallback,
  useEffect,
  useState,
  useSyncExternalStore,
  type ComponentType,
  type PointerEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { PanelAdjuntar } from "./adjuntar/PanelAdjuntar";
import { PanelNotas } from "./notas/PanelNotas";
import { PanelRedes } from "./publicaciones/PanelRedes";
import { EstucheDibujo } from "./EstucheDibujo";
import type { IdFlecha } from "./flechas/catalogo";
import { getFlechaElegida } from "./flechas/eleccion";
import { flechaDeEstado, ponerFlecha } from "./flechas/herramienta";
import { PanelFlechas } from "./flechas/PanelFlechas";
import { PanelFormas } from "./formas/CuadriculaFormas";
import { PanelLaser } from "./laser/PanelLaser";
import { atajoLaserActivo, suscribirAtajoLaser } from "./laser/useAtajoLaser";
import { PanelEstilo } from "./formas/PanelEstilo";
import { getFormaElegida } from "./formas/eleccion";
import { esHerramientaForma, HERRAMIENTA_FORMA, ponerForma } from "./formas/herramienta";
import {
  IconoAdjuntar,
  IconoBorrador,
  IconoCandadoAbierto,
  IconoCandadoCerrado,
  IconoDibujo,
  IconoFlecha,
  IconoFormas,
  IconoGrupo,
  IconoLaser,
  IconoNotas,
  IconoRedes,
  IconoSeleccion,
  IconoTexto,
} from "./iconosBarra";

/**
 * La barra de herramientas NUEVA, EN CONSTRUCCIÓN (pedida por Alejandro el
 * 2026-09-27): va justo DEBAJO de la barra de Excalidraw para compararlas.
 * Él irá diciendo, botón a botón, cómo quiere cada uno (lo mejor de Miro y de
 * Canva). Cuando esté como quiere, se quita la de Excalidraw.
 *
 * Por fuera de Excalidraw (Golden Rule #1): se mete DENTRO de su contenedor
 * (portal, como `BotonMisPizarras`) para heredar sus colores y su tema, y cambia
 * de herramienta con su API pública, `setActiveTool`, la misma función que usa
 * su barra. Qué botón está elegido se lee de `activeTool` en cada cambio: las
 * dos barras marcan siempre lo mismo.
 *
 * - Sin números de atajo, y al pasar el ratón sale el NOMBRE EXACTO a la
 *   derecha (como en la maqueta aprobada, opción B «todo en negro»).
 * - Solo en el ORDENADOR y con la barra de Excalidraw en vertical: se coloca
 *   midiendo esa barra (no se supone), 8 px por debajo. En el móvil, en
 *   pantallas bajas (barra en horizontal), en modo zen y en solo lectura, no
 *   sale. En pantallas de poco alto puede pisar el zoom: aceptado mientras sea
 *   temporal (se arregla al quitar la de Excalidraw).
 * - «Notas» abre su panel de 12 colores (components/notas/PanelNotas.tsx): un
 *   color = una nota en el centro, ya escribiendo. Pulsado otra vez, lo cierra.
 * - «Dibujo» abre su estuche (components/EstucheDibujo.tsx), «Formas», la
 *   cuadrícula de las 12 formas (components/formas/, Plan 6), y «Flecha», el
 *   panel con Línea, Recta, Curva y En codo (components/flechas/), con la última
 *   elegida puesta. Pulsados otra vez, vuelven a Selección.
 * - Sin botón «Línea» (2026-09-27, opción A de Alejandro): la línea es una
 *   flecha sin puntas, la primera opción del panel de «Flecha».
 * - «Adjuntar» abre su panel (components/adjuntar/PanelAdjuntar.tsx: imagen,
 *   vídeo, audio y documento) y, pulsado otra vez, lo cierra.
 * - «Redes sociales» (Plan 11), debajo, el suyo (components/publicaciones/
 *   PanelRedes.tsx: pegar el enlace de una publicación). Adjuntar, Notas y
 *   Redes sociales nunca están abiertos a la vez.
 *
 * ⚠️ Se mide con `setTimeout`, NO con `requestAnimationFrame` (Chrome congela
 * rAF en las pestañas ocultas): ver `BotonMisPizarras`.
 */

type Tipo = AppState["activeTool"]["type"];
type Herramienta = Exclude<Tipo, "custom">;

type Boton = {
  nombre: string;
  Icono: ComponentType;
  /** Con cuál de estas herramientas puestas sale el botón como elegido. */
  tipos: readonly Tipo[];
  /**
   * La que pone al pulsarlo (`null`: todavía no hace nada). «formas»: la
   * última forma elegida en la cuadrícula (una de las 4 herramientas de
   * Excalidraw o la propia de las formas de dibujo). «flechas»: la flecha,
   * como la última elegida en su panel.
   */
  herramienta: Herramienta | "formas" | "flechas" | "notas" | "redes" | null;
};

const BOTONES: readonly Boton[] = [
  { nombre: "Selección", Icono: IconoSeleccion, tipos: ["selection"], herramienta: "selection" },
  // el puntero láser (2026-09-28, opción 1 A: debajo de Selección); su panel,
  // components/laser/PanelLaser.tsx
  { nombre: "Láser", Icono: IconoLaser, tipos: ["laser"], herramienta: "laser" },
  { nombre: "Dibujo", Icono: IconoDibujo, tipos: ["freedraw"], herramienta: "freedraw" },
  // elegido: lo decide `esHerramientaForma` (también la herramienta propia)
  { nombre: "Formas", Icono: IconoFormas, tipos: [], herramienta: "formas" },
  // elegido: lo decide `flechaDeEstado` (también la línea de Excalidraw, tecla L)
  { nombre: "Flecha", Icono: IconoFlecha, tipos: [], herramienta: "flechas" },
  { nombre: "Notas", Icono: IconoNotas, tipos: [], herramienta: "notas" },
  { nombre: "Texto", Icono: IconoTexto, tipos: ["text"], herramienta: "text" },
  { nombre: "Borrador", Icono: IconoBorrador, tipos: ["eraser"], herramienta: "eraser" },
  { nombre: "Adjuntar", Icono: IconoAdjuntar, tipos: ["image"], herramienta: "image" },
  // Plan 11: pegar el enlace de una publicación (su panel, components/publicaciones/)
  { nombre: "Redes sociales", Icono: IconoRedes, tipos: [], herramienta: "redes" },
  // Plan 8: la herramienta del marco de Excalidraw, que en la Pizarra es el Grupo
  { nombre: "Grupo", Icono: IconoGrupo, tipos: ["frame"], herramienta: "frame" },
];

const CADA_MS = 50;
const MAX_INTENTOS = 60; // ~3 s buscando la barra de Excalidraw
const HUECO = 8; // px entre las dos barras, y entre la barra y el nombre

type Sitio = { contenedor: HTMLElement; left: number; top: number };
type Estado = { tipo: Tipo; forma: boolean; flecha: IdFlecha | null; bloqueada: boolean; oculta: boolean };
type Nombre = { texto: string; left: number; top: number };

export function BarraHerramientas({ api }: { api: ExcalidrawImperativeAPI | null }) {
  const [sitio, setSitio] = useState<Sitio | null>(null);
  const [estado, setEstado] = useState<Estado>({
    tipo: "selection",
    forma: false,
    flecha: null,
    bloqueada: false,
    oculta: false,
  });
  const [nombre, setNombre] = useState<Nombre | null>(null);
  // La barra en sí: el estuche de Dibujo se coloca midiéndola.
  const [barra, setBarra] = useState<HTMLDivElement | null>(null);
  // Los paneles de «Adjuntar», «Notas» y «Redes sociales» (nunca dos a la vez)
  const [panel, setPanel] = useState<"adjuntar" | "notas" | "redes" | null>(null);
  const cerrarPanel = useCallback(() => setPanel(null), []);
  const adjuntando = panel === "adjuntar";
  const anotando = panel === "notas";

  // Dónde va: debajo de la barra de Excalidraw, midiéndola.
  useEffect(() => {
    let temporizador = 0;
    let intentos = 0;
    let contenedorObservado: HTMLElement | null = null;
    let observada: HTMLElement | null = null;
    // Ventana, barra lateral de Excalidraw… y la propia barra, que cambia de
    // tamaño con el alto de la pantalla (botones de 40, 36 o 32 px).
    const observador = new ResizeObserver(() => {
      window.clearTimeout(temporizador);
      intentos = 0;
      temporizador = window.setTimeout(medir, 0);
    });
    function medir() {
      const contenedor = document.querySelector<HTMLElement>(".excalidraw");
      if (contenedor && contenedorObservado !== contenedor) {
        if (contenedorObservado) observador.unobserve(contenedorObservado);
        observador.observe(contenedor);
        contenedorObservado = contenedor;
      }
      if (contenedor?.classList.contains("excalidraw--mobile")) {
        setSitio(null);
        return; // el observador del contenedor avisa si vuelve a ser de escritorio
      }
      const barra = contenedor?.querySelector<HTMLElement>(".App-toolbar");
      if (!contenedor || !barra) {
        if (++intentos < MAX_INTENTOS) temporizador = window.setTimeout(medir, CADA_MS);
        else setSitio(null);
        return;
      }
      if (observada !== barra) {
        if (observada) observador.unobserve(observada);
        observador.observe(barra);
        observada = barra;
      }
      const c = contenedor.getBoundingClientRect();
      const b = barra.getBoundingClientRect();
      if (b.height <= b.width) {
        setSitio(null); // en horizontal (pantalla baja): aquí no cabe
        return;
      }
      const nuevo: Sitio = {
        contenedor,
        left: Math.round(b.left - c.left),
        top: Math.round(b.bottom - c.top + HUECO),
      };
      setSitio((antes) =>
        antes && antes.contenedor === nuevo.contenedor && antes.left === nuevo.left && antes.top === nuevo.top
          ? antes
          : nuevo,
      );
    }
    temporizador = window.setTimeout(medir, 0);
    return () => {
      window.clearTimeout(temporizador);
      observador.disconnect();
    };
  }, []);

  // Con el láser puesto por su atajo (mantener la L), sin su panel
  const porAtajo = useSyncExternalStore(suscribirAtajoLaser, atajoLaserActivo, atajoLaserActivo);

  // Qué herramienta hay puesta, en cada cambio (también si se elige en la
  // barra de Excalidraw o con un atajo del teclado).
  useEffect(() => {
    if (!api) return;
    const leer = (s: AppState) => {
      const nuevo: Estado = {
        tipo: s.activeTool.type,
        forma: esHerramientaForma(s.activeTool),
        flecha: flechaDeEstado(s),
        bloqueada: s.activeTool.locked,
        oculta: s.zenModeEnabled || s.viewModeEnabled,
      };
      setEstado((antes) =>
        antes.tipo === nuevo.tipo &&
        antes.forma === nuevo.forma &&
        antes.flecha === nuevo.flecha &&
        antes.bloqueada === nuevo.bloqueada &&
        antes.oculta === nuevo.oculta
          ? antes
          : nuevo,
      );
    };
    leer(api.getAppState());
    return api.onChange((_, s) => leer(s));
  }, [api]);

  if (!sitio || !api || estado.oculta) return null;

  const elegir = (herramienta: Herramienta | "formas" | "flechas" | "notas" | "redes") => {
    if (herramienta === "formas") {
      if (estado.forma) api.setActiveTool({ type: "selection" });
      else ponerForma(api, getFormaElegida());
    } else if (herramienta === "flechas") {
      if (estado.flecha) api.setActiveTool({ type: "selection" });
      else ponerFlecha(api, getFlechaElegida());
    } else if ((herramienta === "freedraw" || herramienta === "laser") && estado.tipo === herramienta) {
      api.setActiveTool({ type: "selection" });
    } else if (herramienta === "image" || herramienta === "notas" || herramienta === "redes") {
      // Su panel; el lápiz, las formas… se sueltan (el panel se cerraría solo)
      const cual = herramienta === "image" ? "adjuntar" : herramienta;
      const abierto = panel === cual;
      if (!abierto && api.getAppState().activeTool.type !== "selection") api.setActiveTool({ type: "selection" });
      setPanel(abierto ? null : cual);
    } else {
      api.setActiveTool({ type: herramienta });
    }
  };

  // Lo mismo que su candado (`App.toggleLock`): al soltarlo vuelve a Selección.
  // Adjuntar se cambia por Selección al bloquear: volver a ponerla abriría otra
  // vez la ventana de elegir archivo.
  const alternarBloqueo = () => {
    const { activeTool } = api.getAppState();
    if (activeTool.locked) {
      api.setActiveTool({ type: "selection", locked: false });
      return;
    }
    // la herramienta propia de las formas de dibujo sí se queda (Plan 6)
    if (activeTool.type === "custom" && activeTool.customType === HERRAMIENTA_FORMA) {
      api.setActiveTool({ type: "custom", customType: HERRAMIENTA_FORMA, locked: true });
      return;
    }
    const tipo = activeTool.type === "image" || activeTool.type === "custom" ? "selection" : activeTool.type;
    api.setActiveTool({ type: tipo, locked: true });
  };

  const mostrarNombre = (e: PointerEvent<HTMLButtonElement>, texto: string) => {
    const c = sitio.contenedor.getBoundingClientRect();
    const b = e.currentTarget.getBoundingClientRect();
    const barra = e.currentTarget.parentElement?.getBoundingClientRect() ?? b;
    setNombre({ texto, left: Math.round(barra.right - c.left + HUECO), top: Math.round(b.top + b.height / 2 - c.top) });
  };

  const boton = (
    texto: string,
    elegido: boolean,
    alPulsar: (() => void) | null,
    icono: ReactNode,
  ) => (
    <button
      key={texto}
      type="button"
      className="pizarra-barra__boton"
      aria-label={texto}
      aria-pressed={elegido}
      // Sin quitarle el foco al lienzo: con el foco en el botón, la barra
      // espaciadora (mover el tablero en Excalidraw) lo volvería a pulsar.
      onMouseDown={(e) => e.preventDefault()}
      onPointerEnter={(e) => mostrarNombre(e, texto)}
      onPointerLeave={() => setNombre(null)}
      onClick={() => {
        alPulsar?.();
        // Como su barra (`App.focusContainer`): el foco, al lienzo, para que
        // los atajos (P, Escape…) funcionen justo después. Sin esto, con la
        // página recién abierta, no llegaban a Excalidraw (medido).
        sitio.contenedor.focus({ preventScroll: true });
      }}
    >
      {icono}
    </button>
  );

  return createPortal(
    <>
      <div
        ref={setBarra}
        className="pizarra-barra"
        // Excalidraw la aparta al encajar (vendor `pizarraMargenes`)
        data-pizarra-izquierda=""
        role="toolbar"
        aria-label="Herramientas"
        aria-orientation="vertical"
        // la herramienta puesta, para el CSS (con «Texto», sin el panel de Excalidraw)
        data-herramienta={estado.tipo}
        style={{ left: sitio.left, top: sitio.top }}
      >
        {boton(
          "Bloquear",
          estado.bloqueada,
          alternarBloqueo,
          estado.bloqueada ? <IconoCandadoCerrado /> : <IconoCandadoAbierto />,
        )}
        <div className="pizarra-barra__separador" />
        {BOTONES.map(({ nombre: texto, Icono, tipos, herramienta }) =>
          boton(
            texto,
            herramienta === "formas"
              ? estado.forma
              : herramienta === "flechas"
                ? estado.flecha !== null
                : herramienta === "image"
                  ? adjuntando || tipos.includes(estado.tipo)
                  : herramienta === "notas"
                    ? anotando
                    : herramienta === "redes"
                      ? panel === "redes"
                      : tipos.includes(estado.tipo),
            herramienta ? () => elegir(herramienta) : null,
            <Icono />,
          ),
        )}
      </div>
      {estado.tipo === "freedraw" && barra && (
        <EstucheDibujo api={api} contenedor={sitio.contenedor} barra={barra} />
      )}
      {estado.tipo === "laser" && !porAtajo && barra && (
        <PanelLaser contenedor={sitio.contenedor} barra={barra} />
      )}
      {estado.forma && barra && (
        <PanelFormas api={api} contenedor={sitio.contenedor} barra={barra}>
          {/* los interruptores «Relleno» y «Borde» de las formas nuevas */}
          <PanelEstilo api={api} />
        </PanelFormas>
      )}
      {estado.flecha && barra && (
        <PanelFlechas api={api} contenedor={sitio.contenedor} barra={barra} elegida={estado.flecha} />
      )}
      {adjuntando && barra && (
        <PanelAdjuntar api={api} contenedor={sitio.contenedor} barra={barra} alCerrar={cerrarPanel} />
      )}
      {anotando && barra && <PanelNotas api={api} contenedor={sitio.contenedor} barra={barra} alCerrar={cerrarPanel} />}
      {panel === "redes" && barra && (
        <PanelRedes api={api} contenedor={sitio.contenedor} barra={barra} alCerrar={cerrarPanel} />
      )}
      {nombre && (
        <span className="pizarra-barra__nombre" style={{ left: nombre.left, top: nombre.top }} aria-hidden="true">
          {nombre.texto}
        </span>
      )}
    </>,
    sitio.contenedor,
  );
}
