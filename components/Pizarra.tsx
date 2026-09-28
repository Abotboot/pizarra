"use client";

import {
  convertToExcalidrawElements,
  Excalidraw,
  exportToBlob,
  exportToSvg,
  PIZARRA_FONT_SIZES,
  serializeAsJSON,
  setPizarraTamanoTextoNuevo,
} from "@excalidraw/excalidraw";
import "@excalidraw/excalidraw/index.css";
import type {
  AppState,
  ExcalidrawImperativeAPI,
  ExcalidrawInitialDataState,
} from "@excalidraw/excalidraw/types";
import { useEffect, useState } from "react";
import type { PizarraInicial } from "@/lib/tipos-pizarra";
import { CapaAdjuntos } from "./adjuntar/CapaAdjuntos";
import { BarraHerramientas } from "./BarraHerramientas";
import { BotonMisPizarras } from "./BotonMisPizarras";
import { BarraForma } from "./formas/BarraForma";
import { HerramientaForma } from "./formas/HerramientaForma";
import { UnirFormas } from "./formas/UnirFormas";
import { IndicadorGuardado } from "./IndicadorGuardado";
import { MenuPrincipal } from "./MenuPrincipal";
import { useNotas } from "./notas/useNotas";
import { ListaGrupos } from "./grupos/ListaGrupos";
import { useGrupos } from "./grupos/useGrupos";
import { useAtajoLaser } from "./laser/useAtajoLaser";
import { AvisoLeyendo } from "./pasarATexto/AvisoLeyendo";
import { usePasarATexto } from "./pasarATexto/usePasarATexto";
import { useClicBloqueado } from "./useClicBloqueado";
import { leerCopiaLocal, useGuardado } from "./useGuardado";
import { useMoverTablero } from "./useMoverTablero";
import { useRuedaRaton } from "./useRuedaRaton";
import { EnlaceAlPasar } from "./texto/EnlaceAlPasar";
import { tamanoTextoNuevo } from "./texto/tamano";

/**
 * El lienzo de UNA pizarra.
 *
 * ⚠️ Este componente SOLO puede montarse en el navegador: Excalidraw toca
 * `window` al cargarse. Por eso `components/CargadorPizarra.tsx` lo trae con
 * `dynamic(..., { ssr: false })` y no con un import normal.
 *
 * 📌 AQUÍ se personaliza (Golden Rule #1: por fuera antes que por dentro).
 * Los ejemplos comentados de abajo son los ajustes que más se piden.
 */
export default function Pizarra({ pizarra }: { pizarra: PizarraInicial }) {
  // Lo que se abre: la pizarra del servidor o, si en este navegador quedó una
  // copia sin subir que parte de la misma versión, esa copia (y se sube ya).
  // Se decide UNA vez: Excalidraw solo lee `initialData` al montar.
  const [inicio] = useState(() => {
    const copia = leerCopiaLocal(pizarra.id, pizarra.version);
    const documento = copia?.documento ?? pizarra.documento;
    const vista = copia?.vista ?? pizarra.vista;
    // El tema arranca siguiendo al del sistema, pero NO se pasa la prop `theme`:
    // esa manda sobre todo y dejaría el botón de tema de Excalidraw sin efecto.
    const tema: AppState["theme"] = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    // Excalidraw repara él solo lo que recibe aquí (llama a su `restore()` al
    // montar): no se duplica esa reparación (Golden Rule #2).
    const datos: ExcalidrawInitialDataState = {
      elements: documento.elements as ExcalidrawInitialDataState["elements"],
      appState: {
        ...(documento.appState as Partial<AppState>),
        theme: tema,
        // Guías de alineación como Miro (2026-09-28): el «ajustar a objetos» de
        // Excalidraw, encendido de salida (rayas al alinear bordes y centros,
        // huecos iguales e imán). Con Ctrl se mueve suelto; Alt+S lo apaga. No se
        // guarda con la pizarra: cada vez que se abre, encendido. Su dibujo, como
        // el de Miro, en vendor (renderer/renderSnaps.ts)
        objectsSnapModeEnabled: true,
        ...(vista
          ? { scrollX: vista.scrollX, scrollY: vista.scrollY, zoom: { value: vista.zoom as AppState["zoom"]["value"] } }
          : {}),
      },
      // Sin vista guardada (pizarra nueva o antigua), se encuadra el contenido.
      scrollToContent: !vista,
    };
    return { datos, documento, recuperada: copia !== null };
  });

  // Mover el tablero sin pinchar la mano: izquierdo en un hueco (como el
  // Canvas de AI Studio) o derecho en cualquier sitio (como Miro).
  const [api, setApi] = useState<ExcalidrawImperativeAPI | null>(null);
  const alPulsarEnLienzo = useMoverTablero(api);

  // Un clic en algo bloqueado lo elige, para poder desbloquearlo (el candado
  // sale encima). Arrastrar encima sigue moviendo el tablero.
  useClicBloqueado(api);

  // Notas: Tab escribiendo en una nota → la siguiente, a la derecha
  useNotas(api);

  // Grupos (Plan 8): Ctrl+G agrupa lo elegido; Ctrl+Mayús+G desagrupa
  useGrupos(api);
  // el puntero láser: mantener la L (y sus ajustes, a Excalidraw desde el principio)
  useAtajoLaser(api);

  // Un texto suelto nuevo (clic con «Texto», doble clic, pegar) se ve igual de
  // grande en pantalla con cualquier zoom (opción 3 B): 24 ÷ zoom, redondeado a
  // la lista. Lo pide Excalidraw al crearlo (vendor element/pizarraTexto.ts)
  useEffect(() => {
    setPizarraTamanoTextoNuevo((zoom) => tamanoTextoNuevo(zoom, PIZARRA_FONT_SIZES));
    return () => setPizarraTamanoTextoNuevo(null);
  }, []);

  // Qué hace la rueda del ratón: desplazar (por defecto) o zoom. Se elige en
  // el menú de las tres rayas.
  const [rueda, setRueda] = useRuedaRaton();

  // Guardar solo en Supabase, a través del servidor de la Pizarra.
  const { estado, alCambiar, salir } = useGuardado({
    api,
    pizarraId: pizarra.id,
    versionInicial: pizarra.version,
    documentoInicial: inicio.documento,
    recuperada: inicio.recuperada,
  });

  // «Pasar a texto»: lo escrito a mano con el bolígrafo o el rotulador se lee
  // (Gemini, vía el servidor) y se vuelve texto. Aquí y no en el estuche: si
  // escribes y pulsas Escape, se lee igual.
  const leyendo = usePasarATexto(api, pizarra.id);

  // Solo en `npm run dev`: deja la pizarra accesible desde la consola como
  // `window.__pizarra`, para MEDIR comportamientos (posición del tablero,
  // selección, elementos) en vez de juzgarlos a ojo. En producción no existe.
  useEffect(() => {
    if (process.env.NODE_ENV !== "development" || !api) return;
    window.__pizarra = api;
    window.__pizarraHerramientas = { exportToSvg, exportToBlob, convertToExcalidrawElements, serializeAsJSON };
    return () => {
      delete window.__pizarra;
      delete window.__pizarraHerramientas;
    };
  }, [api]);

  return (
    <div className="h-dvh w-screen">
      <Excalidraw
        excalidrawAPI={setApi}
        onPointerDown={alPulsarEnLienzo}
        onChange={alCambiar}
        name={pizarra.nombre}
        langCode="es-ES"
        initialData={inicio.datos}
        // En el móvil, arriba solo caben las herramientas: el aviso ensanchaba
        // esa fila más que la pantalla (medido a 375 px: se cortaban «Selección»
        // y el propio aviso). Allí va abajo, junto a «← Mis pizarras».
        renderTopRightUI={(esMovil) => (esMovil ? null : <IndicadorGuardado estado={estado} />)}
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
        // ────────────────────────────────────────────────────────────────
      >
        <MenuPrincipal rueda={rueda} alCambiarRueda={setRueda} />
      </Excalidraw>
      <BotonMisPizarras nombre={pizarra.nombre} estado={estado} alSalir={salir} />
      {/* Vídeos, audios y documentos: soltar, pegar, reproducir y subir. */}
      <CapaAdjuntos api={api} pizarraId={pizarra.id} />
      {/* La barra nueva, en construcción, debajo de la de Excalidraw. */}
      <BarraHerramientas api={api} />
      {/* Las formas (Plan 6): poner una (clic, escribir al momento, las de
          dibujo) y la barra que sale encima de una forma seleccionada. */}
      <HerramientaForma api={api} />
      <BarraForma api={api} />
      {/* botón «Texto» (opción A): al pasar por un enlace, su dirección y «Abrir» */}
      <EnlaceAlPasar api={api} />
      {/* siempre montado: la barra se esconde mientras se arrastra un «+» */}
      <UnirFormas api={api} />
      {/* Plan 8: la lista de los grupos, junto al zoom */}
      <ListaGrupos api={api} />
      <AvisoLeyendo api={api} leyendo={leyendo} />
    </div>
  );
}
