"use client";

import { IconChevronDown } from "@tabler/icons-react";
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
import { GRUPOS_LETRA, LETRAS, NOMBRE_LETRA } from "../formas/ListasTexto";
import { useEncajar } from "./encajar";

/**
 * LA lista desplegable de la Pizarra (2026-09-29, auditoría de coherencia): la
 * misma que la de «Tamaño» (components/formas/SelectorTamano.tsx), propia y
 * no la del sistema (que sale con el azul de Windows). Con grupos con título y
 * lo elegido marcado en negro. La usan «Letra» (barra, tabla, gráfico,
 * estuche) y la «Categoría» de los iconos. No se hace otra: se le añade aquí
 * lo que haga falta.
 */

export type OpcionLista<T> = { valor: T; texto: string };
export type GrupoLista<T> = { titulo?: string; opciones: readonly OpcionLista<T>[] };

const sinFoco = (e: { preventDefault: () => void }) => e.preventDefault();

export function ListaDesplegable<T extends string | number | null>({
  valor,
  grupos,
  alCambiar,
  nombre,
  ancho,
  textoVacio = "—",
  enCaja = false,
  apagado,
  alPasar,
  alSalir,
}: {
  /** lo elegido; `null` o uno que no está en la lista: el botón dice `textoVacio` */
  valor: T;
  grupos: readonly GrupoLista<T>[];
  alCambiar: (valor: T) => void;
  nombre: string;
  /** el ancho del botón, en px (la lista, como poco, igual) */
  ancho?: number;
  textoVacio?: string;
  /** en un panel: con borde y a todo el ancho, como una casilla (en la barra, sin borde) */
  enCaja?: boolean;
  /** se ve pero no se abre, y dice por qué al pasar el ratón (decisión 4 A) */
  apagado?: string;
  alPasar?: (e: ReactPointerEvent<HTMLElement>, texto: string) => void;
  alSalir?: () => void;
}) {
  const [abierta, setAbierta] = useState(false);
  const caja = useRef<HTMLDivElement>(null);
  const lista = useRef<HTMLDivElement>(null);
  // AU-1: si no cabe debajo, encima (o con su barra de desplazar)
  useEncajar(lista, abierta);

  // se cierra con un clic fuera o con Escape (y Escape no sigue: ni cierra la
  // ventanita de debajo ni termina un texto)
  useEffect(() => {
    if (!abierta) return;
    const fuera = (e: PointerEvent) => {
      if (!caja.current?.contains(e.target as Node)) setAbierta(false);
    };
    const tecla = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      e.stopPropagation();
      setAbierta(false);
    };
    document.addEventListener("pointerdown", fuera, true);
    document.addEventListener("keydown", tecla, true);
    // lo elegido, a la vista, moviendo SOLO la lista: `scrollIntoView` corre
    // también todo lo de fuera que se pueda correr (el 2026-09-29, la pizarra
    // entera, 115 px). La lista es su `offsetParent` (va con `position: absolute`)
    const l = lista.current;
    const elegida = l?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (l && elegida) l.scrollTop = Math.max(0, elegida.offsetTop - (l.clientHeight - elegida.offsetHeight) / 2);
    return () => {
      document.removeEventListener("pointerdown", fuera, true);
      document.removeEventListener("keydown", tecla, true);
    };
  }, [abierta]);

  const actual = grupos.flatMap((g) => g.opciones).find((o) => o.valor === valor);
  const estilo: CSSProperties | undefined = ancho ? { width: ancho } : undefined;

  return (
    <div ref={caja} className={`pizarra-tamano pizarra-lista${enCaja ? " pizarra-tamano--caja" : ""}`}>
      <button
        type="button"
        className="pizarra-tamano__boton pizarra-lista__boton"
        style={estilo}
        aria-label={apagado ? `${nombre}: ${apagado}` : nombre}
        data-nombre={apagado ? `${nombre}: ${apagado}` : nombre}
        aria-disabled={apagado ? true : undefined}
        aria-expanded={abierta}
        aria-haspopup="listbox"
        onMouseDown={sinFoco}
        onPointerEnter={(e) => alPasar?.(e, apagado ? `${nombre}: ${apagado}` : nombre)}
        onPointerLeave={alSalir}
        onClick={() => {
          alSalir?.();
          if (!apagado) setAbierta((a) => !a);
        }}
      >
        <span className="pizarra-lista__texto">{actual?.texto ?? textoVacio}</span>
        <IconChevronDown className="pizarra-barra-forma__flecha" />
      </button>
      {abierta && (
        <div
          ref={lista}
          className="pizarra-tamano__lista pizarra-lista__lista"
          style={ancho ? { minWidth: ancho } : undefined}
          role="listbox"
          aria-label={nombre}
        >
          {grupos.map((g, i) => (
            <div key={g.titulo ?? i} role="group" aria-label={g.titulo}>
              {g.titulo && <div className="pizarra-lista__grupo">{g.titulo}</div>}
              {g.opciones.map((o) => (
                <button
                  key={String(o.valor)}
                  type="button"
                  role="option"
                  aria-selected={o.valor === valor}
                  onMouseDown={sinFoco}
                  onClick={() => {
                    setAbierta(false);
                    if (o.valor !== valor) alCambiar(o.valor);
                  }}
                >
                  {o.texto}
                </button>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/** Los grupos de la lista «Letra» (con la de ahora, si no es de la lista). */
export const gruposLetra = (actual?: number | null): GrupoLista<number>[] => [
  ...(actual != null && !LETRAS.has(actual)
    ? [{ opciones: [{ valor: actual, texto: NOMBRE_LETRA[actual] ?? String(actual) }] }]
    : []),
  ...GRUPOS_LETRA.map((g) => ({
    titulo: g.titulo,
    opciones: g.letras.map((l) => ({ valor: l, texto: NOMBRE_LETRA[l] })),
  })),
];

/** «Letra»: la lista de las letras de la Pizarra, con sus grupos. */
export function ListaLetra({
  valor,
  alCambiar,
  ancho = 112,
  enCaja = false,
  apagado,
  alPasar,
  alSalir,
}: {
  valor: number | null;
  alCambiar: (letra: number) => void;
  ancho?: number;
  enCaja?: boolean;
  apagado?: string;
  alPasar?: (e: ReactPointerEvent<HTMLElement>, texto: string) => void;
  alSalir?: () => void;
}) {
  return (
    <ListaDesplegable<number | null>
      valor={valor}
      grupos={gruposLetra(valor)}
      alCambiar={(v) => {
        if (v != null) alCambiar(v);
      }}
      nombre="Letra"
      ancho={enCaja ? undefined : ancho}
      enCaja={enCaja}
      apagado={apagado}
      alPasar={alPasar}
      alSalir={alSalir}
    />
  );
}
