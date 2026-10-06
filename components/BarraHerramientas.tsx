"use client";

import type { AppState, ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useState,
  useSyncExternalStore,
  type ComponentType,
  type PointerEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { PanelAdjuntar } from "./adjuntar/PanelAdjuntar";
import { AnilloGoma, PanelBorrador } from "./borrador/PanelBorrador";
import { getAjustesBorrador, suscribirAjustesBorrador } from "./borrador/ajustesBorrador";
import { avisarBarra } from "./barraSitio";
import { useDeslizar, type LadoMas } from "./comunes/useDeslizar";
import { useMovil } from "./comunes/useMovil";
import { useTeclado } from "./comunes/useTeclado";
import { PanelRedes } from "./publicaciones/PanelRedes";
import { PanelMas } from "./masElementos/PanelMas";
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
  IconoMas,
  IconoRedes,
  IconoSeleccion,
  IconoTexto,
} from "./iconosBarra";

/**
 * LA barra de herramientas de la Pizarra (nació el 2026-09-27 debajo de la de
 * Excalidraw, para compararlas; desde el Plan 12, 2026-09-28, es la ÚNICA: la
 * de Excalidraw se esconde con CSS, app/globals.css).
 *
 * Por fuera de Excalidraw (Golden Rule #1): se mete DENTRO de su contenedor
 * (portal, como `BotonMisPizarras`) para heredar sus colores y su tema, y cambia
 * de herramienta con su API pública, `setActiveTool`. Qué botón está elegido se
 * lee de `activeTool` en cada cambio: marca lo mismo que los atajos del teclado.
 *
 * Dónde va (Plan 12, elegido por Alejandro sobre maqueta):
 * - Ordenador, portátil y tablet: a la izquierda y CENTRADA en vertical, como
 *   Miro. La coloca el CSS (bloque «La barra de herramientas» de globals.css),
 *   con el alto de la pizarra: así cambia en el mismo cálculo que ella y los
 *   paneles que la miden no llegan antes. Si no cabe, botones de 32 y, si ni
 *   así, se desliza con la rueda.
 * - Móvil (lo que Excalidraw llama móvil: la clase `excalidraw--mobile`): ABAJO,
 *   en horizontal, con los 12 en fila y deslizando con el dedo (B + C);
 *   «Bloquear», el último. Los paneles suben desde abajo como una hoja
 *   (components/panelesIzquierda.ts) y los de Dibujo, Formas, Flecha y Láser se
 *   PLIEGAN al tocar la pizarra; vuelven tocando otra vez su botón.
 *   Plan 25 (2026-10-06, Alejandro): en el ordenador también, pero solo con las
 *   herramientas que se quedan puestas (Láser, Dibujo y Borrador): su panel, fijo,
 *   estorbaba al dibujar. Formas y Flecha no hace falta: acaban al poner una pieza.
 * - No sale en modo zen ni en solo lectura.
 *
 * Los botones: sin números de atajo; al pasar el RATÓN sale el nombre exacto
 * (con el dedo no: se quedaría puesto). «Dibujo», «Formas», «Flecha» y
 * «Láser» abren su panel mientras son la herramienta puesta; «Adjuntar» y
 * «Redes sociales», el suyo (nunca dos a la vez), y cualquier otro botón lo
 * cierra. Sin «Notas» desde el Plan 17 (una forma hace de nota). Sin botón «Línea» (opción A de Alejandro): la línea es una
 * flecha sin puntas, dentro de «Flecha».
 *
 * Y al final, detrás de una raya, el «+» de «Más elementos» (Plan 13, maqueta
 * aprobada 1 B, como el de Miro): su panel (Tabla, Gráfico, Iconos) se abre y
 * se cierra como el de Adjuntar. En el móvil va justo antes de «Bloquear».
 */

type Tipo = AppState["activeTool"]["type"];
type Herramienta = Exclude<Tipo, "custom">;
type Accion = Herramienta | "formas" | "flechas" | "redes" | "mas";

type Boton = {
  nombre: string;
  Icono: ComponentType;
  /** Con cuál de estas herramientas puestas sale el botón como elegido. */
  tipos: readonly Tipo[];
  /**
   * La que pone al pulsarlo. «formas»: la última forma elegida en la
   * cuadrícula (una de las 4 herramientas de Excalidraw o la propia de las
   * formas de dibujo). «flechas»: la flecha, como la última elegida en su panel.
   */
  herramienta: Accion;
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
  // Sin «Notas» desde el Plan 17 (2026-09-30): cualquier forma hace de nota
  { nombre: "Texto", Icono: IconoTexto, tipos: ["text"], herramienta: "text" },
  { nombre: "Borrador", Icono: IconoBorrador, tipos: ["eraser"], herramienta: "eraser" },
  { nombre: "Adjuntar", Icono: IconoAdjuntar, tipos: ["image"], herramienta: "image" },
  // Plan 11: pegar el enlace de una publicación (su panel, components/publicaciones/)
  { nombre: "Redes sociales", Icono: IconoRedes, tipos: [], herramienta: "redes" },
  // Plan 8: la herramienta del marco de Excalidraw, que en la Pizarra es el Grupo
  { nombre: "Grupo", Icono: IconoGrupo, tipos: ["frame"], herramienta: "frame" },
];

const HUECO = 8; // px entre la barra y el nombre

// Plan 25: las herramientas que, en el ORDENADOR, pliegan su panel al tocar la pizarra
// (las que se quedan puestas: el panel fijo tapaba lo que se dibuja). En el móvil
// pliegan también Formas y Flecha.
const PLEGABLES_EN_ORDENADOR: readonly Tipo[] = ["freedraw", "laser", "eraser"];

type Estado = { tipo: Tipo; forma: boolean; flecha: IdFlecha | null; bloqueada: boolean; oculta: boolean };
type Nombre = { texto: string; left: number; top: number; arriba: boolean };

export function BarraHerramientas({ api }: { api: ExcalidrawImperativeAPI | null }) {
  // El contenedor de Excalidraw y, en el móvil, abajo y en horizontal (lo decide
  // Excalidraw: `excalidraw--mobile`; Plan 21, pieza común)
  const { contenedor, movil: horizontal } = useMovil(!!api);
  // Plan 21: lo que tapa el teclado del móvil (la barra de la pieza sube por encima)
  useTeclado(horizontal, contenedor);
  const [estado, setEstado] = useState<Estado>({
    tipo: "selection",
    forma: false,
    flecha: null,
    bloqueada: false,
    oculta: false,
  });
  const [nombre, setNombre] = useState<Nombre | null>(null);
  // La barra en sí (los paneles se colocan midiéndola) y la fila que se desliza
  const [barra, setBarra] = useState<HTMLDivElement | null>(null);
  const [fila, setFila] = useState<HTMLDivElement | null>(null);
  // Los paneles de «Adjuntar», «Redes sociales» y «Más elementos» (nunca dos a
  // la vez)
  const [panel, setPanel] = useState<"adjuntar" | "redes" | "mas" | null>(null);
  const cerrarPanel = useCallback(() => setPanel(null), []);
  const adjuntando = panel === "adjuntar";
  // El panel de la herramienta puesta, plegado: en el móvil (decisión A) el de Dibujo,
  // Formas, Flecha o Láser; en el ordenador (Plan 25), el de Láser, Dibujo o Borrador.
  // Se apunta CON QUÉ herramienta, y al cambiar de herramienta sale abierto.
  const [plegadaCon, setPlegadaCon] = useState<string | null>(null);
  // Deslizando: por qué lado de la fila hay más botones (el difuminado)
  const [mas, setMas] = useState<LadoMas>(null);

  // Con el láser puesto por su atajo (mantener la L), sin su panel
  const porAtajo = useSyncExternalStore(suscribirAtajoLaser, atajoLaserActivo, atajoLaserActivo);
  // Plan 17: el modo del borrador (su nombre al pasar el ratón). Leerlo aquí
  // también pasa los ajustes guardados a Excalidraw al abrir la pizarra: así la
  // tecla E y el borrador del lápiz digital usan lo elegido sin abrir el panel
  const borrador = useSyncExternalStore(suscribirAjustesBorrador, getAjustesBorrador, getAjustesBorrador);

  // Qué herramienta hay puesta, en cada cambio (también con un atajo del teclado)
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

  // Tocar la pizarra pliega el panel de la herramienta puesta (en el ordenador, solo
  // el de Láser, Dibujo y Borrador)
  const clave = `${estado.tipo}|${estado.forma}|${estado.flecha}`;
  const plegada = plegadaCon === clave && (horizontal || PLEGABLES_EN_ORDENADOR.includes(estado.tipo));
  // Al cambiar de herramienta, su panel sale abierto: sin esto, Dibujo → Selección →
  // Dibujo (sin tocar la pizarra entre medias) lo dejaba plegado
  const [clavePrevia, setClavePrevia] = useState(clave);
  if (clavePrevia !== clave) {
    setClavePrevia(clave);
    setPlegadaCon(null);
  }
  useEffect(() => {
    if (!api) return;
    return api.onPointerDown(() => setPlegadaCon(clave));
  }, [api, clave]);

  // Los que se colocan a su lado sin ser hijos suyos (Apuntes, minimapa)
  useLayoutEffect(() => {
    if (barra) avisarBarra();
  }, [barra, horizontal]);

  // Deslizando: por qué lado hay más (el difuminado, `data-mas`); en el móvil,
  // la rueda vertical del ratón la desliza en horizontal; el nombre se quita.
  useDeslizar(fila, horizontal, setMas, () => setNombre(null));

  if (!contenedor || !api || estado.oculta) return null;

  // ¿Es la herramienta que ya está puesta y tiene panel (Dibujo, Formas…)?
  const conPanelPuesta = (herramienta: Accion) =>
    (herramienta === "formas" && estado.forma) ||
    (herramienta === "flechas" && estado.flecha !== null) ||
    ((herramienta === "freedraw" || herramienta === "laser" || herramienta === "eraser") &&
      estado.tipo === herramienta);

  const elegir = (herramienta: Accion) => {
    // En el móvil, tocar la herramienta puesta pliega o abre su panel. En el
    // ordenador (Plan 25), solo la abre, y solo si está plegado: con el panel abierto,
    // tocarla la suelta, como siempre
    if (conPanelPuesta(herramienta) && (horizontal || plegada)) {
      setPlegadaCon(plegada ? null : clave);
      return;
    }
    if (herramienta === "image" || herramienta === "redes" || herramienta === "mas") {
      // Su panel; el lápiz, las formas… se sueltan (el panel se cerraría solo)
      const cual = herramienta === "image" ? "adjuntar" : herramienta;
      const abierto = panel === cual;
      if (!abierto && api.getAppState().activeTool.type !== "selection") api.setActiveTool({ type: "selection" });
      setPanel(abierto ? null : cual);
      return;
    }
    // cualquier otro botón cierra el panel de Adjuntar, Redes o «+»
    setPanel(null);
    if (herramienta === "formas") {
      if (estado.forma) api.setActiveTool({ type: "selection" });
      else ponerForma(api, getFormaElegida());
    } else if (herramienta === "flechas") {
      if (estado.flecha) api.setActiveTool({ type: "selection" });
      else ponerFlecha(api, getFlechaElegida());
    } else if (
      (herramienta === "freedraw" || herramienta === "laser" || herramienta === "eraser") &&
      estado.tipo === herramienta
    ) {
      api.setActiveTool({ type: "selection" });
    } else {
      api.setActiveTool({ type: herramienta });
    }
  };

  // Lo mismo que su candado (`App.toggleLock`): al soltarlo vuelve a Selección.
  // Adjuntar se cambia por Selección al bloquear: volver a ponerla abriría otra
  // vez la ventana de elegir archivo.
  const alternarBloqueo = () => {
    setPanel(null);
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

  // El nombre: solo con RATÓN (con el dedo se quedaría puesto). En vertical, a
  // la derecha de la barra; en horizontal, encima del botón.
  const mostrarNombre = (e: PointerEvent<HTMLButtonElement>, texto: string) => {
    if (e.pointerType !== "mouse" || !barra) return;
    const c = contenedor.getBoundingClientRect();
    const b = e.currentTarget.getBoundingClientRect();
    const r = barra.getBoundingClientRect();
    setNombre(
      horizontal
        ? { texto, left: Math.round(b.left + b.width / 2 - c.left), top: Math.round(r.top - c.top - HUECO), arriba: true }
        : { texto, left: Math.round(r.right - c.left + HUECO), top: Math.round(b.top + b.height / 2 - c.top), arriba: false },
    );
  };

  const boton = (
    texto: string,
    elegido: boolean,
    alPulsar: () => void,
    icono: ReactNode,
    clase = "",
    // Plan 17: el nombre al pasar el ratón, si no es el mismo (el `aria-label`
    // no cambia: `useSitioPanel` busca el botón por él)
    nombreAlPasar = texto,
  ) => (
    <button
      key={texto}
      type="button"
      className={`pizarra-barra__boton${clase}`}
      aria-label={texto}
      aria-pressed={elegido}
      // Sin quitarle el foco al lienzo: con el foco en el botón, la barra
      // espaciadora (mover el tablero en Excalidraw) lo volvería a pulsar.
      onMouseDown={(e) => e.preventDefault()}
      onPointerEnter={(e) => mostrarNombre(e, nombreAlPasar)}
      onPointerLeave={() => setNombre(null)}
      onClick={() => {
        alPulsar();
        // Como hacía su barra (`App.focusContainer`): el foco, al lienzo, para
        // que los atajos (P, Escape…) funcionen justo después. Sin esto, con la
        // página recién abierta, no llegaban a Excalidraw (medido).
        contenedor.focus({ preventScroll: true });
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
        data-orientacion={horizontal ? "horizontal" : "vertical"}
        // Excalidraw la aparta al encajar (vendor `pizarraMargenes`)
        data-pizarra-izquierda={horizontal ? undefined : ""}
        data-pizarra-abajo={horizontal ? "" : undefined}
        // el panel de la herramienta, plegado (lo esconde el CSS)
        data-plegada={plegada ? "" : undefined}
        // por qué lado hay más botones al deslizarla (el difuminado)
        data-mas={mas ?? undefined}
        role="toolbar"
        aria-label="Herramientas"
        aria-orientation={horizontal ? "horizontal" : "vertical"}
      >
        <div ref={setFila} className="pizarra-barra__fila">
          {boton(
            "Bloquear",
            estado.bloqueada,
            alternarBloqueo,
            estado.bloqueada ? <IconoCandadoCerrado /> : <IconoCandadoAbierto />,
            " pizarra-barra__boton--candado",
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
                    : herramienta === "redes"
                      ? panel === "redes"
                      : tipos.includes(estado.tipo),
              () => elegir(herramienta),
              <Icono />,
              "",
              herramienta === "eraser" && borrador.modo === "trozos" ? "Borrador · A trozos" : texto,
            ),
          )}
          {/* Plan 13: «Más elementos», al final y detrás de una raya (1 B) */}
          <div className="pizarra-barra__separador" />
          {boton(
            "Más elementos",
            panel === "mas",
            () => elegir("mas"),
            <IconoMas />,
            " pizarra-barra__boton--mas",
          )}
        </div>
      </div>
      {estado.tipo === "freedraw" && barra && <EstucheDibujo api={api} contenedor={contenedor} barra={barra} />}
      {estado.tipo === "laser" && !porAtajo && barra && <PanelLaser api={api} contenedor={contenedor} barra={barra} />}
      {/* Plan 17: el borrador, «Entero» o «A trozos» (y su círculo junto al ratón) */}
      {estado.tipo === "eraser" && barra && <PanelBorrador contenedor={contenedor} barra={barra} />}
      {estado.tipo === "eraser" && <AnilloGoma api={api} contenedor={contenedor} />}
      {estado.forma && barra && (
        <PanelFormas api={api} contenedor={contenedor} barra={barra}>
          {/* los interruptores «Relleno» y «Borde» de las formas nuevas */}
          <PanelEstilo api={api} />
        </PanelFormas>
      )}
      {estado.flecha && barra && (
        <PanelFlechas api={api} contenedor={contenedor} barra={barra} elegida={estado.flecha} />
      )}
      {adjuntando && barra && (
        <PanelAdjuntar api={api} contenedor={contenedor} barra={barra} alCerrar={cerrarPanel} />
      )}
      {panel === "redes" && barra && (
        <PanelRedes api={api} contenedor={contenedor} barra={barra} alCerrar={cerrarPanel} />
      )}
      {panel === "mas" && barra && (
        <PanelMas api={api} contenedor={contenedor} barra={barra} alCerrar={cerrarPanel} />
      )}
      {nombre && (
        <span
          className="pizarra-barra__nombre"
          data-arriba={nombre.arriba || undefined}
          style={{ left: nombre.left, top: nombre.top }}
          aria-hidden="true"
        >
          {nombre.texto}
        </span>
      )}
    </>,
    contenedor,
  );
}
