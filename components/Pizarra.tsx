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
import type { AppState, ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { useCallback, useEffect, useState } from "react";
import type { PizarraConPaginas, PizarraInicial } from "@/lib/tipos-pizarra";
import { CapaAdjuntos } from "./adjuntar/CapaAdjuntos";
import { PanelPdf } from "./pdf/PanelPdf";
import { CapaPublicaciones } from "./publicaciones/CapaPublicaciones";
import { CapaPegarDatos } from "./pegar/CapaPegarDatos";
import { BarraHerramientas } from "./BarraHerramientas";
import { BotonMisPizarras } from "./BotonMisPizarras";
import { BarraForma } from "./formas/BarraForma";
import { HerramientaForma } from "./formas/HerramientaForma";
import { UnirFormas } from "./formas/UnirFormas";
import { SoltarEnHueco } from "./formas/SoltarEnHueco";
import { BarraPieza } from "./piezas/BarraPieza";
import { CapaPiezas } from "./piezas/CapaPiezas";
import { CapaTabla } from "./tabla/CapaTabla";
import { EditorTabla } from "./tabla/EditorTabla";
import { estiloElegido, setPizarraDelTema } from "./temas/eleccion";
import { letraDeLoNuevo } from "./temas/aplicarTema";
import { PanelFondo } from "./colores/PanelFondo";
import { PanelTemas } from "./temas/PanelTemas";
import { IndicadorGuardado } from "./IndicadorGuardado";
import { MenuPrincipal } from "./MenuPrincipal";
import { Minimapa } from "./minimapa/Minimapa";
import { useTabFormas } from "./formas/useTabFormas";
import { ListaGrupos } from "./grupos/ListaGrupos";
import { useGrupos } from "./grupos/useGrupos";
import { Apuntes } from "./apuntes/Apuntes";
import { useAtajoLaser } from "./laser/useAtajoLaser";
import { useFichasAjenas } from "./adjuntar/fichasAjenas";
import { usePegarDelMenu } from "./comunes/pegarMenu";
import { useAltSinMenu } from "./comunes/useAltSinMenu";
import { AvisoLeyendo } from "./pasarATexto/AvisoLeyendo";
import { usePasarATexto } from "./pasarATexto/usePasarATexto";
import { useClicBloqueado } from "./useClicBloqueado";
import { FranjaPaginas } from "./paginas/FranjaPaginas";
import { usePaginas } from "./paginas/usePaginas";
import { useMoverTablero } from "./useMoverTablero";
import { useRuedaRaton } from "./useRuedaRaton";
import { EnlaceAlPasar } from "./texto/EnlaceAlPasar";
import { tamanoDeTextoNuevo } from "./texto/tamano";
import { leerUltimoTamano } from "./texto/ultimoTamano";
import { CanalMcp } from "./mcp/CanalMcp";
import { usePlantillaInicial } from "./plantillas/usePlantillaInicial";

/** Lo que el servidor pinta de una pizarra: solo su nombre (los dibujos, del navegador). */
export type PizarraAbierta = Pick<PizarraInicial, "id" | "nombre" | "notas">;

type Carga =
  | { tipo: "cargando" }
  | { tipo: "lista"; datos: PizarraConPaginas }
  | { tipo: "error" }
  | { tipo: "papelera" };

/**
 * Una pizarra: primero sus PÁGINAS (2026-09-28), pedidas al servidor de la
 * Pizarra desde el navegador y SIN caché (siempre frescas, también al volver
 * con «Atrás»); luego el lienzo.
 *
 * ⚠️ Este componente SOLO puede montarse en el navegador: Excalidraw toca
 * `window` al cargarse. Por eso `components/CargadorPizarra.tsx` lo trae con
 * `dynamic(..., { ssr: false })` y no con un import normal.
 */
export default function Pizarra({ pizarra }: { pizarra: PizarraAbierta }) {
  const [carga, setCarga] = useState<Carga>({ tipo: "cargando" });
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    let cancelado = false;
    void (async () => {
      try {
        const r = await fetch(`/api/pizarras/${pizarra.id}/paginas`, { cache: "no-store" });
        if (cancelado) return;
        if (r.status === 404) {
          setCarga({ tipo: "papelera" });
          return;
        }
        if (!r.ok) throw new Error(String(r.status));
        const datos = (await r.json()) as PizarraConPaginas;
        if (!cancelado) setCarga({ tipo: "lista", datos });
      } catch (error) {
        console.warn("[páginas] No se pudo abrir la pizarra", error);
        if (!cancelado) setCarga({ tipo: "error" });
      }
    })();
    return () => {
      cancelado = true;
    };
  }, [pizarra.id, intento]);

  if (carga.tipo === "lista") return <Lienzo datos={carga.datos} notas={pizarra.notas} />;
  return (
    <div className="grid h-dvh w-screen place-items-center text-sm">
      {carga.tipo === "cargando" ? (
        <span className="opacity-60">Cargando la pizarra…</span>
      ) : carga.tipo === "papelera" ? (
        <span className="opacity-60">Esta pizarra no está (¿en la papelera?)</span>
      ) : (
        <span className="flex items-center gap-3">
          <span className="opacity-60">No se pudo abrir la pizarra (¿sin conexión?)</span>
          <button
            type="button"
            className="rounded-md border px-3 py-1"
            onClick={() => {
              setCarga({ tipo: "cargando" });
              setIntento((n) => n + 1);
            }}
          >
            Reintentar
          </button>
        </span>
      )}
    </div>
  );
}

/**
 * El lienzo de UNA pizarra, con sus páginas.
 *
 * 📌 AQUÍ se personaliza (Golden Rule #1: por fuera antes que por dentro).
 * Los ejemplos comentados de abajo son los ajustes que más se piden.
 *
 * ⚠️ Excalidraw no se vuelve a montar NUNCA al cambiar de página (su sitio en
 * el árbol es fijo): la página se cambia dentro (`pizarraCambiarPagina`).
 */
function Lienzo({ datos, notas }: { datos: PizarraConPaginas; notas: PizarraAbierta["notas"] }) {
  const pizarra = datos;
  // Lo que se pide en la dirección: `?pagina=` y `?element=` (un enlace a un elemento)
  const [pedido] = useState(() => {
    const url = new URL(window.location.href);
    return { pagina: url.searchParams.get("pagina"), elemento: url.searchParams.get("element") };
  });
  // El tema arranca siguiendo al del sistema, pero NO se pasa la prop `theme`:
  // esa manda sobre todo y dejaría el botón de tema de Excalidraw sin efecto.
  const [tema] = useState<AppState["theme"]>(() =>
    window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light",
  );
  const alPonerTema = useCallback(
    (appState: Partial<AppState>): Partial<AppState> => ({
      ...appState,
      theme: tema,
      // Guías de alineación como Miro (2026-09-28): el «ajustar a objetos» de
      // Excalidraw, encendido (rayas al alinear bordes y centros, huecos
      // iguales e imán). SIEMPRE: en vendor ya no se puede apagar (ni Alt+S,
      // ni el clic derecho, ni poner la cuadrícula) y nace encendido; con Ctrl
      // a mitad del arrastre se mueve suelto. Su dibujo, como el de Miro, en
      // vendor (renderer/renderSnaps.ts)
      objectsSnapModeEnabled: true,
      // Plan 20: la letra de lo nuevo, la del estilo de esta pizarra (Excalidraw no
      // la guarda: se pone al abrir la pizarra). Sin letras en el estilo, Noto Sans
      // (2026-11-10: antes, la de fábrica de Excalidraw, Excalifont)
      currentItemFontFamily: letraDeLoNuevo(estiloElegido()),
    }),
    [tema],
  );

  // Mover el tablero sin pinchar la mano: izquierdo en un hueco (como el
  // Canvas de AI Studio) o derecho en cualquier sitio (como Miro).
  const [api, setApi] = useState<ExcalidrawImperativeAPI | null>(null);
  const alPulsarEnLienzo = useMoverTablero(api);

  // Un clic en algo bloqueado lo elige, para poder desbloquearlo (el candado
  // sale encima). Arrastrar encima sigue moviendo el tablero.
  useClicBloqueado(api);

  // Notas: Tab escribiendo en una nota → la siguiente, a la derecha
  useTabFormas(api);

  // Grupos (Plan 8): Ctrl+G agrupa lo elegido; Ctrl+Mayús+G desagrupa
  useGrupos(api);
  // el puntero láser: mantener la L (y sus ajustes, a Excalidraw desde el principio)
  useAtajoLaser(api);
  // AU-60: una ficha pegada desde OTRA pizarra se trae su archivo aquí
  useFichasAjenas(api, pizarra.id);
  // «Pegar» del clic derecho = Ctrl+V: la puerta única (2026-11-10)
  usePegarDelMenu(api);
  // Alt en la pizarra = la distancia entre piezas (no el menú del navegador)
  useAltSinMenu();

  // Plan 13: el tema de colores de ESTA pizarra (se recuerda en este navegador,
  // por pizarra). Antes de pintar lo de dentro: sus paletas lo leen. Repetirlo
  // no hace nada (misma pizarra)
  setPizarraDelTema(pizarra.id);

  // Un texto suelto nuevo (clic con «Texto», doble clic, pegar) sale SIEMPRE del
  // mismo tamaño con cualquier zoom (decisión «B» del 2026-10-06, como Miro y
  // Canva): 36 o el último elegido en un texto suelto (2026-11-10, punto 13 B).
  // Lo pide Excalidraw al crearlo (vendor element/pizarraTexto.ts)
  useEffect(() => {
    setPizarraTamanoTextoNuevo(() => tamanoDeTextoNuevo(leerUltimoTamano(), PIZARRA_FONT_SIZES));
    return () => setPizarraTamanoTextoNuevo(null);
  }, []);

  // Qué hace la rueda del ratón: desplazar (por defecto) o zoom. Se elige en
  // el menú de las tres rayas.
  const [rueda, setRueda] = useRuedaRaton();

  // Las páginas (como Canva) y su guardado: solo en Supabase, a través del
  // servidor de la Pizarra, cada página con su versión (components/paginas/).
  const paginas = usePaginas({
    api,
    datos,
    paginaPedida: pedido.pagina,
    elementoPedido: pedido.elemento,
    alPonerTema,
  });
  const { estado, alCambiar, salir } = paginas;

  // «Pasar a texto»: lo escrito a mano con el bolígrafo o el rotulador se lee
  // (Gemini, vía el servidor) y se vuelve texto. Aquí y no en el estuche: si
  // escribes y pulsas Escape, se lee igual.
  const leyendo = usePasarATexto(api, pizarra.id);

  // Plan 20: recién creada con una plantilla (`?plantilla=`), se monta sola
  usePlantillaInicial(api, pizarra.id, paginas);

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
  useEffect(() => {
    if (process.env.NODE_ENV !== "development") return;
    window.__pizarraPaginas = paginas;
    return () => {
      delete window.__pizarraPaginas;
    };
  }, [paginas]);

  // El chivato de los clics (2026-10-06, SOLO en desarrollo): apunta en la terminal
  // del servidor los clics que no hacen nada. Se quita borrando components/chivato/
  // y este bloque (ver su cabecera)
  useEffect(() => {
    if (process.env.NODE_ENV !== "development") return;
    let quitar: (() => void) | undefined;
    let cancelado = false;
    void import("./chivato/chivato").then((m) => {
      if (!cancelado) quitar = m.iniciarChivato();
    });
    return () => {
      cancelado = true;
      quitar?.();
    };
  }, []);

  return (
    <div className="flex h-dvh w-screen flex-col">
      {/* El lienzo se encoge para dejar sitio a la franja de las páginas (no la tapa) */}
      <div className="pizarra-lienzo relative min-h-0 flex-1">
      <Excalidraw
        excalidrawAPI={setApi}
        onPointerDown={alPulsarEnLienzo}
        onChange={alCambiar}
        name={pizarra.nombre}
        langCode="es-ES"
        // Excalidraw repara él solo lo que recibe aquí (llama a su `restore()` al
        // montar): no se duplica esa reparación (Golden Rule #2). Una función: si
        // se volviera a montar, arrancaría con la página ACTUAL
        initialData={paginas.escenaInicial}
        // «Bloquear la página» (menú «⋯»): solo mirar, el modo vista de Excalidraw
        viewModeEnabled={paginas.bloqueada}
        // En el móvil, arriba solo caben las herramientas: el aviso ensanchaba
        // esa fila más que la pantalla (medido a 375 px: se cortaban «Selección»
        // y el propio aviso). Allí va abajo, junto a «← Mis pizarras».
        renderTopRightUI={(esMovil) => (esMovil ? null : <IndicadorGuardado estado={estado} />)}
        // AU-36 (auditoría 3): ninguna web se mete como reproductor de Excalidraw
        // (se conectaba con ella sin pulsar nada: la regla es «0 peticiones fuera
        // hasta pulsar ▶»). Las 4 redes tienen su ficha (components/publicaciones/);
        // un enlace de otra web se pega como texto con su enlace (vendor App.tsx)
        validateEmbeddable={() => false}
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
        <MenuPrincipal api={api} rueda={rueda} alCambiarRueda={setRueda} />
      </Excalidraw>
      </div>
      {/* Las páginas, abajo del todo (opción B: dos filas, como Canva). En su
          fila 2, junto al zoom y deshacer: los «Apuntes» (Plan 10) y la lista de
          los grupos (Plan 8) */}
      <FranjaPaginas
        api={api}
        paginas={paginas}
        pie={
          <>
            <Apuntes api={api} pizarraId={pizarra.id} notasIniciales={notas} />
            <ListaGrupos api={api} />
          </>
        }
      />
      <BotonMisPizarras id={pizarra.id} nombre={pizarra.nombre} estado={estado} alSalir={salir} />
      {/* El minimapa (traído de AI Studio): su botón, junto al zoom de la franja */}
      <Minimapa api={api} />
      {/* Plan 13: una imagen soltada encima de un hueco para foto va dentro.
          ANTES que los adjuntos: sus escuchas de `window` van primero */}
      <SoltarEnHueco api={api} />
      {/* Vídeos, audios y documentos: soltar, pegar, reproducir y subir. */}
      <CapaAdjuntos api={api} pizarraId={pizarra.id} />
      {/* Plan 22: «Leer al lado», el PDF en un panel a la derecha */}
      <PanelPdf api={api} />
      <CapaPublicaciones api={api} pizarraId={pizarra.id} />
      {/* Plan 21: pegar de Excel o Google Sheets → gráfico o tabla de la Pizarra */}
      <CapaPegarDatos api={api} />
      {/* La barra de herramientas (la de Excalidraw se esconde: Plan 12). */}
      <BarraHerramientas api={api} />
      {/* Las formas (Plan 6): poner una (clic, escribir al momento, las de
          dibujo) y la barra que sale encima de una forma seleccionada. */}
      <HerramientaForma api={api} />
      <BarraForma api={api} />
      {/* Plan 13: las piezas del «+» (icono, gráfico, tabla): su barra de
          encima, el doble clic y Enter, y escribir en una tabla */}
      <BarraPieza api={api} />
      <CapaPiezas api={api} />
      <EditorTabla api={api} />
      <CapaTabla api={api} />
      {/* Plan 13: «Tema de colores» (se abre desde el menú ☰) */}
      <PanelTemas api={api} cambiarTodas={paginas.cambiarTodas} />
      {/* Plan 27: «Fondo del lienzo» (se abre desde el menú ☰), con la misma paleta de los demás */}
      <PanelFondo api={api} />
      {/* botón «Texto» (opción A): al pasar por un enlace, su dirección y «Abrir» */}
      <EnlaceAlPasar api={api} />
      {/* siempre montado: la barra se esconde mientras se arrastra un «+» */}
      <UnirFormas api={api} />
      <AvisoLeyendo api={api} leyendo={leyendo} />
      {/* El MCP (Plan 14): las órdenes de Claude Code o Codex, hechas en esta pestaña */}
      <CanalMcp api={api} pizarraId={pizarra.id} paginas={paginas} />
    </div>
  );
}
