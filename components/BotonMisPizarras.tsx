"use client";

import { IconArrowLeft } from "@tabler/icons-react";
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { IndicadorGuardado } from "./IndicadorGuardado";
import type { EstadoGuardado } from "./paginas/guardado";

/**
 * «← Mis pizarras» y el nombre de la pizarra, arriba a la izquierda, justo a
 * la derecha del menú de las tres rayas (opción B, 2026-09-26).
 *
 * CALCADO al botón del menú sin copiar valores: se mete DENTRO del contenedor
 * de Excalidraw (portal) y lleva su misma clase `dropdown-menu-button`, así que
 * hereda su fondo, borde, radio, sombra y cambios de tema y de ratón. La
 * posición se MIDE en el botón del menú (no se supone), y se vuelve a medir
 * cuando cambia el tamaño de la pizarra.
 *
 * ⚠️ Se mide con `setTimeout`, NO con `requestAnimationFrame`: Chrome congela
 * rAF en las pestañas que no se ven, y una pizarra abierta en segundo plano se
 * quedaba sin botón para siempre (el temporizador solo se retrasa).
 *
 * Antes de salir se guarda lo pendiente y se rehace la miniatura (`alSalir`).
 *
 * En el MÓVIL (Plan 12, decisión A de Alejandro) va en la fila del menú, que
 * sube ARRIBA (app/globals.css): solo la flecha «←», sin texto, y el aviso de
 * guardado como un punto (su texto sale debajo de la fila si algo va mal). Esa
 * fila reserva su hueco con `--pizarra-volver-ancho` (hasta el Plan 12 se
 * tapaban: la fila de Excalidraw, encima, lo escondía). Si es móvil se mira en
 * la CLASE del contenedor, que Excalidraw cambia un momento después que el
 * tamaño.
 */

const CADA_MS = 50;
const MAX_INTENTOS = 60; // ~3 s buscando el menú

type Sitio = { contenedor: HTMLElement; left: number; top: number; alto: number; movil: boolean };

export function BotonMisPizarras({
  nombre,
  estado,
  alSalir,
}: {
  nombre: string;
  estado: EstadoGuardado;
  alSalir: () => Promise<void>;
}) {
  const router = useRouter();
  const [sitio, setSitio] = useState<Sitio | null>(null);
  const [saliendo, setSaliendo] = useState(false);
  const caja = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let temporizador = 0;
    let intentos = 0;
    let observador: ResizeObserver | null = null;
    let clase: MutationObserver | null = null;
    const medir = () => {
      const contenedor = document.querySelector<HTMLElement>(".excalidraw");
      const menu = contenedor?.querySelector<HTMLElement>('[data-testid="main-menu-trigger"]');
      if (!contenedor || !menu) {
        if (++intentos < MAX_INTENTOS) temporizador = window.setTimeout(medir, CADA_MS);
        return;
      }
      if (!observador) {
        // Ventana, barra lateral de Excalidraw abierta… lo que mueva el menú.
        observador = new ResizeObserver(() => {
          window.clearTimeout(temporizador);
          intentos = 0;
          temporizador = window.setTimeout(medir, 0);
        });
        observador.observe(contenedor);
        // de ordenador a móvil y al revés: el menú cambia de sitio sin que
        // cambie el tamaño en ese momento
        clase = new MutationObserver(() => {
          window.clearTimeout(temporizador);
          intentos = 0;
          temporizador = window.setTimeout(medir, 0);
        });
        clase.observe(contenedor, { attributes: true, attributeFilter: ["class"] });
      }
      const c = contenedor.getBoundingClientRect();
      const m = menu.getBoundingClientRect();
      const nuevo: Sitio = {
        contenedor,
        left: Math.round(m.right - c.left + 8),
        top: Math.round(m.top - c.top),
        alto: Math.round(m.height),
        movil: contenedor.classList.contains("excalidraw--mobile"),
      };
      setSitio((antes) =>
        antes &&
        antes.contenedor === nuevo.contenedor &&
        antes.left === nuevo.left &&
        antes.top === nuevo.top &&
        antes.alto === nuevo.alto &&
        antes.movil === nuevo.movil
          ? antes
          : nuevo,
      );
    };
    temporizador = window.setTimeout(medir, 0);
    return () => {
      window.clearTimeout(temporizador);
      observador?.disconnect();
      clase?.disconnect();
    };
  }, []);

  // En el móvil, el hueco que le deja la fila del menú (su ancho, medido)
  useLayoutEffect(() => {
    const contenedor = sitio?.contenedor;
    const el = caja.current;
    if (!contenedor || !el) return;
    if (!sitio.movil) {
      contenedor.style.removeProperty("--pizarra-volver-ancho");
      return;
    }
    const poner = () => contenedor.style.setProperty("--pizarra-volver-ancho", `${Math.ceil(el.offsetWidth)}px`);
    poner();
    const observador = new ResizeObserver(poner);
    observador.observe(el);
    return () => {
      observador.disconnect();
      contenedor.style.removeProperty("--pizarra-volver-ancho");
    };
  }, [sitio]);

  if (!sitio) return null;

  const volver = async () => {
    setSaliendo(true);
    try {
      await alSalir();
    } catch (error) {
      console.warn("[volver]", error); // lo pendiente queda en la copia del navegador
    }
    router.push("/");
  };

  return createPortal(
    <div
      ref={caja}
      className="pizarra-volver"
      data-movil={sitio.movil || undefined}
      style={{ left: sitio.left, top: sitio.top, height: sitio.alto }}
    >
      <button
        type="button"
        className="dropdown-menu-button pizarra-volver__boton"
        style={{ height: sitio.alto, width: sitio.movil ? sitio.alto : undefined }}
        onClick={() => void volver()}
        disabled={saliendo}
        title="Volver a mis pizarras"
        aria-label="Volver a mis pizarras"
      >
        <IconArrowLeft size={16} stroke={1.75} aria-hidden="true" />
        {!sitio.movil && "Mis pizarras"}
      </button>
      {sitio.movil ? (
        <IndicadorGuardado estado={estado} />
      ) : (
        <span className="pizarra-volver__nombre" title={nombre}>
          {nombre}
        </span>
      )}
    </div>,
    sitio.contenedor,
  );
}
