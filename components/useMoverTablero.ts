"use client";

import { CaptureUpdateAction } from "@excalidraw/excalidraw";
import type {
  AppState,
  ExcalidrawImperativeAPI,
  ExcalidrawProps,
} from "@excalidraw/excalidraw/types";
import { useCallback, useEffect, useRef } from "react";

/**
 * MOVER EL TABLERO CON EL RATÓN — sin tener que ir a pinchar la mano.
 *
 * Dos gestos, en un solo sitio para que nunca se pisen:
 *
 *   BOTÓN IZQUIERDO (como el Canvas de AI Studio), con la flecha elegida:
 *     · arrastrar en un hueco vacío      → se mueve el tablero
 *     · arrastrar encima de algo         → Excalidraw hace lo de siempre (moverlo)
 *     · arrastrar encima de algo BLOQUEADO → nada: ni ello ni el tablero. Para
 *       Excalidraw ahí «no hay nada», y mover el tablero parecía moverlo a él
 *       (Alejandro, 2026-09-27: eligió «que no pase nada»)
 *     · Mayúsculas + arrastrar en vacío  → recuadro de selección, como siempre
 *
 *   BOTÓN DERECHO (como Miro), con CUALQUIER herramienta:
 *     · arrastrar                        → se mueve el tablero, pinches donde pinches
 *     · clic sin mover                   → el menú contextual de siempre
 *     Sirve justo donde el izquierdo no: con el lápiz o el rectángulo elegidos
 *     (el izquierdo dibuja) y en un tablero lleno (el izquierdo coge lo de debajo).
 *
 * Sin tocar el paquete. Cómo:
 *
 * 1. QUIÉN decide si el izquierdo cayó en vacío: Excalidraw, no nosotros. Su
 *    prop `onPointerDown` llega con `pointerDownState.hit` ya calculado por su
 *    propia detección, así que «vacío» significa aquí lo mismo que para él.
 *    El derecho no necesita decisión: Excalidraw ignora ese botón al pulsar.
 *
 * 2. CÓMO se le quita el gesto: Excalidraw escucha el arrastre en `window`
 *    (fase de burbuja). Nuestro listener va en `window` en fase de CAPTURA, que
 *    corre antes; con `stopImmediatePropagation` el movimiento no le llega. El
 *    `pointerup` SÍ le llega: es lo que limpia su estado interno del gesto.
 *
 * 3. La SELECCIÓN se conserva al mover con el izquierdo: Excalidraw la quita al
 *    PULSAR en vacío (aún no sabe que será un arrastre). Se guarda al pulsar y
 *    se devuelve en cuanto el movimiento pasa el umbral — y otra vez al soltar,
 *    por si él la tocara al cerrar el gesto.
 *
 * 4. El MENÚ del botón derecho no sale tras un arrastre: en Windows el evento
 *    `contextmenu` llega DESPUÉS de soltar, así que durante un instante se
 *    anula. En Mac llega al PULSAR (antes de saber si habrá arrastre): ahí el
 *    menú se abre y se cierra en cuanto el arrastre empieza.
 *
 * Solo RATÓN: en táctil y lápiz, Excalidraw sigue a su manera (pellizco, etc.).
 */

type Seleccion = Pick<AppState, "selectedElementIds" | "selectedGroupIds" | "editingGroupId">;

type Pulsacion = {
  apta: boolean; // ratón, botón izquierdo y sin teclas
  x: number; // en píxeles de pantalla
  y: number;
  seleccion: Seleccion | null;
};

type Gesto = {
  boton: "izquierdo" | "derecho";
  inicioX: number;
  inicioY: number;
  x: number;
  y: number;
  pendienteX: number;
  pendienteY: number;
  frame: number | null;
  seMovio: boolean;
  seleccion: Seleccion | null;
  /** Empezó encima de algo bloqueado: el arrastre se come y no mueve nada. */
  quieto: boolean;
};

const CLASE_MOVIENDO = "pizarra-moviendo";

/**
 * Por debajo de esto (en píxeles de pantalla) es un CLIC, no un arrastre.
 * Medido: un clic normal trae un `pointermove` de 0 px entre pulsar y soltar.
 * Sin umbral, ese movimiento fantasma se tomaba por arrastre (ver
 * docs/auto-blindaje.md, 2026-09-26). Con el derecho, además, es lo que separa
 * «abrir el menú» de «mover el tablero».
 */
const UMBRAL_ARRASTRE = 4;

/** Cuánto tiempo, tras soltar un arrastre con el derecho, se anula el menú. */
const VENTANA_ANULAR_MENU_MS = 400;

function esLienzo(objetivo: EventTarget | null): boolean {
  return objetivo instanceof HTMLCanvasElement && objetivo.closest(".excalidraw") !== null;
}

export function useMoverTablero(api: ExcalidrawImperativeAPI | null) {
  const pulsacion = useRef<Pulsacion | null>(null);
  const gesto = useRef<Gesto | null>(null);
  const anularMenuHasta = useRef(0);

  useEffect(() => {
    if (!api) return;

    const alPulsar = (e: PointerEvent) => {
      pulsacion.current = null;
      if (e.pointerType !== "mouse") return;

      // DERECHO: arranca aquí mismo. Excalidraw no hace nada con ese botón al
      // pulsar, así que no hay nada que preguntarle.
      if (e.button === 2) {
        if (gesto.current || !esLienzo(e.target)) return;
        gesto.current = {
          boton: "derecho",
          inicioX: e.clientX,
          inicioY: e.clientY,
          x: e.clientX,
          y: e.clientY,
          pendienteX: 0,
          pendienteY: 0,
          frame: null,
          seMovio: false,
          seleccion: null,
          quieto: false,
        };
        return;
      }

      // IZQUIERDO: se apunta lo que Excalidraw no nos cuenta en su
      // `onPointerDown` (teclas, posición en pantalla) y la selección, que
      // luego él ya habrá tocado. La DECISIÓN se toma en `alPulsarEnLienzo`.
      const apta =
        e.button === 0 && !e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey;
      if (!apta) return;
      const s = api.getAppState();
      pulsacion.current = {
        apta,
        x: e.clientX,
        y: e.clientY,
        seleccion: {
          selectedElementIds: s.selectedElementIds,
          selectedGroupIds: s.selectedGroupIds,
          editingGroupId: s.editingGroupId,
        },
      };
    };

    const aplicar = () => {
      const g = gesto.current;
      if (!g) return;
      g.frame = null;
      const { scrollX, scrollY, zoom } = api.getAppState();
      api.updateScene({
        appState: {
          scrollX: scrollX + g.pendienteX / zoom.value,
          scrollY: scrollY + g.pendienteY / zoom.value,
        },
        // Moverse no es un cambio del dibujo: no debe ocupar un Ctrl+Z.
        captureUpdate: CaptureUpdateAction.NEVER,
      });
      g.pendienteX = 0;
      g.pendienteY = 0;
    };

    const alMover = (e: PointerEvent) => {
      const g = gesto.current;
      if (!g) return;
      // Que a Excalidraw no le llegue: ni crece su recuadro de selección ni
      // ve los temblores de un clic (así él ve un clic limpio).
      e.stopImmediatePropagation();
      if (!g.seMovio) {
        const distancia = Math.hypot(e.clientX - g.inicioX, e.clientY - g.inicioY);
        if (distancia < UMBRAL_ARRASTRE) return; // todavía es un clic
        g.seMovio = true;
        if (!g.quieto) document.body.classList.add(CLASE_MOVIENDO);
        // Excalidraw ya deseleccionó al PULSAR en vacío. En cuanto se sabe que
        // es un arrastre, la selección vuelve: así no desaparece mientras te
        // mueves (como en AI Studio). Al soltar se repite, por si acaso.
        if (g.seleccion) {
          api.updateScene({ appState: g.seleccion, captureUpdate: CaptureUpdateAction.NEVER });
        }
        // En Mac el menú del derecho ya se abrió al pulsar: fuera.
        if (g.boton === "derecho" && api.getAppState().contextMenu) {
          api.updateScene({
            appState: { contextMenu: null },
            captureUpdate: CaptureUpdateAction.NEVER,
          });
        }
      }
      // Encima de algo bloqueado: el arrastre no llega a Excalidraw (ni recuadro
      // de selección) y el tablero tampoco se mueve
      if (g.quieto) return;
      g.pendienteX += e.clientX - g.x;
      g.pendienteY += e.clientY - g.y;
      g.x = e.clientX;
      g.y = e.clientY;
      // Un repintado por fotograma, no uno por evento del ratón.
      if (g.frame === null) g.frame = requestAnimationFrame(aplicar);
    };

    const terminar = () => {
      const g = gesto.current;
      if (!g) return;
      if (g.frame !== null) {
        cancelAnimationFrame(g.frame);
        aplicar(); // lo que quedara pendiente, que no se pierda
      }
      gesto.current = null;
      document.body.classList.remove(CLASE_MOVIENDO);
      if (!g.seMovio) return;
      if (g.boton === "derecho") {
        anularMenuHasta.current = performance.now() + VENTANA_ANULAR_MENU_MS;
      }
      if (g.seleccion) {
        const seleccion = g.seleccion;
        // Después de que Excalidraw procese el `pointerup` (que deselecciona).
        requestAnimationFrame(() =>
          api.updateScene({ appState: seleccion, captureUpdate: CaptureUpdateAction.NEVER }),
        );
      }
    };

    // El menú que llega justo después de arrastrar con el derecho, no sale.
    // Uno de teclado o de un clic derecho sin mover, sí (la ventana es 0).
    const alPedirMenu = (e: MouseEvent) => {
      if (performance.now() > anularMenuHasta.current) return;
      anularMenuHasta.current = 0;
      e.preventDefault(); // el menú del navegador
      e.stopImmediatePropagation(); // el de Excalidraw
    };

    // Un `pointerup` perdido o un cambio de pestaña a mitad de gesto no puede
    // dejar el tablero «pegado» al ratón.
    const alPerderFoco = () => terminar();

    window.addEventListener("pointerdown", alPulsar, true);
    window.addEventListener("pointermove", alMover, true);
    window.addEventListener("pointerup", terminar, true);
    window.addEventListener("pointercancel", terminar, true);
    window.addEventListener("contextmenu", alPedirMenu, true);
    window.addEventListener("blur", alPerderFoco);
    return () => {
      window.removeEventListener("pointerdown", alPulsar, true);
      window.removeEventListener("pointermove", alMover, true);
      window.removeEventListener("pointerup", terminar, true);
      window.removeEventListener("pointercancel", terminar, true);
      window.removeEventListener("contextmenu", alPedirMenu, true);
      window.removeEventListener("blur", alPerderFoco);
      document.body.classList.remove(CLASE_MOVIENDO);
    };
  }, [api]);

  // Aquí se DECIDE el izquierdo: Excalidraw ya sabe si el clic cayó sobre algo.
  const alPulsarEnLienzo = useCallback<NonNullable<ExcalidrawProps["onPointerDown"]>>(
    (herramienta, estado) => {
      const p = pulsacion.current;
      pulsacion.current = null;
      if (!p?.apta || gesto.current) return;
      if (herramienta.type !== "selection") return;
      const enVacio =
        !estado.hit.element &&
        estado.hit.allHitElements.length === 0 &&
        !estado.hit.hasHitCommonBoundingBoxOfSelectedElements &&
        !estado.resize.handleType;
      if (!enVacio) return;
      // ¿«Vacío» porque debajo solo hay algo bloqueado? (Excalidraw no lo cuenta)
      const quieto = !!api?.pizarraBloqueadoEn(estado.origin.x, estado.origin.y);
      gesto.current = {
        boton: "izquierdo",
        // En píxeles de pantalla, del `pointerdown` real (el `origin` de
        // Excalidraw está en coordenadas del lienzo y no sirve para esto).
        inicioX: p.x,
        inicioY: p.y,
        x: p.x,
        y: p.y,
        pendienteX: 0,
        pendienteY: 0,
        frame: null,
        seMovio: false,
        seleccion: p.seleccion,
        quieto,
      };
    },
    [api],
  );

  return alPulsarEnLienzo;
}
