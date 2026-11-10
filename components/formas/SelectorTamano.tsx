"use client";

import { IconChevronDown } from "@tabler/icons-react";
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { useEncajar } from "../comunes/encajar";
import { TAMANOS } from "./ListasTexto";

const sinFoco = (e: { preventDefault: () => void }) => e.preventDefault();
/** El tamaño más grande que se puede escribir. */
const TAMANO_MAXIMO = 999;

/**
 * El tamaño del texto: un clic abre la lista (los 12 de Miro, hacia abajo) y
 * un doble clic deja escribir el número (1 a 999; Enter lo pone, Escape lo
 * deja como estaba). Pedido por Alejandro el 2026-09-27. La lista es propia
 * (no la del sistema) para que se vea como el resto de la Pizarra.
 *
 * Con `alAuto` (las notas, el gráfico), la lista empieza por «Auto» y el botón
 * lo enseña mientras `auto`; elegir un número (o escribirlo) sale de «Auto».
 * Con `ayudaAuto` y `ayudaNumeros` (las formas, 2026-11-10, punto 9 A), cada
 * parte de la lista dice qué hace: «La letra se ajusta a la forma» y «Fijo: si no
 * cabe, la forma crece». Ahí, elegir el MISMO número también cuenta (lo deja fijo).
 *
 * EL tamaño de toda la Pizarra (2026-09-29, auditoría de coherencia): lo usan
 * los textos, las formas, las notas, la tabla, el gráfico y el estuche. Si una
 * pieza necesita otra cosa, se le añade aquí una opción; no se hace otro.
 */
export function SelectorTamano({
  valor,
  auto = false,
  mezclado = false,
  alAuto,
  alCambiar,
  alTerminar,
  alPasar,
  alSalir,
  tamanos: lista = TAMANOS,
  nombre = "Tamaño",
  enCaja = false,
  apagado,
  ayudaAuto,
  ayudaNumeros,
}: {
  valor: number;
  auto?: boolean;
  /** Plan 13: las palabras elegidas tienen varios tamaños («—»). */
  mezclado?: boolean;
  alAuto?: () => void;
  alCambiar: (tamano: number) => void;
  alTerminar: () => void;
  /** el nombre al pasar el ratón, en una barra (fuera de ella, `data-nombre`) */
  alPasar?: (e: ReactPointerEvent<HTMLElement>, texto: string) => void;
  alSalir?: () => void;
  /** los tamaños de la lista (los de Miro, si no se dice) */
  tamanos?: readonly number[];
  nombre?: string;
  /** en un panel: con borde y a todo el ancho, como una casilla (en la barra, sin borde) */
  enCaja?: boolean;
  /** se ve pero no se abre ni se escribe, y dice por qué al pasar el ratón (decisión 4 A) */
  apagado?: string;
  /** debajo de «Auto», qué hace (punto 9 A) */
  ayudaAuto?: string;
  /** encima de los números, qué hacen (punto 9 A); entonces el mismo número también cuenta */
  ayudaNumeros?: string;
}) {
  const [abierta, setAbierta] = useState(false);
  const [editando, setEditando] = useState(false);
  const [texto, setTexto] = useState("");
  const caja = useRef<HTMLDivElement>(null);
  const campo = useRef<HTMLInputElement>(null);
  const listaAbierta = useRef<HTMLDivElement>(null);
  const temporizador = useRef(0);
  const cancelar = useRef(false);
  // AU-1: si no cabe debajo, encima (o con su barra de desplazar)
  useEncajar(listaAbierta, abierta && !editando);

  // la lista se cierra con un clic fuera o con Escape
  useEffect(() => {
    if (!abierta) return;
    const fuera = (e: PointerEvent) => {
      if (!caja.current?.contains(e.target as Node)) setAbierta(false);
    };
    // Escape cierra la lista y nada más (escribiendo, no termina el texto)
    const tecla = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      e.stopPropagation();
      setAbierta(false);
    };
    document.addEventListener("pointerdown", fuera, true);
    document.addEventListener("keydown", tecla, true);
    return () => {
      document.removeEventListener("pointerdown", fuera, true);
      document.removeEventListener("keydown", tecla, true);
    };
  }, [abierta]);
  useEffect(() => () => window.clearTimeout(temporizador.current), []);
  useEffect(() => {
    if (editando) campo.current?.select();
  }, [editando]);

  const confirmar = () => {
    setEditando(false);
    if (cancelar.current) {
      cancelar.current = false;
      alTerminar();
      return;
    }
    const n = Math.round(Number(texto));
    if (texto.trim() !== "" && Number.isFinite(n)) {
      const v = Math.min(TAMANO_MAXIMO, Math.max(1, n));
      if (v !== valor || auto || mezclado || ayudaNumeros) alCambiar(v);
    }
    alTerminar();
  };
  // en «Auto», `valor` es la letra de ahora (p. ej. 11): no se añade a la lista
  const tamanos = auto || mezclado || lista.includes(valor) ? lista : [...lista, valor].sort((a, b) => a - b);

  return (
    <div ref={caja} className={`pizarra-tamano${enCaja ? " pizarra-tamano--caja" : ""}`}>
      {editando ? (
        <input
          ref={campo}
          className="pizarra-casilla pizarra-tamano__campo"
          type="text"
          inputMode="numeric"
          aria-label="Tamaño exacto"
          value={texto}
          onChange={(e) => setTexto(e.target.value.replace(/[^0-9]/g, "").slice(0, 3))}
          onBlur={confirmar}
          onKeyDown={(e) => {
            e.stopPropagation();
            if (e.key === "Enter") {
              e.preventDefault();
              e.currentTarget.blur();
            } else if (e.key === "Escape") {
              e.preventDefault();
              cancelar.current = true;
              e.currentTarget.blur();
            }
          }}
        />
      ) : (
        <button
          type="button"
          className="pizarra-tamano__boton"
          aria-label={apagado ? `${nombre}: ${apagado}` : nombre}
          data-nombre={apagado ? `${nombre}: ${apagado}` : `${nombre} · doble clic para escribirlo`}
          aria-disabled={apagado ? true : undefined}
          aria-expanded={abierta}
          onMouseDown={sinFoco}
          onPointerEnter={(e) => alPasar?.(e, apagado ? `${nombre}: ${apagado}` : `${nombre} · doble clic para escribirlo`)}
          onPointerLeave={alSalir}
          onClick={(e) => {
            alSalir?.();
            if (apagado) return;
            if (e.detail > 1) return; // el segundo clic de un doble clic
            window.clearTimeout(temporizador.current);
            // se espera un poco: si llega el doble clic, no se abre la lista
            temporizador.current = window.setTimeout(() => setAbierta((a) => !a), 220);
          }}
          onDoubleClick={() => {
            if (apagado) return;
            window.clearTimeout(temporizador.current);
            setAbierta(false);
            setTexto(String(valor));
            setEditando(true);
          }}
        >
          {auto ? "Auto" : mezclado ? "—" : valor}
          <IconChevronDown className="pizarra-barra-forma__flecha" />
        </button>
      )}
      {abierta && !editando && (
        <div
          ref={listaAbierta}
          className={`pizarra-tamano__lista${ayudaAuto || ayudaNumeros ? " pizarra-tamano__lista--ayuda" : ""}`}
          role="listbox"
          aria-label="Tamaños"
        >
          {alAuto && (
            <>
              <button
                type="button"
                role="option"
                aria-selected={auto}
                onMouseDown={sinFoco}
                onClick={() => {
                  setAbierta(false);
                  if (!auto) alAuto();
                  alTerminar();
                }}
              >
                Auto
                {ayudaAuto && <span className="pizarra-tamano__ayuda">{ayudaAuto}</span>}
              </button>
              <div className="pizarra-tamano__separador" />
            </>
          )}
          {ayudaNumeros && <div className="pizarra-tamano__grupo">{ayudaNumeros}</div>}
          {tamanos.map((t) => (
            <button
              key={t}
              type="button"
              role="option"
              aria-selected={!auto && !mezclado && t === valor}
              onMouseDown={sinFoco}
              onClick={() => {
                setAbierta(false);
                if (t !== valor || auto || mezclado || ayudaNumeros) alCambiar(t);
                alTerminar();
              }}
            >
              {t}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
