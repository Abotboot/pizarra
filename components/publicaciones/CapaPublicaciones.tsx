"use client";

import { CaptureUpdateAction, viewportCoordsToSceneCoords } from "@excalidraw/excalidraw";
import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import type { AppState, ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { IconArrowsMaximize, IconArrowsMinimize, IconArrowsMove, IconExternalLink, IconLoader2, IconX } from "@tabler/icons-react";
import { useCallback, useEffect, useRef, useState, type PointerEvent as EventoPuntero } from "react";
import { createPortal } from "react-dom";
import {
  datosPublicacion,
  enlaceDe,
  NOMBRE_RED,
  reconocerEnlace,
  reproductorDe,
  type DatosPublicacion,
  type Red,
} from "@/lib/publicaciones";
import { cajaEnPantalla, enPlay, fichaEnPunto } from "../adjuntar/geometria";
import "../adjuntar/adjuntar.css";
import { estaEscondido, gruposPlegados } from "../grupos/catalogo";
import { paginaBloqueada } from "../paginas/eventos";
import { alSonarOtro, avisarQueSuena } from "../reproduciendo";
import { alAbrirFicha } from "../abrirFicha";
import { insertarPublicacion } from "./insertar";
import "./redes.css";
import { estaEscribiendo } from "../comunes/escribiendo";

/**
 * Todo lo que pasa ALREDEDOR de las fichas de publicaciones (Plan 11), por
 * fuera de Excalidraw (Golden Rule #1), como `CapaAdjuntos` con las de adjuntos.
 * Una línea en `Pizarra.tsx`.
 *
 * - REPRODUCIR: un clic en el ▶ (de menos de 4 px), un doble clic o Enter con
 *   ella elegida. Encima de la ficha sale el reproductor OFICIAL de su red
 *   (`reproductorDe`: YouTube sin cookies, TikTok, Instagram o X), girado con
 *   ella y siguiendo al tablero. Encima, «Abrir en … ↗» y × (lo que pasa dentro
 *   del reproductor no le llega a la Pizarra: Escape ahí no sirve).
 *   Se para con ×, Escape, un clic fuera, al borrar la ficha, deshacer,
 *   cambiar de página, plegar su grupo o si empieza a sonar un adjunto.
 * - SIN PARPADEO (pedido por Alejandro el 2026-09-28: al darle al ▶ se veía un
 *   momento el fondo vacío del reproductor, blanco o negro): la ficha se queda a
 *   la vista, con «cargando», hasta que el reproductor está listo, y el cambio
 *   es de golpe (un fundido dejaba ver el fondo). Cada red avisa (`postMessage`,
 *   medido): YouTube y TikTok, cuando el vídeo ya se ve (o, si no arranca solo,
 *   un momento después de estar listos); Instagram y X, cuando dicen su alto.
 * - A su TAMAÑO REAL en pantalla (2026-09-28): antes se hacía pequeño (el de la
 *   ficha sin zoom) y se agrandaba como una foto, y la red, «viéndolo pequeño»,
 *   mandaba el vídeo en baja calidad. Instagram y X, que se recolocan con el
 *   ancho, toman el alto que dicen (`postMessage`); por debajo de su ancho
 *   mínimo, se hacen a ese ancho y se encogen.
 * - MOVERLA con el reproductor abierto (pedido por Alejandro el 2026-09-28,
 *   opción A de la maqueta): un MARCO negro alrededor y el botón «Mover» arriba.
 *   Dentro del reproductor los clics son de la red (el navegador no deja que la
 *   pizarra los vea), así que se coge por el marco o por «Mover», sonando o en
 *   pausa, igual en las 4 redes. El arrastre se le pasa a Excalidraw como si se
 *   hubiera cogido la ficha por el CENTRO: se mueve con lo suyo de siempre
 *   (rayas de alinear, flechas enganchadas, grupos, un paso de deshacer).
 * - PEGAR un enlace de las 4 redes: con Ctrl+V (captura en `window`: antes que
 *   Excalidraw, que haría con YouTube y X su «embed», cargando la red al abrir la
 *   pizarra) y con el clic derecho → «Pegar» (que llega como el mismo `paste`:
 *   components/comunes/pegarMenu.ts). Su ficha, donde está el ratón (con el menú,
 *   donde se hizo el clic derecho). Ctrl+Mayús+V pega texto.
 * - Las fichas NO se recortan ni se voltean (como las de adjuntos: la marca
 *   `.pizarra-adjunto-elegido` esconde esos botones).
 *
 * El navegador no habla con ninguna red hasta que se le da al play (hasta
 * entonces, la portada es una imagen de la Pizarra).
 */

const UMBRAL_CLIC = 4;
/** El grosor del marco (px en pantalla): lo que se puede coger alrededor del reproductor. */
const MARCO = 6;
/** Por debajo de este ancho su reproductor se descoloca: se hace a este y se encoge. */
const ANCHO_MINIMO: Record<Red, number> = { instagram: 326, x: 250, youtube: 0, tiktok: 0, loom: 0 };
/** Si el vídeo no arranca solo, un momento después de que su reproductor esté listo. */
const TRAS_PREPARADO_MS = 1500;
/** Si la red no dice nada, se enseña igual (tras cargar la página del reproductor). */
// (Loom no dice nada al reproductor de fuera: se enseña al cargar su página y un poco)
const COMO_MUCHO_MS: Record<Red, number> = { instagram: 2500, x: 2500, youtube: 5000, tiktok: 5000, loom: 1500 };

const elegidos = (s: AppState) => Object.keys(s.selectedElementIds).filter((id) => s.selectedElementIds[id]);

/**
 * Por dónde iba cada vídeo (id de su ficha → segundos), para que al volver a
 * abrirlo siga ahí (2026-11-10, punto 7 de Alejandro). Lo dicen YouTube
 * (`infoDelivery` con `currentTime`) y TikTok (`onCurrentTime`); Instagram, X y
 * Loom no dicen por dónde van: esos empiezan de cero. Mientras la pestaña esté
 * abierta (como la página de un PDF, pdf/abierto.ts); al terminar el vídeo, se olvida.
 */
const SEGUNDOS = new Map<string, number>();
/** «Ver en grande» (opción 8 A): la parte de la pizarra que ocupa. */
const GRANDE = 0.8;

/** Los datos de la ficha, si el elemento es una publicación (imagen viva con `customData.pizarraPublicacion`). */
export function publicacionDe(e: ExcalidrawElement | undefined | null): DatosPublicacion | null {
  if (!e || e.type !== "image" || e.isDeleted) return null;
  return datosPublicacion(e.customData);
}

type Aviso = {
  alto: number | null;
  pintado: boolean;
  sonando: boolean;
  preparado: boolean;
  /** Por dónde va (segundos), si la red lo dice. */
  tiempo: number | null;
  /** El vídeo ha terminado (YouTube `playerState` 0, TikTok `onStateChange` 0). */
  terminado: boolean;
};

/**
 * Lo que dice el reproductor (medido el 2026-09-28): su alto (Instagram
 * `MEASURE`, X `twttr.private.resize`), que ya pintó (X `rendered`), que el
 * vídeo ya se ve (YouTube `infoDelivery` con `playerState` 1 o 2; TikTok
 * `onStateChange` 1 o 2) o que está listo (YouTube `onReady`, TikTok
 * `onPlayerReady`).
 */
function mensajeDelReproductor(dato: unknown): Aviso {
  const nada: Aviso = { alto: null, pintado: false, sonando: false, preparado: false, tiempo: null, terminado: false };
  let d = dato;
  if (typeof d === "string") {
    try {
      d = JSON.parse(d);
    } catch {
      return nada;
    }
  }
  const o = d as {
    type?: unknown;
    value?: unknown;
    event?: unknown;
    info?: { playerState?: unknown; currentTime?: unknown } | null;
    details?: { height?: unknown };
    "x-tiktok-player"?: unknown;
    "twttr.embed"?: { method?: unknown; params?: { height?: unknown }[] };
  } | null;
  if (!o || typeof o !== "object") return nada;
  const metodo = o["twttr.embed"]?.method;
  const alto = o.type === "MEASURE" ? o.details?.height : metodo === "twttr.private.resize" ? o["twttr.embed"]?.params?.[0]?.height : null;
  const tiktok = o["x-tiktok-player"] === true;
  const estado = o.event === "infoDelivery" ? o.info?.playerState : tiktok && o.type === "onStateChange" ? o.value : null;
  // por dónde va: YouTube en `info.currentTime`; TikTok en `onCurrentTime` (su valor,
  // un número o `{ currentTime }`)
  const valor = o.value as { currentTime?: unknown } | number | undefined;
  const tiempo =
    o.event === "infoDelivery"
      ? o.info?.currentTime
      : tiktok && o.type === "onCurrentTime"
        ? typeof valor === "number"
          ? valor
          : valor?.currentTime
        : null;
  return {
    alto: typeof alto === "number" && alto >= 80 && alto <= 6000 ? alto : null,
    pintado: metodo === "twttr.private.rendered",
    sonando: estado === 1 || estado === 2,
    preparado: o.event === "onReady" || (tiktok && o.type === "onPlayerReady"),
    tiempo: typeof tiempo === "number" && Number.isFinite(tiempo) && tiempo >= 0 ? tiempo : null,
    terminado: estado === 0,
  };
}

export function CapaPublicaciones({ api, pizarraId }: { api: ExcalidrawImperativeAPI | null; pizarraId: string }) {
  const [activo, setActivo] = useState<string | null>(null);
  const [altoReal, setAltoReal] = useState<number | null>(null);
  const [listo, setListo] = useState(false);
  const [marca, setMarca] = useState(false);
  const [arrastrando, setArrastrando] = useState(false);
  const [, setVista] = useState("");
  // Por dónde empieza (fijo mientras suena: si cambiara, cambiaría su dirección y se recargaría)
  const [desde, setDesde] = useState(0);
  // «Ver en grande» (opción 8 A): el MISMO reproductor, en el centro y al 80 %
  const [grande, setGrande] = useState(false);
  const grandeRef = useRef(false);
  useEffect(() => {
    grandeRef.current = grande;
  }, [grande]);
  const activoRef = useRef<string | null>(null);
  const reproductor = useRef<HTMLIFrameElement>(null);
  const espera = useRef(0);

  const parar = useCallback(() => {
    window.clearTimeout(espera.current);
    activoRef.current = null;
    setActivo(null);
    setAltoReal(null);
    setListo(false);
    setGrande(false);
  }, []);

  const reproducir = useCallback((e: ExcalidrawElement) => {
    if (activoRef.current === e.id) return;
    avisarQueSuena("publicaciones");
    window.clearTimeout(espera.current);
    activoRef.current = e.id;
    setAltoReal(null);
    setListo(false);
    setGrande(false);
    setDesde(SEGUNDOS.get(e.id) ?? 0);
    setActivo(e.id);
  }, []);

  /** Ya se puede enseñar (y quitar la ficha de debajo). */
  const mostrar = useCallback(() => {
    window.clearTimeout(espera.current);
    setListo(true);
  }, []);

  // Si empieza a sonar un adjunto, se para
  useEffect(() => alSonarOtro("publicaciones", parar), [parar]);

  // «Abrir» en la barra de encima de la ficha: lo mismo que el ▶ o Enter
  useEffect(() => {
    if (!api) return;
    return alAbrirFicha((id) => {
      const e = api.getSceneElements().find((el) => el.id === id);
      if (e && publicacionDe(e)) reproducir(e);
    });
  }, [api, reproducir]);

  // ── Lo que cambia en la pizarra ───────────────────────────────────────────
  useEffect(() => {
    if (!api) return;
    return api.onChange((elementos, s) => {
      // Recortar una ficha: se cierra al momento (sin paso de deshacer)
      if (s.croppingElementId && publicacionDe(elementos.find((e) => e.id === s.croppingElementId))) {
        api.updateScene({
          appState: { croppingElementId: null, isCropping: false },
          captureUpdate: CaptureUpdateAction.NEVER,
        });
      }
      const ids = new Set(elegidos(s));
      setMarca(elementos.some((e) => ids.has(e.id) && !!publicacionDe(e)));
      const a = activoRef.current;
      const encima = a ? elementos.find((e) => e.id === a) : undefined;
      // La borraron, se deshizo, se cambió de página o se plegó su grupo
      if (a && (!publicacionDe(encima) || estaEscondido(encima!, gruposPlegados(elementos)))) parar();
      setVista(
        encima
          ? `${s.scrollX}|${s.scrollY}|${s.zoom.value}|${encima.x}|${encima.y}|${encima.width}|${encima.height}|${encima.angle}`
          : "",
      );
    });
  }, [api, parar]);

  // ── Lo que dice el reproductor (Instagram, X): su alto y que ya pintó ──────
  useEffect(() => {
    const alMensaje = (e: MessageEvent) => {
      if (!reproductor.current || e.source !== reproductor.current.contentWindow) return;
      const { alto, pintado, sonando, preparado, tiempo, terminado } = mensajeDelReproductor(e.data);
      const id = activoRef.current;
      if (id && terminado) SEGUNDOS.delete(id);
      else if (id && tiempo !== null && tiempo > 0) SEGUNDOS.set(id, tiempo);
      // TikTok no admite empezar en un segundo en su dirección: se le manda ahí al estar listo
      if (preparado && id && e.origin === "https://www.tiktok.com") {
        const s = SEGUNDOS.get(id);
        if (s && s >= 1) (e.source as Window).postMessage({ type: "seekTo", value: s, "x-tiktok-player": true }, e.origin);
      }
      // Instagram manda antes un alto a medias (medido: 226 de 547): ese no.
      // Lo previsto es el alto que tiene ahora (sin contar el encogido)
      const previsto = reproductor.current.parentElement?.offsetHeight ?? 0;
      if (alto && alto >= previsto * 0.5) {
        setAltoReal(alto);
        mostrar();
      } else if (pintado || sonando) mostrar();
      else if (preparado) {
        window.clearTimeout(espera.current);
        espera.current = window.setTimeout(mostrar, TRAS_PREPARADO_MS);
      }
    };
    window.addEventListener("message", alMensaje);
    return () => window.removeEventListener("message", alMensaje);
  }, [mostrar]);

  // Al salir de la pizarra
  useEffect(() => () => window.clearTimeout(espera.current), []);

  // ── Ratón, teclado y pegar ────────────────────────────────────────────────
  useEffect(() => {
    if (!api) return;
    const contenedor = () => document.querySelector<HTMLElement>(".excalidraw");
    let pulsado: { x: number; y: number; id: number } | null = null;
    let puntero: { x: number; y: number } | null = null;
    let pegarTexto = false;

    const escena = (clientX: number, clientY: number) => viewportCoordsToSceneCoords({ clientX, clientY }, api.getAppState());
    const herramientaDeMirar = () => {
      const s = api.getAppState();
      return s.viewModeEnabled || s.activeTool.type === "selection" || s.activeTool.type === "hand";
    };
    const enPunto = (x: number, y: number) => fichaEnPunto(api.getSceneElements(), x, y, publicacionDe);

    /** Mete la publicación de `texto` en `donde` (coordenadas de la pantalla), con sus avisos. */
    const pegarPublicacion = (texto: string, donde: { x: number; y: number }) => {
      if (paginaBloqueada()) {
        api.setToast({ message: "Esta página está bloqueada: desbloquéala para añadir cosas", closable: true, duration: 4000 });
        return;
      }
      api.setToast({ message: "Buscando la publicación…", duration: 15000 });
      void insertarPublicacion(api, pizarraId, texto, escena(donde.x, donde.y)).then((problema) => {
        api.setToast(problema ? { message: problema, closable: true, duration: 5000 } : null);
      });
    };

    const alPulsar = (e: PointerEvent) => {
      pulsado = null;
      if (e.button !== 0 || e.shiftKey || e.ctrlKey || e.metaKey || e.altKey) return;
      if (!(e.target instanceof HTMLCanvasElement) || !e.target.closest(".excalidraw")) return;
      pulsado = { x: e.clientX, y: e.clientY, id: e.pointerId };
      // Un clic fuera del reproductor, lo cierra
      if (activoRef.current) {
        const { x, y } = escena(e.clientX, e.clientY);
        if (enPunto(x, y)?.elemento.id !== activoRef.current) parar();
      }
    };

    const alSoltarRaton = (e: PointerEvent) => {
      const p = pulsado;
      pulsado = null;
      if (!p || e.pointerId !== p.id || Math.hypot(e.clientX - p.x, e.clientY - p.y) >= UMBRAL_CLIC) return;
      if (!herramientaDeMirar()) return;
      const { x, y } = escena(e.clientX, e.clientY);
      // Después de que Excalidraw cierre SU clic (la ficha queda elegida)
      window.setTimeout(() => {
        const ficha = enPunto(x, y);
        if (ficha && enPlay(ficha.elemento, ficha.datos, ficha.u, ficha.v)) reproducir(ficha.elemento);
      }, 0);
    };

    const alDobleClic = (e: MouseEvent) => {
      if (!(e.target instanceof HTMLCanvasElement) || !e.target.closest(".excalidraw") || !herramientaDeMirar()) return;
      const { x, y } = escena(e.clientX, e.clientY);
      const ficha = enPunto(x, y);
      if (!ficha) return;
      // En vez de recortar (Excalidraw): reproducir
      e.preventDefault();
      e.stopImmediatePropagation();
      reproducir(ficha.elemento);
    };

    const alTeclear = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.code === "KeyV") pegarTexto = true;
      if (estaEscribiendo(e.target)) return;
      if (e.key === "Escape" && activoRef.current) {
        // en grande, Escape lo devuelve a su sitio (sonando); si no, lo cierra
        if (grandeRef.current) setGrande(false);
        else parar();
        return;
      }
      const ids = elegidos(api.getAppState());
      const fichas = api
        .getSceneElements()
        .filter((el) => ids.includes(el.id))
        .map((el) => ({ el, d: publicacionDe(el) }));
      if (!fichas.some((f) => f.d)) return;
      // Voltear una ficha: la letra saldría al revés
      if (e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey && (e.code === "KeyH" || e.code === "KeyV")) {
        e.preventDefault();
        e.stopImmediatePropagation();
        return;
      }
      // Enter con UNA ficha: reproducir (en Excalidraw, recortar)
      if (e.key === "Enter" && fichas.length === 1 && fichas[0].d) {
        e.preventDefault();
        e.stopImmediatePropagation();
        reproducir(fichas[0].el);
      }
    };

    const alPegar = (e: ClipboardEvent) => {
      const plano = pegarTexto;
      pegarTexto = false;
      if (plano || e.clipboardData?.files.length) return; // Ctrl+Mayús+V, o archivos (CapaAdjuntos)
      const texto = e.clipboardData?.getData("text/plain")?.trim() ?? "";
      if (!reconocerEnlace(texto).ok) return; // no es de las 4 redes: lo de siempre
      // Las mismas condiciones que Excalidraw: foco en la pizarra, ratón encima
      const c = contenedor();
      if (!c || !c.contains(document.activeElement) || estaEscribiendo(document.activeElement)) return;
      if (!puntero || !(document.elementFromPoint(puntero.x, puntero.y) instanceof HTMLCanvasElement)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      pegarPublicacion(texto, puntero);
    };

    // («Pegar» del clic derecho llega aquí como un `paste` más: components/comunes/pegarMenu.ts)

    const alMover = (e: PointerEvent) => {
      puntero = { x: e.clientX, y: e.clientY };
    };
    const alSoltarTecla = (e: KeyboardEvent) => {
      if (e.code === "KeyV" || e.key === "Shift") window.setTimeout(() => (pegarTexto = false), 0);
    };

    window.addEventListener("pointerdown", alPulsar, true);
    window.addEventListener("pointerup", alSoltarRaton, true);
    window.addEventListener("dblclick", alDobleClic, true);
    window.addEventListener("keydown", alTeclear, true);
    window.addEventListener("keyup", alSoltarTecla, true);
    window.addEventListener("paste", alPegar, true);
    window.addEventListener("pointermove", alMover, { capture: true, passive: true });
    return () => {
      window.removeEventListener("pointerdown", alPulsar, true);
      window.removeEventListener("pointerup", alSoltarRaton, true);
      window.removeEventListener("dblclick", alDobleClic, true);
      window.removeEventListener("keydown", alTeclear, true);
      window.removeEventListener("keyup", alSoltarTecla, true);
      window.removeEventListener("paste", alPegar, true);
      window.removeEventListener("pointermove", alMover, true);
    };
  }, [api, pizarraId, reproducir, parar]);

  const contenedor = typeof document === "undefined" ? null : document.querySelector<HTMLElement>(".excalidraw");
  if (!api || !contenedor) return null;
  const s = api.getAppState();

  /**
   * Coger por el marco o por «Mover»: el arrastre se le pasa a Excalidraw sobre
   * el CENTRO de la ficha (con el mismo desplazamiento), para que lo mueva él.
   * Los movimientos de verdad los recibe el marco (se queda con el puntero) y
   * no siguen hasta la pizarra: si no, Excalidraw vería dos punteros.
   */
  const arrastrar = (e: EventoPuntero<HTMLElement>) => {
    if (e.button !== 0) return;
    const ficha = api.getSceneElements().find((el) => el.id === activoRef.current);
    const lienzo = contenedor.querySelector<HTMLCanvasElement>("canvas.interactive");
    if (!ficha || !lienzo) return;
    e.preventDefault();
    e.stopPropagation();
    const estado = api.getAppState();
    const caja = contenedor.getBoundingClientRect();
    const z = estado.zoom.value;
    const dx = caja.left + (ficha.x + ficha.width / 2 + estado.scrollX) * z - e.clientX;
    const dy = caja.top + (ficha.y + ficha.height / 2 + estado.scrollY) * z - e.clientY;
    const asa = e.currentTarget;
    const id = e.pointerId;
    const pasar = (tipo: "pointerdown" | "pointermove" | "pointerup", ev: PointerEvent) =>
      lienzo.dispatchEvent(
        new PointerEvent(tipo, {
          bubbles: true,
          cancelable: true,
          composed: true,
          clientX: ev.clientX + dx,
          clientY: ev.clientY + dy,
          pointerId: id,
          pointerType: ev.pointerType || "mouse",
          isPrimary: true,
          button: tipo === "pointermove" ? -1 : 0,
          buttons: tipo === "pointerup" ? 0 : 1,
          shiftKey: ev.shiftKey,
          ctrlKey: ev.ctrlKey,
          altKey: ev.altKey,
          metaKey: ev.metaKey,
        }),
      );
    setArrastrando(true);
    pasar("pointerdown", e.nativeEvent);
    // Excalidraw se queda con el puntero en su lienzo: se le vuelve a quitar
    try {
      asa.setPointerCapture(id);
    } catch {
      // sin captura: los movimientos llegan igual mientras el ratón esté encima
    }
    const mover = (ev: PointerEvent) => {
      if (ev.pointerId !== id) return;
      ev.stopPropagation();
      pasar("pointermove", ev);
    };
    const soltar = (ev: PointerEvent) => {
      if (ev.pointerId !== id) return;
      ev.stopPropagation();
      pasar("pointerup", ev);
      asa.removeEventListener("pointermove", mover);
      asa.removeEventListener("pointerup", soltar);
      asa.removeEventListener("pointercancel", soltar);
      setArrastrando(false);
    };
    asa.addEventListener("pointermove", mover);
    asa.addEventListener("pointerup", soltar);
    asa.addEventListener("pointercancel", soltar);
  };
  const encima = activo ? api.getSceneElements().find((e) => e.id === activo) : undefined;
  const datos = publicacionDe(encima);

  let reproductorEncima = null;
  let velo = null;
  if (encima && datos) {
    const z = s.zoom.value;
    // En grande (8 A): centrado, al 80 % de la pizarra con la forma de su ficha y sin
    // girar. Es el MISMO árbol (caja → reproductor → iframe) con otro estilo: si el
    // iframe cambiara de sitio en la página, se recargaría y empezaría de nuevo
    const fichaW = encima.width;
    const fichaH = encima.height;
    const cw = contenedor.clientWidth;
    const ch = contenedor.clientHeight;
    const escalaGrande = Math.min((cw * GRANDE) / fichaW, (ch * GRANDE - 40) / fichaH);
    const enGrande = grande ? { w: fichaW * escalaGrande, h: fichaH * escalaGrande } : null;
    // A su tamaño REAL en pantalla (la red manda la calidad que ve); por debajo
    // de su ancho mínimo, a ese ancho y encogido
    const anchoPantalla = enGrande ? enGrande.w : encima.width * z;
    const altoPantalla = enGrande ? enGrande.h : encima.height * z;
    const ancho = Math.max(anchoPantalla, ANCHO_MINIMO[datos.red]);
    const escala = anchoPantalla / ancho;
    const tarjeta = datos.red === "instagram" || datos.red === "x";
    const altoPrevisto = altoPantalla / escala;
    const alto = tarjeta && altoReal ? altoReal : altoPrevisto;
    // El marco rodea el reproductor (si Instagram o X miden más, también eso)
    const altoMarco = Math.max(altoPantalla, alto * escala);
    const red = NOMBRE_RED[datos.red];
    const estiloCaja = enGrande
      ? { left: (cw - enGrande.w) / 2, top: (ch - enGrande.h) / 2 + 20, width: enGrande.w, height: enGrande.h }
      : cajaEnPantalla(encima, s);
    if (grande) {
      // Detrás del reproductor: un clic en lo oscuro lo devuelve a su sitio (sonando)
      velo = (
        <div
          className="pizarra-publicacion__velo"
          aria-hidden
          onPointerDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setGrande(false);
          }}
        />
      );
    }
    reproductorEncima = (
      <div
        className="pizarra-adjunto__caja pizarra-publicacion__caja"
        data-grande={grande ? "si" : undefined}
        style={estiloCaja}
      >
        {/* El marco: se coge para moverla (el reproductor va encima, en medio). En grande, no */}
        <div
          className="pizarra-publicacion__marco"
          hidden={grande}
          style={{ left: -MARCO, top: -MARCO, width: anchoPantalla + MARCO * 2, height: altoMarco + MARCO * 2 }}
          onPointerDown={arrastrar}
        />
        {/* Ya listo, un fondo que tapa la ficha entera (si su tarjeta mide menos) */}
        {listo && tarjeta && <div className="pizarra-publicacion__fondo" data-red={datos.red} />}
        <div
          className="pizarra-publicacion__reproductor"
          data-red={datos.red}
          data-listo={listo ? "si" : "no"}
          data-arrastrando={arrastrando ? "si" : undefined}
          style={{ width: ancho, height: alto, transform: escala < 1 ? `scale(${escala})` : undefined }}
        >
          <iframe
            key={encima.id}
            ref={reproductor}
            src={reproductorDe(datos, window.location.origin, desde)}
            title={`Publicación de ${red}`}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen; clipboard-write"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            // Instagram y X, sin su barrita de desplazamiento: su reproductor
            // toma el alto que dicen (como cuando los incrusta su propia web)
            scrolling={tarjeta ? "no" : undefined}
            onLoad={(e) => {
              window.clearTimeout(espera.current);
              espera.current = window.setTimeout(mostrar, COMO_MUCHO_MS[datos.red]);
              // YouTube solo avisa de lo que hace si se le pide («listening»)
              if (datos.red === "youtube") {
                const ventana = e.currentTarget.contentWindow;
                const pedir = () =>
                  ventana?.postMessage(
                    JSON.stringify({ event: "listening", id: 1, channel: "widget" }),
                    "https://www.youtube-nocookie.com",
                  );
                pedir();
                window.setTimeout(pedir, 500);
              }
            }}
          />
        </div>
        {!listo && (
          <div className="pizarra-publicacion__cargando" role="status" aria-label="Cargando la publicación">
            <IconLoader2 stroke={2} />
          </div>
        )}
        <div className="pizarra-publicacion__mandos">
          {!grande && (
            <button type="button" className="pizarra-publicacion__mover" onPointerDown={arrastrar}>
              <IconArrowsMove stroke={1.8} />
              Mover
            </button>
          )}
          <button
            type="button"
            className="pizarra-publicacion__grande"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => setGrande((g) => !g)}
          >
            {grande ? <IconArrowsMinimize stroke={1.8} /> : <IconArrowsMaximize stroke={1.8} />}
            {grande ? "Volver a su sitio" : "Ver en grande"}
          </button>
          <a href={enlaceDe(datos)} target="_blank" rel="noopener noreferrer" onMouseDown={(e) => e.preventDefault()}>
            Abrir en {red}
            <IconExternalLink stroke={1.8} />
          </a>
          <button type="button" aria-label="Cerrar el reproductor" onMouseDown={(e) => e.preventDefault()} onClick={parar}>
            <IconX stroke={1.8} />
          </button>
        </div>
      </div>
    );
  }

  return createPortal(
    <>
      {marca && <i className="pizarra-adjunto-elegido" hidden />}
      {/* el velo, ANTES y siempre en su hueco: el reproductor no cambia de sitio en la lista */}
      {velo}
      {reproductorEncima}
    </>,
    contenedor,
  );
}
