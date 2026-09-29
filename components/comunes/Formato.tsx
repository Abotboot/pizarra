"use client";

import {
  IconAlignCenter,
  IconAlignLeft,
  IconAlignRight,
  IconBold,
  IconItalic,
  IconList,
  IconListNumbers,
  IconStrikethrough,
  IconUnderline,
} from "@tabler/icons-react";

/**
 * «Formato» y «Alinear el texto» de TODA la Pizarra (2026-09-29, auditoría de
 * coherencia): los mismos botones, con los mismos nombres, en la barra de los
 * textos, las formas, las notas, las flechas y la tabla. Y MARCAN lo que ya
 * está puesto (antes, «Formato» no marcaba nada). No se hacen otros: se les
 * añade aquí lo que haga falta.
 */

export type Marca = "negrita" | "cursiva" | "subrayado" | "tachado";
export type Lista = "bullet" | "ordered";
export type Alinear = "left" | "center" | "right";

const sinFoco = (e: { preventDefault: () => void }) => e.preventDefault();

const MARCAS: readonly [Marca, string, React.ReactNode][] = [
  ["negrita", "Negrita (Ctrl+B)", <IconBold key="b" />],
  ["cursiva", "Cursiva (Ctrl+I)", <IconItalic key="i" />],
  ["subrayado", "Subrayado (Ctrl+U)", <IconUnderline key="u" />],
  ["tachado", "Tachado (Ctrl+Mayús+S)", <IconStrikethrough key="s" />],
];

const LISTAS: readonly [Lista, string, React.ReactNode][] = [
  ["bullet", "Lista con viñetas", <IconList key="l" />],
  ["ordered", "Lista numerada", <IconListNumbers key="n" />],
];

export const ALINEACIONES: readonly [Alinear, string, React.ReactNode][] = [
  ["left", "Izquierda", <IconAlignLeft key="l" />],
  ["center", "Centro", <IconAlignCenter key="c" />],
  ["right", "Derecha", <IconAlignRight key="r" />],
];

/** El icono de «Alinear el texto» en la barra: el de la alineación que tiene. */
export const iconoAlinear = (valor: Alinear | null | undefined) =>
  valor === "left" ? <IconAlignLeft /> : valor === "right" ? <IconAlignRight /> : <IconAlignCenter />;

/**
 * B I U S (y, donde hay listas, las dos listas). `marcas`: lo que está puesto
 * en TODO lo elegido (lo que no, sin marcar).
 */
export function BotonesFormato({
  marcas,
  alPulsar,
  listas,
}: {
  marcas: Partial<Record<Marca, boolean>> | null;
  alPulsar: (marca: Marca) => void;
  /** las listas (los textos; la tabla no tiene) */
  listas?: { actual: Lista | null; alPulsar: (lista: Lista) => void };
}) {
  return (
    <div className="pizarra-barra-forma__opciones">
      {MARCAS.map(([marca, nombre, icono]) => (
        <button
          key={marca}
          type="button"
          className="pizarra-estuche__grosor"
          aria-label={nombre}
          data-nombre={nombre}
          aria-pressed={!!marcas?.[marca]}
          onMouseDown={sinFoco}
          onClick={() => alPulsar(marca)}
        >
          {icono}
        </button>
      ))}
      {listas &&
        LISTAS.map(([lista, nombre, icono]) => (
          <button
            key={lista}
            type="button"
            className="pizarra-estuche__grosor"
            aria-label={nombre}
            data-nombre={nombre}
            aria-pressed={listas.actual === lista}
            onMouseDown={sinFoco}
            onClick={() => listas.alPulsar(lista)}
          >
            {icono}
          </button>
        ))}
    </div>
  );
}

/** Izquierda, Centro y Derecha, con la que tiene marcada. */
export function BotonesAlinear({
  valor,
  alPulsar,
}: {
  valor: Alinear | null;
  alPulsar: (alinear: Alinear) => void;
}) {
  return (
    <div className="pizarra-barra-forma__opciones">
      {ALINEACIONES.map(([alinear, nombre, icono]) => (
        <button
          key={alinear}
          type="button"
          className="pizarra-estuche__grosor"
          aria-label={nombre}
          data-nombre={nombre}
          aria-pressed={valor === alinear}
          onMouseDown={sinFoco}
          onClick={() => alPulsar(alinear)}
        >
          {icono}
        </button>
      ))}
    </div>
  );
}
