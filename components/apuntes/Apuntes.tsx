"use client";

import type { AppState, ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { APUNTES_MAX_CARACTERES, type DocApuntes, type Notas } from "@/lib/apuntes";
import { useVersionBarra } from "../barraSitio";
import { IconoApuntes } from "../iconosBarra";
import { limiteAbajo, limiteArriba } from "../panelesIzquierda";
import { setApuntesAbiertos, setBordeApuntes, useApuntesAbiertos } from "./abierto";
import { EditorApuntes } from "./EditorApuntes";
import { copiaApuntes, crearGuardadoApuntes, type EstadoApuntes } from "./guardarApuntes";
import "./apuntes.css";

/**
 * «APUNTES» (Plan 10, 2026-09-28): las notas generales de la pizarra, como
 * las «Notas» de Canva. Su botón va en la fila 2 de la franja de las páginas
 * (`paginas/FranjaPaginas.tsx`, prop `pie`, delante de «Grupos»); el panel, a la izquierda, junto a la barra nueva y de
 * la altura de la pizarra, con el editor (`EditorApuntes.tsx`).
 *
 * - Se guardan APARTE del dibujo (`guardarApuntes.ts` → columna `notas`).
 * - El panel se queda abierto mientras se trabaja: se cierra con su X o con el
 *   botón. Una vez abierto sigue montado (escondido al cerrarlo): el editor no
 *   pierde lo escrito ni su deshacer.
 * - Lo que se escribe NO llega a la pizarra: el panel para en su caja las
 *   teclas y copiar/cortar/pegar (Excalidraw copiaría sus formas).
 * - Ni en el móvil ni en modo zen. En «solo lectura» SÍ (2026-09-28, páginas):
 *   el modo vista de Excalidraw es ahora «Bloquear la página», y los apuntes
 *   son de la pizarra, no de la página.
 */

type Sitio = { contenedor: HTMLElement; left: number; top: number; alto: number };

const ANCHO = 360;
const HUECO = 8;

const escondidos = (s: AppState) => s.zenModeEnabled;

export function Apuntes({
  api,
  pizarraId,
  notasIniciales,
}: {
  api: ExcalidrawImperativeAPI | null;
  pizarraId: string;
  notasIniciales: Notas | null;
}) {
  const abierto = useApuntesAbiertos();
  const [montado, setMontado] = useState(false);
  const [sitio, setSitio] = useState<Sitio | null>(null);
  const [oculto, setOculto] = useState(false);
  const [estado, setEstado] = useState<EstadoApuntes>("guardado");
  const [caracteres, setCaracteres] = useState(0);
  const panel = useRef<HTMLDivElement>(null);
  const guardado = useRef<ReturnType<typeof crearGuardadoApuntes> | null>(null);
  // Lo de partida: lo que quedó sin subir al cerrar en este navegador, si lo
  // hay (es lo último que se escribió), o lo del servidor
  const [partida] = useState<Notas>(
    () => copiaApuntes(pizarraId) ?? notasIniciales ?? { version: 1, general: null },
  );
  // lo que no es de los generales (las páginas, cuando las haya) se conserva
  const notas = useRef<Notas>(partida);
  // lo que abre el editor la primera vez (luego manda el editor)
  const inicial = partida.general;

  // Guardar, desde que se monta la pizarra hasta que se sale de ella
  useEffect(() => {
    const g = crearGuardadoApuntes(pizarraId, setEstado);
    guardado.current = g;
    // si se abrió con la copia del navegador, se sube (y se borra al llegar)
    if (copiaApuntes(pizarraId)) g.programar(notas.current);
    return () => {
      g.destruir();
      guardado.current = null;
    };
  }, [pizarraId]);

  // Al salir de la pizarra, cerrado (el valor vive en el módulo)
  useEffect(
    () => () => {
      setApuntesAbiertos(false);
      setBordeApuntes(null);
    },
    [],
  );

  // Modo zen, solo lectura
  useEffect(() => {
    if (!api) return;
    const leer = (s: AppState) => setOculto(escondidos(s));
    leer(api.getAppState());
    return api.onChange((_, s) => leer(s));
  }, [api]);

  // Dónde va: junto a la barra, desde debajo del menú ☰ hasta 16 px del final
  // (lo mismo que la barra, components/panelesIzquierda.ts). Hasta el Plan 12
  // empezaba donde la barra de Excalidraw, que ya no se ve.
  const versionBarra = useVersionBarra();
  useLayoutEffect(() => {
    if (!montado) return;
    const colocar = () => {
      const contenedor = document.querySelector<HTMLElement>(".excalidraw");
      if (!contenedor) return;
      if (contenedor.classList.contains("excalidraw--mobile")) {
        setSitio(null);
        return;
      }
      const c = contenedor.getBoundingClientRect();
      const barra = contenedor.querySelector<HTMLElement>(".pizarra-barra")?.getBoundingClientRect();
      const left = Math.round((barra ? barra.right : c.left + 8) - c.left + HUECO);
      const top = Math.round(limiteArriba(contenedor) - c.top);
      const abajo = limiteAbajo(contenedor) - c.top;
      const nuevo = { contenedor, left, top, alto: Math.max(200, Math.round(abajo - top)) };
      setSitio((antes) =>
        antes &&
        antes.contenedor === nuevo.contenedor &&
        antes.left === nuevo.left &&
        antes.top === nuevo.top &&
        antes.alto === nuevo.alto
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
  }, [montado, abierto, versionBarra]);

  // Lo que se hace dentro del panel no sale de él: ni teclas (atajos de la
  // pizarra) ni copiar/cortar/pegar (Excalidraw copiaría sus formas)
  useEffect(() => {
    const caja = panel.current;
    if (!caja) return;
    const parar = (e: Event) => e.stopPropagation();
    const tipos = ["keydown", "keyup", "keypress", "copy", "cut", "paste"] as const;
    tipos.forEach((t) => caja.addEventListener(t, parar));
    return () => tipos.forEach((t) => caja.removeEventListener(t, parar));
  }, [sitio]);

  const alternar = () => {
    if (!abierto) setMontado(true);
    setApuntesAbiertos(!abierto);
  };

  const alCambiar = (doc: DocApuntes) => {
    notas.current = { ...notas.current, general: doc };
    guardado.current?.programar(notas.current);
  };

  const visible = abierto && !oculto;

  // Ya puesto (o escondido): los paneles de las herramientas se apartan
  const borde = montado && visible && sitio ? sitio.left + ANCHO : null;
  useLayoutEffect(() => setBordeApuntes(borde), [borde]);
  const textoEstado =
    estado === "guardando" || estado === "pendiente"
      ? "Guardando…"
      : estado === "sin-conexion"
        ? "Sin conexión: se guardará al volver"
        : estado === "papelera"
          ? "En la papelera: no se guarda"
          : "Guardado";

  return (
    <>
      <button
        type="button"
        className="pizarra-pie__boton"
        aria-expanded={abierto}
        title="Apuntes de esta pizarra"
        onMouseDown={(e) => e.preventDefault()}
        onClick={alternar}
      >
        <IconoApuntes />
        <span>Apuntes</span>
      </button>
      {montado &&
        sitio &&
        createPortal(
          <div
            ref={panel}
            className="pizarra-apuntes"
            // Excalidraw lo aparta al encajar (vendor `pizarraMargenes`)
            data-pizarra-izquierda=""
            role="dialog"
            aria-label="Apuntes"
            hidden={!visible}
            style={{ left: sitio.left, top: sitio.top, width: ANCHO, height: sitio.alto }}
          >
            <div className="pizarra-apuntes__cabeza">
              <span>Apuntes</span>
              <button
                type="button"
                className="pizarra-apuntes__cerrar"
                aria-label="Cerrar los apuntes"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => setApuntesAbiertos(false)}
              >
                <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                  <path
                    d="M6 6l12 12M18 6L6 18"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                  />
                </svg>
              </button>
            </div>
            <EditorApuntes inicial={inicial} alCambiar={alCambiar} alContar={setCaracteres} />
            <div className="pizarra-apuntes__pie">
              <span data-estado={estado}>{textoEstado}</span>
              <span>
                {caracteres}/{APUNTES_MAX_CARACTERES}
              </span>
            </div>
          </div>,
          sitio.contenedor,
        )}
    </>
  );
}
