import { newElementWith } from "@excalidraw/excalidraw";
import type { ExcalidrawElement, ExcalidrawTextElement } from "@excalidraw/excalidraw/element/types";
import type { Tema } from "./catalogo";
import { canonico } from "@/lib/apuntes";
import { crearRecolor, letraLegible } from "./recolorear";

/**
 * Aplicar un TEMA a los elementos de una página (Plan 13): cada color, al de su
 * papel en el tema nuevo (recolorear.ts). Cambia:
 * - el borde y el relleno de todo (formas, notas, grupos, flechas, textos,
 *   dibujos a mano, iconos); las imágenes, no;
 * - el color y el resaltado de las palabras de un texto con formato;
 * - los colores de los gráficos y de las tablas (cabecera, borde, casillas);
 * - y la letra de dentro de una forma, legible sobre su relleno nuevo.
 * Y el fondo del lienzo, al del tema.
 *
 * Solo se tocan (con su versión nueva) los elementos que cambian.
 */

type Datos = Record<string, unknown>;

const cambiarGrafico = (g: Datos, r: (c: string) => string): Datos => ({
  ...g,
  ...(Array.isArray(g.colores) ? { colores: (g.colores as string[]).map(r) } : {}),
  // y el color de cada línea (varias líneas, 2026-09-29)
  ...(Array.isArray(g.series)
    ? { series: (g.series as Datos[]).map((x) => (typeof x.color === "string" ? { ...x, color: r(x.color) } : x)) }
    : {}),
});

const cambiarTabla = (t: Datos, r: (c: string) => string): Datos => {
  const estilo = (t.estilo ?? {}) as Datos;
  return {
    ...t,
    estilo: {
      ...estilo,
      ...(typeof estilo.colorCabecera === "string" ? { colorCabecera: r(estilo.colorCabecera) } : {}),
      ...(typeof estilo.borde === "string" ? { borde: r(estilo.borde) } : {}),
    },
    celdas: Array.isArray(t.celdas)
      ? (t.celdas as Datos[][]).map((fila) =>
          fila.map((c) => ({
            ...c,
            ...(typeof c.color === "string" ? { color: r(c.color) } : {}),
            ...(typeof c.relleno === "string" ? { relleno: r(c.relleno) } : {}),
            // y el color de sus palabras (formato por palabra, 2026-11-10, punto 5 B)
            ...(Array.isArray(c.rico)
              ? { rico: (c.rico as Datos[]).map((t) => (typeof t.color === "string" ? { ...t, color: r(t.color) } : t)) }
              : {}),
            // y las rayas propias de cada casilla (bordes por casilla, 2026-09-29)
            ...(c.bordes && typeof c.bordes === "object"
              ? {
                  bordes: Object.fromEntries(
                    Object.entries(c.bordes as Record<string, Datos>).map(([lado, raya]) => [
                      lado,
                      typeof raya?.color === "string" ? { ...raya, color: r(raya.color) } : raya,
                    ]),
                  ),
                }
              : {}),
          })),
        )
      : t.celdas,
  };
};

/**
 * Los colores de un elemento, estén donde estén (lo que un tema cambia).
 * `null`: lo que no tiene.
 */
type Colorido = {
  strokeColor: string;
  backgroundColor: string;
  richText: unknown;
  grafico: unknown;
  tabla: unknown;
};

/**
 * Lo que se guarda en cada cosa al aplicarle un tema por primera vez
 * (2026-09-29, auditoría 3, AU-33): sus colores de ANTES y el tema en que
 * estaban, y cómo quedó. Antes solo se sabía ir de un tema a otro, no volver:
 * al volver a «Pizarra», el azul claro de una nota salía azul fuerte y el
 * verde y el turquesa acababan iguales. Ahora, si nadie la ha tocado desde
 * entonces, se parte SIEMPRE de sus colores de antes: volver al tema de antes
 * los deja EXACTOS, y pasar por varios temas no los va emborronando.
 */
type Memoria = { tema: string; origen: Colorido; puesto: string };

const coloridoDe = (e: ExcalidrawElement): Colorido => {
  const datos = e.customData as Datos | undefined;
  return {
    strokeColor: e.strokeColor,
    backgroundColor: e.backgroundColor,
    richText: e.type === "text" ? ((e as ExcalidrawTextElement).richText ?? null) : null,
    grafico: datos?.pizarraGrafico ?? null,
    tabla: datos?.pizarraTabla ?? null,
  };
};

/** Un elemento con esos colores (para recolorearlo desde ellos). */
const conColorido = (e: ExcalidrawElement, c: Colorido): ExcalidrawElement => {
  const datos = { ...((e.customData as Datos | undefined) ?? {}) };
  if (c.grafico) datos.pizarraGrafico = c.grafico;
  if (c.tabla) datos.pizarraTabla = c.tabla;
  return {
    ...e,
    strokeColor: c.strokeColor,
    backgroundColor: c.backgroundColor,
    ...(e.type === "text" ? { richText: c.richText } : {}),
    customData: datos,
  } as ExcalidrawElement;
};

/** Lo que cambia un recoloreado en un elemento (`{}`: nada). */
const recolorear = (e: ExcalidrawElement, r: (c: string) => string): Record<string, unknown> => {
  const cambio: Record<string, unknown> = {};
  cambio.strokeColor = r(e.strokeColor);
  cambio.backgroundColor = r(e.backgroundColor);
  // las palabras de un texto con formato
  const texto = e as ExcalidrawTextElement;
  if (e.type === "text" && texto.richText) {
    cambio.richText = {
      ...texto.richText,
      paragraphs: texto.richText.paragraphs.map((p) => ({
        ...p,
        runs: p.runs.map((run) => ({
          ...run,
          ...(run.color ? { color: r(run.color) } : {}),
          ...(run.highlight ? { highlight: r(run.highlight) } : {}),
        })),
      })),
    };
  }
  // los gráficos y las tablas
  const datos = e.customData as Datos | undefined;
  if (datos?.pizarraGrafico || datos?.pizarraTabla) {
    cambio.customData = {
      ...datos,
      ...(datos.pizarraGrafico ? { pizarraGrafico: cambiarGrafico(datos.pizarraGrafico as Datos, r) } : {}),
      ...(datos.pizarraTabla ? { pizarraTabla: cambiarTabla(datos.pizarraTabla as Datos, r) } : {}),
    };
  }
  return cambio;
};

/** Cómo quedó (para saber luego si alguien la ha tocado). */
const huella = (c: Colorido) => canonico(c);

export const temaAElementos = (
  elementos: readonly ExcalidrawElement[],
  desde: Tema,
  hacia: Tema,
  /** los temas por su id (los de siempre y el propio), para partir del de antes */
  temas: readonly Tema[] = [],
): ExcalidrawElement[] => {
  const r = crearRecolor(desde, hacia);
  const temaDe = (id: string) => [desde, hacia, ...temas].find((t) => t.id === id) ?? null;
  const cambiados = new Map<string, ExcalidrawElement>();
  for (const e of elementos) {
    if (e.isDeleted || e.type === "image") continue;
    const datos = (e.customData as Datos | undefined) ?? {};
    const memoria = datos.pizarraTema as Memoria | undefined;
    const ahora = coloridoDe(e);
    // ¿nadie la ha tocado desde el último tema? Entonces, desde sus colores de antes
    const intacta = memoria && memoria.puesto === huella(ahora) ? memoria : null;
    const temaOrigen = intacta ? temaDe(intacta.tema) : null;
    let base: ExcalidrawElement;
    let cambio: Record<string, unknown>;
    let memoriaNueva: Memoria | null;
    if (intacta && intacta.tema === hacia.id) {
      // de vuelta a su tema: sus colores EXACTOS, y sin memoria
      base = conColorido(e, intacta.origen);
      cambio = {};
      memoriaNueva = null;
    } else if (intacta && temaOrigen) {
      base = conColorido(e, intacta.origen);
      cambio = recolorear(base, crearRecolor(temaOrigen, hacia));
      memoriaNueva = { tema: intacta.tema, origen: intacta.origen, puesto: "" };
    } else {
      base = e;
      cambio = recolorear(e, r);
      memoriaNueva = { tema: desde.id, origen: ahora, puesto: "" };
    }
    const hecho = conColorido(base, {
      strokeColor: (cambio.strokeColor as string | undefined) ?? base.strokeColor,
      backgroundColor: (cambio.backgroundColor as string | undefined) ?? base.backgroundColor,
      richText: "richText" in cambio ? cambio.richText : coloridoDe(base).richText,
      grafico: ((cambio.customData as Datos | undefined)?.pizarraGrafico ?? coloridoDe(base).grafico) as unknown,
      tabla: ((cambio.customData as Datos | undefined)?.pizarraTabla ?? coloridoDe(base).tabla) as unknown,
    });
    const final = coloridoDe(hecho);
    // también a lo que no cambia de color: al volver, un color que no es de
    // ninguna paleta iría «al más parecido» y ya no sería el suyo
    const { pizarraTema: _viejo, ...resto } = (hecho.customData as Datos | undefined) ?? {};
    void _viejo;
    const customData = memoriaNueva ? { ...resto, pizarraTema: { ...memoriaNueva, puesto: huella(final) } } : resto;
    cambiados.set(
      e.id,
      newElementWith(e, {
        strokeColor: final.strokeColor,
        backgroundColor: final.backgroundColor,
        ...(e.type === "text" ? { richText: final.richText } : {}),
        customData,
      } as Parameters<typeof newElementWith>[1]),
    );
  }
  // la letra de dentro de las formas, legible sobre su relleno nuevo
  const porId = new Map(elementos.map((e) => [e.id, cambiados.get(e.id) ?? e] as const));
  for (const e of elementos) {
    const t = e as ExcalidrawTextElement;
    if (e.isDeleted || e.type !== "text" || !t.containerId) continue;
    const forma = porId.get(t.containerId);
    const actual = (cambiados.get(e.id) ?? e) as ExcalidrawTextElement;
    const letra = forma ? letraLegible(forma.backgroundColor, actual.strokeColor, hacia.tinta) : null;
    if (letra && letra !== actual.strokeColor) {
      // la memoria sigue valiendo para lo demás: su «puesto», con esta letra
      const datos = (actual.customData as Datos | undefined) ?? {};
      const memoria = datos.pizarraTema as Memoria | undefined;
      const conLetra = { ...actual, strokeColor: letra } as ExcalidrawElement;
      cambiados.set(
        e.id,
        newElementWith(actual, {
          strokeColor: letra,
          ...(memoria ? { customData: { ...datos, pizarraTema: { ...memoria, puesto: huella(coloridoDe(conLetra)) } } } : {}),
        } as Parameters<typeof newElementWith>[1]),
      );
    }
  }
  return elementos.map((e) => cambiados.get(e.id) ?? e);
};
