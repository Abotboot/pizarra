// PIZARRA (Plan 8): el «Grupo» de la Pizarra es el MARCO (frame) de Excalidraw
// con color de fondo, nombre «Grupo», un contador de lo que tiene dentro y que
// se puede PLEGAR (se queda en una carpeta, Plan 9, y lo de dentro no se ve, no
// se toca y no sale al exportar, sin cambiar sus datos). Lo del plegado se guarda en el
// propio marco: `customData.pizarraGrupo.plegado = { ancho, alto }` (su tamaño
// de antes, para volver a él). Sin imports de código (salvo pizarraTramos.ts,
// puro y sin imports, para el resaltado del nombre), como pizarraBloqueo.ts,
// para que lo puedan mirar el pintado, la colisión y App sin crear ciclos.
import {
  pizarraAjustarTramos,
  pizarraAplicarTramo,
  pizarraLetrasDe,
  pizarraQuitarTramo,
  pizarraSinEspaciosEnLasPuntas,
  pizarraTramoDeRaya,
  pizarraTramosEnTexto,
  pizarraTramosValidos,
  type PizarraCelda,
  type PizarraTramo,
} from "./pizarraTramos";
// PIZARRA (grupos dentro de grupos): el árbol de los grupos (puro, sin imports)
import {
  pizarraCuentasDeGrupos,
  pizarraProfundidadGrupo,
  type PizarraCuentaGrupo,
} from "./pizarraGruposArbol";
import type {
  ElementsMap,
  ExcalidrawElement,
  NonDeletedExcalidrawElement,
  RichText,
} from "./types";

/** El nombre de un grupo sin nombre puesto. */
export const PIZARRA_GRUPO_NOMBRE = "Grupo";
/** El margen alrededor de lo elegido al agrupar. */
export const PIZARRA_GRUPO_MARGEN = 24;
/** El margen con el que crece un grupo para que quepa algo que sobresale. */
export const PIZARRA_GRUPO_MARGEN_CRECER = 16;

type Plegado = { ancho: number; alto: number };

const esMarco = (element: ExcalidrawElement | null | undefined) =>
  !!element && (element.type === "frame" || element.type === "magicframe");

/** El tamaño de antes de plegarlo, o `null` si no está plegado. */
export const pizarraPlegado = (
  element: ExcalidrawElement | null | undefined,
): Plegado | null => {
  if (!esMarco(element)) {
    return null;
  }
  const datos = element!.customData?.pizarraGrupo as
    | { plegado?: Plegado }
    | undefined;
  const plegado = datos?.plegado;
  return plegado &&
    typeof plegado.ancho === "number" &&
    typeof plegado.alto === "number"
    ? plegado
    : null;
};

/** ¿Es un grupo plegado? */
export const esGrupoPlegado = (element: ExcalidrawElement | null | undefined) =>
  !!pizarraPlegado(element);

/**
 * ¿Hay que esconder este elemento porque su grupo está plegado? También el
 * texto de dentro de algo escondido y las flechas enganchadas a algo escondido
 * (apuntarían a un hueco).
 */
export const pizarraEscondido = (
  element: ExcalidrawElement,
  elementsMap: ElementsMap,
  profundidad = 0,
): boolean => {
  if (profundidad > 3) {
    return false;
  }
  // PIZARRA (grupos dentro de grupos): escondido si CUALQUIER grupo de fuera
  // está plegado (plegar el de fuera esconde también lo de los de dentro)
  let grupoId = element.frameId;
  const vistos = new Set<string>([element.id]);
  while (grupoId && !vistos.has(grupoId)) {
    vistos.add(grupoId);
    const grupo = elementsMap.get(grupoId);
    if (!grupo || !esMarco(grupo)) {
      break;
    }
    if (esGrupoPlegado(grupo)) {
      return true;
    }
    grupoId = grupo.frameId;
  }
  if (element.type === "text" && element.containerId) {
    const contenedor = elementsMap.get(element.containerId);
    if (
      contenedor &&
      pizarraEscondido(contenedor, elementsMap, profundidad + 1)
    ) {
      return true;
    }
  }
  if (element.type === "arrow") {
    for (const enganche of [element.startBinding, element.endBinding]) {
      const otro = enganche ? elementsMap.get(enganche.elementId) : null;
      if (
        otro &&
        otro.type !== "arrow" &&
        pizarraEscondido(otro, elementsMap, profundidad + 1)
      ) {
        return true;
      }
    }
  }
  return false;
};

/**
 * Lo que se ve de una lista: sin lo escondido por un grupo plegado. Devuelve
 * la MISMA lista si no hay ningún grupo plegado (lo normal), sin copiarla.
 */
export const pizarraSinEscondidos = <T extends ExcalidrawElement>(
  elements: readonly T[],
  elementsMap: ElementsMap,
): readonly T[] => {
  let hayPlegados = false;
  for (const element of elements) {
    if (esGrupoPlegado(element)) {
      hayPlegados = true;
      break;
    }
  }
  if (!hayPlegados) {
    for (const element of elementsMap.values()) {
      if (!element.isDeleted && esGrupoPlegado(element)) {
        hayPlegados = true;
        break;
      }
    }
  }
  return hayPlegados
    ? elements.filter((element) => !pizarraEscondido(element, elementsMap))
    : elements;
};

/**
 * Lo que tiene cada grupo dentro (sin contar los textos de dentro de una
 * forma, que van con ella), para el «· 3 cosas» de su nombre. Desde los grupos
 * dentro de grupos, también cuántos grupos tiene y todo lo que esconde
 * plegado (pizarraGruposArbol.ts).
 */
export const pizarraCosasPorGrupo = (
  elements: readonly ExcalidrawElement[],
): Map<string, PizarraCuentaGrupo> => pizarraCuentasDeGrupos(elements);

export {
  pizarraTextoCuentaGrupo,
  type PizarraCuentaGrupo,
} from "./pizarraGruposArbol";

/**
 * PIZARRA (grupos dentro de grupos): los grupos de una lista, de FUERA a
 * DENTRO, para pintar sus fondos (el de fuera primero: si no, taparía al de
 * dentro, que en las capas va antes que él). Los del mismo nivel, en su orden.
 */
export const pizarraGruposDeFueraADentro = <T extends ExcalidrawElement>(
  elements: readonly T[],
  elementsMap: ElementsMap,
): T[] => {
  const grupos = elements.filter((element) => esMarco(element));
  if (!grupos.some((grupo) => grupo.frameId)) {
    return grupos;
  }
  return grupos
    .map((grupo, i) => ({
      grupo,
      i,
      nivel: pizarraProfundidadGrupo(grupo.id, elementsMap),
    }))
    .sort((a, b) => a.nivel - b.nivel || a.i - b.i)
    .map((x) => x.grupo);
};

/** «1 cosa», «3 cosas». */
export const pizarraTextoCosas = (n: number) =>
  `${n} ${n === 1 ? "cosa" : "cosas"}`;

// ── PIZARRA (Plan 9, 2026-09-28): el grupo plegado es una CARPETA grande (la
// maqueta D que eligió Alejandro): el icono del botón «Grupo» (con su «+»), del
// color del grupo, con el nombre y «N cosas» dentro. Se estira desde las
// esquinas, siempre 3 : 2; recuerda su tamaño en `customData.pizarraGrupo.carpeta`.

/** El tamaño de una carpeta recién plegada. */
export const PIZARRA_CARPETA_ANCHO = 240;
export const PIZARRA_CARPETA_ALTO = 160;
/**
 * Por debajo de esta letra EN PANTALLA (px), el nombre de dentro no se lee: al
 * CAMBIARLO, la casilla va encima de la carpeta (y no dentro). Sin cambiarlo, no
 * hay etiqueta encima desde el 2026-09-30: el nombre se encoge con el zoom, como
 * todo el tablero.
 */
export const PIZARRA_CARPETA_LETRA_MINIMA = 11;
/** Lo más pequeña que se puede dejar al estirarla. */
export const PIZARRA_CARPETA_MIN_ANCHO = 90;
export const PIZARRA_CARPETA_MIN_ALTO = 60;

/** La maqueta D está en una caja de 180 × 120. */
const CAJA_ANCHO = 180;
const CAJA_ALTO = 120;
const CONTORNO =
  "M4 22a10 10 0 0 1 10-10h40c4 0 7 1.5 9.5 4l8 8c2.5 2.5 5.5 4 9.5 4h85a10 10 0 0 1 10 10v70a10 10 0 0 1-10 10H14a10 10 0 0 1-10-10z";
const MAS = "M162 50v14M155 57h14";

/** El tamaño que se le dejó a la carpeta la última vez, o `null`. */
export const pizarraCarpeta = (
  element: ExcalidrawElement | null | undefined,
): Plegado | null => {
  if (!esMarco(element)) {
    return null;
  }
  const carpeta = (
    element!.customData?.pizarraGrupo as { carpeta?: Plegado } | undefined
  )?.carpeta;
  return carpeta &&
    typeof carpeta.ancho === "number" &&
    typeof carpeta.alto === "number"
    ? carpeta
    : null;
};

/** Los trazos de la carpeta para una caja de w × h (contorno y «+» por separado). */
export const pizarraTrazosCarpeta = (w: number, h: number) => {
  const escala = new DOMMatrix().scale(w / CAJA_ANCHO, h / CAJA_ALTO);
  const contorno = new Path2D();
  contorno.addPath(new Path2D(CONTORNO), escala);
  const mas = new Path2D();
  mas.addPath(new Path2D(MAS), escala);
  return { contorno, mas };
};

/** Lo mismo para el SVG: los `d` de la maqueta y cómo escalarlos. */
export const pizarraCarpetaSvg = (w: number, h: number) => ({
  contorno: CONTORNO,
  mas: MAS,
  escala: `scale(${w / CAJA_ANCHO} ${h / CAJA_ALTO})`,
});

/**
 * Dónde van el nombre y las cosas dentro de la carpeta (proporciones de la
 * maqueta: letra de 16 y 12 en 120 de alto, a 22 del borde izquierdo, líneas
 * base a 66 y 88) y cuánto pueden ocupar a lo ancho (hasta antes del «+»).
 */
export const pizarraTextosCarpeta = (w: number, h: number) => ({
  x: (22 / CAJA_ANCHO) * w,
  nombre: { base: (66 / CAJA_ALTO) * h, letra: (16 / CAJA_ALTO) * h },
  cosas: { base: (88 / CAJA_ALTO) * h, letra: (12 / CAJA_ALTO) * h },
  ancho: (128 / CAJA_ANCHO) * w,
});

/** La letra de la Pizarra por fuera de Excalidraw (la de su interfaz). */
export const PIZARRA_LETRA_CARPETA =
  "Assistant, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif";
export const PIZARRA_COLOR_NOMBRE_CARPETA = "#1b1b1f";
export const PIZARRA_COLOR_COSAS_CARPETA = "#6b6b73";

let medidor: CanvasRenderingContext2D | null = null;
/** El texto, cortado con «…» si no cabe en `max` con esa letra (CSS `font`). */
export const pizarraRecortar = (texto: string, font: string, max: number) => {
  if (!medidor) {
    medidor = document.createElement("canvas").getContext("2d");
  }
  if (!medidor) {
    return texto;
  }
  medidor.font = font;
  if (medidor.measureText(texto).width <= max) {
    return texto;
  }
  let corte = texto.length;
  while (corte > 0 && medidor.measureText(`${texto.slice(0, corte)}…`).width > max) {
    corte--;
  }
  return corte > 0 ? `${texto.slice(0, corte).trimEnd()}…` : "…";
};

const cosasCache = new WeakMap<ElementsMap, Map<string, PizarraCuentaGrupo>>();
/** Lo que tiene el grupo dentro (con caché por mapa de elementos). */
export const pizarraCosasDe = (
  frameId: string,
  elementsMap: ElementsMap,
): PizarraCuentaGrupo | undefined => {
  let cuenta = cosasCache.get(elementsMap);
  if (!cuenta) {
    cuenta = pizarraCosasPorGrupo(
      [...elementsMap.values()] as NonDeletedExcalidrawElement[],
    );
    cosasCache.set(elementsMap, cuenta);
  }
  return cuenta.get(frameId);
};

/** ¿Tiene algo dentro (grupos o cosas, a cualquier profundidad)? */
export const pizarraCuentaConAlgo = (cuenta: PizarraCuentaGrupo | undefined) =>
  !!cuenta && (cuenta.grupos > 0 || cuenta.cosasEnTotal > 0);

// ── El resaltado del nombre de un grupo (Plan 23) ─────────────────────────────
//
// El subrayador también resalta el nombre de un grupo (y el de su carpeta). Se
// guarda en `customData.pizarraGrupo.resaltado = { texto, tramos }`: los tramos
// van sobre el nombre que había al resaltar y, al dibujar, se recolocan sobre el
// de ahora (si se renombra, el resaltado sigue donde tocaba).

/** Cuánto de alto es la franja que se resalta detrás de la letra de la carpeta, y dónde empieza (en alturas de letra sobre su renglón). */
const BANDA_CARPETA = { arriba: 0.95, alto: 1.25 };

const resaltadoGuardado = (element: ExcalidrawElement | null | undefined) => {
  const r = (element?.customData?.pizarraGrupo as { resaltado?: { texto?: unknown; tramos?: unknown } } | undefined)
    ?.resaltado;
  return r && typeof r.texto === "string" ? { texto: r.texto.slice(0, 200), tramos: r.tramos } : null;
};

/** Lo resaltado del nombre de un grupo, recolocado sobre el nombre que tiene AHORA (`titulo`). */
export const pizarraResaltadoDeGrupo = (
  element: ExcalidrawElement | null | undefined,
  titulo: string,
): PizarraTramo[] => {
  if (!esMarco(element)) {
    return [];
  }
  const r = resaltadoGuardado(element);
  if (!r) {
    return [];
  }
  const tramos = pizarraTramosValidos(r.tramos, r.texto.length);
  return pizarraTramosEnTexto(pizarraAjustarTramos(tramos, r.texto, titulo), titulo.length);
};

/** ¿Tiene resaltado el nombre de este grupo? */
export const pizarraGrupoConResaltado = (element: ExcalidrawElement | null | undefined) =>
  !!resaltadoGuardado(element) && pizarraTramosValidos(resaltadoGuardado(element)!.tramos, 200).length > 0;

/** El `customData` del grupo con su resaltado puesto a `tramos` sobre `titulo` (sin tramos, quitado). */
const datosConTramos = (element: ExcalidrawElement, titulo: string, tramos: PizarraTramo[]) => {
  const { pizarraGrupo, ...otros } = (element.customData ?? {}) as Record<string, any>;
  const { resaltado: _viejo, ...datos } = (pizarraGrupo ?? {}) as Record<string, any>;
  const nuevo = tramos.length ? { ...datos, resaltado: { texto: titulo, tramos } } : datos;
  return {
    ...otros,
    ...(Object.keys(nuevo).length ? { pizarraGrupo: nuevo } : {}),
  };
};

/** El `customData` del grupo con un resaltado más en su nombre (sin espacios en las puntas). */
export const pizarraDatosGrupoConResaltado = (
  element: ExcalidrawElement,
  titulo: string,
  desde: number,
  hasta: number,
  color: string,
) => {
  const limpio = pizarraSinEspaciosEnLasPuntas(titulo, desde, hasta);
  const previos = pizarraResaltadoDeGrupo(element, titulo);
  return datosConTramos(
    element,
    titulo,
    limpio ? pizarraAplicarTramo(previos, limpio.desde, limpio.hasta, color) : previos,
  );
};

/** El `customData` del grupo sin el resaltado de ese tramo de su nombre (sin tramo, de todo). */
export const pizarraDatosGrupoSinResaltado = (
  element: ExcalidrawElement,
  titulo: string,
  desde = 0,
  hasta = Infinity,
) => datosConTramos(element, titulo, pizarraQuitarTramo(pizarraResaltadoDeGrupo(element, titulo), desde, hasta));

/** El nombre partido en trozos con y sin resaltado (para pintarlo en el DOM). */
export const pizarraTrozosDeNombre = (
  titulo: string,
  tramos: readonly PizarraTramo[],
): { texto: string; color: string | null }[] => {
  const trozos: { texto: string; color: string | null }[] = [];
  let pos = 0;
  for (const t of tramos) {
    if (t.desde > pos) {
      trozos.push({ texto: titulo.slice(pos, t.desde), color: null });
    }
    trozos.push({ texto: titulo.slice(t.desde, t.hasta), color: t.color });
    pos = t.hasta;
  }
  if (pos < titulo.length) {
    trozos.push({ texto: titulo.slice(pos), color: null });
  }
  return trozos;
};

/** El nombre como texto con formato, con lo resaltado (para la etiqueta que se dibuja al exportar). */
export const pizarraRichTextDeNombre = (
  texto: string,
  tramos: readonly PizarraTramo[],
): RichText => ({
  paragraphs: [
    {
      runs: pizarraTrozosDeNombre(texto, tramos).map((t) =>
        t.color ? { text: t.texto, highlight: t.color } : { text: t.texto },
      ),
    },
  ],
});

/** Lo que se enseña de un nombre cortado con «…»: sin el «…». */
export const pizarraVisibleDeNombre = (titulo: string, mostrado: string) =>
  mostrado !== titulo && mostrado.endsWith("…") ? mostrado.slice(0, -1) : mostrado;

/**
 * Los rectángulos del resaltado del nombre DENTRO de una carpeta (lienzo y
 * SVG): `x`, `y` y `ancho`/`alto` en las coordenadas de la carpeta. `medir`
 * mide un texto con la letra del nombre de la carpeta.
 */
export const pizarraRectasResaltadoCarpeta = (
  ancho: number,
  alto: number,
  titulo: string,
  mostrado: string,
  tramos: readonly PizarraTramo[],
  medir: (texto: string) => number,
) => {
  const t = pizarraTextosCarpeta(ancho, alto);
  const visible = pizarraVisibleDeNombre(titulo, mostrado);
  const rectas: { x: number; y: number; ancho: number; alto: number; color: string }[] = [];
  for (const tr of tramos) {
    const a = Math.min(tr.desde, visible.length);
    const b = Math.min(tr.hasta, visible.length);
    if (b <= a) {
      continue;
    }
    const xa = t.x + medir(visible.slice(0, a));
    rectas.push({
      x: xa,
      y: t.nombre.base - t.nombre.letra * BANDA_CARPETA.arriba,
      ancho: t.x + medir(visible.slice(0, b)) - xa,
      alto: t.nombre.letra * BANDA_CARPETA.alto,
      color: tr.color,
    });
  }
  return rectas;
};

/**
 * Qué letras del nombre de una CARPETA (un grupo plegado) cubre una raya del
 * subrayador. `puntos`: la raya en las coordenadas de la escena. `medir`: como
 * en `pizarraRectasResaltadoCarpeta`. Devuelve el tramo sobre `titulo`.
 */
export const pizarraTramoDeRayaCarpeta = (
  element: Pick<ExcalidrawElement, "x" | "y" | "width" | "height">,
  titulo: string,
  mostrado: string,
  puntos: readonly (readonly [number, number])[],
  medir: (texto: string) => number,
): { desde: number; hasta: number } | null => {
  const t = pizarraTextosCarpeta(element.width, element.height);
  const visible = pizarraVisibleDeNombre(titulo, mostrado);
  if (!visible) {
    return null;
  }
  const celdas: PizarraCelda[] = pizarraLetrasDe(visible).map(([a, b]) => ({
    desde: a,
    hasta: b,
    x0: t.x + medir(visible.slice(0, a)),
    x1: t.x + medir(visible.slice(0, b)),
  }));
  return pizarraTramoDeRaya(
    [
      {
        top: t.nombre.base - t.nombre.letra * BANDA_CARPETA.arriba,
        alto: t.nombre.letra * BANDA_CARPETA.alto,
        x: t.x,
        ancho: medir(visible),
        celdas,
      },
    ],
    puntos.map(([x, y]) => [x - element.x, y - element.y] as const),
  );
};

/**
 * Qué letras del nombre de un grupo DESPLEGADO (que pinta el DOM, en un
 * `<span>`) cubre una raya. `puntosCliente`: la raya en píxeles de la ventana.
 * Mide las letras como las dejó el navegador (un `Range` por letra), con lo
 * que cabe a la vista (el nombre largo se corta con «…»).
 */
export const pizarraTramoDeNombreEnDom = (
  nombre: HTMLElement,
  puntosCliente: readonly (readonly [number, number])[],
): { desde: number; hasta: number } | null => {
  const caja = nombre.getBoundingClientRect();
  if (!caja.width || !caja.height) {
    return null;
  }
  const rango = document.createRange();
  const recorrido = document.createTreeWalker(nombre, NodeFilter.SHOW_TEXT);
  const celdas: PizarraCelda[] = [];
  let desplazamiento = 0;
  for (let nodo = recorrido.nextNode(); nodo; nodo = recorrido.nextNode()) {
    const texto = nodo.textContent ?? "";
    for (const [a, b] of pizarraLetrasDe(texto)) {
      rango.setStart(nodo, a);
      rango.setEnd(nodo, b);
      const r = rango.getBoundingClientRect();
      if (r.right <= caja.right + 0.5) {
        celdas.push({ desde: desplazamiento + a, hasta: desplazamiento + b, x0: r.left, x1: r.right });
      }
    }
    desplazamiento += texto.length;
  }
  if (!celdas.length) {
    return null;
  }
  return pizarraTramoDeRaya(
    [
      {
        top: caja.top,
        alto: caja.height,
        x: caja.left,
        ancho: celdas[celdas.length - 1].x1 - caja.left,
        celdas,
      },
    ],
    puntosCliente,
  );
};
