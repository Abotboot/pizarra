import { mezclar, TEMA_PIZARRA, TEMAS, temaPropio, esTema, type Seis, type Tema } from "../../components/temas/catalogo";
import { ESTILO_NICO, ESTILO_PIZARRA, type Estilo } from "../plantillas/estilos";

/**
 * Plan 20: UN SOLO «Estilo» (sustituye a «Tema de colores»; decisión de
 * Alejandro, 2026-09-30). Un estilo es un TEMA (los colores por papel, el de
 * siempre: components/temas/catalogo.ts) y, si quiere, sus LETRAS (la de los
 * títulos y la del texto). Sin letras no toca las letras: los 8 temas de antes
 * son 8 estilos que se portan igual que antes. «Nico» trae las suyas.
 *
 * Sirve para cualquier pizarra (cambia de golpe una ya hecha y lo nuevo sale
 * con él) y para las plantillas (`estiloDePlantilla`: los tokens del motor).
 * PURO: `npm run probar:estilos`.
 */

/** Desde qué tamaño un texto lleva la letra de los TÍTULOS del estilo (la del texto, por debajo). */
export const TITULO_DESDE = 36;

export type Letras = { titulo: string; cuerpo: string };

export type EstiloPizarra = {
  id: string;
  nombre: string;
  /** hecho por el cliente (se guarda en `wb_estilos`); los de fábrica, intocables */
  propio?: boolean;
  tema: Tema;
  letras?: Letras | null;
  /** el tono de «lo importante» (0-5: amarillo… lila); si no, azul */
  acento?: number;
};

/** Nico: su guía de estilo (base.md del kit MIRO NICO) repartida por papeles. */
export const TEMA_NICO: Tema = {
  id: "nico",
  nombre: "Nico",
  fondo: "#f4f4f4",
  superficie: "#ffffff",
  tinta: "#0c0c0c",
  gris: "#9a9a9a",
  grisClaro: "#bdbdbd",
  claros: ["#ffe95c", "#f8d9c8", "#f5bec0", "#a8dcc0", "#9bc7e4", "#ddd3f5"],
  medios: ["#f7d23e", "#e59a78", "#f05a5a", "#6cc49a", "#5ba7d9", "#a78be0"],
  fuertes: ["#d9a400", "#d97757", "#e03a2f", "#2f9e44", "#1971c2", "#7048e8"],
};

export const ESTILO_FABRICA_NICO: EstiloPizarra = {
  id: "nico",
  nombre: "Nico",
  tema: TEMA_NICO,
  letras: { titulo: "Archivo Black", cuerpo: "Archivo" },
  acento: 2,
};

/** Los de fábrica: Pizarra, Nico y los otros 7 temas (solo colores). */
export const ESTILOS_FABRICA: readonly EstiloPizarra[] = [
  { id: TEMA_PIZARRA.id, nombre: TEMA_PIZARRA.nombre, tema: TEMA_PIZARRA },
  ESTILO_FABRICA_NICO,
  ...TEMAS.filter((t) => t.id !== TEMA_PIZARRA.id).map((t) => ({ id: t.id, nombre: t.nombre, tema: t })),
];

export const ESTILO_FABRICA_PIZARRA = ESTILOS_FABRICA[0];

const sinTildes = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

/** Un estilo de fábrica por su id o su nombre («Océano», «oceano», «nico»). */
export const estiloDeFabrica = (clave: string): EstiloPizarra | null =>
  ESTILOS_FABRICA.find((e) => e.id === clave || sinTildes(e.nombre) === sinTildes(clave)) ?? null;

/** Un tema de antes (lo que se guardaba en el navegador) como estilo. */
export const estiloDeTema = (t: Tema): EstiloPizarra =>
  estiloDeFabrica(t.id) && JSON.stringify(estiloDeFabrica(t.id)!.tema) === JSON.stringify(t)
    ? estiloDeFabrica(t.id)!
    : { id: t.id, nombre: t.nombre, tema: t };

const RE_HEX = /^#[0-9a-f]{6}$/i;

/** ¿Es un estilo de verdad (lo que llega del navegador o de la base de datos puede venir roto)? */
export const esEstiloPizarra = (v: unknown, letrasValidas?: ReadonlySet<string>): v is EstiloPizarra => {
  if (!v || typeof v !== "object") return false;
  const e = v as Record<string, unknown>;
  if (typeof e.id !== "string" || !e.id || typeof e.nombre !== "string" || !e.nombre.trim() || e.nombre.length > 120) return false;
  if (!esTema(e.tema)) return false;
  if (e.acento !== undefined && !(Number.isInteger(e.acento) && (e.acento as number) >= 0 && (e.acento as number) <= 5)) return false;
  if (e.letras !== undefined && e.letras !== null) {
    const l = e.letras as Record<string, unknown>;
    if (typeof l.titulo !== "string" || typeof l.cuerpo !== "string") return false;
    if (letrasValidas && (!letrasValidas.has(l.titulo) || !letrasValidas.has(l.cuerpo))) return false;
  }
  return true;
};

// ── Hacia el motor de las plantillas ─────────────────────────────────────────

const ACENTO_POR_DEFECTO = 4; // azul, como el estilo «pizarra» de las plantillas

/**
 * Los tokens del motor de las plantillas (lib/plantillas/estilos.ts) para un
 * estilo: Nico y Pizarra, los suyos tal cual; los demás, los de la Pizarra con
 * los colores del tema (por papel) y sus letras si las trae.
 */
export function estiloDePlantilla(e: EstiloPizarra): Estilo {
  if (e.id === "nico" && !e.propio) return ESTILO_NICO;
  if (e.id === TEMA_PIZARRA.id && !e.propio && !e.letras) return ESTILO_PIZARRA;
  const t = e.tema;
  const a = e.acento ?? ACENTO_POR_DEFECTO;
  const conLetras = e.letras
    ? {
        letras: { titulo: e.letras.titulo, cuerpo: e.letras.cuerpo, codigo: ESTILO_PIZARRA.letras.codigo },
        // «Archivo Black» (y las de un solo peso gordo) no llevan negrita
        tituloConNegrita: !/black|one$|fatface|bangers|graduate/i.test(e.letras.titulo),
      }
    : {};
  return {
    ...ESTILO_PIZARRA,
    ...conLetras,
    id: e.id,
    nombre: e.nombre,
    fondo: t.fondo,
    tinta: t.tinta,
    gris: t.gris,
    raya: t.grisClaro,
    caja: { ...ESTILO_PIZARRA.caja, relleno: t.superficie, borde: t.grisClaro },
    destacada: { relleno: mezclar(t.claros[a], t.superficie, 0.45), borde: t.fuertes[a] },
    etiqueta: { relleno: t.claros[0], texto: t.tinta },
    remate: { relleno: t.claros[a], texto: t.tinta },
    cifra: { relleno: t.tinta, texto: t.superficie, etiqueta: mezclar(t.tinta, t.superficie, 0.55) },
    acento: t.fuertes[a],
    marco: t.medios[a],
    apagada: { relleno: mezclar(t.grisClaro, t.superficie, 0.4), borde: t.grisClaro, texto: t.gris },
    conector: { contexto: t.gris, principal: t.tinta },
    colores: [...t.claros],
    grafico: [t.grisClaro, t.tinta, t.fuertes[a]],
  };
}

// ── Hechos por el cliente ────────────────────────────────────────────────────

/** Lo que da el editor de un estilo («Crear el tuyo»). */
export type CamposEstilo = {
  nombre: string;
  fondo: string;
  tinta: string;
  fuertes: readonly string[];
  acento: number;
  letras: Letras | null;
};

/** Un estilo propio con lo del editor (los claros, medios y grises salen solos: `temaPropio`). */
export function estiloPropio(c: CamposEstilo, id = "propio"): EstiloPizarra | null {
  const tema = temaPropio(c.fondo.toLowerCase(), c.tinta.toLowerCase(), c.fuertes.map((x) => x.toLowerCase()));
  const nombre = c.nombre.trim().slice(0, 120);
  if (!tema || !nombre || !(Number.isInteger(c.acento) && c.acento >= 0 && c.acento <= 5)) return null;
  return { id, nombre, propio: true, tema: { ...tema, id, nombre }, letras: c.letras, acento: c.acento };
}

/** Los campos del editor a partir de un estilo (para duplicar o cambiarlo). */
export const camposDe = (e: EstiloPizarra, nombre = e.nombre): CamposEstilo => ({
  nombre,
  fondo: e.tema.fondo,
  tinta: e.tema.tinta,
  fuertes: [...e.tema.fuertes],
  acento: e.acento ?? ACENTO_POR_DEFECTO,
  letras: e.letras ?? null,
});

// ── «Guardar el estilo de esta pizarra» ──────────────────────────────────────

type ElementoMirado = {
  type: string;
  isDeleted?: boolean;
  fontFamily?: number;
  fontSize?: number;
};

/**
 * El estilo de una pizarra: sus colores, los de su estilo (o tema) de ahora;
 * su fondo, el del lienzo; y sus letras, la más usada en los textos grandes (≥
 * 36: títulos) y en los demás (si todos usan la misma de antes, sin letras).
 */
export function estiloDesdePizarra(
  elementos: readonly ElementoMirado[],
  fondo: string,
  actual: EstiloPizarra,
  nombreDeLetra: (familia: number) => string | null,
): CamposEstilo {
  const cuenta = (lista: readonly ElementoMirado[]) => {
    const n = new Map<number, number>();
    for (const e of lista) if (typeof e.fontFamily === "number") n.set(e.fontFamily, (n.get(e.fontFamily) ?? 0) + 1);
    return [...n.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
  };
  const textos = elementos.filter((e) => e.type === "text" && !e.isDeleted);
  const grandes = cuenta(textos.filter((e) => (e.fontSize ?? 0) >= 36));
  const normales = cuenta(textos.filter((e) => (e.fontSize ?? 0) < 36));
  const cuerpo = normales !== undefined ? nombreDeLetra(normales) : null;
  const titulo = grandes !== undefined ? nombreDeLetra(grandes) : cuerpo;
  const base = camposDe(actual, `Estilo de ${actual.nombre}`.slice(0, 120));
  return {
    ...base,
    fondo: RE_HEX.test(fondo) ? fondo.toLowerCase() : base.fondo,
    letras: cuerpo && titulo ? { titulo, cuerpo } : (actual.letras ?? null),
  };
}

export type { Seis, Tema };
