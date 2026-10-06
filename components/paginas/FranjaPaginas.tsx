"use client";

import {
  IconArrowBackUp,
  IconArrowForwardUp,
  IconDots,
  IconLayoutBottombar,
  IconLock,
  IconMap,
  IconMaximize,
  IconMinus,
  IconPlus,
  IconX,
} from "@tabler/icons-react";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type PointerEvent as PointerEventReact,
  type ReactNode,
} from "react";
import { useNombreAlPasar } from "@/components/formas/NombreAlPasar";
import { setMinimapaVisible, useMinimapaVisible } from "@/components/minimapa/estado";
import type { PaginaResumen } from "@/lib/tipos-pizarra";
import { MenuPagina, type AccionPagina } from "./MenuPagina";
import type { ControlPaginas } from "./usePaginas";
import { useMiniaturas } from "./useMiniaturas";
import "./paginas.css";
import { PreguntaCopia } from "./PreguntaCopia";

/**
 * La FRANJA de las páginas, abajo del todo (2026-09-28, opción B de la maqueta,
 * calcada de Canva), en dos filas:
 *   1) las miniaturas centradas (la de la vista con el borde de rayas, número y
 *      título abajo a la izquierda, «⋯» al pasar el ratón) y el «+»;
 *   2) a la izquierda el zoom (−, %, +), el minimapa y «Encajar todo» (traídos
 *      de AI Studio, en su mismo orden), deshacer/rehacer y lo que se le pase
 *      (`pie`: los Apuntes y la lista de grupos); en el centro «Página bloqueada»; a la
 *      derecha «1 de 3» y «Páginas», que esconde la fila 1 (se recuerda).
 * Las miniaturas se ordenan arrastrándolas (un hueco de rayas marca dónde
 * caen). En el móvil, una sola fila y sin arrastrar. Está FUERA de Excalidraw
 * (debajo del lienzo): sus colores son los de paginas.css, con el tema que
 * tenga Excalidraw.
 */

const CLAVE_VER = "pizarra-franja-paginas";
const UMBRAL_ARRASTRE = 4; // px: menos es un clic
const MENU_ANCHO = 240;
const AVISO_MS = 8000; // lo que dura «Página eliminada · Deshacer»

// ── Lo que se lee de fuera, sin efectos (useSyncExternalStore) ───────────────

/** Móvil o no: por la VENTANA (como Excalidraw), no por el lienzo (que cambia con la franja). */
const CONSULTA_MOVIL = "(max-width: 729.98px), (max-width: 999.98px) and (max-height: 499.98px)";
const suscribirMovil = (aviso: () => void) => {
  const mq = window.matchMedia(CONSULTA_MOVIL);
  mq.addEventListener("change", aviso);
  return () => mq.removeEventListener("change", aviso);
};
const esMovil = () => window.matchMedia(CONSULTA_MOVIL).matches;

function leerVer(): boolean {
  try {
    return localStorage.getItem(CLAVE_VER) !== "no";
  } catch {
    return true;
  }
}

type Arrastre = {
  id: string;
  /** Dónde se cogió, dentro de la miniatura. */
  dx: number;
  dy: number;
  x: number;
  y: number;
  /** El sitio donde caería (índice en la lista final). */
  destino: number;
};

export function FranjaPaginas({
  api,
  paginas: c,
  pie,
}: {
  api: ExcalidrawImperativeAPI | null;
  paginas: ControlPaginas;
  /** Lo que va en la fila 2 detrás de deshacer/rehacer (la lista de grupos). */
  pie?: ReactNode;
}) {
  const movil = useSyncExternalStore(suscribirMovil, esMovil, () => false);
  const [ver, setVer] = useState(leerVer);
  const verPaginas = ver || movil; // en el móvil, la fila es la franja entera

  // El tema, el zoom y el deshacer: los de Excalidraw, al momento.
  const tema = useSyncExternalStore(
    useCallback((aviso: () => void) => (api ? api.onChange(aviso) : () => {}), [api]),
    () => api?.getAppState().theme ?? "light",
    () => "light",
  );
  // En modo zen, «Apuntes» y «Grupos» se esconden (como hacía su fila de antes)
  const zen = useSyncExternalStore(
    useCallback((aviso: () => void) => (api ? api.onChange(aviso) : () => {}), [api]),
    () => !!api?.getAppState().zenModeEnabled,
    () => false,
  );
  const zoom = useSyncExternalStore(
    useCallback((aviso: () => void) => (api ? api.onScrollChange(aviso) : () => {}), [api]),
    () => api?.getAppState().zoom.value ?? 1,
    () => 1,
  );
  // Una línea de varios puntos a medias, en una pantalla táctil: su «Terminar»
  // (el de Excalidraw iba en el pie que aquí se esconde)
  const lineaATerminar = useSyncExternalStore(
    useCallback((aviso: () => void) => (api ? api.onChange(aviso) : () => {}), [api]),
    () => !!api?.getAppState().multiElement && window.matchMedia("(any-pointer: coarse)").matches,
    () => false,
  );
  // «Encajar todo», apagado con la página vacía (no hay nada que encajar)
  const vacia = useSyncExternalStore(
    useCallback((aviso: () => void) => (api ? api.onChange(aviso) : () => {}), [api]),
    () => !api || api.getSceneElements().length === 0,
    () => true,
  );
  const minimapa = useMinimapaVisible();
  const historial = useSyncExternalStore(
    useCallback((aviso: () => void) => (api ? api.onPizarraHistorial(aviso) : () => {}), [api]),
    () => {
      const h = api?.pizarraHistorial();
      return (h?.deshacer ? 1 : 0) | (h?.rehacer ? 2 : 0);
    },
    () => 0,
  );

  const miniaturas = useMiniaturas({
    api,
    lista: c.lista,
    actual: c.actual,
    dibujoDe: c.dibujoDe,
    versionDibujos: c.versionDibujos,
    activa: verPaginas,
  });

  // ── El orden: el provisional mientras el servidor contesta a «mover» ──────
  const [provisional, setProvisional] = useState<{ base: readonly PaginaResumen[]; ids: string[] } | null>(null);
  const lista: readonly PaginaResumen[] =
    provisional && provisional.base === c.lista
      ? provisional.ids.map((id) => c.lista.find((p) => p.id === id)!).filter(Boolean)
      : c.lista;
  const numero = lista.findIndex((p) => p.id === c.actual) + 1;

  // ── El menú «⋯» ─────────────────────────────────────────────────────────────
  const [menu, setMenu] = useState<{ id: string; estilo: CSSProperties } | null>(null);
  const cerrarMenu = useCallback(() => {
    setMenu(null);
    // el teclado, otra vez a la pizarra (el título tenía el foco)
    document.querySelector<HTMLElement>(".excalidraw")?.focus({ preventScroll: true });
  }, []);
  const abrirMenu = (id: string, boton: HTMLElement) => {
    if (menu?.id === id) {
      setMenu(null);
      return;
    }
    const r = boton.getBoundingClientRect();
    const left = Math.round(Math.min(Math.max(8, r.left + r.width / 2 - MENU_ANCHO / 2), window.innerWidth - MENU_ANCHO - 8));
    setMenu({ id, estilo: { left, bottom: Math.round(window.innerHeight - r.top + 8), width: MENU_ANCHO } });
  };
  const paginaMenu = menu ? c.lista.find((p) => p.id === menu.id) : undefined;

  const alAccion = (id: string, accion: AccionPagina) => {
    const p = c.lista.find((x) => x.id === id);
    if (!p) return;
    switch (accion) {
      case "copiar":
        return void c.copiar(id);
      case "pegar":
        return void c.pegar(id);
      case "duplicar":
        return void c.duplicar(id);
      case "eliminar":
        return void c.eliminar(id);
      case "anadir":
        return void c.crear(id);
      case "bloquear":
        return void c.bloquear(id, !p.bloqueada);
      case "descargar":
        return void c.descargar(id);
      case "enlace":
        return void c.copiarEnlace(id);
    }
  };

  // ── Arrastrar para ordenar (en el ordenador) ────────────────────────────────
  const [arrastre, setArrastre] = useState<Arrastre | null>(null);
  const fila = useRef<HTMLDivElement>(null);

  const alPulsarMiniatura = (e: PointerEventReact<HTMLElement>, id: string) => {
    if (e.button !== 0) return;
    const inicio = { x: e.clientX, y: e.clientY };
    const caja = e.currentTarget.getBoundingClientRect();
    const contenedor = fila.current;
    // Los huecos de la fila (uno por página, siempre los mismos durante el gesto)
    const huecos = contenedor
      ? Array.from(contenedor.querySelectorAll<HTMLElement>("[data-pagina]")).map((el) => {
          const r = el.getBoundingClientRect();
          return r.left + contenedor.scrollLeft + r.width / 2;
        })
      : [];
    let moviendo = false;
    let destino = lista.findIndex((p) => p.id === id);

    const alMover = (ev: PointerEvent) => {
      if (!moviendo) {
        if (movil || Math.hypot(ev.clientX - inicio.x, ev.clientY - inicio.y) < UMBRAL_ARRASTRE) return;
        moviendo = true;
        setMenu(null);
      }
      if (contenedor) {
        // cerca de un borde, la fila se desplaza sola
        const r = contenedor.getBoundingClientRect();
        if (ev.clientX < r.left + 40) contenedor.scrollLeft -= 10;
        else if (ev.clientX > r.right - 40) contenedor.scrollLeft += 10;
        const x = ev.clientX + contenedor.scrollLeft;
        let mejor = 0;
        for (let i = 1; i < huecos.length; i++) {
          if (Math.abs(huecos[i] - x) < Math.abs(huecos[mejor] - x)) mejor = i;
        }
        destino = mejor;
      }
      setArrastre({ id, dx: inicio.x - caja.left, dy: inicio.y - caja.top, x: ev.clientX, y: ev.clientY, destino });
    };
    const alSoltar = (ev: PointerEvent) => {
      window.removeEventListener("pointermove", alMover, true);
      window.removeEventListener("pointerup", alSoltar, true);
      window.removeEventListener("pointercancel", alSoltar, true);
      setArrastre(null);
      const antes = lista.findIndex((p) => p.id === id);
      // Soltar en el MISMO hueco del que se empezó es un clic, aunque se haya movido
      // más de UMBRAL_ARRASTRE (con el dedo, casi siempre): antes no hacía nada
      // y la página no cambiaba (2026-10-06)
      if (!moviendo || destino === antes) {
        if (ev.type === "pointerup") void c.irA(id);
        return;
      }
      if (antes < 0) return;
      const ids = lista.map((p) => p.id).filter((x) => x !== id);
      ids.splice(destino, 0, id);
      setProvisional({ base: c.lista, ids });
      void c.mover(id, destino).then((ok) => {
        if (!ok) setProvisional(null);
      });
    };
    window.addEventListener("pointermove", alMover, true);
    window.addEventListener("pointerup", alSoltar, true);
    window.addEventListener("pointercancel", alSoltar, true);
  };

  // El orden que se ve mientras se arrastra: la arrastrada, en su destino, como hueco
  const vistas: readonly PaginaResumen[] = (() => {
    if (!arrastre) return lista;
    const sin = lista.filter((p) => p.id !== arrastre.id);
    const cogida = lista.find((p) => p.id === arrastre.id);
    if (!cogida) return lista;
    return [...sin.slice(0, arrastre.destino), cogida, ...sin.slice(arrastre.destino)];
  })();

  // ── El aviso de «Página eliminada · Deshacer» se va solo (8 s; con el
  // ratón encima, espera) ─────────────────────────────────────────────────────
  const { aviso, cerrarAviso } = c;
  const [avisoEncima, setAvisoEncima] = useState<string | null>(null); // de qué página
  const esperando = !!aviso && avisoEncima === aviso.paginaId;
  useEffect(() => {
    if (!aviso || esperando) return;
    const t = setTimeout(cerrarAviso, AVISO_MS);
    return () => clearTimeout(t);
  }, [aviso, esperando, cerrarAviso]);

  const cambiarVer = () => {
    const nuevo = !ver;
    setVer(nuevo);
    try {
      localStorage.setItem(CLAVE_VER, nuevo ? "si" : "no");
    } catch {
      // sin almacenamiento: vale para esta vez
    }
  };

  const accion = (nombre: "undo" | "redo" | "zoomIn" | "zoomOut" | "resetZoom") => {
    if (!api) return;
    if ((nombre === "undo" || nombre === "redo") && c.bloqueada) return;
    api.pizarraEjecutarAccion(nombre);
  };

  /** Los botones no se quedan el foco: el teclado sigue siendo de la pizarra. */
  const sinFoco = (e: { preventDefault: () => void }) => e.preventDefault();

  const nombres = useNombreAlPasar();
  const cogida = arrastre ? lista.find((p) => p.id === arrastre.id) : undefined;

  const miniatura = (p: PaginaResumen, n: number, fantasma = false) => {
    const m = miniaturas[p.id];
    const texto = p.titulo ? `${n} · ${p.titulo}` : String(n);
    return (
      <span className="pizarra-franja__dibujo" style={m ? { backgroundColor: m.fondo } : undefined}>
        {m?.url ? (
          // eslint-disable-next-line @next/next/no-img-element -- dibujada aquí mismo (data:), sin nada que optimizar
          <img src={m.url} alt="" draggable={false} />
        ) : null}
        <span className="pizarra-franja__numero" title={fantasma ? undefined : p.titulo || undefined}>
          {texto}
        </span>
        {p.bloqueada ? (
          <span className="pizarra-franja__candado" aria-label="Bloqueada">
            <IconLock />
          </span>
        ) : null}
      </span>
    );
  };

  const filaPaginas = (
    <div
      className="pizarra-franja__paginas"
      ref={fila}
      onWheel={(e) => {
        // la rueda (vertical) desplaza la fila de lado
        if (fila.current && Math.abs(e.deltaY) > Math.abs(e.deltaX)) fila.current.scrollLeft += e.deltaY;
      }}
    >
      <div className="pizarra-franja__carril">
        {vistas.map((p) => {
          const n = lista.findIndex((x) => x.id === p.id) + 1;
          if (arrastre?.id === p.id) {
            return <div key={p.id} data-pagina={p.id} className="pizarra-franja__pagina pizarra-franja__pagina--hueco" />;
          }
          const esActual = p.id === c.actual;
          const conMenu = menu?.id === p.id;
          return (
            <div
              key={p.id}
              data-pagina={p.id}
              className="pizarra-franja__pagina"
              data-actual={esActual || undefined}
              data-menu={conMenu || undefined}
            >
              <button
                type="button"
                className="pizarra-franja__boton-pagina"
                aria-label={`Página ${n}${p.titulo ? `: ${p.titulo}` : ""}`}
                aria-current={esActual ? "page" : undefined}
                onMouseDown={sinFoco}
                onPointerDown={(e) => alPulsarMiniatura(e, p.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    void c.irA(p.id);
                  }
                }}
              >
                {miniatura(p, n)}
              </button>
              <button
                type="button"
                className="pizarra-franja__puntos"
                aria-label={`Opciones de la página ${n}`}
                aria-expanded={conMenu}
                data-nombre="Más opciones"
                onMouseDown={sinFoco}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => abrirMenu(p.id, e.currentTarget)}
              >
                <IconDots />
              </button>
            </div>
          );
        })}
        <button
          type="button"
          className="pizarra-franja__mas"
          aria-label="Añadir una página"
          data-nombre="Añadir una página"
          onMouseDown={sinFoco}
          onClick={() => void c.crear(c.actual)}
        >
          <IconPlus />
        </button>
      </div>
    </div>
  );

  const contador = (
    <span className="pizarra-franja__contador" aria-live="polite">
      {numero} de {lista.length}
    </span>
  );

  return (
    <div
      className="pizarra-franja"
      data-tema={tema}
      data-movil={movil || undefined}
      data-sin-paginas={!verPaginas || undefined}
      onPointerOver={nombres.props.onPointerOver}
      onPointerLeave={nombres.props.onPointerLeave}
    >
      {aviso || c.decision ? (
        // AU-46 (auditoría 3): el que pide decidir va APARTE y se queda hasta
        // que se elige; los demás salen encima (antes lo pisaban y se perdía)
        <div className="pizarra-franja__avisos">
          {c.decision ? (
            // sin «cerrar»: hay que elegir (si no, lo de aquí no se guardaría)
            <div className="pizarra-franja__aviso" role="alert">
              <span>Esta página se borró en otra pestaña</span>
              <button type="button" onMouseDown={sinFoco} onClick={() => void c.recuperarBorrada(c.decision!.paginaId)}>
                Recuperarla
              </button>
              <button type="button" onMouseDown={sinFoco} onClick={() => void c.dejarBorrada(c.decision!.paginaId)}>
                Dejarla borrada
              </button>
            </div>
          ) : null}
          {aviso ? (
            <div
              className="pizarra-franja__aviso"
              role="status"
              onPointerEnter={() => setAvisoEncima(aviso.paginaId)}
              onPointerLeave={() => setAvisoEncima(null)}
            >
              {aviso.tipo === "eliminada" ? (
                <>
                  <span>Página eliminada</span>
                  <button type="button" onMouseDown={sinFoco} onClick={() => void c.deshacerEliminar(aviso.paginaId)}>
                    Deshacer
                  </button>
                </>
              ) : (
                // Plan 13: el tema de colores, en todas las páginas
                <>
                  <span>{aviso.mensaje}</span>
                  <button type="button" onMouseDown={sinFoco} onClick={c.deshacerTodas}>
                    Deshacer
                  </button>
                </>
              )}
              <button
                type="button"
                className="pizarra-franja__cerrar-aviso"
                aria-label="Cerrar el aviso"
                onMouseDown={sinFoco}
                onClick={cerrarAviso}
              >
                <IconX />
              </button>
            </div>
          ) : null}
        </div>
      ) : null}

      {c.duda ? (
        <PreguntaCopia
          key={c.duda.pagina}
          titulo="Esta página cambió en otra pestaña"
          texto={(hace) => `Lo que hiciste aquí (${hace}) no llegó a guardarse. ¿Con cuál te quedas? La otra se pierde.`}
          otra="La de la otra pestaña"
          mia="La mía"
          hora={c.duda.hora}
          clave={c.duda.pagina}
          alElegir={c.resolverDuda}
        />
      ) : null}

      {verPaginas ? (
        <div className="pizarra-franja__fila1">
          {filaPaginas}
          {movil ? contador : null}
        </div>
      ) : null}
      {/* SIEMPRE montada (en el móvil, escondida): lo de `pie` (los Apuntes) no
          se puede desmontar sin perder lo que se está guardando */}
      <div className="pizarra-franja__fila2" hidden={movil}>
            <div className="pizarra-franja__lado">
              <button type="button" className="pizarra-franja__icono" aria-label="Alejar" data-nombre="Alejar" onMouseDown={sinFoco} onClick={() => accion("zoomOut")}>
                <IconMinus />
              </button>
              <button
                type="button"
                className="pizarra-franja__zoom"
                aria-label="Volver al 100 %"
                data-nombre="Volver al 100 %"
                onMouseDown={sinFoco}
                onClick={() => accion("resetZoom")}
              >
                {Math.round(zoom * 100)} %
              </button>
              <button type="button" className="pizarra-franja__icono" aria-label="Acercar" data-nombre="Acercar" onMouseDown={sinFoco} onClick={() => accion("zoomIn")}>
                <IconPlus />
              </button>
              {/* El minimapa (un interruptor) y «Encajar todo», como en AI Studio.
                  En modo zen el minimapa no sale, y su botón tampoco */}
              <button
                type="button"
                className="pizarra-franja__icono"
                aria-label="Minimapa"
                aria-pressed={minimapa}
                data-nombre={minimapa ? "Ocultar minimapa" : "Mostrar minimapa"}
                hidden={zen}
                onMouseDown={sinFoco}
                onClick={() => setMinimapaVisible(!minimapa)}
              >
                <IconMap />
              </button>
              <button
                type="button"
                className="pizarra-franja__icono"
                aria-label="Encajar todo"
                data-nombre="Encajar todo"
                disabled={vacia}
                onMouseDown={sinFoco}
                onClick={() => api?.pizarraEncajarTodo()}
              >
                <IconMaximize />
              </button>
              <span className="pizarra-franja__raya" aria-hidden="true" />
              <button
                type="button"
                className="pizarra-franja__icono"
                aria-label="Deshacer"
                data-nombre="Deshacer"
                disabled={c.bloqueada || !(historial & 1)}
                onMouseDown={sinFoco}
                onClick={() => accion("undo")}
              >
                <IconArrowBackUp />
              </button>
              <button
                type="button"
                className="pizarra-franja__icono"
                aria-label="Rehacer"
                data-nombre="Rehacer"
                disabled={c.bloqueada || !(historial & 2)}
                onMouseDown={sinFoco}
                onClick={() => accion("redo")}
              >
                <IconArrowForwardUp />
              </button>
              {pie ? (
                <>
                  <span className="pizarra-franja__raya" aria-hidden="true" data-zen={zen || undefined} />
                  <span className="pizarra-franja__pie" hidden={zen}>
                    {pie}
                  </span>
                </>
              ) : null}
            </div>
            <div className="pizarra-franja__centro">
              {lineaATerminar ? (
                <button
                  type="button"
                  className="pizarra-franja__ver"
                  aria-pressed="true"
                  onMouseDown={sinFoco}
                  onClick={() => api?.pizarraEjecutarAccion("finalize")}
                >
                  Terminar la línea
                </button>
              ) : c.bloqueada ? (
                <span className="pizarra-franja__bloqueada">
                  <IconLock aria-hidden="true" />
                  Página bloqueada
                  <button type="button" onMouseDown={sinFoco} onClick={() => void c.bloquear(c.actual, false)}>
                    Desbloquear
                  </button>
                </span>
              ) : null}
            </div>
            <div className="pizarra-franja__lado pizarra-franja__lado--derecha">
              {contador}
              <button
                type="button"
                className="pizarra-franja__ver"
                aria-pressed={verPaginas}
                // sin etiqueta negra: el botón ya lo dice, y pegada al borde se salía
                title={verPaginas ? "Esconder las páginas" : "Enseñar las páginas"}
                onMouseDown={sinFoco}
                onClick={cambiarVer}
              >
                <IconLayoutBottombar aria-hidden="true" />
                Páginas
              </button>
            </div>
          </div>

      {arrastre && cogida ? (
        <div
          className="pizarra-franja__fantasma"
          style={{ left: arrastre.x - arrastre.dx, top: arrastre.y - arrastre.dy }}
          aria-hidden="true"
        >
          {miniatura(cogida, lista.findIndex((p) => p.id === cogida.id) + 1, true)}
        </div>
      ) : null}

      {menu && paginaMenu ? (
        <MenuPagina
          key={paginaMenu.id}
          pagina={paginaMenu}
          unica={c.lista.length <= 1}
          hayCopiada={c.copiada}
          estilo={menu.estilo}
          alTitulo={(titulo) => void c.renombrar(paginaMenu.id, titulo)}
          alAccion={(a) => alAccion(paginaMenu.id, a)}
          alCerrar={cerrarMenu}
        />
      ) : null}

      {arrastre || menu ? null : nombres.etiqueta}
    </div>
  );
}
