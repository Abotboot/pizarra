"use client";

import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { useLayoutEffect, useState } from "react";
import { createPortal } from "react-dom";
import { direccionAdjunto } from "@/lib/adjuntos";
import { fichaDe } from "../adjuntar/geometria";
import { urlLocal } from "../adjuntar/subidas";
import { useMovil } from "../comunes/useMovil";
import { limiteAbajo, limiteArriba } from "../panelesIzquierda";
import { cerrarPdf, leerPdf, paginaDe, recordarPagina, usePdfAbierto } from "./abierto";
import { VisorPdf } from "./VisorPdf";

/**
 * «Leer al lado» (Plan 22, opción C, 2026-10-01): el PDF en un panel pegado a
 * la DERECHA de la pizarra, que se queda abierto mientras se dibuja (como los
 * «Apuntes», pero a la derecha). 400 de ancho, desde debajo de la fila de
 * arriba hasta 16 px del final. Su ficha se marca con un contorno
 * (components/adjuntar/CapaAdjuntos.tsx). Lleva `data-pizarra-derecha`: «Encajar
 * todo» le deja su hueco (vendor `pizarraMargenes`).
 *
 * En el MÓVIL, una hoja desde abajo, encima de la barra (como los paneles del
 * Plan 21, con `data-hoja`), el 60 % del lienzo como mucho.
 */

const ANCHO = 400;
const MARGEN = 16;
const HUECO = 8;

type Sitio = { contenedor: HTMLElement; movil: boolean; left: number; top: number; ancho: number; alto: number };

export function PanelPdf({ api }: { api: ExcalidrawImperativeAPI | null }) {
  const lectura = usePdfAbierto();
  const id = lectura?.modo === "lado" ? lectura.id : null;
  const [sitio, setSitio] = useState<Sitio | null>(null);
  const { movil } = useMovil(!!id);

  useLayoutEffect(() => {
    if (!id) return;
    const contenedor = document.querySelector<HTMLElement>(".excalidraw");
    if (!contenedor) return;
    const colocar = () => {
      const caja = contenedor.getBoundingClientRect();
      let nuevo: Sitio;
      if (movil) {
        // Encima de la barra de abajo (la de herramientas o la de la pieza elegida)
        let abajo = caja.bottom;
        for (const el of contenedor.querySelectorAll<HTMLElement>(".pizarra-barra, [data-pizarra-abajo]")) {
          const r = el.getBoundingClientRect();
          if (r.height > 0) abajo = Math.min(abajo, r.top);
        }
        const fondo = abajo - HUECO;
        const alto = Math.max(160, Math.min(caja.height * 0.6, fondo - limiteArriba(contenedor)));
        nuevo = {
          contenedor,
          movil,
          left: HUECO,
          top: Math.round(fondo - alto - caja.top),
          ancho: Math.round(caja.width - HUECO * 2),
          alto: Math.round(alto),
        };
      } else {
        // Debajo de la fila de arriba (el ☰ y, a la derecha, el guardado y la Biblioteca)
        let arriba = limiteArriba(contenedor);
        const derecha = contenedor.querySelector(".layer-ui__wrapper__top-right")?.getBoundingClientRect();
        if (derecha && derecha.height > 0) arriba = Math.max(arriba, derecha.bottom + HUECO);
        const ancho = Math.min(ANCHO, caja.width - MARGEN * 2);
        nuevo = {
          contenedor,
          movil,
          left: Math.round(caja.width - MARGEN - ancho),
          top: Math.round(arriba - caja.top),
          ancho: Math.round(ancho),
          alto: Math.round(Math.max(200, limiteAbajo(contenedor) - arriba)),
        };
      }
      setSitio((antes) =>
        antes &&
        antes.contenedor === nuevo.contenedor &&
        antes.movil === nuevo.movil &&
        antes.left === nuevo.left &&
        antes.top === nuevo.top &&
        antes.ancho === nuevo.ancho &&
        antes.alto === nuevo.alto
          ? antes
          : nuevo,
      );
    };
    colocar();
    const tamano = new ResizeObserver(colocar);
    tamano.observe(contenedor);
    // En el móvil, la barra de abajo cambia (herramientas ↔ la de la pieza elegida).
    // En el ordenador no hace falta mirar tanto (cada cambio de Excalidraw lo avisaría)
    const cambios = new MutationObserver(colocar);
    if (movil) cambios.observe(contenedor, { childList: true, subtree: true });
    window.addEventListener("resize", colocar);
    return () => {
      tamano.disconnect();
      cambios.disconnect();
      window.removeEventListener("resize", colocar);
    };
  }, [id, movil]);

  if (!id || !api || !sitio) return null;
  const ficha = api.getSceneElements().find((e) => e.id === id);
  const datos = fichaDe(ficha);
  if (!ficha || !datos) return null;

  return createPortal(
    <div
      className="pizarra-pdf-panel"
      data-pizarra-derecha={sitio.movil ? undefined : ""}
      data-hoja={sitio.movil || undefined}
      // en el móvil, «Encajar todo» deja lo dibujado por encima de la hoja
      data-pizarra-abajo={sitio.movil ? "" : undefined}
      style={{ left: sitio.left, top: sitio.top, width: sitio.ancho, height: sitio.alto }}
    >
      <VisorPdf
        key={`lado-${ficha.id}`}
        url={urlLocal(datos.pizarra, datos.archivo) ?? direccionAdjunto(datos)}
        nombre={datos.nombre}
        modo="lado"
        paginaInicial={paginaDe(ficha.id)}
        alPagina={(n) => recordarPagina(ficha.id, n)}
        alOtroModo={() => {
          // encima de su ficha, y la pizarra la trae a la vista (sin cambiar el zoom)
          leerPdf(ficha.id, "ficha");
          api.scrollToContent(ficha, { animate: true });
        }}
        alCerrar={cerrarPdf}
      />
    </div>,
    sitio.contenedor,
  );
}
