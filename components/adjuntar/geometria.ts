import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import type { AppState } from "@excalidraw/excalidraw/types";
import type { CSSProperties } from "react";
import { datosAdjunto, type DatosAdjunto } from "@/lib/adjuntos";
import { esPlegado, estaEscondido, gruposPlegados } from "../grupos/catalogo";

/**
 * Dónde está cada cosa de una FICHA, con la ficha movida, estirada o GIRADA:
 * las zonas (el ▶, el vídeo, la onda) van en proporciones de la ficha
 * (lib/adjuntos.ts), y aquí se pasan a la pizarra y a la pantalla.
 */

/** Los datos de la ficha, si el elemento es una (imagen viva con `customData.pizarraAdjunto`). */
export function fichaDe(e: ExcalidrawElement | undefined | null): DatosAdjunto | null {
  if (!e || e.type !== "image" || e.isDeleted) return null;
  return datosAdjunto(e.customData);
}

/** Un punto de la pizarra, en proporciones del elemento SIN girar (0 a 1 = dentro). */
export function aLocal(e: ExcalidrawElement, x: number, y: number) {
  const cx = e.x + e.width / 2;
  const cy = e.y + e.height / 2;
  const cos = Math.cos(-e.angle);
  const sin = Math.sin(-e.angle);
  const dx = x - cx;
  const dy = y - cy;
  const lx = dx * cos - dy * sin + e.width / 2;
  const ly = dx * sin + dy * cos + e.height / 2;
  return { u: lx / e.width, v: ly / e.height };
}

const dentro = (u: number, v: number) => u >= 0 && u <= 1 && v >= 0 && v <= 1;

/** ¿El punto (en proporciones) cae en el ▶? Con un poco de holgura. (También las publicaciones, Plan 11.) */
export function enPlay(e: ExcalidrawElement, d: { play?: readonly number[] }, u: number, v: number): boolean {
  if (!d.play) return false;
  const [px, py, r] = d.play;
  const dx = (u - px) * e.width;
  const dy = (v - py) * e.height;
  return Math.hypot(dx, dy) <= r * e.width * 1.2;
}

export function enZona(zona: readonly number[] | undefined, u: number, v: number): boolean {
  if (!zona) return false;
  const [x, y, w, h] = zona;
  return u >= x && u <= x + w && v >= y && v <= y + h;
}

/** Lo que no tapa: rayas, flechas, dibujos a mano y marcos (su caja engaña). */
const NO_TAPA = new Set(["line", "arrow", "freedraw", "frame", "magicframe", "selection"]);

/**
 * La ficha que está ARRIBA DEL TODO en un punto de la pizarra, o `null` si ahí
 * no hay ninguna o la tapa otra cosa (una nota encima del ▶ se lleva el clic).
 * `reconocer`: qué fichas se buscan (de fábrica, las de adjuntos; las
 * publicaciones pasan la suya, Plan 11).
 */
export function fichaEnPunto<D = DatosAdjunto>(
  elementos: readonly ExcalidrawElement[],
  x: number,
  y: number,
  reconocer: (e: ExcalidrawElement) => D | null = fichaDe as unknown as (e: ExcalidrawElement) => D | null,
) {
  // Plan 8: lo de dentro de un grupo plegado no está; la barra plegada sí tapa
  const plegados = gruposPlegados(elementos);
  for (let i = elementos.length - 1; i >= 0; i--) {
    const e = elementos[i];
    if (e.isDeleted || e.opacity === 0 || estaEscondido(e, plegados)) continue;
    if (esPlegado(e)) {
      const { u, v } = aLocal(e, x, y);
      if (dentro(u, v)) return null;
      continue;
    }
    if (NO_TAPA.has(e.type)) continue;
    const { u, v } = aLocal(e, x, y);
    if (!dentro(u, v)) continue;
    const datos = reconocer(e);
    return datos ? { elemento: e, datos, u, v } : null;
  }
  return null;
}

/**
 * La caja de un elemento en la PANTALLA, dentro del contenedor de Excalidraw:
 * su sitio, su tamaño con el zoom y su giro. Lo de dentro se coloca en %.
 */
export function cajaEnPantalla(e: ExcalidrawElement, s: Pick<AppState, "scrollX" | "scrollY" | "zoom">): CSSProperties {
  const z = s.zoom.value;
  return {
    left: (e.x + s.scrollX) * z,
    top: (e.y + s.scrollY) * z,
    width: e.width * z,
    height: e.height * z,
    transform: e.angle ? `rotate(${e.angle}rad)` : undefined,
  };
}

/** Una zona de la ficha (x, y, ancho, alto en proporciones), en % de su caja. */
export function estiloZona(zona: readonly number[]): CSSProperties {
  const [x, y, w, h] = zona;
  return { left: `${x * 100}%`, top: `${y * 100}%`, width: `${w * 100}%`, height: `${h * 100}%` };
}
