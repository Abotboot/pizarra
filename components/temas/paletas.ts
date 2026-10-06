import type { PizarraTipoLapiz } from "@excalidraw/excalidraw";
import { COLORES_GRUPO } from "../grupos/catalogo";
import { LAPICES } from "../lapices";
import { TEMA_PIZARRA, type Tema } from "./catalogo";
import { colorDelPapel, crearRecolor } from "./recolorear";

/**
 * Las PALETAS de la Pizarra, sacadas del tema de la pizarra (Plan 13: «lo nuevo
 * sale con el tema»). Con el tema de siempre («Pizarra») son EXACTAMENTE las de
 * antes. Desde el 2026-09-29 (auditoría de coherencia) TODAS siguen el tema:
 * también las de las notas, los grupos, el resaltado y los lápices, que antes
 * se quedaban con los colores de fábrica en un tablero «Océano».
 *
 * PURO (sin nada de Excalidraw que se ejecute): `npm run probar:temas`.
 */

/** Rellenos: los claros, el blanco, los medios, el gris claro y la tinta. */
export const rellenosDe = (t: Tema) => [...t.claros, t.superficie, ...t.medios, t.grisClaro, t.tinta];

/** Bordes: la tinta, el gris y los fuertes (sin el amarillo, que no se ve de raya). */
export const bordesDe = (t: Tema) => [t.tinta, t.gris, t.fuertes[2], t.fuertes[1], t.fuertes[3], t.fuertes[4], t.fuertes[5]];

/** Textos: los de los bordes y el blanco. */
export const textosDe = (t: Tema) => [...bordesDe(t), "#ffffff"];

const esPizarra = (t: Tema) => t.id === TEMA_PIZARRA.id;

/**
 * Una paleta FIJA de la Pizarra en el tema `t`: con «Pizarra», tal cual; con
 * otro, cada color pasa al de su mismo papel (como al aplicar el tema: así una
 * nota amarilla de antes sale marcada en la paleta nueva) y, si dos acaban en el
 * mismo, el segundo toma uno de `reserva` que no esté ya (nunca dos iguales).
 */
const enTema = (t: Tema, colores: readonly string[], reserva: readonly string[]) => {
  if (esPizarra(t)) return [...colores];
  const recolor = crearRecolor(TEMA_PIZARRA, t);
  const puestos = new Set<string>();
  return colores.map((c) => {
    let nuevo = recolor(c).toLowerCase();
    if (puestos.has(nuevo)) nuevo = reserva.map((r) => r.toLowerCase()).find((r) => !puestos.has(r)) ?? nuevo;
    puestos.add(nuevo);
    return nuevo;
  });
};

/** Los 9 de los grupos: el blanco y 8 muy claros (para que se lea lo de dentro). */
export const gruposDe = (t: Tema) =>
  enTema(t, COLORES_GRUPO, [
    t.superficie,
    colorDelPapel(t, "tenueGris"),
    ...[0, 1, 2, 3, 4, 5].map((i) => colorDelPapel(t, `tenue${i}`)),
    ...t.claros,
  ]);

/**
 * Los del FONDO del lienzo (Plan 27): el del Estilo primero y, detrás, los pálidos
 * de los grupos (un fondo claro, para que se lea lo dibujado). Sin repetir el que
 * ya esté (con «Pizarra», el blanco).
 */
export const fondosDe = (t: Tema) => [t.fondo, ...gruposDe(t)].filter((c, i, todos) => todos.indexOf(c) === i);

/** Los colores de un lápiz del estuche. El rotulador, los de los bordes (sin el gris). */
export const coloresLapiz = (tipo: PizarraTipoLapiz, t: Tema): string[] => {
  const lapiz = LAPICES.find((l) => l.tipo === tipo) ?? LAPICES[0];
  if (esPizarra(t)) return [...lapiz.colores];
  if (tipo === "rotulador") return bordesDe(t).filter((c) => c !== t.gris);
  return enTema(t, lapiz.colores, tipo === "subrayador" ? [...t.medios, ...t.claros] : [...t.fuertes, t.tinta, t.gris]);
};

/**
 * Un color mezclado con blanco según su opacidad (#rrggbb): lo que deja el
 * subrayador sobre un texto (formasPerfectas/subrayado.ts lo usa de aquí).
 */
export const colorMezclado = (color: string, opacidad: number) => {
  const hex = color.replace("#", "");
  const largo = hex.length === 3 ? hex.split("").map((c) => c + c).join("") : hex.slice(0, 6);
  const alfa = Math.min(1, Math.max(0, opacidad / 100));
  const canal = (i: number) => {
    const valor = parseInt(largo.slice(i, i + 2), 16);
    const mezcla = Math.round(255 - (255 - (Number.isFinite(valor) ? valor : 255)) * alfa);
    return mezcla.toString(16).padStart(2, "0");
  };
  return `#${canal(0)}${canal(2)}${canal(4)}`;
};

/**
 * Los del RESALTADO de un texto: los del subrayador del estuche a su opacidad
 * de fábrica (50 %), que es justo lo que deja el subrayador al pasarlo por
 * encima de un texto (formasPerfectas/subrayado.ts). Una sola paleta de
 * resaltado en toda la Pizarra (antes, la barra tenía otros cuatro).
 */
export const resaltadosDe = (t: Tema) => {
  const subrayador = LAPICES.find((l) => l.tipo === "subrayador")!;
  return coloresLapiz("subrayador", t).map((c) => colorMezclado(c, subrayador.inicial.opacidad));
};

/** El gris claro de las rayas de una tabla nueva (vendor PIZARRA_ESTILO_TABLA), en el tema. */
export const RAYAS_TABLA = "#ced4da";
export const rayasTablaDe = (t: Tema) => (esPizarra(t) ? RAYAS_TABLA : crearRecolor(TEMA_PIZARRA, t)(RAYAS_TABLA));
