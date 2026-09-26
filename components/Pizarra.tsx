"use client";

import { Excalidraw } from "@excalidraw/excalidraw";
import "@excalidraw/excalidraw/index.css";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { useEffect, useState } from "react";
import { MenuPrincipal } from "./MenuPrincipal";
import { useMoverTablero } from "./useMoverTablero";
import { useRuedaRaton } from "./useRuedaRaton";

/**
 * El lienzo.
 *
 * ⚠️ Este componente SOLO puede montarse en el navegador: Excalidraw toca
 * `window` al cargarse. Por eso `app/page.tsx` lo trae con
 * `dynamic(..., { ssr: false })` y no con un import normal.
 *
 * 📌 AQUÍ se personaliza (Golden Rule #1: configuración antes que tocar el
 * paquete). Todo lo de abajo son props suyas — cambiarlas no nos aleja de sus
 * actualizaciones. Los ejemplos comentados son los ajustes que más se piden.
 */
export default function Pizarra() {
  // El tema arranca siguiendo al del sistema, pero NO se pasa la prop `theme`:
  // esa manda sobre todo y dejaría el botón de tema de Excalidraw sin efecto.
  // Puesto en el estado inicial, arranca bien y el usuario puede cambiarlo.
  const [temaInicial] = useState<"light" | "dark">(() =>
    window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light",
  );

  // Mover el tablero sin pinchar la mano: izquierdo en un hueco (como el
  // Canvas de AI Studio) o derecho en cualquier sitio (como Miro).
  const [api, setApi] = useState<ExcalidrawImperativeAPI | null>(null);
  const alPulsarEnLienzo = useMoverTablero(api);

  // Qué hace la rueda del ratón: desplazar (por defecto) o zoom. Se elige en
  // el menú de las tres rayas.
  const [rueda, setRueda] = useRuedaRaton();

  // Solo en `npm run dev`: deja la pizarra accesible desde la consola como
  // `window.__pizarra`, para MEDIR comportamientos (posición del tablero,
  // selección, elementos) en vez de juzgarlos a ojo. En producción no existe.
  useEffect(() => {
    if (process.env.NODE_ENV !== "development" || !api) return;
    window.__pizarra = api;
    return () => {
      delete window.__pizarra;
    };
  }, [api]);

  return (
    <div className="h-dvh w-screen">
      <Excalidraw
        excalidrawAPI={setApi}
        onPointerDown={alPulsarEnLienzo}
        langCode="es-ES"
        initialData={{
          appState: { theme: temaInicial },
          scrollToContent: true,
        }}
        // ── PERSONALIZACIÓN ─────────────────────────────────────────────
        // Descomenta y ajusta según lo que no guste. Ejemplos reales:
        //
        // UIOptions={{
        //   canvasActions: {
        //     changeViewBackgroundColor: false,  // quita el color de fondo
        //     clearCanvas: false,                // quita "borrar lienzo"
        //     export: false,                     // quita exportar a fichero
        //     loadScene: false,                  // quita abrir fichero
        //     saveToActiveFile: false,
        //     toggleTheme: true,                 // deja el botón claro/oscuro
        //   },
        // }}
        //
        // Otras props útiles:
        //   zenModeEnabled  · arranca sin barras laterales
        //   gridModeEnabled · arranca con cuadrícula
        //   viewModeEnabled · solo lectura
        //   renderTopRightUI={() => <MiBoton />}  · mete UI propia
        // ────────────────────────────────────────────────────────────────
      >
        <MenuPrincipal rueda={rueda} alCambiarRueda={setRueda} />
      </Excalidraw>
    </div>
  );
}
