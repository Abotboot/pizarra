"use client";

import { useEffect, useState } from "react";

/**
 * QUÉ HACE LA RUEDA DEL RATÓN — lo elige cada usuario en el menú.
 *
 *   · "desplazar" (por defecto): la rueda mueve el tablero y Ctrl + rueda hace
 *     zoom. Es lo que hace Excalidraw de fábrica, y lo del Canvas de AI Studio.
 *   · "zoom": la rueda acerca y aleja, hacia donde apunta el ratón. Como Miro.
 *
 * Cómo, sin tocar el paquete: en modo zoom, cada giro de rueda SIN teclas se
 * intercepta en `window` (captura, antes que Excalidraw) y se vuelve a lanzar
 * el mismo giro pero con Ctrl pulsado. Así el zoom es EXACTAMENTE el suyo
 * (mismo paso, anclado al puntero) y no hay una segunda fórmula que mantener.
 * El relanzado trae Ctrl, así que este mismo listener lo deja pasar.
 *
 * ⚠️ Con TRACKPAD conviene «desplazar»: deslizar dos dedos manda giros de rueda
 * sin teclas, y en modo zoom harían zoom en vez de mover. Miro lo distingue
 * solo; aquí no, de momento.
 *
 * Se recuerda en este navegador (localStorage). Cuando haya cuentas, irá en la
 * cuenta del usuario.
 */

export type ModoRueda = "desplazar" | "zoom";

const CLAVE = "pizarra:rueda";

function leerModo(): ModoRueda {
  try {
    return localStorage.getItem(CLAVE) === "zoom" ? "zoom" : "desplazar";
  } catch {
    return "desplazar"; // navegación privada o almacenamiento bloqueado
  }
}

export function useRuedaRaton() {
  const [modo, setModo] = useState<ModoRueda>(leerModo);

  useEffect(() => {
    try {
      localStorage.setItem(CLAVE, modo);
    } catch {
      // sin almacenamiento, la elección dura lo que dure la pestaña
    }
  }, [modo]);

  useEffect(() => {
    if (modo !== "zoom") return;

    const alRodar = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      const objetivo = e.target;
      // Solo sobre el lienzo: los paneles y menús de Excalidraw siguen
      // desplazándose con la rueda como siempre.
      if (!(objetivo instanceof HTMLCanvasElement) || !objetivo.closest(".excalidraw")) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      objetivo.dispatchEvent(
        new WheelEvent("wheel", {
          bubbles: true,
          cancelable: true,
          composed: true,
          clientX: e.clientX,
          clientY: e.clientY,
          screenX: e.screenX,
          screenY: e.screenY,
          deltaX: e.deltaX,
          deltaY: e.deltaY,
          deltaZ: e.deltaZ,
          deltaMode: e.deltaMode,
          ctrlKey: true,
        }),
      );
    };

    window.addEventListener("wheel", alRodar, { capture: true, passive: false });
    return () => window.removeEventListener("wheel", alRodar, { capture: true });
  }, [modo]);

  return [modo, setModo] as const;
}
