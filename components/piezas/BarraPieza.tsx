"use client";

import {
  getCommonBounds,
  PIZARRA_LETRA_PIEZAS,
  pizarraAltoProgreso,
  pizarraGraficoConResaltado,
  pizarraGraficoDe,
  pizarraPiezaDe,
  pizarraTablaDe,
  pizarraTamGrafico,
  type PizarraGrafico,
  type PizarraPieza,
} from "@excalidraw/excalidraw";
import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { IconChevronDown, IconDots } from "@tabler/icons-react";
import {
  Fragment,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { puedeAlinear } from "../formas/alinear";
import { IconoGrosor, PanelRelleno } from "../formas/BarraForma";
import { Colores, useColoresUsados } from "../formas/Colores";
import { useNombreAlPasar } from "../formas/NombreAlPasar";
import { IconoAlinear, VentanitaAlinear } from "../formas/VentanitaAlinear";
import { IconoGrafico, TIPOS_GRAFICO } from "../graficos/IconosGrafico";
import { VentanitaDatos } from "../graficos/VentanitaDatos";
import { GROSORES } from "../iconos/categorias";
import { cargarDuotono, grosorDeIcono, prepararIconos, rellenoDeIcono, tieneDentro } from "../iconos/relleno";
import { IconoCandadoAbierto, IconoGrupo } from "../iconosBarra";
import { botonesTabla, ListaTabla, VentanaTabla, type VentanitaTabla } from "../tabla/ControlesTabla";
import { temaElegido } from "../temas/eleccion";
import { bordesDe } from "../temas/paletas";
import { getTablaEditando, suscribirTablaEditando } from "../tabla/editando";
import { getSeleccionTabla, suscribirSeleccionTabla } from "../tabla/seleccion";
import { cambiarPiezas } from "./insertar";
import { ACCION_QUITAR_RESALTADO, opcionesMas } from "../comunes/menuMas";
import { abreUnaLista, esCasillaDe } from "../comunes/escape";
import { useDeslizar } from "../comunes/useDeslizar";
import { ListaLetra } from "../comunes/ListaDesplegable";
import { SelectorTamano } from "../formas/SelectorTamano";
import "./piezas.css";
import { getPedidoPieza, pedirVentanitaPieza, suscribirPedidoPieza } from "./pedido";
import { useEncajarAbiertos } from "../comunes/encajar";

/**
 * La barra de ENCIMA de una pieza de «Más elementos» (Plan 13: icono, gráfico,
 * tabla), con el mismo aspecto y el mismo sitio que la de las formas
 * (components/formas/BarraForma.tsx: 48 px encima y centrada; si no cabe,
 * debajo). La de las formas no sale con piezas (`esPieza`).
 *
 * - ICONO: Relleno y Borde, como una forma (2026-09-29): el grosor (los 4 de
 *   Phosphor: se cambian sus trazos) va dentro de «Borde».
 * - GRÁFICO: Tipo y Datos (con el color de cada dato y las paletas dentro:
 *   2026-09-29, opción B), y Letra y Tamaño (con «Auto»), los de los textos.
 * - TABLA: lo suyo (components/tabla/ControlesTabla.tsx): Relleno, Borde, lo
 *   del texto (Letra, Tamaño, Formato, Alinear el texto y Color del texto, los
 *   de los textos) y «Modo datos».
 * - Y siempre, con 2 o más: «Agrupar» y «Alinear y repartir»; Bloquear y «⋯»
 *   (duplicar, eliminar, delante, detrás).
 *
 * Cada cambio, UN paso de deshacer. En el móvil (Plan 21, opción B), la misma
 * barra ABAJO, en el sitio de la de herramientas, como la de las formas. Algo
 * bloqueado: la barra de las formas (solo el candado).
 */

const HUECO_ARRIBA = 48;
const HUECO_ABAJO = 64;
const MARGEN = 8;

type Ventanita = "relleno" | "borde" | "tipo" | "datos" | "alinear" | "mas" | VentanitaTabla;

type Info = { contenedor: HTMLElement; piezas: ExcalidrawElement[]; tipo: PizarraPieza; movil: boolean };

const sinFoco = (e: { preventDefault: () => void }) => e.preventDefault();

/** Lo común de todas las piezas elegidas (o `null` si varía). */
const comunDe = <T,>(piezas: readonly ExcalidrawElement[], leer: (e: ExcalidrawElement) => T): T | null => {
  const primero = leer(piezas[0]);
  return piezas.every((e) => leer(e) === primero) ? primero : null;
};

function leerInfo(api: ExcalidrawImperativeAPI): Info | null {
  const contenedor = document.querySelector<HTMLElement>(".excalidraw");
  if (!contenedor) return null;
  const s = api.getAppState();
  if (
    s.zenModeEnabled ||
    s.viewModeEnabled ||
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
  if (!ids.length) return null;
  const porId = new Map(api.getSceneElements().map((e) => [e.id, e] as const));
  const piezas = ids.map((id) => porId.get(id)).filter((e) => !!e) as ExcalidrawElement[];
  const tipo = pizarraPiezaDe(piezas[0]);
  if (!tipo || !piezas.every((e) => pizarraPiezaDe(e) === tipo) || piezas.every((e) => e.locked)) return null;
  if (piezas.some((e) => e.locked)) return null;
  return { contenedor, piezas, tipo, movil: contenedor.classList.contains("excalidraw--mobile") };
}

const clave = (api: ExcalidrawImperativeAPI, info: Info | null) => {
  if (!info) return "";
  const s = api.getAppState();
  return [info.piezas.map((e) => `${e.id}:${e.version}`).join(","), s.scrollX, s.scrollY, s.zoom.value, info.movil].join("|");
};

export function BarraPieza({ api }: { api: ExcalidrawImperativeAPI | null }) {
  const [, setVersion] = useState("");
  useEffect(() => {
    if (!api) return;
    let ultima = "";
    const mirar = () => {
      const nueva = clave(api, leerInfo(api));
      if (nueva !== ultima) {
        ultima = nueva;
        setVersion(nueva);
      }
    };
    mirar();
    // Plan 21: al pasar a móvil (o volver), Excalidraw cambia su clase sin avisar
    const contenedor = document.querySelector<HTMLElement>(".excalidraw");
    const clase = new MutationObserver(mirar);
    if (contenedor) clase.observe(contenedor, { attributes: true, attributeFilter: ["class"] });
    const quitar = api.onChange(mirar);
    return () => {
      clase.disconnect();
      quitar();
    };
  }, [api]);
  // escribiendo en la tabla, su barra no (lo de la barra cambiaría la tabla
  // mientras el editor tiene la suya)
  const editando = useSyncExternalStore(suscribirTablaEditando, getTablaEditando, () => null);
  if (!api) return null;
  const info = leerInfo(api);
  if (!info || (editando && info.piezas.some((p) => p.id === editando.id))) return null;
  return createPortal(<Barra api={api} info={info} />, info.contenedor);
}

function Barra({ api, info }: { api: ExcalidrawImperativeAPI; info: Info }) {
  const { piezas, tipo, contenedor } = info;
  const primera = piezas[0];
  const [ventana, setVentana] = useState<{ de: string; cual: Ventanita } | null>(null);
  // el doble clic en un gráfico abre sus datos (components/piezas/CapaPiezas.tsx)
  const pedido = useSyncExternalStore(suscribirPedidoPieza, getPedidoPieza, () => null);
  // AU-14 (auditoría 3): la ventanita es de ESTA selección entera (no solo de la primera)
  const firma = piezas.map((e) => e.id).join(",");
  const abierta =
    ventana?.de === firma ? ventana.cual : pedido?.id === primera.id ? (pedido.ventanita as Ventanita) : null;
  const setAbierta = (v: Ventanita | null) => {
    if (getPedidoPieza()) pedirVentanitaPieza(null);
    setVentana(v ? { de: firma, cual: v } : null);
  };
  const [pos, setPos] = useState<{ left: number; top: number; encima: boolean } | null>(null);
  const [nombre, setNombre] = useState<{ texto: string; left: number } | null>(null);
  const barra = useRef<HTMLDivElement>(null);
  // la barra como estado también, para deslizarla (Plan 21, en el móvil)
  const [elBarra, setElBarra] = useState<HTMLDivElement | null>(null);
  const ponerBarra = useCallback((el: HTMLDivElement | null) => {
    barra.current = el;
    setElBarra(el);
  }, []);
  // AU-1 / AU-11: lo que se abre en la barra, siempre a la vista (la misma pieza que BarraForma)
  useEncajarAbiertos(barra);
  // Plan 21: en el móvil se desliza con el dedo; por qué lado hay más, en `data-mas`
  useDeslizar(info.movil ? elBarra : null, true, (mas) => {
    const b = barra.current;
    if (!b) return;
    if (mas) b.dataset.mas = mas;
    else delete b.dataset.mas;
  });
  const nombres = useNombreAlPasar();
  const ids = piezas.map((e) => e.id);
  // «Ya usados», solo con una ventanita abierta (AU-31)
  const usados = useColoresUsados(api, abierta !== null);
  // las casillas elegidas de la tabla (components/tabla/CapaTabla.tsx)
  const seleccion = useSyncExternalStore(suscribirSeleccionTabla, getSeleccionTabla, () => null);
  // (con varias tablas elegidas, ninguna: lo de la barra va a las tablas enteras)
  const casillas = piezas.length === 1 && seleccion && seleccion.id === primera.id ? seleccion.casillas : null;


  // Escape y un clic fuera cierran la ventanita
  useEffect(() => {
    if (!abierta) return;
    const tecla = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      // en una casilla, Escape es suyo: deja lo escrito como estaba (y sale de
      // ella); el siguiente Escape ya cierra la ventanita
      if (esCasillaDe(e.target, barra.current)) return;
      e.stopPropagation();
      setVentana(null);
      pedirVentanitaPieza(null);
    };
    const fuera = (e: PointerEvent) => {
      if (barra.current && (!barra.current.contains(e.target as Node) || abreUnaLista(e.target))) {
        setVentana(null);
        pedirVentanitaPieza(null);
      }
    };
    document.addEventListener("keydown", tecla, true);
    document.addEventListener("pointerdown", fuera, true);
    return () => {
      document.removeEventListener("keydown", tecla, true);
      document.removeEventListener("pointerdown", fuera, true);
    };
  }, [abierta]);

  // Dónde va: como la barra de las formas
  const s = api.getAppState();
  const z = s.zoom.value;
  const [x1, y1, x2, y2] = getCommonBounds(piezas);
  const centro = ((x1 + x2) / 2 + s.scrollX) * z;
  const arriba = (y1 + s.scrollY) * z;
  const abajo = (y2 + s.scrollY) * z;
  useLayoutEffect(() => {
    const b = barra.current;
    // Plan 21: en el móvil no va encima de lo elegido: abajo, por CSS
    if (!b || info.movil) return;
    const alto = b.offsetHeight;
    const ancho = b.offsetWidth;
    const encima = arriba - HUECO_ARRIBA - alto >= MARGEN;
    // AU-1: si tampoco cabe debajo, dentro de la pizarra (la misma regla que BarraForma)
    const top = Math.round(
      encima
        ? arriba - HUECO_ARRIBA - alto
        : Math.min(abajo + HUECO_ABAJO, Math.max(MARGEN, contenedor.clientHeight - alto - MARGEN)),
    );
    const maximo = contenedor.clientWidth - MARGEN - ancho;
    const izquierda = Math.min(Math.max(centro - ancho / 2, MARGEN), Math.max(MARGEN, maximo));
    const left = Math.round(izquierda + ancho / 2);
    setPos((p) => (p && p.left === left && p.top === top && p.encima === encima ? p : { left, top, encima }));
  }, [centro, arriba, abajo, contenedor, tipo, piezas.length, info.movil]);

  const alLienzo = () => contenedor.focus({ preventScroll: true });
  type NombreAccion = Parameters<typeof api.pizarraEjecutarAccion>[0];
  const accion = (nombreAccion: string, valor?: unknown) => {
    api.pizarraEjecutarAccion(nombreAccion as NombreAccion, valor, ids);
  };
  const abrir = (v: Ventanita) => () => setAbierta(abierta === v ? null : v);
  const mostrarNombre = (e: ReactPointerEvent<HTMLElement>, etiqueta: string) => {
    // la barra, por el botón (no por su ref: se pasa a las listas, que la
    // llamarían desde un render según el lint)
    const b = e.currentTarget.closest(".pizarra-barra-pieza")?.getBoundingClientRect();
    const r = e.currentTarget.getBoundingClientRect();
    if (!b || e.pointerType !== "mouse" || info.movil) return;
    setNombre({ texto: etiqueta, left: r.left - b.left + r.width / 2 });
  };
  const boton = (
    etiqueta: string,
    icono: ReactNode,
    alPulsar: () => void,
    opciones: { ventanita?: Ventanita; texto?: boolean; pulsado?: boolean; apagado?: string; ancho?: boolean } = {},
  ) => (
    <button
      key={etiqueta}
      type="button"
      className={`pizarra-barra-forma__boton${opciones.ancho ? " pizarra-barra-forma__boton--ancho" : ""}${
        opciones.texto ? " pizarra-barra-forma__boton--texto" : ""
      }`}
      aria-label={opciones.apagado ? `${etiqueta}: ${opciones.apagado}` : etiqueta}
      aria-disabled={opciones.apagado ? true : undefined}
      aria-pressed={opciones.pulsado ?? (opciones.ventanita ? abierta === opciones.ventanita : undefined)}
      aria-expanded={opciones.ventanita ? abierta === opciones.ventanita : undefined}
      onMouseDown={sinFoco}
      onPointerEnter={(e) => mostrarNombre(e, opciones.apagado ? `${etiqueta}: ${opciones.apagado}` : etiqueta)}
      onPointerLeave={() => setNombre(null)}
      onClick={() => {
        setNombre(null);
        if (!opciones.apagado) alPulsar();
      }}
    >
      {icono}
    </button>
  );

  // ── Icono: «Relleno» y «Borde», como una forma (2026-09-29, opción 1 A) ──
  // (components/iconos/relleno.ts: la parte de dentro y los iconos de antes)
  const esIcono = tipo === "icono";
  const bordeIcono = primera.strokeColor;
  const rellenoIcono = esIcono ? rellenoDeIcono(primera) : null;
  const grosorIcono = esIcono ? grosorDeIcono(primera) : null;
  const [duotono, setDuotono] = useState<Awaited<ReturnType<typeof cargarDuotono>> | null>(null);
  useEffect(() => {
    if (!esIcono) return;
    let vivo = true;
    cargarDuotono()
      .then((d) => vivo && setDuotono(d))
      .catch(() => {});
    return () => {
      vivo = false;
    };
  }, [esIcono]);
  // los 2 iconos sin parte de dentro («señal vacía» y «wifi vacío»)
  const sinDentro = esIcono && !!duotono && !piezas.some((e) => tieneDentro(duotono, e));
  /** Cambiar el grosor o el relleno de los iconos elegidos: UN paso de deshacer. */
  const cambiarIconos = async ({ peso, relleno }: { peso?: string; relleno?: string }) => {
    const cambios = await prepararIconos(piezas, peso);
    cambiarPiezas(api, ids, (e) => {
      const c = cambios.get(e.id);
      return c ? { ...c, ...(relleno !== undefined ? { backgroundColor: relleno } : {}) } : null;
    });
  };

  // ── Gráfico ──
  const grafico = tipo === "grafico" ? pizarraGraficoDe(primera) : null;
  const cambiarGrafico = (cambio: Partial<PizarraGrafico>) =>
    cambiarPiezas(api, ids, (e) => {
      const g = pizarraGraficoDe(e);
      if (!g) return null;
      const customData = { ...e.customData, pizarraGrafico: { ...e.customData?.pizarraGrafico, ...cambio } };
      const nuevo = pizarraGraficoDe({ type: "rectangle", customData });
      if (!nuevo || nuevo.tipo !== "progreso") return { customData };
      // la barra de progreso lleva una barra por dato, cada una en su franja:
      // al añadir o quitar datos, el gráfico crece o encoge una franja (así las
      // barras no se aprietan). Y siempre, lo que pide su letra: cada letrero
      // cabe entero (2026-09-29; al pasar A progreso, al cambiar el tamaño…)
      const antes = Math.max(1, g.datos.length);
      const despues = Math.max(1, nuevo.datos.length);
      const alto = g.tipo === "progreso" && despues !== antes ? (e.height / antes) * despues : e.height;
      return { customData, height: Math.max(alto, pizarraAltoProgreso(nuevo, e.width)) };
    });
  // Letra y Tamaño (los de los textos, 2026-09-29). «Auto»: el que le toca por su tamaño
  const letraGrafico =
    tipo === "grafico" ? comunDe(piezas, (e) => pizarraGraficoDe(e)?.letra ?? PIZARRA_LETRA_PIEZAS) : null;
  const tamGrafico =
    tipo === "grafico"
      ? comunDe(piezas, (e) => {
          const g = pizarraGraficoDe(e);
          return g?.tam === undefined ? 0 : g.tam;
        })
      : null;
  const tamAhora = grafico ? Math.round(pizarraTamGrafico(grafico, primera.width, primera.height)) : 0;

  // ── Alinear (con 2 o más) ──
  const alinear = puedeAlinear(piezas, false);

  let ventanita: ReactNode = null;
  switch (abierta) {
    case "relleno":
      ventanita = (
        <PanelRelleno
          relleno={rellenoIcono}
          usados={usados}
          alCambiar={(color) => {
            void cambiarIconos({ relleno: color });
            alLienzo();
          }}
          alPrevisualizar={(color) =>
            api.pizarraEjecutarAccion("pizarraRelleno" as NombreAccion, { color }, ids, { provisional: true })
          }
        />
      );
      break;
    case "borde":
      // como el «Borde» de una forma, con los 4 grosores del icono (Phosphor
      // no trae más: sin barra ni casilla) y sin «Sin borde» (se quedaría sin
      // líneas)
      ventanita = (
        <>
          <div className="pizarra-estuche__titulo">Grosor</div>
          <div className="pizarra-barra-forma__opciones">
            {GROSORES.map((g, n) => (
              <button
                key={g.id}
                type="button"
                className="pizarra-estuche__grosor"
                aria-label={g.nombre}
                data-nombre={g.nombre}
                aria-pressed={grosorIcono === g.id}
                onMouseDown={sinFoco}
                onClick={() => {
                  if (g.id !== grosorIcono) void cambiarIconos({ peso: g.id });
                  alLienzo();
                }}
              >
                <IconoGrosor grosor={[1, 2, 4, 8][n] ?? 2} />
              </button>
            ))}
          </div>
          <div className="pizarra-estuche__titulo">Color del borde</div>
          <Colores
            colores={bordesDe(temaElegido())}
            elegido={bordeIcono}
            lista="comun"
            usados={usados}
            alElegir={(color) => {
              accion("pizarraColorBorde", { color });
              alLienzo();
            }}
          />
        </>
      );
      break;
    case "tipo":
      ventanita = (
        <div className="pizarra-barra-forma__menu" role="menu">
          {TIPOS_GRAFICO.map((t) => (
            <button
              key={t.id}
              type="button"
              role="menuitemradio"
              aria-checked={grafico?.tipo === t.id}
              onMouseDown={sinFoco}
              onClick={() => {
                if (grafico?.tipo !== t.id) cambiarGrafico({ tipo: t.id });
                setAbierta(null);
                alLienzo();
              }}
            >
              <IconoGrafico tipo={t.id} />
              <span>{t.nombre}</span>
            </button>
          ))}
        </div>
      );
      break;
    case "datos":
      ventanita = grafico && piezas.length === 1 && (
        <VentanitaDatos grafico={grafico} usados={usados} alCambiar={cambiarGrafico} />
      );
      break;
    case "alinear":
      ventanita = (
        <VentanitaAlinear
          puede={alinear}
          alPulsar={(a) => {
            api.pizarraEjecutarAccion(a as NombreAccion);
            alLienzo();
          }}
        />
      );
      break;
    case "mas":
      ventanita = (
        <div className="pizarra-barra-forma__menu" role="menu">
          {/* el mismo «⋯» que el de las formas (components/comunes/menuMas.tsx) */}
          {opcionesMas({ quitarResaltado: tipo === "grafico" && piezas.some((e) => pizarraGraficoConResaltado(pizarraGraficoDe(e) ?? {})) }).map((o) => (
            <button
              key={o.accion}
              type="button"
              role="menuitem"
              className={o.peligro ? "pizarra-menu__peligro" : undefined}
              onMouseDown={sinFoco}
              onClick={() => {
                setAbierta(null);
                if (o.accion === ACCION_QUITAR_RESALTADO) {
                  // lo que resaltó el subrayador en los textos del gráfico (Plan 23): UN paso de deshacer
                  cambiarPiezas(api, ids, (e) => {
                    const g = e.customData?.pizarraGrafico;
                    if (!g || !("resaltados" in g)) return null;
                    const resto = { ...g };
                    delete resto.resaltados;
                    return { customData: { ...e.customData, pizarraGrafico: resto } };
                  });
                } else {
                  accion(o.accion);
                }
                alLienzo();
              }}
            >
              {o.icono}
              <span>{o.texto}</span>
            </button>
          ))}
        </div>
      );
      break;
    default:
      if (abierta && tipo === "tabla") {
        ventanita = (
          <VentanaTabla
            api={api}
            ids={ids}
            tabla={pizarraTablaDe(primera)}
            cual={abierta as VentanitaTabla}
            casillas={casillas}
            usados={usados}
            alCerrar={() => setAbierta(null)}
          />
        );
      }
  }

  const sitio = info.movil
    ? undefined // Plan 21: en el móvil, abajo (lo pone el CSS con `data-movil`)
    : pos
      ? { left: pos.left, top: pos.top }
      : { left: centro, top: arriba, visibility: "hidden" as const };
  // las mismas anchas que en la barra de las formas: «Formato» ancha como la
  // de un texto (AU-2, auditoría 3: 226 en todas) y «Alinear el texto»
  // estrecha, como la de un texto
  const ancha =
    ["relleno", "borde", "datos", "alinear"].includes(abierta ?? "") ||
    (tipo === "tabla" && !!abierta && !["alinearTabla", "mas"].includes(abierta));

  return (
    <div
      ref={ponerBarra}
      className="pizarra-barra-forma pizarra-barra-pieza"
      role="toolbar"
      aria-label={tipo === "icono" ? "Icono" : tipo === "grafico" ? "Gráfico" : "Tabla"}
      data-debajo={pos && !pos.encima ? true : undefined}
      // Plan 21: en el móvil, abajo, deslizando, y apartada al encajar (`pizarraMargenes`)
      data-movil={info.movil || undefined}
      data-pizarra-abajo={info.movil ? "" : undefined}
      style={sitio}
    >
      {esIcono && (
        <>
          {boton(
            "Relleno (color de dentro)",
            <span
              className={`pizarra-barra-forma__muestra${
                !rellenoIcono || rellenoIcono === "transparent" ? " pizarra-barra-forma__muestra--sin" : ""
              }`}
              style={{ "--pizarra-color": rellenoIcono ?? "transparent" } as CSSProperties}
            />,
            abrir("relleno"),
            { ventanita: "relleno", apagado: sinDentro ? "este icono no tiene parte de dentro" : undefined },
          )}
          {boton(
            "Borde (color de la raya)",
            <span className="pizarra-barra-forma__aro" style={{ "--pizarra-color": bordeIcono } as CSSProperties} />,
            abrir("borde"),
            { ventanita: "borde" },
          )}
        </>
      )}
      {tipo === "grafico" && grafico && (
        <>
          {boton(
            "Tipo de gráfico",
            <>
              <IconoGrafico tipo={grafico.tipo} />
              <IconChevronDown className="pizarra-barra-forma__flecha" />
            </>,
            abrir("tipo"),
            { ventanita: "tipo", ancho: true },
          )}
          {/* «Datos» es de UN gráfico: con varios elegidos, lo de uno machacaría los
              demás; apagado y con su motivo (decisión 4 A) */}
          {boton("Datos", <span className="pizarra-barra-pieza__texto">Datos</span>, abrir("datos"), {
            ventanita: "datos",
            texto: true,
            apagado: piezas.length === 1 ? undefined : "elige un solo gráfico",
          })}
          <div className="pizarra-barra-forma__separador" />
          <ListaLetra
            valor={letraGrafico}
            alCambiar={(l) => {
              cambiarGrafico({ letra: l });
              alLienzo();
            }}
            alPasar={mostrarNombre}
            alSalir={() => setNombre(null)}
          />
          {/* como el de las notas: «Auto» (el que le toca por su tamaño) o un número */}
          <SelectorTamano
            valor={tamGrafico || tamAhora}
            auto={tamGrafico === 0}
            mezclado={tamGrafico === null}
            alAuto={() => cambiarGrafico({ tam: undefined })}
            alCambiar={(t) => cambiarGrafico({ tam: t })}
            alTerminar={alLienzo}
            alPasar={mostrarNombre}
            alSalir={() => setNombre(null)}
          />
        </>
      )}
      {tipo === "tabla" &&
        botonesTabla(api, ids, pizarraTablaDe(primera), casillas).map((b) => (
          <Fragment key={b.etiqueta}>
            {b.raya && <div className="pizarra-barra-forma__separador" />}
            {b.lista ? (
              <ListaTabla
                api={api}
                ids={ids}
                tabla={pizarraTablaDe(primera)}
                cual={b.lista}
                casillas={casillas}
                alPasar={mostrarNombre}
                alSalir={() => setNombre(null)}
                alLienzo={alLienzo}
              />
            ) : (
              boton(b.etiqueta, b.icono, b.alPulsar ?? (b.ventanita ? abrir(b.ventanita) : () => {}), {
                ventanita: b.ventanita,
                texto: b.texto,
                pulsado: b.pulsado,
              })
            )}
          </Fragment>
        ))}
      <div className="pizarra-barra-forma__separador" />
      {piezas.length >= 2 &&
        boton(
          "Agrupar lo elegido (Ctrl+G)",
          <>
            <IconoGrupo />
            <span>Agrupar</span>
          </>,
          () => {
            api.pizarraEjecutarAccion("wrapSelectionInFrame" as NombreAccion);
            alLienzo();
          },
          { texto: true },
        )}
      {alinear.alinear && boton("Alinear y repartir", <IconoAlinear />, abrir("alinear"), { ventanita: "alinear" })}
      {/* la regla de las rayas de todas las barras: lo propio | Agrupar y
          Alinear | candado y «⋯» */}
      {(piezas.length >= 2 || alinear.alinear) && <div className="pizarra-barra-forma__separador" />}
      {boton("Bloquear (Ctrl+Mayús+L)", <IconoCandadoAbierto />, () => accion("toggleElementLock"))}
      {boton("Más", <IconDots />, abrir("mas"), { ventanita: "mas" })}
      {ventanita && (
        <div
          className="pizarra-barra-forma__ventanita"
          role="dialog"
          aria-label={abierta ?? undefined}
          data-ancha={ancha || undefined}
          {...nombres.props}
        >
          {ventanita}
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
