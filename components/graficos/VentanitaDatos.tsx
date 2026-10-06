"use client";

import { IconX } from "@tabler/icons-react";
import {
  PIZARRA_GRAFICO_MAX_DATOS,
  PIZARRA_GRAFICO_MAX_SERIES,
  pizarraResaltadosSinDato,
  pizarraResaltadosSinSerie,
  type PizarraDatoGrafico,
  type PizarraGrafico,
  type PizarraSerie,
} from "@excalidraw/excalidraw";
import { Fragment, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { Colores, type Usados } from "../formas/Colores";
import { temaElegido } from "../temas/eleccion";
import { colorLibre, graficosDe } from "./paletas";
import { PaletasGrafico } from "./PaletasGrafico";
import { InterruptorFila } from "../comunes/Interruptor";

/**
 * «Datos» de un gráfico (Plan 13): una fila por dato (nombre y número), con
 * «+ Añadir un dato» (hasta 12) y la × para quitarlo. En la barra de progreso,
 * igual (una barra por dato, 2026-09-29) y, debajo, de cuánto (para todas).
 * Cada cambio se aplica al salir de la casilla o con Enter (UN paso de
 * deshacer); Escape deja la casilla como estaba. Los números se escriben como
 * en español (coma para los decimales).
 *
 * Y los COLORES (2026-09-29, opción B de Alejandro: sin botón de colores en la
 * barra): un círculo al principio de cada fila con el color de ese dato; al
 * pulsarlo, sus colores (los de las formas) justo debajo de la fila. En
 * «Líneas», un solo «Color de la línea» encima (la línea es una). Y al final,
 * las paletas (PaletasGrafico.tsx).
 *
 * Y VARIAS LÍNEAS (2026-09-29, aprobado sobre propuesta visual): en «Líneas» y
 * en las barras, «+ Añadir una línea» (o una serie), hasta 5. Entonces cada
 * serie es una COLUMNA de números, con su color (el círculo) y su nombre
 * arriba y su × para quitarla; el color va por serie, no por dato.
 */

/**
 * Los colores del gráfico, uno por dato como mínimo: los que faltan, repetidos
 * como los pinta el gráfico (`colores[i % n]`). Así cambiar o quitar el color
 * de un dato no toca el de otro.
 */
const unoPorDato = (g: PizarraGrafico, datos = g.datos.length): string[] => {
  const base = g.colores.length ? g.colores : ["#1b1b1f"];
  return Array.from({ length: Math.max(base.length, datos) }, (_, i) => base[i % base.length]);
};

const aNumero = (texto: string): number | null => {
  const limpio = texto
    .trim()
    .replace(/\s/g, "")
    .replace(/\.(?=\d{3}(\D|$))/g, "")
    .replace(",", ".");
  if (!limpio) return null;
  const n = Number(limpio);
  return Number.isFinite(n) ? n : null;
};
const aTexto = (n: number) => String(n).replace(".", ",");

type Fila = { etiqueta: string; valor: string; otros: string[] };


export function VentanitaDatos({
  grafico,
  usados,
  alCambiar,
}: {
  grafico: PizarraGrafico;
  usados: Usados;
  alCambiar: (cambio: Partial<PizarraGrafico>) => void;
}) {
  // lo que tiene sus colores abiertos: un dato (0, 1…), la línea (-1) o una serie (-10, -11…)
  const [abierto, setAbierto] = useState<number | null>(null);
  const aFilas = (g: PizarraGrafico): Fila[] =>
    g.datos.map((d) => ({ etiqueta: d.etiqueta, valor: aTexto(d.valor), otros: (d.otros ?? []).map(aTexto) }));
  const [filas, setFilas] = useState<Fila[]>(() => aFilas(grafico));
  const [maximo, setMaximo] = useState(aTexto(grafico.maximo ?? 100));
  // si el gráfico cambia por fuera (deshacer, o lo que se acaba de guardar),
  // se vuelve a leer (estado derivado: al pintar, sin efecto)
  const firma = JSON.stringify([grafico.datos, grafico.maximo, grafico.series?.length]);
  const [leida, setLeida] = useState(firma);
  if (leida !== firma) {
    setLeida(firma);
    setFilas(aFilas(grafico));
    setMaximo(aTexto(grafico.maximo ?? 100));
  }

  const progreso = grafico.tipo === "progreso";
  const lineas = grafico.tipo === "lineas";
  const admiteSeries = lineas || grafico.tipo === "barras" || grafico.tipo === "barrasH";
  // las series guardadas (aunque este tipo no las use: progreso, circular y
  // anillo solo usan la primera; las demás se GUARDAN sin verse, para no
  // perderlas si se vuelve a «Líneas» o a «Barras»)
  const guardadas = grafico.series && grafico.series.length >= 2 ? grafico.series : null;
  const kGuardadas = guardadas ? guardadas.length : 1;
  // las que se ven aquí: solo en los tipos que las usan
  const series = admiteSeries ? guardadas : null;
  const k = series ? series.length : 1;
  const colores = unoPorDato(grafico);

  const aDatos = (lista: Fila[]): PizarraDatoGrafico[] =>
    lista.map((f) => ({
      etiqueta: f.etiqueta.slice(0, 80),
      valor: aNumero(f.valor) ?? 0,
      // los de las demás series, también si aquí no se ven (no se pierden)
      ...(guardadas ? { otros: Array.from({ length: kGuardadas - 1 }, (_, j) => aNumero(f.otros[j] ?? "") ?? 0) } : {}),
    }));
  const guardar = (siguientes: Fila[] = filas) => {
    const datos = aDatos(siguientes);
    if (JSON.stringify(datos) !== JSON.stringify(grafico.datos)) alCambiar({ datos });
  };
  // LA regla de Escape (components/comunes/escape.ts): Enter o salir de la
  // casilla aplica lo escrito; Escape lo deshace (y al salir NO se guarda)
  const cancelado = useRef(false);
  const teclas = (e: KeyboardEvent<HTMLInputElement>, deshacer: () => void) => {
    e.stopPropagation();
    if (e.key === "Enter") e.currentTarget.blur();
    if (e.key === "Escape") {
      e.preventDefault();
      cancelado.current = true;
      deshacer();
      e.currentTarget.blur();
    }
  };
  /** Al salir de una casilla: aplicar, salvo que se saliera con Escape. */
  const alSalir = (aplicar: () => void) => () => {
    if (cancelado.current) {
      cancelado.current = false;
      return;
    }
    aplicar();
  };

  // ── Las series ──
  const nombreSerie = lineas ? "Línea" : "Serie";
  const anadirSerie = () => {
    const actuales: PizarraSerie[] = series ?? [{ nombre: `${nombreSerie} 1`, color: colores[0] }];
    const nueva = { nombre: `${nombreSerie} ${actuales.length + 1}`, color: colorLibre(actuales.map((s) => s.color)) };
    alCambiar({
      series: [...actuales, nueva],
      // desde lo que hay en las casillas (también lo tecleado sin salir de
      // ellas); la nueva, con la mitad de cada dato, para que se vea
      datos: aDatos(filas).map((d) => ({ ...d, otros: [...(series ? d.otros ?? [] : []), Math.round(d.valor / 2)] })),
    });
  };
  const quitarSerie = (j: number) => {
    if (!series) return;
    setAbierto(null);
    const valoresDe = (d: PizarraDatoGrafico) => [d.valor, ...(d.otros ?? [])];
    const restantes = series.filter((_, i) => i !== j);
    // desde lo que hay en las casillas (también lo tecleado sin salir de ellas)
    const datos = aDatos(filas).map((d) => {
      const v = valoresDe(d).filter((_, i) => i !== j);
      return restantes.length >= 2 ? { etiqueta: d.etiqueta, valor: v[0] ?? 0, otros: v.slice(1) } : { etiqueta: d.etiqueta, valor: v[0] ?? 0 };
    });
    // lo que el subrayador resaltó va con su serie (Plan 23)
    const resaltados = pizarraResaltadosSinSerie(grafico.resaltados, j);
    if (restantes.length >= 2) {
      alCambiar({ series: restantes, datos, resaltados });
    } else {
      // vuelve a una sola: sin `series`, y la línea con el color de la que queda
      alCambiar({ series: undefined, datos, resaltados, ...(lineas ? { colores: [restantes[0].color, ...colores.slice(1)] } : {}) });
    }
  };
  const cambiarSerie = (j: number, cambio: Partial<PizarraSerie>) => {
    if (!series) return;
    alCambiar({ series: series.map((s, i) => (i === j ? { ...s, ...cambio } : s)) });
  };

  // ── Los colores ──
  const ponerColor = (i: number, color: string) => {
    if (color !== colores[i]) alCambiar({ colores: colores.map((c, j) => (j === i ? color : c)) });
    setAbierto(null);
  };
  const circulo = (clave: number, color: string, nombre: string) => (
    <button
      type="button"
      className="pizarra-estuche__color pizarra-datos__color"
      style={{ "--pizarra-color": color } as CSSProperties}
      aria-label={`Color de «${nombre}»`}
      data-nombre={`Color de «${nombre}»`}
      aria-pressed={abierto === clave}
      aria-expanded={abierto === clave}
      onMouseDown={(e) => e.preventDefault()}
      onClick={() => setAbierto(abierto === clave ? null : clave)}
    />
  );
  const eleccion = (clave: number, titulo: string, elegido: string, alElegir: (color: string) => void): ReactNode =>
    abierto === clave && (
      <div className="pizarra-datos__colores">
        <div className="pizarra-estuche__titulo">{titulo}</div>
        <Colores colores={graficosDe(temaElegido())} elegido={elegido} lista="comun" usados={usados} alElegir={alElegir} />
      </div>
    );

  const columnas = series ? { gridTemplateColumns: `minmax(72px, 1fr) repeat(${k}, 88px) 22px` } : undefined;

  return (
    <div className="pizarra-datos" data-series={series ? k : undefined}>
      <div className="pizarra-estuche__titulo">Datos</div>
      {lineas && !series && (
        <>
          <button
            type="button"
            className="pizarra-datos__linea"
            aria-expanded={abierto === -1}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => setAbierto(abierto === -1 ? null : -1)}
          >
            <span className="pizarra-datos__punto" style={{ "--pizarra-color": colores[0] } as CSSProperties} />
            Color de la línea
          </button>
          {eleccion(-1, "Color de la línea", colores[0], (c) => ponerColor(0, c))}
        </>
      )}
      {series && (
        <>
          <div className="pizarra-datos__fila pizarra-datos__series" style={columnas}>
            <span />
            {series.map((s, j) => (
              <div key={`${j}-${s.nombre}`} className="pizarra-datos__serie">
                {circulo(-10 - j, s.color, s.nombre)}
                <input
                  className="pizarra-casilla pizarra-datos__casilla pizarra-datos__nombre-serie"
                  aria-label={`Nombre de la serie ${j + 1}`}
                  defaultValue={s.nombre}
                  maxLength={40}
                  onBlur={(e) => {
                    // salido con Escape: nada que guardar (y el aviso se gasta aquí)
                    if (cancelado.current) {
                      cancelado.current = false;
                      return;
                    }
                    const nombre = e.currentTarget.value.trim() || `${nombreSerie} ${j + 1}`;
                    if (nombre !== s.nombre) cambiarSerie(j, { nombre });
                  }}
                  onKeyDown={(e) =>
                    teclas(e, () => {
                      e.currentTarget.value = s.nombre;
                    })
                  }
                />
                <button
                  type="button"
                  className="pizarra-boton-icono pizarra-datos__quitar-serie"
                  aria-label={`Quitar la serie «${s.nombre}»`}
                  data-nombre={lineas ? "Quitar la línea" : "Quitar la serie"}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => quitarSerie(j)}
                >
                  <IconX aria-hidden="true" />
                </button>
              </div>
            ))}
            <span />
          </div>
          {series.map((s, j) => (
            <Fragment key={`color-${j}`}>
              {eleccion(-10 - j, `Color de «${s.nombre}»`, s.color, (c) => {
                cambiarSerie(j, { color: c });
                setAbierto(null);
              })}
            </Fragment>
          ))}
        </>
      )}
      <div className="pizarra-datos__filas">
        {filas.map((f, i) => (
          <Fragment key={i}>
            <div
              className={`pizarra-datos__fila${lineas || series ? "" : " pizarra-datos__fila--color"}`}
              style={columnas}
            >
              {!lineas && !series && circulo(i, colores[i], f.etiqueta || `Dato ${i + 1}`)}
              <input
                className="pizarra-casilla pizarra-datos__casilla"
                aria-label={`Nombre del dato ${i + 1}`}
                placeholder="Nombre"
                value={f.etiqueta}
                onChange={(e) => setFilas(filas.map((x, j) => (j === i ? { ...x, etiqueta: e.target.value } : x)))}
                onBlur={alSalir(() => guardar())}
                onKeyDown={(e) => teclas(e, () => setFilas(aFilas(grafico)))}
              />
              {Array.from({ length: k }, (_, j) => (
                <input
                  key={j}
                  className="pizarra-casilla pizarra-datos__casilla pizarra-datos__casilla--numero"
                  aria-label={series ? `${series[j].nombre}, dato ${i + 1}` : `Número del dato ${i + 1}`}
                  inputMode="decimal"
                  value={j === 0 ? f.valor : f.otros[j - 1] ?? ""}
                  onChange={(e) =>
                    setFilas(
                      filas.map((x, n) => {
                        if (n !== i) return x;
                        if (j === 0) return { ...x, valor: e.target.value };
                        const otros = [...x.otros];
                        otros[j - 1] = e.target.value;
                        return { ...x, otros };
                      }),
                    )
                  }
                  onBlur={alSalir(() => guardar())}
                  onKeyDown={(e) => teclas(e, () => setFilas(aFilas(grafico)))}
                />
              ))}
              <button
                type="button"
                className="pizarra-boton-icono"
                aria-label={filas.length <= 1 ? "Quitar: es el único dato" : `Quitar el dato ${i + 1}`}
                data-nombre={filas.length <= 1 ? "Quitar: es el único dato" : "Quitar"}
                aria-disabled={filas.length <= 1 || undefined}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  if (filas.length <= 1) return;
                  // el color se va con su dato: los de los demás no se mueven
                  const siguientes = filas.filter((_, j) => j !== i);
                  setFilas(siguientes);
                  setAbierto(null);
                  // con un color por dato, el suyo se va con él; en «Líneas» (un
                  // color para toda la línea) o con series, los colores no se tocan
                  const porDato = !lineas && !series;
                  alCambiar({
                    datos: aDatos(siguientes),
                    // lo que el subrayador resaltó va con su dato (Plan 23)
                    resaltados: pizarraResaltadosSinDato(grafico.resaltados, i),
                    ...(porDato ? { colores: colores.filter((_, j) => j !== i) } : {}),
                  });
                }}
              >
                <IconX aria-hidden="true" />
              </button>
            </div>
            {!lineas &&
              !series &&
              eleccion(i, `Color de «${f.etiqueta || `Dato ${i + 1}`}»`, colores[i], (c) => ponerColor(i, c))}
          </Fragment>
        ))}
      </div>
      <div className="pizarra-datos__anadir">
        {/* al llegar al máximo, APAGADOS con su motivo (decisión 4 A; antes se iban) */}
        {(() => {
          const lleno = filas.length >= PIZARRA_GRAFICO_MAX_DATOS;
          return (
          <button
            type="button"
            className="pizarra-boton"
            aria-disabled={lleno || undefined}
            data-nombre={lleno ? `Como mucho, ${PIZARRA_GRAFICO_MAX_DATOS} datos` : undefined}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              if (lleno) return;
              const siguientes = [
                ...filas,
                { etiqueta: `Dato ${filas.length + 1}`, valor: "10", otros: Array.from({ length: kGuardadas - 1 }, () => "10") },
              ];
              setFilas(siguientes);
              guardar(siguientes);
            }}
          >
            + Añadir un dato
          </button>
          );
        })()}
        {admiteSeries && (
          <button
            type="button"
            className="pizarra-boton"
            aria-disabled={k >= PIZARRA_GRAFICO_MAX_SERIES || undefined}
            data-nombre={
              k >= PIZARRA_GRAFICO_MAX_SERIES ? `Como mucho, ${PIZARRA_GRAFICO_MAX_SERIES} ${lineas ? "líneas" : "series"}` : undefined
            }
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              if (k < PIZARRA_GRAFICO_MAX_SERIES) anadirSerie();
            }}
          >
            {lineas ? "+ Añadir una línea" : "+ Añadir una serie"}
          </button>
        )}
      </div>
      {progreso && (
        <label className="pizarra-datos__maximo">
          De cuánto (para todas)
          <input
            className="pizarra-casilla pizarra-datos__casilla pizarra-datos__casilla--numero"
            aria-label="Máximo"
            inputMode="decimal"
            value={maximo}
            onChange={(e) => setMaximo(e.target.value)}
            onBlur={alSalir(() => {
              const n = aNumero(maximo);
              if (n && n > 0 && n !== (grafico.maximo ?? 100)) alCambiar({ maximo: n });
              else setMaximo(aTexto(grafico.maximo ?? 100));
            })}
            onKeyDown={(e) => teclas(e, () => setMaximo(aTexto(grafico.maximo ?? 100)))}
          />
          <span className="pizarra-datos__nota">(100: en porcentaje)</span>
        </label>
      )}
      {!progreso && (
        <InterruptorFila
          nombre="Enseñar los números"
          encendido={grafico.valores !== false}
          alCambiar={() => alCambiar({ valores: grafico.valores === false })}
        />
      )}
      <PaletasGrafico grafico={grafico} alCambiar={alCambiar} />
    </div>
  );
}
