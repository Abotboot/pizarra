"use client";

import {
  CaptureUpdateAction,
  newElementWith,
  PIZARRA_LETRA_PIEZAS,
  pizarraCeldaConMarca,
  pizarraCeldaConResaltado,
  pizarraCeldaSinMarcasDeTrozo,
  pizarraCeldaSinResaltado,
  pizarraTamVistoDeCelda,
  pizarraResaltadosDeCelda,
  pizarraTablaDe,
  type PizarraTabla,
} from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { IconBold } from "@tabler/icons-react";
import { useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { BarraYCasilla, GROSOR_MAXIMO, GROSORES, IconoGrosor, PanelRelleno } from "../formas/BarraForma";
import { Colores, type Usados } from "../formas/Colores";
import { Palanca } from "../comunes/Interruptor";
import { BotonesAlinear, BotonesFormato, iconoAlinear, type Alinear, type Marca } from "../comunes/Formato";
import { ListaLetra } from "../comunes/ListaDesplegable";
import { SelectorTamano } from "../formas/SelectorTamano";
import { temaElegido } from "../temas/eleccion";
import { bordesDe, rayasTablaDe, resaltadosDe, textosDe } from "../temas/paletas";
import { cambiarTabla, enCasillas, ponerBordes, type ModoBorde } from "./cambios";
import { adivinarTipo } from "./datos";

/**
 * Lo de la TABLA en la barra de encima (components/piezas/BarraPieza.tsx).
 * Desde el 2026-09-29 (propuesta aprobada por Alejandro), como las formas:
 * «Relleno», «Borde», lo del texto (Letra, Tamaño, Formato, Alinear el texto y
 * Color del texto: los MISMOS controles que un texto, auditoría de coherencia)
 * y «Modo datos» con su interruptor. Relleno, Borde, Formato, Alinear y Color
 * del texto van a las CASILLAS elegidas
 * (components/tabla/CapaTabla.tsx) o, sin ninguna, a toda la tabla. El borde,
 * con los ocho de Google Sheets (opción B de Alejandro): qué rayas cambian
 * (todas, fuera, dentro, un lado o ninguna), su grosor y su color. Fuera «Escribir»
 * (hacía lo mismo que el doble clic), «Estilo» (4 estilos hechos) y «Filas y
 * columnas» (ahora, los «+» de los bordes y el asa ⋮⋮, como Notion). Cada
 * cambio, UN paso de deshacer.
 */

export type VentanitaTabla = "rellenoTabla" | "bordeTabla" | "textoTabla" | "formatoTabla" | "alinearTabla";

const sinFoco = (e: { preventDefault: () => void }) => e.preventDefault();

/** La marca de un trozo (formato por palabra) que corresponde a cada una de la casilla. */
export const MARCA_DE_TROZO = { negrita: "bold", cursiva: "italic", subrayado: "underline", tachado: "strike" } as const;

/**
 * ¿Tienen TODAS las casillas elegidas (o todas) esta marca? En la casilla entera
 * o, con formato por palabra (2026-11-10, punto 5 B), en todas sus palabras.
 */
const todasCon = (tabla: PizarraTabla, casillas: ReadonlySet<string> | null, marca: Marca) =>
  tabla.celdas.every((fila, f) =>
    fila.every((c, j) => (casillas && !casillas.has(`${f}-${j}`)) || pizarraCeldaConMarca(c, MARCA_DE_TROZO[marca])),
  );

/** Un botón de la barra: lo pinta la barra (components/piezas/BarraPieza.tsx). */
export type BotonTabla = {
  etiqueta: string;
  icono?: ReactNode;
  alPulsar?: () => void;
  ventanita?: VentanitaTabla;
  texto?: boolean;
  pulsado?: boolean;
  /** una raya delante (para separar grupos) */
  raya?: boolean;
  /** en vez de un botón, una lista: la de Letra o la de Tamaño (`ListaTabla`) */
  lista?: "letra" | "tamano";
};

/** Las casillas de la tabla sin la cabecera (todas, si no tiene). */
const cuerpoDe = (t: PizarraTabla): ReadonlySet<string> | null => {
  if (!t.estilo.cabecera) return null;
  const cuerpo = new Set<string>();
  t.celdas.forEach((fila, f) => {
    if (f > 0) fila.forEach((_, c) => cuerpo.add(`${f}-${c}`));
  });
  return cuerpo;
};

/**
 * El color de resaltado que tiene TODO el texto de TODAS las casillas con texto
 * (de las elegidas o de toda la tabla): el marcado de «Resaltado». `null` si no
 * es uno solo, entero y para todas.
 */
const resaltadoEntero = (tabla: PizarraTabla, casillas: ReadonlySet<string> | null): string | null => {
  let color: string | null = null;
  let hay = false;
  for (let f = 0; f < tabla.celdas.length; f++) {
    for (let j = 0; j < tabla.celdas[f].length; j++) {
      const c = tabla.celdas[f][j];
      if ((casillas && !casillas.has(`${f}-${j}`)) || !c.texto) continue;
      const tramos = pizarraResaltadosDeCelda(c);
      if (tramos.length !== 1 || tramos[0].desde !== 0 || tramos[0].hasta !== c.texto.length) return null;
      if (hay && tramos[0].color !== color) return null;
      color = tramos[0].color;
      hay = true;
    }
  }
  return color;
};

/**
 * ¿Cuenta esta casilla? Las elegidas o, sin ninguna, toda la tabla MENOS la cabecera
 * (2026-11-10, punto 6 A: el Relleno y el Color del texto, igual; la cabecera se
 * pinta eligiendo su fila con el asa ⋮⋮).
 */
const cuenta = (t: PizarraTabla, casillas: ReadonlySet<string> | null, f: number, j: number) =>
  casillas ? casillas.has(`${f}-${j}`) : !(t.estilo.cabecera && f === 0);

/**
 * El relleno que SE VE en las casillas que cuentan (la cabecera sin relleno propio
 * enseña su color de cabecera), o `null` si difieren; `undefined`: sin relleno.
 */
const rellenoVisto = (t: PizarraTabla, casillas: ReadonlySet<string> | null) => {
  let valor: string | undefined | null = null;
  let primero = true;
  t.celdas.forEach((fila, f) =>
    fila.forEach((c, j) => {
      if (!cuenta(t, casillas, f, j)) return;
      const v = c.relleno ?? (t.estilo.cabecera && f === 0 ? t.estilo.colorCabecera : undefined);
      if (primero) {
        valor = v;
        primero = false;
      } else if (valor !== v) valor = null;
    }),
  );
  return valor as string | undefined | null;
};

/** El valor que tienen TODAS las casillas elegidas (o todas), o `null` si difieren. */
const comun = (tabla: PizarraTabla, casillas: ReadonlySet<string> | null, de: (c: PizarraTabla["celdas"][number][number]) => string | undefined) => {
  let valor: string | undefined | null = null;
  let primero = true;
  tabla.celdas.forEach((fila, f) =>
    fila.forEach((c, j) => {
      if (casillas && !casillas.has(`${f}-${j}`)) return;
      const v = de(c);
      if (primero) {
        valor = v;
        primero = false;
      } else if (valor !== v) valor = null;
    }),
  );
  return valor as string | undefined | null;
};

/** Los botones de una tabla en su barra (datos: la barra los pinta con los suyos). */
export const botonesTabla = (
  api: ExcalidrawImperativeAPI,
  /** las tablas elegidas (lo que se enseña, de la primera: `tabla`) */
  ids: readonly string[],
  tabla: PizarraTabla | null,
  casillas: ReadonlySet<string> | null,
): BotonTabla[] => {
  if (!tabla) return [];
  const relleno = rellenoVisto(tabla, casillas);
  const letra = comun(tabla, casillas, (c) => c.color);
  const alinear = comun(tabla, casillas, (c) => c.alinear ?? "left") as Alinear | null;
  // con varias, todas como la primera: si la primera lo tiene, se apaga en todas
  const encender = !tabla.datos;
  const alternarDatos = () =>
    cambiarTabla(api, ids, (t) => {
      if (!encender) {
        if (!t.datos) return null;
        const resto = { ...t };
        delete resto.datos;
        return { tabla: resto };
      }
      if (t.datos) return null;
      // al encenderlo, cada columna con el tipo que parece tener
      const desde = t.estilo.cabecera ? 1 : 0;
      const tipos = t.columnas.map((_, c) => adivinarTipo(t.celdas.slice(desde).map((f) => f[c]?.texto ?? "")));
      return { tabla: { ...t, datos: { tipos } } };
    });
  return [
    {
      etiqueta: casillas ? "Relleno de las casillas elegidas" : "Relleno (color de dentro)",
      icono: (
        <span
          className={`pizarra-barra-forma__muestra${!relleno ? " pizarra-barra-forma__muestra--sin" : ""}`}
          style={{ "--pizarra-color": relleno ?? "transparent" } as CSSProperties}
        />
      ),
      ventanita: "rellenoTabla",
    },
    {
      etiqueta: casillas ? "Borde de las casillas elegidas" : "Borde (color de la raya)",
      icono: (
        <span
          className="pizarra-barra-forma__aro"
          style={{ "--pizarra-color": tabla.estilo.borde } as CSSProperties}
        />
      ),
      ventanita: "bordeTabla",
    },
    // lo del texto, en el orden de la barra de un texto: Letra, Tamaño,
    // Formato, Alinear el texto y Color del texto. Letra y Tamaño son de TODA
    // la tabla (una tabla tiene una letra, como un texto)
    { etiqueta: "Letra", raya: true, lista: "letra" },
    { etiqueta: "Tamaño", lista: "tamano" },
    {
      etiqueta: casillas ? "Formato de las casillas elegidas" : "Formato",
      icono: <IconBold />,
      ventanita: "formatoTabla",
    },
    {
      etiqueta: casillas ? "Alinear el texto de las casillas elegidas" : "Alinear el texto",
      icono: iconoAlinear(alinear),
      ventanita: "alinearTabla",
    },
    {
      etiqueta: casillas ? "Color del texto de las casillas elegidas" : "Color del texto",
      icono: (
        <span className="pizarra-barra-forma__letra" style={{ "--pizarra-color": letra ?? "#1b1b1f" } as CSSProperties}>
          A
        </span>
      ),
      ventanita: "textoTabla",
    },
    {
      etiqueta: tabla.datos ? "Modo datos: encendido" : "Modo datos: apagado",
      icono: (
        <>
          <span className="pizarra-barra-pieza__texto">Modo datos</span>
          <Palanca encendido={!!tabla.datos} pequena />
        </>
      ),
      alPulsar: alternarDatos,
      texto: true,
      raya: true,
    },
  ];
};

/**
 * «Letra» o «Tamaño» de una tabla, las listas de los textos (de TODA la tabla:
 * una tabla tiene una letra, como un texto).
 */
export function ListaTabla({
  api,
  ids,
  tabla,
  cual,
  casillas = null,
  alPasar,
  alSalir,
  alLienzo,
}: {
  api: ExcalidrawImperativeAPI;
  ids: readonly string[];
  tabla: PizarraTabla | null;
  cual: "letra" | "tamano";
  /**
   * 2026-11-10, punto 5 B: las casillas elegidas. «Tamaño» va a ESAS casillas
   * (sin ninguna, a toda la tabla, como antes). La letra es siempre de toda.
   */
  casillas?: ReadonlySet<string> | null;
  alPasar: (e: ReactPointerEvent<HTMLElement>, texto: string) => void;
  alSalir: () => void;
  alLienzo: () => void;
}) {
  if (!tabla) return null;
  const cambiar = (nueva: (t: PizarraTabla) => PizarraTabla) => cambiarTabla(api, ids, (t) => ({ tabla: nueva(t) }));
  // el tamaño que se ve en lo que cuenta (las elegidas o toda la tabla), o `null` si varía
  let tamVisto: number | null | undefined;
  tabla.celdas.forEach((fila, f) =>
    fila.forEach((c, j) => {
      if (casillas && !casillas.has(`${f}-${j}`)) return;
      const v = pizarraTamVistoDeCelda(tabla, c);
      tamVisto = tamVisto === undefined ? v : tamVisto === v ? v : null;
    }),
  );
  return cual === "letra" ? (
    <ListaLetra
      valor={tabla.letra ?? PIZARRA_LETRA_PIEZAS}
      alCambiar={(l) => {
        cambiar((x) => ({ ...x, letra: l }));
        alLienzo();
      }}
      alPasar={alPasar}
      alSalir={alSalir}
    />
  ) : (
    <SelectorTamano
      valor={Math.round(tamVisto ?? tabla.tam)}
      mezclado={tamVisto === null}
      nombre={casillas ? "Tamaño de las casillas elegidas" : "Tamaño"}
      alCambiar={(t) =>
        cambiar((x) =>
          casillas
            ? // a las elegidas: su tamaño, y sus palabras todas a ese (como un texto)
              enCasillas(x, casillas, (c) => ({ ...pizarraCeldaSinMarcasDeTrozo(c, ["size"]), tam: t }))
            : // a toda la tabla: el suyo, y ninguna casilla ni palabra con otro
              {
                ...x,
                tam: t,
                celdas: x.celdas.map((fila) =>
                  fila.map((c) => {
                    const siguiente = pizarraCeldaSinMarcasDeTrozo(c, ["size"]);
                    if (siguiente.tam === undefined) return siguiente;
                    const sinTam = { ...siguiente };
                    delete sinTam.tam;
                    return sinTam;
                  }),
                ),
              },
        )
      }
      alTerminar={alLienzo}
      alPasar={alPasar}
      alSalir={alSalir}
    />
  );
}

export function VentanaTabla({
  api,
  ids,
  tabla,
  cual,
  casillas,
  usados,
}: {
  api: ExcalidrawImperativeAPI;
  /** las tablas elegidas (con varias, sin casillas: a las tablas enteras) */
  ids: readonly string[];
  tabla: PizarraTabla | null;
  cual: VentanitaTabla;
  casillas: ReadonlySet<string> | null;
  usados: Usados;
  alCerrar: () => void;
}) {
  if (!tabla) return null;
  const tema = temaElegido();
  const cambiar = (nueva: (t: PizarraTabla) => PizarraTabla) => cambiarTabla(api, ids, (t) => ({ tabla: nueva(t) }));
  /** Lo mismo, mientras se arrastra una barra: se ve, sin paso de deshacer (al soltar, UNO). */
  const previsualizar = (nueva: (t: PizarraTabla) => PizarraTabla) => {
    const lista = api.getSceneElementsIncludingDeleted().map((e) => {
      const t = ids.includes(e.id) ? pizarraTablaDe(e) : null;
      return t ? newElementWith(e, { customData: { ...e.customData, pizarraTabla: nueva(t) } }) : e;
    });
    api.updateScene({ elements: lista, captureUpdate: CaptureUpdateAction.EVENTUALLY });
  };
  const rellenoActual = rellenoVisto(tabla, casillas);

  switch (cual) {
    case "rellenoTabla": {
      // a las elegidas o, sin ninguna, a toda la tabla menos la cabecera. En la
      // cabecera, «Sin relleno» la deja BLANCA (si se borrara su relleno, volvería
      // su color de cabecera, casi negro: 2026-11-10, punto 6 A)
      const poner = (color: string) => (t: PizarraTabla): PizarraTabla => ({
        ...t,
        celdas: t.celdas.map((fila, f) =>
          fila.map((c, j) => {
            if (!cuenta(t, casillas, f, j)) return c;
            const siguiente = { ...c };
            if (color !== "transparent") siguiente.relleno = color;
            else if (t.estilo.cabecera && f === 0) siguiente.relleno = "#ffffff";
            else delete siguiente.relleno;
            return siguiente;
          }),
        ),
      });
      return (
        <PanelRelleno
          // todas sin relleno: «Sin relleno» marcado; distintas: ninguno
          relleno={rellenoActual === undefined ? "transparent" : rellenoActual}
          usados={usados}
          alCambiar={(color) => cambiar(poner(color))}
          alPrevisualizar={(color) => previsualizar(poner(color))}
        />
      );
    }
    case "bordeTabla":
      return (
        <BordeTabla tabla={tabla} casillas={casillas} usados={usados} cambiar={cambiar} previsualizar={previsualizar} />
      );
    case "textoTabla":
      return (
        <>
          <div className="pizarra-estuche__titulo">Color del texto</div>
          <Colores
            colores={textosDe(tema)}
            elegido={comun(tabla, casillas, (c) => c.color) ?? null}
            lista="comun"
            // una casilla sin color propio: el que se lea (blanco sobre un fondo
            // oscuro). La misma muestra que en los textos (decisión 3 A)
            automatico={{
              nombre: "Automático (blanco sobre un fondo oscuro)",
              marcado: comun(tabla, casillas, (c) => c.color) === undefined,
              alElegir: () =>
                cambiar((t) =>
                  enCasillas(t, casillas ?? cuerpoDe(t), (c) => {
                    // y el de sus palabras (2026-11-10, punto 5 B)
                    const siguiente = pizarraCeldaSinMarcasDeTrozo(c, ["color"]);
                    delete siguiente.color;
                    return siguiente;
                  }),
                ),
            }}
            usados={usados}
            alElegir={(color) =>
              cambiar((t) =>
                // sin casillas elegidas, toda la tabla MENOS la cabecera (su letra
                // va con su fondo: negro sobre su negro no se vería)
                enCasillas(t, casillas ?? cuerpoDe(t), (c) => {
                  // a toda la casilla: también a sus palabras (2026-11-10, punto 5 B)
                  const siguiente = pizarraCeldaSinMarcasDeTrozo(c, ["color"]);
                  if (color === "transparent") delete siguiente.color;
                  else siguiente.color = color;
                  return siguiente;
                }),
              )
            }
          />
          <div className="pizarra-estuche__titulo">Resaltado</div>
          {/* el MISMO que el de un texto y el del subrayador (Plan 23): a TODO el
              texto de las casillas elegidas (o de la tabla, sin la cabecera). Para
              resaltar solo unas letras, el subrayador del estuche sobre la casilla */}
          <Colores
            colores={resaltadosDe(tema)}
            elegido={resaltadoEntero(tabla, casillas ?? cuerpoDe(tabla))}
            sinColor="Sin resaltar"
            // Plan 27: los pálidos tienen su propia lista (la misma que el Resaltado de un texto)
            lista="palidos"
            usados={usados}
            alElegir={(color) =>
              cambiar((t) =>
                enCasillas(t, casillas ?? cuerpoDe(t), (c) =>
                  color === "transparent"
                    ? pizarraCeldaSinResaltado(c)
                    : c.texto
                    ? pizarraCeldaConResaltado(pizarraCeldaSinResaltado(c), 0, c.texto.length, color)
                    : c,
                ),
              )
            }
          />
        </>
      );
    case "formatoTabla":
      return (
        <BotonesFormato
          marcas={{
            negrita: todasCon(tabla, casillas, "negrita"),
            cursiva: todasCon(tabla, casillas, "cursiva"),
            subrayado: todasCon(tabla, casillas, "subrayado"),
            tachado: todasCon(tabla, casillas, "tachado"),
          }}
          // como en un texto: si todas la tienen, se quita; si no, se pone a todas
          alPulsar={(marca) => {
            const poner = !todasCon(tabla, casillas, marca);
            cambiar((t) =>
              enCasillas(t, casillas, (c) => {
                // a la casilla entera: también a sus palabras (2026-11-10, punto 5 B)
                const siguiente = pizarraCeldaSinMarcasDeTrozo(c, [MARCA_DE_TROZO[marca]]);
                if (poner) siguiente[marca] = true;
                else delete siguiente[marca];
                return siguiente;
              }),
            );
          }}
        />
      );
    case "alinearTabla":
      return (
        <>
          <div className="pizarra-estuche__titulo">Horizontal</div>
          <BotonesAlinear
            valor={comun(tabla, casillas, (c) => c.alinear ?? "left") as Alinear | null}
            alPulsar={(valor) =>
              cambiar((t) =>
                enCasillas(t, casillas, (c) => ({ ...c, alinear: valor })),
              )
            }
          />
        </>
      );
  }
}

/** Los ocho de Google Sheets: su nombre y su dibujo (16 × 16). */
const MODOS_BORDE: readonly { modo: ModoBorde; nombre: string; dibujo: ReactNode }[] = (() => {
  const marco = <rect x="1.5" y="1.5" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.5" />;
  const cruz = <path d="M8 1.5v13M1.5 8h13" stroke="currentColor" strokeWidth="1.5" />;
  const tenueMarco = <rect x="1.5" y="1.5" width="13" height="13" fill="none" stroke="currentColor" strokeOpacity="0.3" strokeDasharray="1.5 1.5" />;
  const tenueCruz = <path d="M8 1.5v13M1.5 8h13" stroke="currentColor" strokeOpacity="0.3" strokeDasharray="1.5 1.5" />;
  const lado = (d: string) => (
    <>
      {tenueMarco}
      {tenueCruz}
      <path d={d} stroke="currentColor" strokeWidth="2" />
    </>
  );
  return [
    { modo: "todas", nombre: "Todos los bordes", dibujo: <>{marco}{cruz}</> },
    { modo: "fuera", nombre: "Bordes de fuera", dibujo: <>{marco}{tenueCruz}</> },
    { modo: "dentro", nombre: "Bordes de dentro", dibujo: <>{tenueMarco}{cruz}</> },
    { modo: "arriba", nombre: "Borde de arriba", dibujo: lado("M1.5 2h13") },
    { modo: "abajo", nombre: "Borde de abajo", dibujo: lado("M1.5 14h13") },
    { modo: "izquierda", nombre: "Borde izquierdo", dibujo: lado("M2 1.5v13") },
    { modo: "derecha", nombre: "Borde derecho", dibujo: lado("M14 1.5v13") },
    { modo: "ninguno", nombre: "Sin borde", dibujo: <>{tenueMarco}{tenueCruz}</> },
  ];
})();

/**
 * «Borde» de una tabla (2026-09-29, opción B): como en Google Sheets, un clic en
 * qué rayas (todas, fuera, dentro, un lado o ninguna) las pone YA con el grosor
 * y el color elegidos; cambiar el grosor o el color las vuelve a poner en las
 * de ese mismo botón. A las casillas elegidas o, sin ninguna, a toda la tabla.
 */
function BordeTabla({
  tabla,
  casillas,
  usados,
  cambiar,
  previsualizar,
}: {
  tabla: PizarraTabla;
  casillas: ReadonlySet<string> | null;
  usados: Usados;
  cambiar: (nueva: (t: PizarraTabla) => PizarraTabla) => void;
  /** lo mismo, mientras se arrastra la barra del grosor (sin paso de deshacer) */
  previsualizar: (nueva: (t: PizarraTabla) => PizarraTabla) => void;
}) {
  // ninguna marcada al abrir: el grosor y el color solo se eligen, y se ponen al
  // pulsar qué rayas (como Google Sheets). Así cambiar el color no borra de
  // golpe las rayas de cada casilla, ni convierte un contorno en una rejilla
  const [modo, setModo] = useState<ModoBorde | null>(null);
  const [grosor, setGrosor] = useState(tabla.estilo.grosor ?? 1);
  const [color, setColor] = useState(tabla.estilo.borde);
  const poner = (m: ModoBorde, g: number, c: string) => cambiar((t) => ponerBordes(t, casillas, m, { color: c, grosor: g }));
  return (
    <>
      <div className="pizarra-estuche__titulo">{casillas ? "Qué rayas de lo elegido" : "Qué rayas de la tabla"}</div>
      {!modo && <div className="pizarra-datos__nota">Elige el grosor y el color, y pulsa qué rayas.</div>}
      <div className="pizarra-bordes-tabla">
        {MODOS_BORDE.map((b) => (
          <button
            key={b.modo}
            type="button"
            className="pizarra-estuche__grosor"
            aria-label={b.nombre}
            data-nombre={b.nombre}
            aria-pressed={modo === b.modo}
            onMouseDown={sinFoco}
            onClick={() => {
              setModo(b.modo);
              poner(b.modo, grosor, color);
            }}
          >
            <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
              {b.dibujo}
            </svg>
          </button>
        ))}
      </div>
      <div className="pizarra-estuche__titulo">Grosor</div>
      <div className="pizarra-barra-forma__opciones">
        {GROSORES.map((g) => (
          <button
            key={g}
            type="button"
            className="pizarra-estuche__grosor"
            aria-label={`Grosor ${g}`}
            data-nombre={`Grosor ${g}`}
            aria-pressed={grosor === g}
            onMouseDown={sinFoco}
            onClick={() => {
              setGrosor(g);
              if (modo && modo !== "ninguno") poner(modo, g, color);
            }}
          >
            <IconoGrosor grosor={g} />
          </button>
        ))}
      </div>
      {/* y la barra y la casilla de 1 a 20, como el «Borde» de una forma */}
      <BarraYCasilla
        valor={grosor}
        min={1}
        max={GROSOR_MAXIMO}
        etiqueta="Grosor"
        alPrevisualizar={(g) => {
          if (modo && modo !== "ninguno") previsualizar((t) => ponerBordes(t, casillas, modo, { color, grosor: g }));
        }}
        alCambiar={(g) => {
          setGrosor(g);
          if (modo && modo !== "ninguno") poner(modo, g, color);
        }}
      />
      <div className="pizarra-estuche__titulo">Color del borde</div>
      <Colores
        // el gris de las rayas de fábrica, EN EL TEMA (el que lleva una tabla nueva)
        colores={[rayasTablaDe(temaElegido()), ...bordesDe(temaElegido())]}
        elegido={color}
        lista="comun"
        usados={usados}
        alElegir={(c) => {
          setColor(c);
          if (modo && modo !== "ninguno") poner(modo, grosor, c);
        }}
      />
    </>
  );
}
