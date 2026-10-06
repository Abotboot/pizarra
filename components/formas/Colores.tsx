"use client";

import type { AppState, ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { casiIguales, colorFijable, colorMarcado, recientesDe, type Lista } from "../../lib/colores";
import { anotarElegido, useElegidos } from "../colores/elegidos";
import { useFijosDe, type ControlFijos } from "../colores/fijos";
import { MuestraColor } from "./EtiquetaColor";
import { nombresDeFila } from "./nombresColor";

/**
 * Los colores del estuche de Dibujo y de la barra de las formas (Plan 6), con
 * EL MISMO aspecto en los dos sitios: las muestras redondas, «Fijos», «Recientes»
 * y, abajo del todo, el botón «Otro color…» (Plan 26).
 *
 * - «Fijos»: los de siempre del sitio, menos los que quitaste, y los que fijaste
 *   (`lista`: cuál de las 4 listas de la base de datos, `lib/colores.ts`; sin
 *   ella, una paleta CERRADA: solo se pueden copiar sus códigos).
 * - «Recientes»: los últimos que elegiste con «Otro color…» y los usados en el
 *   dibujo (`usados`), sin repetir los fijos.
 * - Cada muestra de color lleva su ETIQUETA (EtiquetaColor.tsx: nombre, código,
 *   copiar, papelera o chincheta). «Sin relleno», «Automático» y «Otro color…»
 *   no son un color con código: llevan su nombre en `data-nombre` («Rojo
 *   claro»), que enseña `useNombreAlPasar` de la caja que las contiene.
 */

/**
 * Cuántos colores usados se miran. Más de los 8 que se enseñan en «Recientes»
 * (lib/colores.ts): de ellos se quitan después los que ya están en «Fijos» (los
 * de paleta, que son casi todos), y con solo 8 podían no quedar ninguno.
 */
const MAX_USADOS = 40;
/** Un color de 6 cifras, o de 8 (con transparencia, el relleno de las formas). */
const COLOR = /^#[0-9a-f]{6}([0-9a-f]{2})?$/i;

/** El color sin su transparencia (`#rrggbbaa` → `#rrggbb`), en minúsculas. */
export const colorBase = (color: string) => color.slice(0, 7).toLowerCase();

type ConColor = {
  strokeColor: string;
  backgroundColor: string;
  updated: number;
  isDeleted: boolean;
  customData?: Record<string, unknown> | null;
  richText?: unknown;
};

/**
 * Los colores de DENTRO de un elemento, además de su raya y su relleno
 * (2026-09-29, auditoría de coherencia): el color y el resaltado de cada
 * palabra de un texto, los de cada casilla de una tabla (letra, relleno y
 * rayas) y los de cada dato y cada línea de un gráfico. Antes, un color puesto
 * ahí no salía en «Ya usados».
 */
const coloresDeDentro = (e: ConColor): unknown[] => {
  const cd = e.customData as
    | {
        pizarraTabla?: { celdas?: { color?: unknown; relleno?: unknown; bordes?: Record<string, { color?: unknown }> }[][] };
        pizarraGrafico?: { tipo?: unknown; datos?: unknown[]; colores?: unknown[]; series?: { color?: unknown }[] };
      }
    | null
    | undefined;
  const lista: unknown[] = [];
  const texto = e.richText as { paragraphs?: { runs?: { color?: unknown; highlight?: unknown }[] }[] } | undefined;
  for (const p of texto?.paragraphs ?? []) for (const r of p.runs ?? []) lista.push(r.color, r.highlight);
  for (const fila of cd?.pizarraTabla?.celdas ?? [])
    for (const c of fila ?? []) {
      lista.push(c?.color, c?.relleno);
      for (const r of Object.values(c?.bordes ?? {})) lista.push(r?.color);
    }
  // de un gráfico, solo los que se VEN: los de sus líneas o los de sus datos
  // (guarda más de los que usa: los de fábrica son 8)
  const g = cd?.pizarraGrafico;
  if (g) {
    const series = g.series ?? [];
    const colores = g.colores ?? [];
    if (series.length >= 2) for (const x of series) lista.push(x?.color);
    else lista.push(...(g.tipo === "lineas" ? colores.slice(0, 1) : colores.slice(0, Math.max(1, g.datos?.length ?? 0))));
  }
  return lista;
};

/** Los colores de la pizarra, del último usado al primero (sin transparencia). */
export function coloresUsados(elementos: readonly ConColor[]) {
  const ultimo = new Map<string, number>();
  for (const e of elementos) {
    if (e.isDeleted) continue;
    for (const c of [e.strokeColor, e.backgroundColor, ...coloresDeDentro(e)]) {
      if (typeof c !== "string" || !COLOR.test(c)) continue; // fuera «transparent» y los de 3 cifras
      const clave = colorBase(c);
      ultimo.set(clave, Math.max(ultimo.get(clave) ?? 0, e.updated));
    }
  }
  // Dos colores que a la vista son el mismo (el negro del texto de Excalidraw,
  // #1e1e1e, y el nuestro, #1b1b1f) cuentan como uno: el más reciente.
  const quedan: string[] = [];
  for (const [c] of [...ultimo.entries()].sort((a, b) => b[1] - a[1])) {
    if (!quedan.some((otro) => casiIguales(otro, c))) quedan.push(c);
    if (quedan.length === MAX_USADOS) break;
  }
  return quedan;
}

/**
 * Los usados, al día: se miran al terminar cada cambio (no mientras se dibuja).
 *
 * `activo` (AU-31, auditoría 3): recorrer TODA la pizarra (cada texto, casilla
 * y dato) en cada cambio congelaba una pizarra grande segundos con algo
 * elegido. Ahora solo mientras se ven (una ventanita de colores abierta) y
 * solo si algo cambió de verdad (la suma de las versiones: barata).
 */
export function useColoresUsados(api: ExcalidrawImperativeAPI, activo = true) {
  const [usados, setUsados] = useState<string[]>([]);
  useEffect(() => {
    if (!activo) return;
    let firma = -1;
    const mirar = (elementos: readonly (ConColor & { version: number })[]) => {
      let suma = 0;
      for (const e of elementos) suma += e.version;
      if (suma === firma) return;
      firma = suma;
      const nuevos = coloresUsados(elementos);
      setUsados((antes) => (antes.join() === nuevos.join() ? antes : nuevos));
    };
    mirar(api.getSceneElementsIncludingDeleted());
    return api.onChange((elementos, s: AppState) => {
      if (!s.newElement) mirar(elementos);
    });
  }, [api, activo]);
  return usados;
}

const sinFoco = (e: { preventDefault: () => void }) => e.preventDefault();

/**
 * Una fila de muestras. `elegido` se compara sin la transparencia. Con
 * `sinColor` (su nombre: «Sin relleno», «Sin borde»…), la primera muestra es
 * la de quitar el color (`transparent`).
 */
export function FilaMuestras({
  colores,
  elegido,
  marcado,
  alElegir,
  sinColor,
  automatico,
  etiqueta,
}: {
  colores: readonly string[];
  elegido: string | null;
  /**
   * Cuál de las muestras lleva el aro de «el color puesto» (Plan 26: se calcula
   * entre TODAS las filas, para que un color que solo se «ve igual» —el negro
   * #1e1e1e de Excalidraw y el nuestro— también lo lleve, y solo una vez). Sin
   * esto, la que sea exactamente el color elegido.
   */
  marcado?: string | null;
  alElegir: (color: string) => void;
  sinColor?: string;
  /**
   * «Automático» (2026-09-29, decisión 3 A): la primera muestra, la «A» mitad
   * negra y mitad blanca. `marcado`: si lo que hay es «automático» (la tabla:
   * una casilla sin color propio).
   */
  automatico?: { nombre: string; marcado: boolean; alElegir: () => void };
  /**
   * Plan 26: con esto, cada muestra lleva su etiqueta (nombre, código, copiar y
   * —si hay `fijos`— papelera o chincheta). Sin esto (los grupos y las notas:
   * colores de uso propio), solo su nombre al pasar el ratón.
   */
  etiqueta?: {
    fijos: ControlFijos | null;
    esFijo: boolean;
    /** ¿Es de los de siempre de esta paleta? (para quitarlo o fijarlo sin gastar uno de los 12) */
    deSiempre?: (color: string) => boolean;
    /** Quién es esta paleta: un aviso de fallo solo sale en la que lo pidió. */
    paleta?: string;
  };
}) {
  const actual = elegido === null ? null : elegido === "transparent" ? "transparent" : colorBase(elegido);
  // sin dos nombres iguales en la misma fila
  const nombres = nombresDeFila(colores);
  return (
    <div className="pizarra-estuche__colores">
      {automatico && (
        <button
          type="button"
          className="pizarra-estuche__color pizarra-estuche__color--auto"
          data-nombre={automatico.nombre}
          aria-label={automatico.nombre}
          aria-pressed={automatico.marcado}
          onMouseDown={sinFoco}
          onClick={automatico.alElegir}
        >
          <span aria-hidden="true">A</span>
        </button>
      )}
      {sinColor && (
        <button
          type="button"
          className="pizarra-estuche__color pizarra-estuche__color--sin"
          data-nombre={sinColor}
          aria-label={sinColor}
          aria-pressed={actual === "transparent"}
          onMouseDown={sinFoco}
          onClick={() => alElegir("transparent")}
        />
      )}
      {colores.map((c, i) =>
        etiqueta ? (
          <MuestraColor
            key={c}
            color={c}
            nombre={nombres[i]}
            marcada={marcado !== undefined ? c === marcado : c.toLowerCase() === actual}
            alElegir={alElegir}
            fijos={etiqueta.fijos}
            esFijo={etiqueta.esFijo}
            deSiempre={etiqueta.deSiempre?.(c) ?? false}
            paleta={etiqueta.paleta ?? ""}
          />
        ) : (
          <button
            key={c}
            type="button"
            className="pizarra-estuche__color"
            // El color va en una variable: en tema oscuro se invierte como en el
            // lienzo (CSS), pero el aro de «elegido» no.
            style={{ "--pizarra-color": c } as CSSProperties}
            data-nombre={nombres[i]}
            aria-label={nombres[i]}
            aria-pressed={marcado !== undefined ? c === marcado : c.toLowerCase() === actual}
            onMouseDown={sinFoco}
            onClick={() => alElegir(c)}
          />
        ),
      )}
    </div>
  );
}

/**
 * Plan 26: título + «Fijos» (con «Recuperar los de siempre» si quitaste alguno) +
 * «Recientes» + «Otro color…» al final. `lista`: dónde se guardan los fijos
 * (sin ella, una paleta CERRADA —Resaltado, Láser, Apuntes—: sin chincheta ni
 * papelera). `usados`: los del dibujo, para «Recientes» (sin esto, no hay
 * «Recientes»: el láser, que no deja nada en la pizarra).
 */
export function Colores({
  colores,
  elegido,
  alElegir,
  alElegirPropio = alElegir,
  lista,
  alPrevisualizar,
  usados,
  sinColor,
  automatico,
  despuesDeOtro,
}: {
  colores: readonly string[];
  elegido: string | null;
  alElegir: (color: string) => void;
  alElegirPropio?: (color: string) => void;
  /** Cuál de las 4 listas de colores fijos (lib/colores.ts). Sin ella, paleta cerrada. */
  lista?: Lista;
  /**
   * «Otro color…» mientras se mueve por el selector: se VE sin paso de
   * deshacer; al soltarlo, `alElegirPropio` y UN paso (AU-54). Sin esto, solo
   * cuenta al soltar.
   */
  alPrevisualizar?: (color: string) => void;
  usados?: readonly string[];
  sinColor?: string;
  automatico?: { nombre: string; marcado: boolean; alElegir: () => void };
  /** Lo que va justo debajo de «Otro color…» (Plan 13: «Hueco para foto»). */
  despuesDeOtro?: ReactNode;
}) {
  const selector = useRef<HTMLInputElement>(null);
  const actual = elegido && elegido !== "transparent" ? colorBase(elegido) : null;
  // AU-54 (auditoría 3): el selector de color avisa en CADA movimiento
  // (`input`: en React, `onChange`) y al soltarlo (`change`). Antes, cada
  // movimiento era un paso de deshacer; ahora se ve en directo y cuenta UNO
  // lo elegido con «Otro color…» solo cuenta en las paletas con fijos: el amarillo
  // pastel de un Resaltado no tiene por qué salir de «Reciente» en un Borde
  const conRecientes = usados !== undefined && lista !== undefined;
  const avisos = useRef({ alElegirPropio, alPrevisualizar, conRecientes });
  useEffect(() => {
    avisos.current = { alElegirPropio, alPrevisualizar, conRecientes };
  });
  useEffect(() => {
    const el = selector.current;
    if (!el) return;
    const alMover = () => avisos.current.alPrevisualizar?.(el.value);
    const alSoltar = () => {
      // el que se elige con «Otro color…» sale en «Recientes» aunque aún no se haya usado
      if (avisos.current.conRecientes) anotarElegido(el.value);
      avisos.current.alElegirPropio(el.value);
    };
    el.addEventListener("input", alMover);
    el.addEventListener("change", alSoltar);
    return () => {
      el.removeEventListener("input", alMover);
      el.removeEventListener("change", alSoltar);
    };
  }, []);

  // Plan 26: Fijos (los de siempre − quitados + fijados) y Recientes
  const control = useFijosDe(lista, colores);
  const elegidos = useElegidos();
  const paleta = useId();
  const fijos = control.fijos;
  const recientes = usados ? recientesDe({ elegidos: lista ? elegidos : [], usados, fijos }) : [];
  const marcado = colorMarcado([...fijos, ...recientes], actual);
  const fijosDeLista = lista ? control : null;
  // los de siempre de ESTA paleta (los que quitar apunta como «quitados»)
  const deSiempreDe = new Set(colores.map((c) => colorFijable(c)).filter((c): c is string => !!c));
  const deSiempre = (c: string) => deSiempreDe.has(colorFijable(c) ?? "");
  return (
    <>
      {lista && (
        <div className="pizarra-colores__encabezado">
          <span className="pizarra-estuche__subtitulo">Fijos</span>
          {control.hayQuitados && (
            <button
              type="button"
              className="pizarra-colores__recuperar"
              onMouseDown={sinFoco}
              onClick={() => void control.recuperar()}
            >
              Recuperar los de siempre
            </button>
          )}
        </div>
      )}
      <FilaMuestras
        colores={fijos}
        elegido={elegido}
        marcado={marcado}
        alElegir={alElegir}
        sinColor={sinColor}
        automatico={automatico}
        etiqueta={{ fijos: fijosDeLista, esFijo: true, deSiempre, paleta }}
      />
      {usados && (
        <>
          <div className="pizarra-estuche__subtitulo">Recientes</div>
          {recientes.length ? (
            <FilaMuestras
              colores={recientes}
              elegido={elegido}
              marcado={marcado}
              alElegir={alElegir}
              etiqueta={{ fijos: fijosDeLista, esFijo: false, deSiempre, paleta }}
            />
          ) : (
            <div className="pizarra-estuche__colores">
              <span className="pizarra-estuche__vacio">Aparecerán aquí los que uses</span>
            </div>
          )}
        </>
      )}
      <button
        type="button"
        className="pizarra-colores__otro"
        data-nombre="Elige cualquier color"
        onMouseDown={sinFoco}
        onClick={() => {
          if (!selector.current) return;
          selector.current.value = actual ?? "#000000";
          selector.current.click();
        }}
      >
        <span className="pizarra-colores__arco" aria-hidden="true" />
        Otro color…
      </button>
      <input
        ref={selector}
        type="color"
        className="pizarra-estuche__selector"
        tabIndex={-1}
        aria-hidden="true"
      />
      {despuesDeOtro}
    </>
  );
}
