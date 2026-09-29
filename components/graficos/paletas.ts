import { PIZARRA_GRAFICO_COLORES } from "@excalidraw/excalidraw";
import { TEMA_PIZARRA, type Tema } from "../temas/catalogo";
import { temaElegido } from "../temas/eleccion";

/** Los 6 fuertes del tema, en el orden de la paleta «Del tema». */
const delTema = (t: Tema) => [...t.fuertes.slice(4), ...t.fuertes.slice(0, 4)];

/**
 * Los colores de cada dato (o de cada línea) de un gráfico, en «Datos»
 * (2026-09-29, auditoría de coherencia; antes, los de los bordes): los que usa
 * un gráfico nuevo (con «Pizarra», los de fábrica; con otro tema, los de «Del
 * tema»), la tinta y el gris. Así lo que tiene un gráfico nuevo sale marcado.
 */
export const graficosDe = (t: Tema) =>
  t.id === TEMA_PIZARRA.id ? [...PIZARRA_GRAFICO_COLORES, t.tinta, t.gris] : [...delTema(t), t.tinta, t.gris];

/** Un color para una serie nueva que no use ya ninguna otra (del tema). */
export const colorLibre = (usadas: readonly string[]) => {
  const t = temaElegido();
  const lista = t.id === TEMA_PIZARRA.id ? PIZARRA_GRAFICO_COLORES : delTema(t);
  return lista.find((c) => !usadas.includes(c)) ?? lista[usadas.length % lista.length];
};

/**
 * Las paletas de colores de un gráfico (Plan 13): la del tema de la pizarra
 * (sus 6 colores fuertes) y unas cuantas hechas. Un gráfico guarda sus colores
 * (`colores`): cambiar de tema los cambia (components/temas/recolorear.ts).
 */
export const paletasGrafico = (): readonly { nombre: string; colores: string[] }[] => {
  const tema = temaElegido();
  return [
    { nombre: "Del tema", colores: delTema(tema) },
    { nombre: "Variados", colores: PIZARRA_GRAFICO_COLORES },
    { nombre: "Azules", colores: ["#0b3d6b", "#1971c2", "#4dabf7", "#a5d8ff", "#1864ab", "#74c0fc"] },
    { nombre: "Verdes", colores: ["#1b5e20", "#2f9e44", "#69db7c", "#b2f2bb", "#087f5b", "#38d9a9"] },
    { nombre: "Cálidos", colores: ["#c92a2a", "#f76707", "#f59f00", "#e64980", "#e8590c", "#fab005"] },
    { nombre: "Grises", colores: ["#1b1b1f", "#495057", "#868e96", "#adb5bd", "#343a40", "#ced4da"] },
  ];
};

/**
 * Las paletas PROPIAS (2026-09-29, idea de Alejandro): «Guardar como paleta»
 * en la ventanita «Colores» de un gráfico guarda sus colores con un nombre, y
 * salen las primeras de la lista. Viven en ESTE navegador
 * (`pizarra-paletas-propias`), como el tema elegido: no viajan a otro
 * ordenador (eso sería la base de datos, cuando haya inicio de sesión).
 */
export type Paleta = { nombre: string; colores: string[] };

const CLAVE = "pizarra-paletas-propias";
const COLOR = /^#[0-9a-f]{6}([0-9a-f]{2})?$/i;
export const MAX_PALETAS_PROPIAS = 20;

const leer = (): Paleta[] => {
  try {
    const d: unknown = JSON.parse(localStorage.getItem(CLAVE) ?? "[]");
    if (!Array.isArray(d)) return [];
    return d
      .filter(
        (p): p is Paleta =>
          !!p &&
          typeof p.nombre === "string" &&
          Array.isArray(p.colores) &&
          p.colores.length > 0 &&
          p.colores.every((c: unknown) => typeof c === "string" && COLOR.test(c)),
      )
      .slice(0, MAX_PALETAS_PROPIAS);
  } catch {
    return [];
  }
};

let propias: Paleta[] | null = null;
const oyentes = new Set<() => void>();

export const paletasPropias = (): Paleta[] => (propias ??= leer());
export const suscribirPaletasPropias = (oyente: () => void) => {
  oyentes.add(oyente);
  return () => {
    oyentes.delete(oyente);
  };
};

const guardar = (lista: Paleta[]) => {
  propias = lista;
  try {
    localStorage.setItem(CLAVE, JSON.stringify(lista));
  } catch {
    // sin almacenamiento (ventana privada): se quedan hasta recargar
  }
  oyentes.forEach((o) => o());
};

/** Guarda una paleta (con el mismo nombre, la cambia) y la pone la primera. */
export const guardarPaletaPropia = (nombre: string, colores: readonly string[]) => {
  const limpio = nombre.trim().slice(0, 40) || "Mi paleta";
  const resto = paletasPropias().filter((p) => p.nombre !== limpio);
  guardar([{ nombre: limpio, colores: [...colores] }, ...resto].slice(0, MAX_PALETAS_PROPIAS));
};

export const quitarPaletaPropia = (nombre: string) =>
  guardar(paletasPropias().filter((p) => p.nombre !== nombre));

/** Un nombre libre para la siguiente: «Mi paleta», «Mi paleta 2»… */
export const nombreLibre = () => {
  const usados = new Set(paletasPropias().map((p) => p.nombre));
  if (!usados.has("Mi paleta")) return "Mi paleta";
  let n = 2;
  while (usados.has(`Mi paleta ${n}`)) n++;
  return `Mi paleta ${n}`;
};
