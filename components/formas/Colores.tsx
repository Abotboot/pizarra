"use client";

import type { AppState, ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { colorFijable, colorMarcado, familiaDe, recientesDe, type Lista } from "../../lib/colores";
import { anotarElegido, useElegidos } from "../colores/elegidos";
import { useFijosDe, type ControlFijos } from "../colores/fijos";
import { colorBase, coloresUsados, SIN_USADOS, type ConColor, type Usados } from "../colores/usados";
import { MuestraColor } from "./EtiquetaColor";
import { nombresDeFila } from "./nombresColor";

export { colorBase };
export type { Usados };

/**
 * Los colores del estuche de Dibujo y de TODAS las barras y paneles (Plan 6,
 * Plan 26 y Plan 27), con EL MISMO aspecto en todos: las muestras redondas,
 * «Fijos», «Recientes» y, abajo del todo, el botón «Otro color…».
 *
 * - «Fijos»: los de siempre del sitio, menos los que quitaste, y los que fijaste
 *   (`lista`: cuál de las 5 listas de la base de datos, `lib/colores.ts`).
 * - «Recientes»: los últimos que elegiste con «Otro color…» y los usados en el
 *   dibujo (`usados`), sin repetir los fijos. De su familia (lib/colores.ts,
 *   `familiaDe`): los pálidos (resaltado, grupos, fondo) aparte de los demás.
 * - Cada muestra de color lleva su ETIQUETA (EtiquetaColor.tsx: nombre, código
 *   —un clic lo copia—, papelera o chincheta). «Sin relleno», «Automático» y
 *   «Otro color…» no son un color con código: llevan su nombre en `data-nombre`
 *   («Rojo claro»), que enseña `useNombreAlPasar` de la caja que las contiene.
 *
 * Plan 27: `lista` y `usados` son OBLIGATORIOS, a propósito. Antes, sin `lista`
 * había una «paleta cerrada» (solo copiar) y cuatro paletas se quedaron así sin
 * que nadie lo eligiera: una paleta nueva que no lleve el sistema ya no compila.
 */

export { coloresUsados };

/**
 * Los usados, al día: se miran al terminar cada cambio (no mientras se dibuja).
 *
 * `activo` (AU-31, auditoría 3): recorrer TODA la pizarra (cada texto, casilla
 * y dato) en cada cambio congelaba una pizarra grande segundos con algo
 * elegido. Ahora solo mientras se ven (una ventanita de colores abierta) y
 * solo si algo cambió de verdad (la suma de las versiones: barata).
 */
export function useColoresUsados(api: ExcalidrawImperativeAPI, activo = true): Usados {
  const [usados, setUsados] = useState<Usados>(SIN_USADOS);
  useEffect(() => {
    if (!activo) return;
    let firma = -1;
    const mirar = (elementos: readonly (ConColor & { version: number })[]) => {
      let suma = 0;
      for (const e of elementos) suma += e.version;
      if (suma === firma) return;
      firma = suma;
      const nuevos = coloresUsados(elementos);
      setUsados((antes) =>
        antes.comun.join() === nuevos.comun.join() && antes.palidos.join() === nuevos.palidos.join() ? antes : nuevos,
      );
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
 * la de quitar el color (`transparent`). Plan 27: ya no se exporta; solo la usa
 * `Colores`, así toda muestra de la Pizarra lleva su etiqueta.
 */
function FilaMuestras({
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
  /** Cada muestra lleva su etiqueta (nombre, código, papelera o chincheta). */
  etiqueta: {
    fijos: ControlFijos;
    esFijo: boolean;
    /** ¿Es de los de siempre de esta paleta? (para quitarlo o fijarlo sin gastar uno de los 12) */
    deSiempre: (color: string) => boolean;
    /** Quién es esta paleta: un aviso de fallo solo sale en la que lo pidió. */
    paleta: string;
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
      {colores.map((c, i) => (
        <MuestraColor
          key={c}
          color={c}
          nombre={nombres[i]}
          marcada={marcado !== undefined ? c === marcado : c.toLowerCase() === actual}
          alElegir={alElegir}
          fijos={etiqueta.fijos}
          esFijo={etiqueta.esFijo}
          deSiempre={etiqueta.deSiempre(c)}
          paleta={etiqueta.paleta}
        />
      ))}
    </div>
  );
}

/**
 * Plan 26 y 27: «Fijos» (con «Recuperar los de siempre» si quitaste alguno) +
 * «Recientes» + «Otro color…» al final. `lista`: dónde se guardan los fijos (una
 * por lápiz, `comun` o `palidos`). `usados`: los del dibujo, para «Recientes».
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
  /** Cuál de las 5 listas de colores fijos (lib/colores.ts). Obligatoria: no hay paletas «cerradas». */
  lista: Lista;
  /**
   * «Otro color…» mientras se mueve por el selector: se VE sin paso de
   * deshacer; al soltarlo, `alElegirPropio` y UN paso (AU-54). Sin esto, solo
   * cuenta al soltar.
   */
  alPrevisualizar?: (color: string) => void;
  /** Los colores usados en el dibujo (`useColoresUsados`), para «Recientes». */
  usados: Usados;
  sinColor?: string;
  automatico?: { nombre: string; marcado: boolean; alElegir: () => void };
  /** Lo que va justo debajo de «Otro color…» (Plan 13: «Hueco para foto»). */
  despuesDeOtro?: ReactNode;
}) {
  const selector = useRef<HTMLInputElement>(null);
  const actual = elegido && elegido !== "transparent" ? colorBase(elegido) : null;
  const familia = familiaDe(lista);
  // AU-54 (auditoría 3): el selector de color avisa en CADA movimiento
  // (`input`: en React, `onChange`) y al soltarlo (`change`). Antes, cada
  // movimiento era un paso de deshacer; ahora se ve en directo y cuenta UNO.
  // Lo elegido con «Otro color…» sale en «Recientes» de su familia: el amarillo
  // pastel de un Resaltado no tiene por qué salir en un Borde (Plan 27).
  const avisos = useRef({ alElegirPropio, alPrevisualizar, familia });
  useEffect(() => {
    avisos.current = { alElegirPropio, alPrevisualizar, familia };
  });
  useEffect(() => {
    const el = selector.current;
    if (!el) return;
    const alMover = () => avisos.current.alPrevisualizar?.(el.value);
    const alSoltar = () => {
      // el que se elige con «Otro color…» sale en «Recientes» aunque aún no se haya usado
      anotarElegido(avisos.current.familia, el.value);
      avisos.current.alElegirPropio(el.value);
    };
    el.addEventListener("input", alMover);
    el.addEventListener("change", alSoltar);
    return () => {
      el.removeEventListener("input", alMover);
      el.removeEventListener("change", alSoltar);
    };
  }, []);

  // Plan 26: Fijos (los de siempre − quitados + fijados) y Recientes (de su familia)
  const control = useFijosDe(lista, colores);
  const elegidos = useElegidos(familia);
  const paleta = useId();
  const fijos = control.fijos;
  const recientes = recientesDe({ elegidos, usados: usados[familia], fijos });
  const marcado = colorMarcado([...fijos, ...recientes], actual);
  // los de siempre de ESTA paleta (los que quitar apunta como «quitados»)
  const deSiempreDe = new Set(colores.map((c) => colorFijable(c)).filter((c): c is string => !!c));
  const deSiempre = (c: string) => deSiempreDe.has(colorFijable(c) ?? "");
  return (
    <>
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
      <FilaMuestras
        colores={fijos}
        elegido={elegido}
        marcado={marcado}
        alElegir={alElegir}
        sinColor={sinColor}
        automatico={automatico}
        etiqueta={{ fijos: control, esFijo: true, deSiempre, paleta }}
      />
      <div className="pizarra-estuche__subtitulo">Recientes</div>
      {recientes.length ? (
        <FilaMuestras
          colores={recientes}
          elegido={elegido}
          marcado={marcado}
          alElegir={alElegir}
          etiqueta={{ fijos: control, esFijo: false, deSiempre, paleta }}
        />
      ) : (
        <div className="pizarra-estuche__colores">
          <span className="pizarra-estuche__vacio">Aparecerán aquí los que uses</span>
        </div>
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
