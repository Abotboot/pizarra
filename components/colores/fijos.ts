"use client";

import { useCallback, useEffect, useMemo, useSyncExternalStore } from "react";
import { DATOS_VACIOS, fijosDe, hayQuitadosDeSiempre, MAX_FIJADOS, type DatosColores, type Lista } from "../../lib/colores";
import { crearAlmacenFijos, ESPERA_REFRESCO_MS, type AlmacenFijos, type EstadoFijos, type ResultadoOp } from "./almacenFijos";

/**
 * Los COLORES FIJOS, enchufados a React (Plan 26). El almacén (almacenFijos.ts)
 * es UNO para todo el navegador: se crea la primera vez que alguien lo pide (nunca
 * al importar este archivo) y se lee del servidor al primer uso, cada vez que se
 * abre una ventanita de colores (como mucho cada 10 s) y al volver a la pestaña.
 */

let almacen: AlmacenFijos | null = null;
const obtener = (): AlmacenFijos =>
  (almacen ??= crearAlmacenFijos({
    fetch: (url, init) => window.fetch(url, init),
    storage: (() => {
      try {
        return window.localStorage;
      } catch {
        return null;
      }
    })(),
  }));

const ESTADO_SERVIDOR: EstadoFijos = { cargado: false, listas: {} };
const getEstadoServidor = () => ESTADO_SERVIDOR;
const getEstado = () => obtener().getEstado();

let suscriptores = 0;
const alVolver = () => {
  if (document.visibilityState === "visible") void obtener().refrescar({ minimoMs: ESPERA_REFRESCO_MS });
};
function suscribir(oyente: () => void) {
  const a = obtener();
  const quitar = a.suscribir(oyente);
  if (suscriptores++ === 0) {
    document.addEventListener("visibilitychange", alVolver);
    void a.refrescar({ minimoMs: ESPERA_REFRESCO_MS });
  }
  return () => {
    quitar();
    if (--suscriptores === 0) document.removeEventListener("visibilitychange", alVolver);
  };
}

export type ControlFijos = {
  /** La fila «Fijos»: los de siempre sin los quitados, y los fijados detrás. */
  fijos: string[];
  datos: DatosColores;
  /** ¿Ha quitado alguno de los de siempre de ESTA paleta? (para «Recuperar los de siempre») */
  hayQuitados: boolean;
  puedeFijar: boolean;
  /** `deSiempre`: el color es de los de siempre de ESTA paleta (ver `Op` en lib/colores.ts). */
  fijar: (color: string, deSiempre?: boolean) => Promise<ResultadoOp>;
  quitar: (color: string, deSiempre?: boolean) => Promise<ResultadoOp>;
  recuperar: () => Promise<ResultadoOp>;
};

/**
 * Los «Fijos» de una paleta: `base` son los de siempre de ese sitio (cambian con el
 * Estilo) y `lista` cuál de las 5 listas guarda lo fijado y lo quitado. Plan 27: la
 * lista es obligatoria; ya no hay paletas «cerradas» sin fijos.
 */
export function useFijosDe(lista: Lista, base: readonly string[]): ControlFijos {
  const estado = useSyncExternalStore(suscribir, getEstado, getEstadoServidor);
  const datos = estado.listas[lista]?.datos || DATOS_VACIOS;
  // `base` es un array nuevo en cada render: se compara por su contenido
  const clave = base.join();
  /* eslint-disable react-hooks/exhaustive-deps */
  const fijos = useMemo(() => fijosDe(base, datos), [clave, datos]);
  const hayQuitados = useMemo(() => hayQuitadosDeSiempre(base, datos), [clave, datos]);
  /* eslint-enable react-hooks/exhaustive-deps */
  // al abrirse una ventanita de colores, por si otro aparato cambió algo
  useEffect(() => {
    void obtener().refrescar({ minimoMs: ESPERA_REFRESCO_MS });
  }, []);
  const fijar = useCallback(
    (color: string, deSiempre = false) =>
      obtener().cambiar(lista, deSiempre ? { op: "fijar", color, deSiempre: true } : { op: "fijar", color }),
    [lista],
  );
  const quitar = useCallback(
    (color: string, deSiempre = false) =>
      obtener().cambiar(lista, deSiempre ? { op: "quitar", color, deSiempre: true } : { op: "quitar", color }),
    [lista],
  );
  const recuperar = useCallback(() => obtener().cambiar(lista, { op: "recuperar" }), [lista]);
  return { fijos, datos, hayQuitados, puedeFijar: datos.fijados.length < MAX_FIJADOS, fijar, quitar, recuperar };
}
