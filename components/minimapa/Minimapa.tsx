"use client";

import { getCommonBounds, hashElementsVersion } from "@excalidraw/excalidraw";
import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import type { ExcalidrawImperativeAPI, NormalizedZoomValue } from "@excalidraw/excalidraw/types";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useBordeApuntes } from "../apuntes/abierto";
import { useBordeContexto } from "../contexto/abierto";
import { useVersionBarra } from "../barraSitio";
import { estaEscondido, gruposPlegados } from "../grupos/catalogo";
import { bordePaneles, limiteAbajo } from "../panelesIzquierda";
import { dibujarSencillo } from "./dibujar";
import { useMinimapaVisible } from "./estado";
import {
  aPizarra,
  cajaDeVista,
  cajaEnMapa,
  centrarEn,
  centroDeVista,
  dentro,
  encuadrar,
  unir,
  zoomConRueda,
  type Caja,
  type Encuadre,
  type Vista,
} from "./geometria";
import "./minimapa.css";

/**
 * El MINIMAPA (2026-09-28, traído de AI Studio; opción A de Alejandro): la
 * página en pequeño, con un recuadro de lo que se ve en pantalla. Su botón va
 * junto al zoom, en la fila 2 de la franja de las páginas; el mapa, abajo a la
 * izquierda, junto a la barra nueva (o a la derecha de los «Apuntes» si están
 * abiertos), con su borde de abajo donde acaban los Apuntes.
 *
 * - Lo dibujado va en SENCILLO (`dibujar.ts`: formas con su color, textos
 *   como rayas, imágenes en gris), en una imagen aparte que se rehace como
 *   mucho cada 120 ms mientras cambia la página; el recuadro, al momento.
 * - Pinchar fuera del recuadro lleva la vista ahí; arrastrar la mueve (desde
 *   el recuadro, por donde se cogió); la rueda encima cambia el zoom, sin mover
 *   el centro. Mientras se arrastra, el mapa no cambia de escala (si no, se
 *   movería debajo del ratón).
 * - Lo que se toca es un SVG, no un <canvas>: los gestos de la pizarra
 *   (`useMoverTablero`, `useRuedaRaton`, `useClicBloqueado`) solo atienden a un
 *   <canvas> de Excalidraw, y el mapa está dentro de `.excalidraw`.
 * - Ni en el móvil ni en modo zen. Con una página bloqueada, sí (se puede mirar).
 */

const ANCHO = 200; // como el de AI Studio (200 × 140)
const ALTO = 140;
const HUECO = 8;
const MARGEN = 6; // px del mapa libres alrededor de lo que enseña
const CADA_MS = 120; // lo dibujado, como mucho tan a menudo (mientras cambia)

type Sitio = { contenedor: HTMLElement; left: number; top: number };

type Contenido = { lienzo: HTMLCanvasElement; caja: Caja };

type Arrastre = { id: number; encuadre: Encuadre; agarre: { x: number; y: number } };

/** Lo que se ve de la página: lo vivo y lo que no esconde un grupo plegado. */
const aLaVista = (elementos: readonly ExcalidrawElement[]) => {
  const plegados = gruposPlegados(elementos);
  return elementos.filter((e) => !e.isDeleted && !estaEscondido(e, plegados));
};

const vistaDe = (api: ExcalidrawImperativeAPI): Vista => {
  const s = api.getAppState();
  return { scrollX: s.scrollX, scrollY: s.scrollY, zoom: s.zoom.value, ancho: s.width, alto: s.height };
};

export function Minimapa({ api }: { api: ExcalidrawImperativeAPI | null }) {
  const visible = useMinimapaVisible();
  const bordeApuntes = useBordeApuntes();
  const bordeContexto = useBordeContexto();
  const [sitio, setSitio] = useState<Sitio | null>(null);
  const [zen, setZen] = useState(false);
  const [cogido, setCogido] = useState(false);
  const lienzo = useRef<HTMLCanvasElement>(null);
  const capa = useRef<SVGSVGElement>(null);
  const mascara = useRef<SVGPathElement>(null);
  const marco = useRef<SVGRectElement>(null);
  const contenido = useRef<Contenido | null>(null);
  const encuadre = useRef<Encuadre | null>(null);
  const arrastre = useRef<Arrastre | null>(null);
  const pedido = useRef(false);
  const repintar = useRef<(() => void) | null>(null);
  const [dpr] = useState(() => (typeof window === "undefined" ? 1 : Math.min(window.devicePixelRatio || 1, 2)));

  const activo = visible && !zen && !!api;

  // Modo zen
  useEffect(() => {
    if (!api) return;
    const leer = () => setZen(!!api.getAppState().zenModeEnabled);
    leer();
    return api.onChange(leer);
  }, [api]);

  // Dónde va: abajo a la izquierda, junto a la barra (o a la derecha de los
  // Apuntes) y 16 px antes del final, como el borde de abajo de los Apuntes y de
  // la barra (components/panelesIzquierda.ts)
  const versionBarra = useVersionBarra();
  useLayoutEffect(() => {
    if (!activo) return;
    const colocar = () => {
      const contenedor = document.querySelector<HTMLElement>(".excalidraw");
      if (!contenedor || contenedor.classList.contains("excalidraw--mobile")) {
        setSitio(null);
        return;
      }
      const c = contenedor.getBoundingClientRect();
      const barra = contenedor.querySelector<HTMLElement>(".pizarra-barra")?.getBoundingClientRect();
      const borde = barra ? bordePaneles(contenedor, barra) : c.left + HUECO;
      const abajo = limiteAbajo(contenedor) - c.top;
      const nuevo = { contenedor, left: Math.round(borde - c.left + HUECO), top: Math.round(abajo - ALTO) };
      setSitio((antes) =>
        antes && antes.contenedor === nuevo.contenedor && antes.left === nuevo.left && antes.top === nuevo.top
          ? antes
          : nuevo,
      );
    };
    colocar();
    const contenedor = document.querySelector<HTMLElement>(".excalidraw");
    const observador = new ResizeObserver(colocar);
    if (contenedor) observador.observe(contenedor);
    // la barra: con botones de 32 mide 40 de ancho en vez de 48
    const barra = contenedor?.querySelector<HTMLElement>(".pizarra-barra");
    if (barra) observador.observe(barra);
    window.addEventListener("resize", colocar);
    return () => {
      observador.disconnect();
      window.removeEventListener("resize", colocar);
    };
  }, [activo, bordeApuntes, bordeContexto, versionBarra]);

  // Dibujar y seguir a la pizarra
  useEffect(() => {
    if (!activo || !sitio || !api) return;
    let vivo = true;
    let temporizador: ReturnType<typeof setTimeout> | null = null;
    let claveHecha = "";

    const pintar = () => {
      const c = lienzo.current;
      const ctx = c?.getContext("2d");
      if (!c || !ctx) return;
      const s = api.getAppState();
      const vista = vistaDe(api);
      const cajaVista = cajaDeVista(vista);
      const e =
        arrastre.current?.encuadre ?? encuadrar(unir(cajaVista, contenido.current?.caja ?? null), ANCHO, ALTO, MARGEN);
      encuadre.current = e;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = s.viewBackgroundColor || "#ffffff";
      ctx.fillRect(0, 0, ANCHO, ALTO);
      if (contenido.current) {
        const d = cajaEnMapa(e, contenido.current.caja);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(contenido.current.lienzo, d.x, d.y, d.ancho, d.alto);
      }
      const v = cajaEnMapa(e, cajaVista);
      mascara.current?.setAttribute(
        "d",
        `M0 0H${ANCHO}V${ALTO}H0Z M${v.x} ${v.y}h${v.ancho}v${v.alto}h${-v.ancho}Z`,
      );
      const m = marco.current;
      if (m) {
        m.setAttribute("x", String(v.x));
        m.setAttribute("y", String(v.y));
        m.setAttribute("width", String(Math.max(0, v.ancho)));
        m.setAttribute("height", String(Math.max(0, v.alto)));
      }
    };
    // Muchos avisos seguidos (cada paso de un arrastre) → un solo dibujo
    const pedirPintar = () => {
      if (pedido.current) return;
      pedido.current = true;
      queueMicrotask(() => {
        pedido.current = false;
        if (vivo) pintar();
      });
    };

    repintar.current = pedirPintar;

    // la huella de la página (con lo borrado, que es lo que da `onChange`)
    const claveDe = (elementos: readonly ExcalidrawElement[]) =>
      `${hashElementsVersion(elementos)}|${Object.keys(api.getFiles()).length}`;

    const rehacer = () => {
      temporizador = null;
      const todos = api.getSceneElementsIncludingDeleted();
      const clave = claveDe(todos);
      if (clave === claveHecha) return;
      claveHecha = clave;
      const elementos = aLaVista(todos);
      if (!elementos.length) {
        contenido.current = null;
        pedirPintar();
        return;
      }
      const [x1, y1, x2, y2] = getCommonBounds(elementos);
      // lo más grande que puede salir en el mapa, a la resolución de la
      // pantalla, y 2 px de aire para que no se corten los bordes
      const escala = Math.min((ANCHO * dpr) / Math.max(x2 - x1, 1e-6), (ALTO * dpr) / Math.max(y2 - y1, 1e-6));
      const aire = 2 / escala;
      const caja = { x: x1 - aire, y: y1 - aire, ancho: x2 - x1 + 2 * aire, alto: y2 - y1 + 2 * aire };
      const lienzoContenido = contenido.current?.lienzo ?? document.createElement("canvas");
      lienzoContenido.width = Math.max(1, Math.ceil(caja.ancho * escala));
      lienzoContenido.height = Math.max(1, Math.ceil(caja.alto * escala));
      const ctx = lienzoContenido.getContext("2d");
      if (!ctx) return;
      const empezo = performance.now();
      dibujarSencillo(ctx, elementos, caja, escala);
      // en `npm run dev`, lo que tarda, para medirlo desde la consola:
      // performance.getEntriesByName("pizarra-minimapa")
      if (process.env.NODE_ENV !== "production") performance.measure("pizarra-minimapa", { start: empezo });
      contenido.current = { lienzo: lienzoContenido, caja };
      pedirPintar();
    };

    const dejarCambios = api.onChange((elementos) => {
      pedirPintar();
      // mientras cambia (arrastrando algo), como mucho cada CADA_MS
      if (temporizador || claveDe(elementos) === claveHecha) return;
      temporizador = setTimeout(rehacer, CADA_MS);
    });
    const dejarVista = api.onScrollChange(pedirPintar);
    rehacer();
    pintar();
    return () => {
      vivo = false;
      repintar.current = null;
      dejarCambios();
      dejarVista();
      if (temporizador) clearTimeout(temporizador);
    };
  }, [activo, sitio, api, dpr]);

  // Al esconderlo se olvida lo dibujado (al volver se hace de nuevo)
  useEffect(() => {
    if (!activo) contenido.current = null;
  }, [activo]);

  // La rueda encima: el zoom de la pizarra (a mano: la de React es pasiva y no
  // deja parar la del navegador)
  useEffect(() => {
    const svg = capa.current;
    if (!svg || !api) return;
    const alRodar = (ev: WheelEvent) => {
      ev.preventDefault();
      ev.stopPropagation();
      if (arrastre.current) return;
      const { zoom, scrollX, scrollY } = zoomConRueda(vistaDe(api), ev.deltaY, ev.deltaMode);
      api.updateScene({ appState: { zoom: { value: zoom as NormalizedZoomValue }, scrollX, scrollY } });
    };
    svg.addEventListener("wheel", alRodar, { passive: false });
    return () => svg.removeEventListener("wheel", alRodar);
  }, [activo, sitio, api]);

  const puntoEnMapa = (ev: { clientX: number; clientY: number }) => {
    const r = capa.current!.getBoundingClientRect();
    return { x: ev.clientX - r.left, y: ev.clientY - r.top };
  };

  const llevarA = (mx: number, my: number) => {
    const a = arrastre.current;
    if (!a || !api) return;
    const p = aPizarra(a.encuadre, mx, my);
    const v = vistaDe(api);
    const { scrollX, scrollY } = centrarEn(p.x - a.agarre.x, p.y - a.agarre.y, v.zoom, v.ancho, v.alto);
    api.updateScene({ appState: { scrollX, scrollY } });
  };

  const alPulsar = (ev: React.PointerEvent<SVGSVGElement>) => {
    if (ev.button !== 0 || !api || !encuadre.current) return;
    ev.preventDefault();
    ev.stopPropagation();
    ev.currentTarget.setPointerCapture(ev.pointerId);
    const { x, y } = puntoEnMapa(ev);
    const e = encuadre.current;
    const vista = vistaDe(api);
    const p = aPizarra(e, x, y);
    const centro = centroDeVista(vista);
    // Dentro del recuadro se coge por donde se pinchó; fuera, la vista salta ahí
    const agarre = dentro(cajaEnMapa(e, cajaDeVista(vista)), x, y)
      ? { x: p.x - centro.x, y: p.y - centro.y }
      : { x: 0, y: 0 };
    arrastre.current = { id: ev.pointerId, encuadre: e, agarre };
    setCogido(true);
    llevarA(x, y);
  };

  const alMover = (ev: React.PointerEvent<SVGSVGElement>) => {
    if (arrastre.current?.id !== ev.pointerId) return;
    const { x, y } = puntoEnMapa(ev);
    llevarA(x, y);
  };

  const alSoltar = (ev: React.PointerEvent<SVGSVGElement>) => {
    if (arrastre.current?.id !== ev.pointerId) return;
    arrastre.current = null;
    setCogido(false);
    // la escala del mapa se pone al día con la vista nueva
    repintar.current?.();
  };

  if (!activo || !sitio) return null;
  return createPortal(
    <div className="pizarra-minimapa" style={{ left: sitio.left, top: sitio.top, width: ANCHO, height: ALTO }}>
      <canvas
        ref={lienzo}
        className="pizarra-minimapa__dibujo"
        width={ANCHO * dpr}
        height={ALTO * dpr}
        style={{ width: ANCHO, height: ALTO }}
        aria-hidden="true"
      />
      <svg
        ref={capa}
        className="pizarra-minimapa__capa"
        role="img"
        aria-label="Minimapa: pincha o arrastra para moverte por la página"
        width={ANCHO}
        height={ALTO}
        viewBox={`0 0 ${ANCHO} ${ALTO}`}
        data-cogido={cogido || undefined}
        onPointerDown={alPulsar}
        onPointerMove={alMover}
        onPointerUp={alSoltar}
        onPointerCancel={alSoltar}
        onLostPointerCapture={alSoltar}
        onContextMenu={(ev) => ev.preventDefault()}
      >
        <path ref={mascara} className="pizarra-minimapa__mascara" fillRule="evenodd" />
        <rect ref={marco} className="pizarra-minimapa__marco" rx="2" />
      </svg>
    </div>,
    sitio.contenedor,
  );
}
