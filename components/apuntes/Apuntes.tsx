"use client";

import { IconX } from "@tabler/icons-react";
import type { AppState, ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { APUNTES_MAX_CARACTERES, type DocApuntes, type Notas } from "@/lib/apuntes";
import { useVersionBarra } from "../barraSitio";
import { IconoApuntes } from "../iconosBarra";
import { limiteAbajo, limiteArriba } from "../panelesIzquierda";
import { setContextoAbierto } from "../contexto/abierto";
import { setApuntesAbiertos, setBordeApuntes, useApuntesAbiertos } from "./abierto";
import { EditorApuntes } from "./EditorApuntes";
import { PreguntaCopia } from "../paginas/PreguntaCopia";
import { cargarApuntes, crearGuardadoApuntes, descartarApuntesDeAqui, type Carga, type EstadoApuntes } from "./guardarApuntes";
import "./apuntes.css";

/**
 * «APUNTES» (Plan 10, 2026-09-28): las notas generales de la pizarra, como
 * las «Notas» de Canva. Su botón va en la fila 2 de la franja de las páginas
 * (`paginas/FranjaPaginas.tsx`, prop `pie`, delante de «Grupos»); el panel, a la izquierda, junto a la barra nueva y de
 * la altura de la pizarra, con el editor (`EditorApuntes.tsx`).
 *
 * - Se guardan APARTE del dibujo (`guardarApuntes.ts` → columna `notas`), con
 *   versión: al abrir se piden al servidor (AU-27) y, si otra pestaña guardó
 *   encima de lo que no se subió desde aquí, se pregunta con cuáles quedarse.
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
  // Lo último (lo que no es de los generales, como las páginas cuando las
  // haya, se conserva). El editor se crea con ESTO, también al volver a
  // crearse tras pasar por el tamaño móvil (AU-28: antes, con lo de al abrir)
  const notas = useRef<Notas>(notasIniciales ?? { version: 1, general: null });
  // `null` mientras se piden al servidor (el editor espera: AU-27)
  const [carga, setCarga] = useState<Carga | null>(null);
  // sube al elegir «Los míos»: el editor se vuelve a crear con ellos
  const [vueltaEditor, setVueltaEditor] = useState(0);

  // Cargar (del servidor, sin caché) y guardar, desde que se monta la pizarra
  // hasta que se sale de ella
  useEffect(() => {
    let vivo = true;
    void cargarApuntes(pizarraId, notasIniciales).then((c) => {
      if (!vivo) return;
      notas.current = c.notas;
      const g = crearGuardadoApuntes(pizarraId, c.base, setEstado);
      guardado.current = g;
      // lo de este navegador va por delante: se sube (y la copia se borra al llegar)
      if (c.subir) g.programar(c.notas);
      setCarga(c);
    });
    return () => {
      vivo = false;
      guardado.current?.destruir();
      guardado.current = null;
    };
    // los de la página solo cuentan al abrir (y sin conexión)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pizarraId]);

  // AU-41 (opción B), también aquí: ¿con cuáles te quedas?
  const resolverDuda = (mias: boolean) => {
    const duda = carga?.duda;
    if (!duda) return;
    setCarga({ ...carga, duda: undefined });
    if (!mias) {
      descartarApuntesDeAqui(pizarraId);
      return;
    }
    notas.current = duda.mias;
    guardado.current?.programar(duda.mias);
    setVueltaEditor((v) => v + 1);
  };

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
    if (!abierto) {
      setMontado(true);
      // el «Contexto» (Plan 23) va en este mismo sitio: abrir uno cierra el otro
      setContextoAbierto(false);
    }
    setApuntesAbiertos(!abierto);
  };

  const alCambiar = (doc: DocApuntes) => {
    notas.current = { ...notas.current, general: doc };
    guardado.current?.programar(notas.current);
  };

  const visible = abierto && !oculto;
  // la pregunta va en la franja de las páginas (sus colores, en claro y en oscuro)
  const franja = carga?.duda ? document.querySelector<HTMLElement>(".pizarra-franja") : null;

  // Ya puesto (o escondido): los paneles de las herramientas se apartan
  const borde = montado && visible && sitio ? sitio.left + ANCHO : null;
  useLayoutEffect(() => setBordeApuntes(borde), [borde]);
  const textoEstado =
    estado === "guardando" || estado === "pendiente"
      ? "Guardando…"
      : estado === "sin-conexion"
        ? "Sin conexión: se guardará al volver"
        : estado === "papelera"
          ? "En la papelera: se guardarán al restaurarla"
          : estado === "conflicto"
            ? "Cambiados en otra pestaña: al recargar, eliges"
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
                className="pizarra-boton-icono"
                aria-label="Cerrar los apuntes"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => setApuntesAbiertos(false)}
              >
                <IconX aria-hidden="true" />
              </button>
            </div>
            {carga ? (
              <EditorApuntes
                key={vueltaEditor}
                inicial={() => notas.current.general}
                alCambiar={alCambiar}
                alContar={setCaracteres}
              />
            ) : (
              <div className="pizarra-apuntes__hoja pizarra-apuntes__cargando">Cargando…</div>
            )}
            <div className="pizarra-apuntes__pie">
              <span data-estado={estado}>{textoEstado}</span>
              <span>
                {caracteres}/{APUNTES_MAX_CARACTERES}
              </span>
            </div>
          </div>,
          sitio.contenedor,
        )}
      {carga?.duda &&
        franja &&
        createPortal(
          <PreguntaCopia
            titulo="Estos apuntes cambiaron en otra pestaña"
            texto={(hace) => `Lo que escribiste aquí (${hace}) no llegó a guardarse. ¿Con cuáles te quedas? Los otros se pierden.`}
            otra="Los de la otra pestaña"
            mia="Los míos"
            hora={carga.duda.hora}
            clave="apuntes"
            alElegir={resolverDuda}
          />,
          franja,
        )}
    </>
  );
}
