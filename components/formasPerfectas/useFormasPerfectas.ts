"use client";

import { exportToSvg, getCommonBounds, newElementWith } from "@excalidraw/excalidraw";
import type {
  ExcalidrawElement,
  ExcalidrawFreeDrawElement,
} from "@excalidraw/excalidraw/element/types";
import type { AppState, ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { useEffect, useRef, useState } from "react";
import { construirCruz, construirPiezas, enderezarSubrayado, engancharFlechas } from "./construir";
import { combinarCruz, combinarFlecha, reconocer, type Punto } from "./reconocer";
import { subrayar } from "./subrayado";

/**
 * El GESTO de las formas perfectas (Plan 5), montado mientras el estuche de
 * Dibujo está abierto:
 *
 * 1. Mientras dibujas con un lápiz del estuche, si te quedas QUIETO medio
 *    segundo sin soltar, se reconoce el garabato y sale la vista previa de la
 *    forma limpia (las piezas ya construidas, tal cual quedarán).
 * 2. Si te mueves (más de 10 px), la vista previa se va. Si sueltas con ella a
 *    la vista (al menos 150 ms), el garabato se sustituye por las piezas.
 * 3. Un trazo del subrayador que cae sobre texto resalta sus palabras al
 *    soltar, sin quedarse quieto (si no hay texto, se endereza con la pausa).
 *
 * Lo crítico es CUÁNDO se sustituye (ver el plan y docs/auto-blindaje.md):
 * Excalidraw cierra el trazo al soltar y lo guarda como su propio paso de
 * deshacer; solo DESPUÉS (primer `onChange` con el trazo cerrado, una vez, en
 * una microtarea y comprobando su versión) se mete el cambio como un paso de
 * deshacer propio (`pizarraReemplazarConHistorial`, de nuestra copia). Así
 * Ctrl+Z devuelve el garabato. Todo sobre copias: los objetos del lienzo no se
 * tocan nunca.
 *
 * Escucha en `window` en fase de captura sin frenar nada: no choca con
 * `useMoverTablero` ni con Excalidraw.
 */

const ESPERA_QUIETO_MS = 500;
const MIN_VISTA_PREVIA_MS = 150;
const QUIETO_RATON_PX = 4;
const QUIETO_OTRO_PX = 8;
const CANCELAR_VISTA_PREVIA_PX = 10;
const RECORRIDO_MINIMO_PX = 12;
/** Cuánto vale el trazo anterior para una cruz o una flecha de dos trazos. */
const MEMORIA_MS = 3000;
/** Si otro trazo acabó hace menos de esto y cerca, se está escribiendo. */
const ESCRIBIENDO_MS = 1500;
const ESCRIBIENDO_CERCA_PX = 100;
const MARGEN_VISTA_PREVIA = 24;

type Caja = [number, number, number, number];
type Recta = { a: Punto; b: Punto };

type Accion = {
  /** Las piezas nuevas (vacío en el subrayado, que solo cambia textos). */
  piezas: ExcalidrawElement[];
  /** El trazo enderezado, cuando el subrayador se queda como subrayador. */
  reemplazo: ExcalidrawFreeDrawElement | null;
  /** Otro trazo que también se borra (cruz o flecha de dos trazos), con su versión. */
  otro: { id: string; version: number } | null;
  /** La recta que queda, para una cruz o una flecha de dos trazos después. */
  recta: Recta | null;
};

type Gesto = {
  pointerId: number;
  tipo: string;
  anclaX: number;
  anclaY: number;
  ultimoX: number;
  ultimoY: number;
  recorrido: number;
  temporizador: number;
  trazoId: string | null;
  lapiz: string | null;
  accion: Accion | null;
  accionDesde: number;
};

type Pendiente = { accion: Accion | null; lapiz: string };

type Memoria = {
  id: string;
  version: number;
  cuando: number;
  lapiz: string;
  recta: Recta | null;
  caja: Caja;
};

export type VistaPrevia = { svg: SVGSVGElement; caja: Caja };

const cajaDe = (puntos: readonly Punto[]): Caja => {
  let x1 = Infinity;
  let y1 = Infinity;
  let x2 = -Infinity;
  let y2 = -Infinity;
  for (const [x, y] of puntos) {
    x1 = Math.min(x1, x);
    y1 = Math.min(y1, y);
    x2 = Math.max(x2, x);
    y2 = Math.max(y2, y);
  }
  return [x1, y1, x2, y2];
};

const separacion = (a: Caja, b: Caja) =>
  Math.hypot(Math.max(0, a[0] - b[2], b[0] - a[2]), Math.max(0, a[1] - b[3], b[1] - a[3]));

const puntosDe = (trazo: ExcalidrawFreeDrawElement): Punto[] =>
  trazo.points.map(([x, y]) => [trazo.x + x, trazo.y + y] as Punto);

const esLienzo = (objetivo: EventTarget | null, contenedor: HTMLElement) =>
  (objetivo instanceof HTMLCanvasElement &&
    objetivo.classList.contains("interactive") &&
    contenedor.contains(objetivo)) ||
  // el nombre de un grupo (DOM, encima del lienzo): un trazo que EMPIEZA ahí es del
  // lienzo igual (Excalidraw lo trata como tal: Plan 23, el subrayador lo resalta)
  (objetivo instanceof Element && !!objetivo.closest(".pizarra-grupo-nombre") && contenedor.contains(objetivo));

export function useFormasPerfectas({
  api,
  contenedor,
  activo,
  alPintar,
}: {
  api: ExcalidrawImperativeAPI;
  contenedor: HTMLElement;
  /** El interruptor «Formas perfectas». */
  activo: boolean;
  /** Avisa de que se empieza (true) o se deja (false) de pintar. */
  alPintar: (pintando: boolean) => void;
}) {
  const [vistaPrevia, setVistaPrevia] = useState<VistaPrevia | null>(null);
  const activoRef = useRef(activo);
  const alPintarRef = useRef(alPintar);
  useEffect(() => {
    activoRef.current = activo;
    alPintarRef.current = alPintar;
  }, [activo, alPintar]);

  useEffect(() => {
    let gesto: Gesto | null = null;
    let memoria: Memoria | null = null;
    const pendientes = new Map<string, Pendiente>();
    let turnoVistaPrevia = 0;

    const quitarVistaPrevia = () => {
      turnoVistaPrevia++;
      setVistaPrevia(null);
    };

    const enseñar = async (accion: Accion) => {
      const turno = ++turnoVistaPrevia;
      const elementos = accion.reemplazo ? [accion.reemplazo] : accion.piezas;
      try {
        const svg = await exportToSvg({
          elements: elementos,
          appState: { exportBackground: false, viewBackgroundColor: "#ffffff" },
          files: null,
          exportPadding: MARGEN_VISTA_PREVIA,
        });
        if (turno !== turnoVistaPrevia) {
          return; // ya se movió o soltó
        }
        const [x1, y1, x2, y2] = getCommonBounds(elementos);
        setVistaPrevia({
          svg,
          caja: [
            x1 - MARGEN_VISTA_PREVIA,
            y1 - MARGEN_VISTA_PREVIA,
            x2 + MARGEN_VISTA_PREVIA,
            y2 + MARGEN_VISTA_PREVIA,
          ],
        });
      } catch (error) {
        console.warn("[formas perfectas] vista previa", error);
      }
    };

    const memoriaValida = (lapiz: string) => {
      if (!memoria || memoria.lapiz !== lapiz || Date.now() - memoria.cuando > MEMORIA_MS) {
        return null;
      }
      const element = api.getSceneElements().find((e) => e.id === memoria?.id);
      return element && element.version === memoria.version ? memoria : null;
    };

    /** Medio segundo quieto: ¿qué forma es y cómo quedaría? */
    const reconocerAhora = () => {
      if (!gesto || !activoRef.current) {
        return;
      }
      const s = api.getAppState();
      const trazo = s.newElement;
      const lapiz = trazo?.customData?.pizarraLapiz;
      if (!trazo || trazo.type !== "freedraw" || typeof lapiz !== "string") {
        return;
      }
      gesto.trazoId = trazo.id;
      gesto.lapiz = lapiz;
      const puntos = puntosDe(trazo);
      const zoom = s.zoom.value;
      const caja = cajaDe(puntos);
      const escribiendo =
        !!memoria &&
        Date.now() - memoria.cuando < ESCRIBIENDO_MS &&
        separacion(memoria.caja, caja) * zoom < ESCRIBIENDO_CERCA_PX;
      const forma = reconocer(puntos, {
        zoom,
        grosor: trazo.strokeWidth * 4.25,
        escribiendo,
      });
      if (!forma) {
        return;
      }

      let accion: Accion | null = null;
      if (lapiz === "subrayador") {
        if (forma.tipo === "recta") {
          accion = {
            piezas: [],
            reemplazo: enderezarSubrayado(trazo, forma.a, forma.b),
            otro: null,
            recta: null,
          };
        }
      } else if (forma.tipo === "punta") {
        const anterior = memoriaValida(lapiz);
        const flecha = anterior?.recta ? combinarFlecha(anterior.recta, forma) : null;
        if (anterior && flecha) {
          accion = {
            piezas: construirPiezas({ tipo: "flecha", ...flecha }, trazo, s),
            reemplazo: null,
            otro: { id: anterior.id, version: anterior.version },
            recta: null,
          };
        }
      } else if (forma.tipo === "recta") {
        const anterior = memoriaValida(lapiz);
        const cruz = anterior?.recta ? combinarCruz(anterior.recta, forma) : null;
        accion =
          anterior && cruz
            ? {
                piezas: construirCruz(cruz, trazo),
                reemplazo: null,
                otro: { id: anterior.id, version: anterior.version },
                recta: null,
              }
            : {
                piezas: construirPiezas(forma, trazo, s),
                reemplazo: null,
                otro: null,
                recta: { a: forma.a, b: forma.b },
              };
      } else {
        accion = {
          piezas: construirPiezas(forma, trazo, s),
          reemplazo: null,
          otro: null,
          recta: null,
        };
      }
      if (!accion || (!accion.piezas.length && !accion.reemplazo)) {
        return;
      }
      gesto.accion = accion;
      gesto.accionDesde = Date.now();
      void enseñar(accion);
    };

    const programar = () => {
      if (!gesto) {
        return;
      }
      window.clearTimeout(gesto.temporizador);
      if (gesto.recorrido >= RECORRIDO_MINIMO_PX) {
        gesto.temporizador = window.setTimeout(reconocerAhora, ESPERA_QUIETO_MS);
      }
    };

    const cancelar = () => {
      if (gesto) {
        window.clearTimeout(gesto.temporizador);
        gesto = null;
      }
      quitarVistaPrevia();
      alPintarRef.current(false);
    };

    const alPulsar = (e: PointerEvent) => {
      if (gesto && e.pointerId !== gesto.pointerId) {
        cancelar(); // otro dedo (pellizco, la palma): nada de formas
        return;
      }
      if (e.button !== 0 || !esLienzo(e.target, contenedor)) {
        return;
      }
      gesto = {
        pointerId: e.pointerId,
        tipo: e.pointerType,
        anclaX: e.clientX,
        anclaY: e.clientY,
        ultimoX: e.clientX,
        ultimoY: e.clientY,
        recorrido: 0,
        temporizador: 0,
        trazoId: null,
        lapiz: null,
        accion: null,
        accionDesde: 0,
      };
      alPintarRef.current(true);
    };

    const alMover = (e: PointerEvent) => {
      if (!gesto || e.pointerId !== gesto.pointerId) {
        return;
      }
      gesto.recorrido += Math.hypot(e.clientX - gesto.ultimoX, e.clientY - gesto.ultimoY);
      gesto.ultimoX = e.clientX;
      gesto.ultimoY = e.clientY;
      const desdeAncla = Math.hypot(e.clientX - gesto.anclaX, e.clientY - gesto.anclaY);
      const tolerancia = gesto.accion
        ? CANCELAR_VISTA_PREVIA_PX
        : gesto.tipo === "mouse"
        ? QUIETO_RATON_PX
        : QUIETO_OTRO_PX;
      if (desdeAncla <= tolerancia) {
        if (!gesto.temporizador) {
          programar();
        }
        return;
      }
      // se movió: nueva ancla, fuera la vista previa y a esperar otra pausa
      gesto.anclaX = e.clientX;
      gesto.anclaY = e.clientY;
      if (gesto.accion) {
        gesto.accion = null;
        quitarVistaPrevia();
      }
      programar();
    };

    const alSoltar = (e: PointerEvent) => {
      if (!gesto || e.pointerId !== gesto.pointerId || e.button !== 0) {
        return;
      }
      window.clearTimeout(gesto.temporizador);
      const trazoId = gesto.trazoId ?? api.getAppState().newElement?.id ?? null;
      const lapiz =
        gesto.lapiz ??
        (api.getAppState().newElement?.customData?.pizarraLapiz as string | undefined) ??
        null;
      const accion =
        gesto.accion && Date.now() - gesto.accionDesde >= MIN_VISTA_PREVIA_MS ? gesto.accion : null;
      if (trazoId && lapiz) {
        // se aplica cuando Excalidraw haya cerrado el trazo (onChange, abajo)
        pendientes.set(trazoId, { accion, lapiz });
      }
      gesto = null;
      quitarVistaPrevia();
      alPintarRef.current(false);
    };

    /** Ya cerrado por Excalidraw: sustituir el garabato (su propio paso de deshacer). */
    const aplicar = (id: string, version: number, pendiente: Pendiente) => {
      const escena = api.getSceneElementsIncludingDeleted();
      const trazo = escena.find((e) => e.id === id) as ExcalidrawFreeDrawElement | undefined;
      if (!trazo || trazo.isDeleted || trazo.version !== version) {
        return;
      }
      const s = api.getAppState();
      const cambios = new Map<string, ExcalidrawElement>();
      let nuevos: ExcalidrawElement[] = [];
      const { accion, lapiz } = pendiente;
      let recta: Recta | null = null;
      let idRecta: string | null = null;

      // el subrayado inteligente NO depende de «Formas perfectas» (Plan 23): con el
      // interruptor apagado, el subrayador resalta igual lo que toca
      const textos = lapiz === "subrayador" ? subrayar(trazo, escena, s, api) : null;
      if (textos) {
        textos.forEach((t) => cambios.set(t.id, t));
        cambios.set(id, newElementWith(trazo, { isDeleted: true }));
      } else if (accion?.reemplazo) {
        // el subrayador enderezado: el mismo trazo con los puntos en línea
        cambios.set(id, { ...accion.reemplazo, version: trazo.version + 1 });
      } else if (accion && accion.piezas.length) {
        if (accion.otro) {
          const otro = escena.find((e) => e.id === accion.otro?.id);
          if (!otro || otro.isDeleted || otro.version !== accion.otro.version) {
            return; // el trazo de antes cambió (Ctrl+Z…): mejor no tocar nada
          }
          cambios.set(otro.id, newElementWith(otro, { isDeleted: true }));
        }
        cambios.set(id, newElementWith(trazo, { isDeleted: true }));
        const { piezas, cajas } = engancharFlechas(accion.piezas, escena, s);
        cajas.forEach((c) => cambios.set(c.id, c));
        nuevos = piezas;
        if (accion.recta && piezas.length === 1) {
          recta = accion.recta;
          idRecta = piezas[0].id;
        }
      }

      if (cambios.size) {
        const lista = escena.flatMap((e) => {
          const cambiado = cambios.get(e.id) ?? e;
          return e.id === id ? [cambiado, ...nuevos] : [cambiado];
        });
        // como un botón de Excalidraw: un paso de deshacer con la escena tal
        // cual (`updateScene` filtra antes lo que va «por delante» de su foto;
        // por prudencia no se usa: ver vendor/excalidraw/PIZARRA.md)
        api.pizarraReemplazarConHistorial(lista);
      }

      // lo que queda de este trazo, para una cruz o una flecha de dos trazos
      const final = api.getSceneElements();
      if (idRecta && recta) {
        const pieza = final.find((e) => e.id === idRecta);
        memoria = pieza
          ? { id: idRecta, version: pieza.version, cuando: Date.now(), lapiz, recta, caja: cajaDe([recta.a, recta.b]) }
          : null;
      } else if (!cambios.size) {
        // el garabato se queda: ¿era una raya? (para la cruz y la flecha)
        const puntos = puntosDe(trazo);
        const forma = activoRef.current
          ? reconocer(puntos, { zoom: s.zoom.value, grosor: trazo.strokeWidth * 4.25 })
          : null;
        memoria = {
          id,
          version: trazo.version,
          cuando: Date.now(),
          lapiz,
          recta: forma?.tipo === "recta" ? { a: forma.a, b: forma.b } : null,
          caja: cajaDe(puntos),
        };
      } else {
        memoria = null;
      }
    };

    const desuscribir = api.onChange((elementos, appState: AppState) => {
      if (!pendientes.size) {
        return;
      }
      for (const [id, pendiente] of [...pendientes]) {
        if (appState.newElement?.id === id) {
          continue; // aún dibujándose
        }
        const trazo = elementos.find((e) => e.id === id) as ExcalidrawFreeDrawElement | undefined;
        if (!trazo || trazo.isDeleted) {
          pendientes.delete(id);
          continue;
        }
        if (!trazo.lastCommittedPoint) {
          continue;
        }
        pendientes.delete(id);
        const version = trazo.version;
        queueMicrotask(() => aplicar(id, version, pendiente));
      }
    });

    const alOcultar = () => {
      if (document.visibilityState === "hidden") {
        cancelar();
      }
    };

    window.addEventListener("pointerdown", alPulsar, true);
    window.addEventListener("pointermove", alMover, true);
    window.addEventListener("pointerup", alSoltar, true);
    window.addEventListener("pointercancel", cancelar, true);
    window.addEventListener("blur", cancelar);
    document.addEventListener("visibilitychange", alOcultar);
    return () => {
      desuscribir();
      if (gesto) {
        window.clearTimeout(gesto.temporizador);
      }
      window.removeEventListener("pointerdown", alPulsar, true);
      window.removeEventListener("pointermove", alMover, true);
      window.removeEventListener("pointerup", alSoltar, true);
      window.removeEventListener("pointercancel", cancelar, true);
      window.removeEventListener("blur", cancelar);
      document.removeEventListener("visibilitychange", alOcultar);
      alPintarRef.current(false);
    };
  }, [api, contenedor]);

  return vistaPrevia;
}
