"use client";

import { getCommonBounds, newElementWith } from "@excalidraw/excalidraw";
import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { FORMA_POR_ID, formaDe, type IdForma } from "./catalogo";
import { cajaDe, conEsquinasDe, construirForma, estiloDe } from "./construirForma";
import { CuadriculaFormas } from "./CuadriculaFormas";
import { escribirDentro } from "./escribirDentro";
import {
  apartarDelOrigen,
  cajaCentrada,
  centroDe,
  CERCA_DEL_ORIGEN,
  colocarMenu,
  ladoDeLlegada,
  ladoLocal,
  ladoQueMira,
  sobreOrigen,
  UMBRAL_ARRASTRE,
  type Caja,
  type Lado,
  type Punto,
} from "./geometriaUnir";
import { getGestoUnir, setGestoUnir, suscribirGestoUnir, type GestoUnir } from "./gestoUnir";
import { IconoForma } from "./IconoForma";
import { aPantalla, CapaUnir, ContornoDestino, Guia, type Vista } from "./VistaUnir";
import { alCambiarDePagina } from "../paginas/eventos";

/**
 * Unir formas arrastrando un «+» (Plan 7, como Miro y Canva; maqueta aprobada
 * el 2026-09-27). El «+» de la barra de la forma solo empieza el gesto
 * (`gestoUnir.ts`); esto hace el resto, y está SIEMPRE montado en la Pizarra
 * porque la barra se esconde mientras dura:
 *
 * - Sigue al ratón en `window`, en captura y solo durante el gesto (Excalidraw
 *   no se entera: ni mueve nada ni cambia la selección). Menos de 4 px entre
 *   pulsar y soltar es un clic: otra forma igual al lado, ya escribiendo dentro.
 * - Arrastrando, una flecha discontinua sigue al ratón; encima de una forma, se
 *   marca en azul con el punto del lado por donde llegará (el más cercano al
 *   ratón; en su centro, el que mira a la de origen).
 * - Al soltar: en una forma → unidas, y queda elegida la flecha (como Miro); en
 *   un hueco → el menú (`MenuUnir`); cerca de la de origen o encima de la
 *   interfaz → nada.
 * - Escape cancela; las demás teclas no hacen nada mientras se arrastra (un
 *   Supr sin querer no borra la forma). Con la rueda, la guía y el menú siguen
 *   al tablero (se vuelve a calcular en cada `onChange`).
 */

const contenedorDe = () => document.querySelector<HTMLElement>(".excalidraw");

const vistaDe = (api: ExcalidrawImperativeAPI): Vista => {
  const s = api.getAppState();
  return { scrollX: s.scrollX, scrollY: s.scrollY, zoom: s.zoom.value };
};

/** De px de la ventana a la escena. */
const aEscena = (api: ExcalidrawImperativeAPI, [cx, cy]: Punto): Punto => {
  const s = api.getAppState();
  return [(cx - s.offsetLeft) / s.zoom.value - s.scrollX, (cy - s.offsetTop) / s.zoom.value - s.scrollY];
};

/** ¿Hay algo de la interfaz (no el lienzo) bajo el ratón? */
const sobreInterfaz = ([cx, cy]: Punto) => {
  const debajo = document.elementFromPoint(cx, cy);
  return !(debajo instanceof HTMLCanvasElement && debajo.classList.contains("interactive"));
};

/** La caja RECTA (la de la pantalla) de un elemento, girado o no. */
const cajaRecta = (e: ExcalidrawElement): Caja => {
  const [x1, y1, x2, y2] = getCommonBounds([e]);
  return { x: x1, y: y1, ancho: x2 - x1, alto: y2 - y1 };
};

const buscar = (api: ExcalidrawImperativeAPI, id: string) =>
  api.getSceneElements().find((e) => e.id === id) ?? null;

type Calculo = {
  origen: ExcalidrawElement;
  escena: Punto;
  /** Cerca de la de origen, o encima de la interfaz: soltar ahí no hace nada. */
  nada: boolean;
  destino: ExcalidrawElement | null;
  lado: Lado | null;
};

/** Dónde está el ratón y a qué se uniría (lo mismo para pintar y para soltar). */
const calcular = (api: ExcalidrawImperativeAPI, origenId: string, cliente: Punto): Calculo | null => {
  const origen = buscar(api, origenId);
  if (!origen) return null;
  const escena = aEscena(api, cliente);
  const zoom = api.getAppState().zoom.value;
  const nada = sobreOrigen(escena, cajaRecta(origen), CERCA_DEL_ORIGEN / zoom) || sobreInterfaz(cliente);
  const destino = nada ? null : api.pizarraFormaParaUnir(escena[0], escena[1], origenId);
  const lado = destino
    ? ladoDeLlegada({ ...cajaDe(destino), angulo: destino.angle }, escena, centroDe(cajaDe(origen)))
    : null;
  return { origen, escena, nada, destino, lado };
};

/**
 * El «+» pulsado y soltado sin moverse (o pulsado con el teclado): otra forma
 * igual al lado, unida y escribiendo dentro.
 */
export const clicEnMas = (api: ExcalidrawImperativeAPI, lado: Lado) => {
  const nueva = api.pizarraCrearNodoEnlazado(lado);
  if (nueva) escribirDentro(api, nueva);
};

const alLienzo = () => contenedorDe()?.focus({ preventScroll: true });

/** Soltar el «+» arrastrado. */
const soltar = (api: ExcalidrawImperativeAPI, g: Extract<GestoUnir, { fase: "arrastrando" }>) => {
  const c = calcular(api, g.origenId, g.cliente);
  if (!c || c.nada) {
    setGestoUnir(null);
    return;
  }
  if (c.destino && c.lado) {
    setGestoUnir(null);
    api.pizarraConectar(g.origenId, ladoLocal(g.lado, c.origen.angle), { id: c.destino.id, lado: c.lado });
    alLienzo();
    return;
  }
  setGestoUnir({ fase: "menu", origenId: g.origenId, lado: g.lado, punto: c.escena });
};

/**
 * Elegir en el menú: la forma nueva, centrada donde se soltó (apartada si
 * pisaría la de origen), unida por el lado que mira a la de origen y ya
 * escribiendo dentro. «La misma forma» es una copia exacta (tamaño, colores,
 * grosor); las demás, del tamaño de un clic y con los colores de la de origen.
 */
const elegir = (api: ExcalidrawImperativeAPI, g: Extract<GestoUnir, { fase: "menu" }>, id: IdForma | "misma") => {
  setGestoUnir(null);
  const origen = buscar(api, g.origenId);
  const idForma = id === "misma" ? formaDe(origen) : id;
  const forma = idForma ? FORMA_POR_ID.get(idForma) : null;
  if (!origen || !forma) return;
  const zoom = api.getAppState().zoom.value;
  const suya = cajaDe(origen);
  const [ancho, alto] = id === "misma" ? [suya.ancho, suya.alto] : [forma.clic[0] / zoom, forma.clic[1] / zoom];
  const caja = apartarDelOrigen(cajaCentrada(g.punto, ancho, alto), cajaRecta(origen));
  const e = estiloDe(origen);
  const pieza = construirForma(forma, caja, {
    strokeColor: e.strokeColor,
    backgroundColor: e.backgroundColor,
    fillStyle: e.fillStyle,
    strokeWidth: e.strokeWidth,
    strokeStyle: e.strokeStyle,
    opacity: e.opacity,
    roughness: id === "misma" ? e.roughness : 0,
    // «La misma forma»: también girada como ella (como el clic en el «+»)
    ...(id === "misma" ? { angle: e.angle } : {}),
  });
  // la copia exacta, también con sus esquinas redondeadas (y volteada como
  // ella, si es de silueta: Plan 13)
  const volteo = origen.customData?.pizarraSiluetaVolteo;
  const nueva =
    id === "misma"
      ? newElementWith(conEsquinasDe(pieza, forma, origen), volteo ? { customData: { ...pieza.customData, pizarraSiluetaVolteo: volteo } } : {})
      : pieza;
  const hecho = api.pizarraConectar(g.origenId, ladoLocal(g.lado, origen.angle), {
    elemento: nueva,
    lado: ladoQueMira({ ...caja, angulo: 0 }, centroDe(suya)),
  });
  if (hecho?.nuevoId) escribirDentro(api, hecho.nuevoId);
  else alLienzo();
};

export function UnirFormas({ api }: { api: ExcalidrawImperativeAPI | null }) {
  const gesto = useSyncExternalStore(suscribirGestoUnir, getGestoUnir, () => null);
  const [, setTic] = useState(0);
  const activo = !!gesto;

  // con el gesto en marcha, cualquier cambio del lienzo (la rueda, el zoom)
  // vuelve a colocar la guía y el menú
  useEffect(() => {
    if (!api || !activo) return;
    return api.onChange(() => setTic((t) => t + 1));
  }, [api, activo]);

  // al cambiar de página, la forma de origen ya no está: se cancela
  useEffect(() => alCambiarDePagina(() => setGestoUnir(null)), []);

  useEffect(() => {
    if (!api) return;
    const alMover = (e: PointerEvent) => {
      const g = getGestoUnir();
      if (!g || g.fase === "menu" || e.pointerId !== g.pointerId) return;
      e.stopPropagation();
      const cliente: Punto = [e.clientX, e.clientY];
      // Plan 21: con el dedo, un toque se mueve más sin querer (10 px en vez de 4)
      const umbral = g.fase === "pulsado" && g.tactil ? 10 : UMBRAL_ARRASTRE;
      if (g.fase === "pulsado" && Math.hypot(cliente[0] - g.inicio[0], cliente[1] - g.inicio[1]) < umbral) {
        return;
      }
      setGestoUnir({ fase: "arrastrando", origenId: g.origenId, lado: g.lado, pointerId: g.pointerId, cliente });
    };
    const alSoltar = (e: PointerEvent) => {
      const g = getGestoUnir();
      if (!g || g.fase === "menu" || e.pointerId !== g.pointerId) return;
      e.stopPropagation();
      if (g.fase === "pulsado") {
        setGestoUnir(null);
        clicEnMas(api, g.lado);
        return;
      }
      soltar(api, { ...g, cliente: [e.clientX, e.clientY] });
    };
    const alCancelar = (e: PointerEvent) => {
      const g = getGestoUnir();
      if (g && g.fase !== "menu" && e.pointerId === g.pointerId) setGestoUnir(null);
    };
    const alTecla = (e: KeyboardEvent) => {
      const g = getGestoUnir();
      if (!g) return;
      if (g.fase === "menu") {
        if (e.key === "Escape" || e.key === "Enter") {
          e.preventDefault();
          e.stopPropagation();
          if (e.key === "Enter") elegir(api, g, "misma");
          else {
            setGestoUnir(null);
            alLienzo();
          }
          return;
        }
        // cualquier otra: se cierra el menú y la tecla hace lo suyo (Ctrl+Z…)
        setGestoUnir(null);
        return;
      }
      // arrastrando: solo Escape (cancela); las demás, a ninguna parte
      e.preventDefault();
      e.stopPropagation();
      if (e.key === "Escape") setGestoUnir(null);
    };
    // con el menú abierto, un clic fuera solo lo cierra (no llega al lienzo)
    const alPulsar = (e: PointerEvent) => {
      if (getGestoUnir()?.fase !== "menu") return;
      if (e.target instanceof Element && e.target.closest(".pizarra-unir__menu")) return;
      e.preventDefault();
      e.stopPropagation();
      setGestoUnir(null);
    };
    const alPerder = () => {
      if (getGestoUnir()) setGestoUnir(null);
    };
    const alOcultar = () => {
      if (document.visibilityState === "hidden") alPerder();
    };
    window.addEventListener("pointermove", alMover, true);
    window.addEventListener("pointerup", alSoltar, true);
    window.addEventListener("pointercancel", alCancelar, true);
    window.addEventListener("pointerdown", alPulsar, true);
    window.addEventListener("keydown", alTecla, true);
    window.addEventListener("blur", alPerder);
    document.addEventListener("visibilitychange", alOcultar);
    return () => {
      window.removeEventListener("pointermove", alMover, true);
      window.removeEventListener("pointerup", alSoltar, true);
      window.removeEventListener("pointercancel", alCancelar, true);
      window.removeEventListener("pointerdown", alPulsar, true);
      window.removeEventListener("keydown", alTecla, true);
      window.removeEventListener("blur", alPerder);
      document.removeEventListener("visibilitychange", alOcultar);
      setGestoUnir(null);
    };
  }, [api]);

  if (!api || !gesto || gesto.fase === "pulsado") return null;
  const contenedor = contenedorDe();
  if (!contenedor) return null;
  const vista = vistaDe(api);
  const origen = buscar(api, gesto.origenId);
  if (!origen) return null;
  const inicio = api.pizarraPuntoDeLado(gesto.origenId, ladoLocal(gesto.lado, origen.angle));
  if (!inicio) return null;
  const desde = aPantalla(vista, [inicio.x, inicio.y]);

  if (gesto.fase === "menu") {
    return createPortal(
      <>
        <CapaUnir>
          <Guia desde={desde} hasta={aPantalla(vista, gesto.punto)} activa={false} />
        </CapaUnir>
        <MenuUnir api={api} gesto={gesto} origen={origen} vista={vista} contenedor={contenedor} />
      </>,
      contenedor,
    );
  }

  const c = calcular(api, gesto.origenId, gesto.cliente);
  if (!c) return null;
  const llegada = c.destino && c.lado ? api.pizarraPuntoDeLado(c.destino.id, c.lado) : null;
  const punto = c.destino && c.lado ? api.pizarraPuntoDeLado(c.destino.id, c.lado, true) : null;
  const hasta = llegada ? aPantalla(vista, [llegada.x, llegada.y]) : aPantalla(vista, c.escena);
  return createPortal(
    <CapaUnir>
      {c.destino && (
        <ContornoDestino
          elemento={c.destino}
          punto={punto ? aPantalla(vista, [punto.x, punto.y]) : null}
          vista={vista}
        />
      )}
      <Guia desde={desde} hasta={hasta} activa={!!c.destino} />
    </CapaUnir>,
    contenedor,
  );
}

/**
 * El menú al soltar en un hueco, como el de Miro: arriba «La misma forma ↵» y
 * debajo las 12 formas, todas elegibles. Junto al punto donde se soltó (sigue
 * al tablero) y sin salirse de la pantalla.
 */
function MenuUnir({
  api,
  gesto,
  origen,
  vista,
  contenedor,
}: {
  api: ExcalidrawImperativeAPI;
  gesto: Extract<GestoUnir, { fase: "menu" }>;
  origen: ExcalidrawElement;
  vista: Vista;
  contenedor: HTMLElement;
}) {
  const caja = useRef<HTMLDivElement>(null);
  const [tamano, setTamano] = useState<{ ancho: number; alto: number } | null>(null);
  useLayoutEffect(() => {
    const c = caja.current;
    if (!c) return;
    setTamano((t) =>
      t && t.ancho === c.offsetWidth && t.alto === c.offsetHeight ? t : { ancho: c.offsetWidth, alto: c.offsetHeight },
    );
  }, []);
  const punto = aPantalla(vista, gesto.punto);
  const sitio = tamano
    ? colocarMenu(punto, tamano.ancho, tamano.alto, { ancho: contenedor.clientWidth, alto: contenedor.clientHeight })
    : null;
  const suya = formaDe(origen);
  return (
    <div
      ref={caja}
      className="pizarra-formas pizarra-unir__menu"
      role="menu"
      aria-label="Unir con una forma nueva"
      style={sitio ?? { left: punto[0], top: punto[1], visibility: "hidden" }}
    >
      <button
        type="button"
        className="pizarra-unir__misma"
        role="menuitem"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => elegir(api, gesto, "misma")}
      >
        {suya && <IconoForma id={suya} />}
        <span>La misma forma</span>
        <kbd aria-label="Enter">↵</kbd>
      </button>
      <CuadriculaFormas elegida={null} alElegir={(id) => elegir(api, gesto, id)} />
    </div>
  );
}
