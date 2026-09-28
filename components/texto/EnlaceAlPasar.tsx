"use client";

import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { IconExternalLink } from "@tabler/icons-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import "./texto.css";
import { alCambiarDePagina } from "../paginas/eventos";

/**
 * El letrerito de un ENLACE (botón «Texto», 2026-09-28, opción A elegida por
 * Alejandro sobre maqueta): al pasar el ratón por una palabra con enlace sale
 * encima su dirección y «Abrir». Un clic en el texto lo sigue eligiendo, como
 * siempre; solo el «Abrir» abre. Así nadie tiene que saberse el Ctrl + clic
 * (que sigue valiendo).
 *
 * - Qué palabra hay bajo el ratón y dónde está, lo dice Excalidraw
 *   (`pizarraEnlaceEn`, vendor: la misma cuenta que el Ctrl + clic, también en
 *   textos girados, en formas, notas y flechas, y sin lo escondido en un grupo
 *   plegado ni el texto que se está escribiendo).
 * - Se queda un momento al salir de la palabra, para poder llegar al letrerito.
 * - Con el táctil no hay «pasar el ratón»: sale al tocar el enlace de un texto
 *   que ya estaba elegido, y se va al tocar en otro sitio.
 * - Sin enlace escribiendo, arrastrando, con otra herramienta (salvo la mano)
 *   ni con un botón del ratón pulsado.
 */

type Letrero = {
  link: string;
  /** Dónde apunta: el medio del borde de arriba (o de abajo) de la palabra. */
  x: number;
  y: number;
  debajo: boolean;
  /** Tocado en táctil: no se va al mover, solo al tocar en otro sitio. */
  fijo: boolean;
};

const HUECO = 6; // px entre la palabra y el letrerito
const ALTO = 36; // alto del letrerito (para saber si cabe encima)
const MARGEN = 8; // px mínimos hasta el borde de la pizarra
const ESPERA_MS = 300; // lo que se queda al salir de la palabra

/** La dirección, más corta: sin «https://» ni «www.» ni la barra del final. */
const corta = (link: string) =>
  link
    .replace(/^[a-z]+:\/\//i, "")
    .replace(/^www\./i, "")
    .replace(/\/$/, "");

export function EnlaceAlPasar({ api }: { api: ExcalidrawImperativeAPI | null }) {
  const [letrero, setLetrero] = useState<Letrero | null>(null);
  const [izquierda, setIzquierda] = useState<number | null>(null);
  const caja = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!api) return;
    const contenedor = () => document.querySelector<HTMLElement>(".excalidraw");
    let temporizador: number | null = null;
    let ultimo: { x: number; y: number } | null = null;
    let actual: Letrero | null = null;
    let tactil: { x: number; y: number; id: string | null; elegido: boolean } | null = null;

    const poner = (nuevo: Letrero | null) => {
      if (
        nuevo === actual ||
        (nuevo &&
          actual &&
          nuevo.link === actual.link &&
          Math.round(nuevo.x) === Math.round(actual.x) &&
          Math.round(nuevo.y) === Math.round(actual.y) &&
          nuevo.debajo === actual.debajo &&
          nuevo.fijo === actual.fijo)
      ) {
        return;
      }
      actual = nuevo;
      setLetrero(nuevo);
    };
    const cancelar = () => {
      if (temporizador !== null) window.clearTimeout(temporizador);
      temporizador = null;
    };
    const quitar = () => {
      cancelar();
      poner(null);
    };
    const quitarLuego = () => {
      if (!actual || actual.fijo || temporizador !== null) return;
      temporizador = window.setTimeout(() => {
        temporizador = null;
        poner(null);
      }, ESPERA_MS);
    };
    /** ¿Se puede enseñar ahora un enlace? */
    const sePuede = () => {
      const s = api.getAppState();
      return (
        !s.editingTextElement &&
        !s.newElement &&
        !s.selectedElementsAreBeingDragged &&
        !s.isResizing &&
        !s.isRotating &&
        !s.contextMenu &&
        (s.viewModeEnabled || s.activeTool.type === "selection" || s.activeTool.type === "hand")
      );
    };
    /** El letrerito de la palabra que hay en ese punto de la ventana, o `null`. */
    const buscar = (x: number, y: number, fijo: boolean): Letrero | null => {
      const c = contenedor();
      const hallado = c && sePuede() ? api.pizarraEnlaceEn(x, y) : null;
      if (!c || !hallado) return null;
      const r = c.getBoundingClientRect();
      const [arriba, abajo] =
        hallado.arriba.y <= hallado.abajo.y ? [hallado.arriba, hallado.abajo] : [hallado.abajo, hallado.arriba];
      const debajo = arriba.y - r.top - HUECO - ALTO < MARGEN;
      const punto = debajo ? abajo : arriba;
      return {
        link: hallado.link,
        x: punto.x - r.left,
        y: punto.y - r.top + (debajo ? HUECO : -HUECO),
        debajo,
        fijo,
      };
    };
    const dentroDelLetrero = (objetivo: EventTarget | null) =>
      objetivo instanceof Node && !!caja.current?.contains(objetivo);
    const enElLienzo = (objetivo: EventTarget | null) =>
      objetivo instanceof HTMLCanvasElement && objetivo.classList.contains("interactive");

    const alMover = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      ultimo = { x: e.clientX, y: e.clientY };
      if (dentroDelLetrero(e.target)) {
        cancelar();
        return;
      }
      if (e.buttons !== 0) {
        quitar();
        return;
      }
      const nuevo = enElLienzo(e.target) ? buscar(e.clientX, e.clientY, false) : null;
      if (nuevo) {
        cancelar();
        poner(nuevo);
      } else {
        quitarLuego();
      }
    };
    const alPulsar = (e: PointerEvent) => {
      if (dentroDelLetrero(e.target)) return;
      quitar();
      if (e.pointerType !== "touch" || !enElLienzo(e.target)) {
        tactil = null;
        return;
      }
      // táctil: el texto tenía que estar ya elegido ANTES de tocarlo
      const hallado = sePuede() ? api.pizarraEnlaceEn(e.clientX, e.clientY) : null;
      tactil = {
        x: e.clientX,
        y: e.clientY,
        id: hallado?.id ?? null,
        elegido: !!hallado && !!api.getAppState().selectedElementIds[hallado.id],
      };
    };
    const alSoltar = (e: PointerEvent) => {
      const toque = tactil;
      tactil = null;
      if (e.pointerType !== "touch" || !toque?.elegido) return;
      if (Math.hypot(e.clientX - toque.x, e.clientY - toque.y) > 10) return;
      // después de que Excalidraw haya decidido la selección
      window.setTimeout(() => poner(buscar(e.clientX, e.clientY, true)), 0);
    };
    // la pizarra se mueve o cambia bajo el ratón (rueda, zoom, deshacer…)
    const alCambiar = () => {
      if (!actual) return;
      if (actual.fijo) {
        if (!sePuede()) quitar();
        return;
      }
      poner(ultimo ? buscar(ultimo.x, ultimo.y, false) : null);
    };
    const alSalir = () => quitar();

    window.addEventListener("pointermove", alMover, { passive: true });
    window.addEventListener("pointerdown", alPulsar, true);
    window.addEventListener("pointerup", alSoltar, true);
    window.addEventListener("keydown", alSalir, true);
    window.addEventListener("blur", alSalir);
    document.documentElement.addEventListener("pointerleave", alSalir);
    const dejarDeEscuchar = api.onChange(alCambiar);
    // al cambiar de página, el enlace de la página que se deja no sigue a la vista
    const dejarPaginas = alCambiarDePagina(quitar);
    return () => {
      dejarPaginas();
      cancelar();
      window.removeEventListener("pointermove", alMover);
      window.removeEventListener("pointerdown", alPulsar, true);
      window.removeEventListener("pointerup", alSoltar, true);
      window.removeEventListener("keydown", alSalir, true);
      window.removeEventListener("blur", alSalir);
      document.documentElement.removeEventListener("pointerleave", alSalir);
      dejarDeEscuchar();
    };
  }, [api]);

  // que no se salga por los lados: se mide y se corre lo justo
  useLayoutEffect(() => {
    const b = caja.current;
    const c = document.querySelector<HTMLElement>(".excalidraw");
    if (!letrero || !b || !c) {
      setIzquierda(null);
      return;
    }
    const ancho = b.offsetWidth;
    const maximo = c.clientWidth - MARGEN - ancho / 2;
    setIzquierda(Math.round(Math.min(Math.max(letrero.x, MARGEN + ancho / 2), Math.max(MARGEN + ancho / 2, maximo))));
  }, [letrero]);

  const contenedor = typeof document === "undefined" ? null : document.querySelector<HTMLElement>(".excalidraw");
  if (!letrero || !contenedor) return null;
  return createPortal(
    <div
      ref={caja}
      className="pizarra-enlace"
      role="tooltip"
      data-debajo={letrero.debajo || undefined}
      style={{
        left: izquierda ?? letrero.x,
        top: letrero.y,
        visibility: izquierda === null ? "hidden" : undefined,
      }}
    >
      <span className="pizarra-enlace__direccion" title={letrero.link}>
        {corta(letrero.link)}
      </span>
      <a
        className="pizarra-enlace__abrir"
        href={letrero.link}
        target="_blank"
        rel="noopener noreferrer"
      >
        <IconExternalLink aria-hidden="true" />
        Abrir
      </a>
    </div>,
    contenedor,
  );
}
