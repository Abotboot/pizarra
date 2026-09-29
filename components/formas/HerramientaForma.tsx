"use client";

import { CaptureUpdateAction, mutateElement } from "@excalidraw/excalidraw";
import type { AppState, ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { contornoForma, FORMA_POR_ID, type Forma, type IdFormaDibujo } from "./catalogo";
import { construirForma, redondez, type Caja } from "./construirForma";
import { escribirDentro } from "./escribirDentro";
import { estiloDeLaNueva } from "./estiloNuevas";
import { esHerramientaDibujo, formaDeHerramienta } from "./herramienta";

/**
 * Poner formas (Plan 6): las 4 cosas de Miro que eligió Alejandro, en lo que
 * toca a PONER una forma.
 *
 * - Las NATIVAS (cuadrado, rectángulo, círculo, rombo) las dibuja Excalidraw
 *   con su herramienta. Aquí solo se retoca la forma recién hecha en
 *   `onPointerUp`, que llega ANTES de que Excalidraw borre lo diminuto (su
 *   `isInvisiblySmallElement`) y cierre la forma: un clic sin arrastrar le da
 *   el tamaño de un clic (dividido por el zoom, centrada en el clic), las
 *   líneas salen limpias (`roughness 0`) y las esquinas, las de la forma
 *   elegida. Luego Excalidraw hace lo suyo (seleccionar, un paso de deshacer,
 *   volver a Selección) y, sin candado, se empieza a escribir dentro
 *   (`pizarraEditarTexto`, de nuestra copia).
 * - Las DE DIBUJO usan una herramienta propia (`custom`), con la que Excalidraw
 *   no hace nada: el gesto, la vista previa y la forma los hace este
 *   componente. Se mete con `pizarraReemplazarConHistorial`: UN paso de
 *   deshacer.
 *
 * Y las dos, con los interruptores «Relleno» y «Borde» del panel encendidos
 * (`estiloNuevas.ts`), salen con ese relleno y ese borde: las nativas desde que
 * nacen (también mientras se arrastran), las de dibujo al ponerlas. Las
 * nativas nacen también con la línea limpia y sus esquinas (rectas): arrastrando
 * se ve ya como quedará.
 *
 * ⚠️ Al cambiar el ESTILO de una forma con `mutateElement` hay que pasarle
 * también su tamaño (aunque sea el mismo): Excalidraw guarda el dibujo de cada
 * forma y solo lo rehace si cambia el tamaño. Sin eso, arrastrando, la forma
 * quedaba recta en los datos pero se seguía viendo redondeada y a mano (el
 * dibujo de fábrica, hecho mientras se arrastraba) hasta recargar. Pasó el
 * 2026-09-28 (`docs/auto-blindaje.md`).
 *
 * También en el móvil desde el Plan 12 (la barra sale allí): un toque pone la
 * forma de un clic y se escribe dentro, como en el ordenador.
 */

const MIN_ARRASTRE = 3; // px de pantalla: menos es un clic

type Gesto = { pointerId: number; forma: Forma; origen: [number, number]; inicio: [number, number]; caja: Caja | null };

/** La caja de un clic: el tamaño de la forma, dividido por el zoom, centrada. */
const cajaDeClic = (forma: Forma, [x, y]: readonly [number, number], zoom: number): Caja => {
  const ancho = forma.clic[0] / zoom;
  const alto = forma.clic[1] / zoom;
  return { x: x - ancho / 2, y: y - alto / 2, ancho, alto };
};

/**
 * Plan 13: una forma de silueta (píldora, cilindro…) es el rectángulo de
 * Excalidraw con su `customData.pizarraSilueta`: se le pone en cuanto nace, y
 * así se ve con su silueta también mientras se arrastra.
 */
const conSilueta = (forma: Forma, nueva: { customData?: Record<string, unknown> }) =>
  forma.nativa?.silueta ? { customData: { ...nueva.customData, pizarraSilueta: forma.nativa.silueta } } : {};

/** De la escena a la pantalla (relativo al contenedor de Excalidraw). */
const aPantalla = (s: AppState, x: number, y: number) => ({
  left: (x + s.scrollX) * s.zoom.value,
  top: (y + s.scrollY) * s.zoom.value,
});

export function HerramientaForma({ api }: { api: ExcalidrawImperativeAPI | null }) {
  const [vista, setVista] = useState<{ forma: Forma; caja: Caja } | null>(null);

  // Las nativas: retocar la recién hecha antes de que Excalidraw la cierre.
  useEffect(() => {
    if (!api) return;
    return api.onPointerUp((tool, pointerDownState) => {
      const s = api.getAppState();
      const nueva = s.newElement;
      if (!nueva || nueva.type !== tool.type || !["rectangle", "ellipse", "diamond"].includes(nueva.type)) {
        return;
      }
      const id = formaDeHerramienta(tool);
      const forma = id ? FORMA_POR_ID.get(id) : null;
      if (!forma?.nativa) return;
      const cambios: Record<string, unknown> = {
        roughness: 0,
        roundness: redondez(forma),
        ...estiloDeLaNueva(),
        ...conSilueta(forma, nueva),
        // el tamaño, aunque no cambie: que Excalidraw rehaga su dibujo (ver arriba)
        width: nueva.width,
        height: nueva.height,
      };
      if (nueva.width < 2 && nueva.height < 2) {
        const origen = pointerDownState.origin;
        const caja = cajaDeClic(forma, [origen.x, origen.y], s.zoom.value);
        Object.assign(cambios, { x: caja.x, y: caja.y, width: caja.ancho, height: caja.alto });
      }
      mutateElement(nueva, cambios as Parameters<typeof mutateElement>[1]);
      if (tool.locked) return;
      // Cuando Excalidraw haya cerrado la forma (seleccionada, en Selección):
      // a escribir dentro, como en Miro.
      escribirDentro(api, nueva.id);
    });
  }, [api]);

  // Las nativas, en cuanto Excalidraw la crea (al pulsar): la línea limpia, sus
  // esquinas (rectas) y los interruptores «Relleno» y «Borde», para que se vea
  // así también mientras se arrastra (no con el estilo de fábrica de Excalidraw,
  // redondeada y a mano, y al soltar de otra manera).
  useEffect(() => {
    if (!api) return;
    const hechas = new WeakSet<object>();
    return api.onChange((_, s) => {
      const nueva = s.newElement;
      if (!nueva || hechas.has(nueva) || !["rectangle", "ellipse", "diamond"].includes(nueva.type)) return;
      const id = formaDeHerramienta(s.activeTool);
      const forma = id ? FORMA_POR_ID.get(id) : null;
      if (!forma?.nativa) return;
      hechas.add(nueva);
      mutateElement(nueva, {
        roughness: 0,
        roundness: redondez(forma),
        ...estiloDeLaNueva(),
        ...conSilueta(forma, nueva),
        // el tamaño, aunque no cambie: que Excalidraw rehaga su dibujo (ver arriba)
        width: nueva.width,
        height: nueva.height,
      } as Parameters<typeof mutateElement>[1]);
    });
  }, [api]);

  // Las de dibujo: el gesto entero.
  useEffect(() => {
    if (!api) return;
    let gesto: Gesto | null = null;

    const escena = (e: PointerEvent): [number, number] => {
      const s = api.getAppState();
      return [
        (e.clientX - s.offsetLeft) / s.zoom.value - s.scrollX,
        (e.clientY - s.offsetTop) / s.zoom.value - s.scrollY,
      ];
    };

    const cajaDeArrastre = (g: Gesto, punto: [number, number], proporcionada: boolean): Caja => {
      let ancho = punto[0] - g.origen[0];
      let alto = punto[1] - g.origen[1];
      if (proporcionada) {
        const lado = Math.max(Math.abs(ancho), Math.abs(alto));
        ancho = Math.sign(ancho || 1) * lado;
        alto = Math.sign(alto || 1) * lado;
      }
      return {
        x: Math.min(g.origen[0], g.origen[0] + ancho),
        y: Math.min(g.origen[1], g.origen[1] + alto),
        ancho: Math.max(1, Math.abs(ancho)),
        alto: Math.max(1, Math.abs(alto)),
      };
    };

    const quitar = () => {
      window.removeEventListener("pointermove", alMover);
      window.removeEventListener("pointerup", alSoltar);
      window.removeEventListener("pointercancel", alCancelar);
      window.removeEventListener("pointerdown", alOtroDedo, true);
      gesto = null;
      setVista(null);
    };

    const alMover = (e: PointerEvent) => {
      if (!gesto || e.pointerId !== gesto.pointerId) return;
      const lejos = Math.hypot(e.clientX - gesto.inicio[0], e.clientY - gesto.inicio[1]) >= MIN_ARRASTRE;
      if (!lejos && !gesto.caja) return;
      gesto.caja = cajaDeArrastre(gesto, escena(e), e.shiftKey);
      setVista({ forma: gesto.forma, caja: gesto.caja });
    };

    const alSoltar = (e: PointerEvent) => {
      if (!gesto || e.pointerId !== gesto.pointerId) return;
      const g = gesto;
      quitar();
      const s = api.getAppState();
      const caja = g.caja ?? cajaDeClic(g.forma, g.origen, s.zoom.value);
      poner(g.forma, caja);
    };

    const alCancelar = () => quitar();

    // En el móvil (Plan 12): un segundo dedo a media forma es un pellizco (zoom)
    // o mover la pizarra, no la forma: se cancela.
    const alOtroDedo = (e: PointerEvent) => {
      if (gesto && e.pointerId !== gesto.pointerId) quitar();
    };

    const poner = (forma: Forma, caja: Caja) => {
      if (forma.nativa) return;
      const s = api.getAppState();
      const todos = api.getSceneElementsIncludingDeleted();
      // dentro de un marco: es suyo (y va justo antes del marco, como pone
      // Excalidraw a los hijos de un marco)
      const marco = [...todos]
        .reverse()
        .find(
          (e) =>
            !e.isDeleted &&
            (e.type === "frame" || e.type === "magicframe") &&
            !e.angle &&
            caja.x >= e.x &&
            caja.y >= e.y &&
            caja.x + caja.ancho <= e.x + e.width &&
            caja.y + caja.alto <= e.y + e.height,
        );
      const linea = construirForma(forma, caja, {
        strokeColor: s.currentItemStrokeColor,
        backgroundColor: s.currentItemBackgroundColor,
        fillStyle: s.currentItemFillStyle,
        strokeWidth: s.currentItemStrokeWidth,
        strokeStyle: s.currentItemStrokeStyle,
        opacity: s.currentItemOpacity,
        roughness: 0,
        ...estiloDeLaNueva(),
        frameId: marco?.id ?? null,
      });
      const lista = marco
        ? todos.flatMap((e) => (e.id === marco.id ? [linea, e] : [e]))
        : [...todos, linea];
      api.pizarraReemplazarConHistorial(lista);
      if (!s.activeTool.locked) {
        api.setActiveTool({ type: "selection" });
        api.updateScene({
          appState: { selectedElementIds: { [linea.id]: true } },
          captureUpdate: CaptureUpdateAction.NEVER,
        });
      }
    };

    const dejarDeOir = api.onPointerDown((tool, pointerDownState, event) => {
      if (!esHerramientaDibujo(tool) || event.button !== 0 || gesto) return;
      const id = formaDeHerramienta(tool);
      const forma = id ? FORMA_POR_ID.get(id) : null;
      if (!forma || forma.nativa) return;
      gesto = {
        pointerId: event.pointerId,
        forma,
        origen: [pointerDownState.origin.x, pointerDownState.origin.y],
        inicio: [event.clientX, event.clientY],
        caja: null,
      };
      window.addEventListener("pointermove", alMover);
      window.addEventListener("pointerup", alSoltar);
      window.addEventListener("pointercancel", alCancelar);
      window.addEventListener("pointerdown", alOtroDedo, true);
    });

    // Escape: a media forma, la cancela; si no, vuelve a Selección (Excalidraw
    // no sabe qué hacer con una herramienta propia).
    const alTecla = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      if (gesto) {
        quitar();
        return;
      }
      // `instanceof`: una tecla lanzada sobre `document` no tiene `closest`
      const objetivo = e.target instanceof Element ? e.target : null;
      if (objetivo?.closest("input, textarea, select, [contenteditable='true']")) return;
      if (esHerramientaDibujo(api.getAppState().activeTool)) {
        api.setActiveTool({ type: "selection" });
      }
    };
    document.addEventListener("keydown", alTecla);

    return () => {
      dejarDeOir();
      document.removeEventListener("keydown", alTecla);
      quitar();
    };
  }, [api]);

  if (!api || !vista) return null;
  const contenedor = document.querySelector<HTMLElement>(".excalidraw");
  if (!contenedor) return null;
  return createPortal(<VistaPrevia api={api} forma={vista.forma} caja={vista.caja} />, contenedor);
}

/** La forma que saldrá, mientras se arrastra: su contorno, en gris. */
function VistaPrevia({ api, forma, caja }: { api: ExcalidrawImperativeAPI; forma: Forma; caja: Caja }) {
  const s = api.getAppState();
  const z = s.zoom.value;
  const { left, top } = aPantalla(s, caja.x, caja.y);
  const ancho = caja.ancho * z;
  const alto = caja.alto * z;
  const puntos = contornoForma(forma.id as IdFormaDibujo, 1, 1, ancho, alto)
    .map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`)
    .join(" ");
  return (
    <svg
      className="pizarra-formas__previa"
      aria-hidden="true"
      style={{ left: left - 1, top: top - 1, width: ancho + 2, height: alto + 2 }}
      viewBox={`0 0 ${ancho + 2} ${alto + 2}`}
    >
      <polyline points={puntos} />
    </svg>
  );
}
