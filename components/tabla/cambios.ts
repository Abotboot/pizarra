import {
  PIZARRA_LETRA_PIEZAS,
  PIZARRA_TABLA_MAX,
  pizarraLetraDeFamilia,
  pizarraTablaAltosNecesarios,
  pizarraTablaDe,
  pizarraTablaRebasada,
  type PizarraTabla,
} from "@excalidraw/excalidraw";
import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { cambiarPiezas } from "../piezas/insertar";
import { filasApagadas } from "./datos";

/**
 * Los cambios de una TABLA (Plan 13), cada uno en UN paso de deshacer: su
 * contenido, filas y columnas de más o de menos, y crecer para que quepa el
 * texto. Los pesos de las filas y columnas son sus px (así, al añadir una, las
 * demás no cambian de tamaño: la tabla crece).
 */

/** Los px de cada fila y columna ahora (sus pesos, en la caja de la tabla). */
export const medidasPx = (tabla: PizarraTabla, e: Pick<ExcalidrawElement, "width" | "height">) => {
  const px = (pesos: number[], total: number) => {
    const suma = pesos.reduce((a, b) => a + b, 0) || 1;
    return pesos.map((p) => (p / suma) * total);
  };
  return { columnas: px(tabla.columnas, e.width), filas: px(tabla.filas, e.height) };
};

/**
 * La tabla y su alto, con cada fila al menos lo que necesita su texto (nunca
 * encoge: eso lo hace quien la estira). Las filas apagadas del filtro, al día.
 */
export const conAltos = (tabla: PizarraTabla, e: Pick<ExcalidrawElement, "width" | "height">) => {
  const { filas } = medidasPx(tabla, e);
  // con SU letra (2026-09-29: la tabla tiene «Letra», como un texto)
  const necesarias = pizarraTablaAltosNecesarios(
    tabla,
    e.width,
    pizarraLetraDeFamilia(tabla.letra ?? PIZARRA_LETRA_PIEZAS),
  );
  const nuevas = filas.map((h, i) => Math.max(h, necesarias[i] ?? h));
  const crece = nuevas.some((h, i) => h - filas[i] > 0.5);
  const conFiltro: PizarraTabla = tabla.datos ? { ...tabla, datos: { ...tabla.datos, apagadas: filasApagadas(tabla) } } : tabla;
  return crece
    ? { tabla: { ...conFiltro, filas: nuevas }, height: nuevas.reduce((a, b) => a + b, 0) }
    : { tabla: conFiltro, height: e.height };
};

/** Cambiar la tabla de una pieza (y crecer si hace falta), en UN paso de deshacer. */
export const cambiarTabla = (
  api: ExcalidrawImperativeAPI,
  // una tabla o varias (2026-09-29: con varias elegidas, su barra cambia todas)
  id: string | readonly string[],
  cambio: (tabla: PizarraTabla, e: ExcalidrawElement) => { tabla: PizarraTabla; width?: number; height?: number } | null,
  opciones: { provisional?: boolean } = {},
) =>
  cambiarPiezas(api, typeof id === "string" ? [id] : id, (e) => {
    const tabla = pizarraTablaDe(e);
    if (!tabla) return null;
    const hecho = cambio(tabla, e);
    if (!hecho) return null;
    const caja = { width: hecho.width ?? e.width, height: hecho.height ?? e.height };
    // lo que el subrayador resaltó, al día sobre el texto de ahora (Plan 23)
    const ajustada = conAltos(pizarraTablaRebasada(hecho.tabla), caja);
    return {
      width: caja.width,
      height: ajustada.height,
      customData: { ...e.customData, pizarraTabla: ajustada.tabla },
    };
  }, opciones);

/** Una fila más al final (del alto de la última) o una menos. */
export const cambiarFilas = (tabla: PizarraTabla, e: ExcalidrawElement, mas: boolean) => {
  const { filas } = medidasPx(tabla, e);
  const n = tabla.celdas.length;
  if (mas ? n >= PIZARRA_TABLA_MAX : n <= 1) return null;
  if (mas) {
    // como la más baja (no como una que creció con su texto)
    const alto = filas.length ? Math.min(...filas) : tabla.tam * 2.4;
    return {
      tabla: {
        ...tabla,
        filas: [...filas, alto],
        celdas: [...tabla.celdas, tabla.columnas.map(() => ({ texto: "" }))],
      },
      height: e.height + alto,
    };
  }
  return {
    tabla: { ...tabla, filas: filas.slice(0, -1), celdas: tabla.celdas.slice(0, -1) },
    height: e.height - filas[n - 1],
  };
};

/** Una columna más al final (del ancho medio) o una menos. */
export const cambiarColumnas = (tabla: PizarraTabla, e: ExcalidrawElement, mas: boolean) => {
  const { columnas } = medidasPx(tabla, e);
  const n = tabla.columnas.length;
  if (mas ? n >= PIZARRA_TABLA_MAX : n <= 1) return null;
  const tipos = tabla.datos?.tipos;
  if (mas) {
    const ancho = e.width / n;
    return {
      tabla: {
        ...tabla,
        columnas: [...columnas, ancho],
        celdas: tabla.celdas.map((fila, f) => [...fila, { texto: f === 0 && tabla.estilo.cabecera ? `Columna ${n + 1}` : "" }]),
        ...(tabla.datos && tipos ? { datos: { ...tabla.datos, tipos: [...tipos, "texto" as const] } } : {}),
      },
      width: e.width + ancho,
    };
  }
  const filtros = { ...(tabla.datos?.filtros ?? {}) };
  delete filtros[String(n - 1)];
  return {
    tabla: {
      ...tabla,
      columnas: columnas.slice(0, -1),
      celdas: tabla.celdas.map((fila) => fila.slice(0, -1)),
      ...(tabla.datos && tipos
        ? {
            datos: {
              ...tabla.datos,
              tipos: tipos.slice(0, -1),
              filtros,
              ...(tabla.datos.orden?.columna === n - 1 ? { orden: undefined } : {}),
            },
          }
        : {}),
    },
    width: e.width - columnas[n - 1],
  };
};

// ── Filas y columnas EN CUALQUIER SITIO (2026-09-29, como Notion: el asa ⋮⋮ de
// cada fila y columna, y los «+» de los bordes, que se arrastran para añadir o
// quitar varias) ──

type Caja = Pick<ExcalidrawElement, "width" | "height">;
type Hecho = { tabla: PizarraTabla; width?: number; height?: number } | null;

/** ¿`i` es una fila (o columna) que existe, de `n`? */
const fuera = (i: number, n: number) => Number.isInteger(i) && i >= 0 && i < n;

/** Una fila nueva en `en` (vacía, o copia de la fila `copiaDe`), del alto de la más baja. */
export const insertarFila = (tabla: PizarraTabla, e: Caja, en: number, copiaDe?: number): Hecho => {
  if (tabla.celdas.length >= PIZARRA_TABLA_MAX) return null;
  // AU-24 (auditoría 3): una fila que ya no existe (un menú abierto antes de un Ctrl+Z), nada
  if (copiaDe !== undefined && !fuera(copiaDe, tabla.celdas.length)) return null;
  const { filas } = medidasPx(tabla, e);
  const alto = copiaDe !== undefined ? filas[copiaDe] : filas.length ? Math.min(...filas) : tabla.tam * 2.4;
  const nueva =
    copiaDe !== undefined ? tabla.celdas[copiaDe].map((c) => ({ ...c })) : tabla.columnas.map(() => ({ texto: "" }));
  const i = Math.max(0, Math.min(en, tabla.celdas.length));
  return {
    tabla: {
      ...tabla,
      filas: [...filas.slice(0, i), alto, ...filas.slice(i)],
      celdas: [...tabla.celdas.slice(0, i), nueva, ...tabla.celdas.slice(i)],
    },
    height: e.height + alto,
  };
};

/** Quitar la fila `i` (la tabla encoge lo que medía). La última no. */
export const quitarFila = (tabla: PizarraTabla, e: Caja, i: number): Hecho => {
  if (tabla.celdas.length <= 1 || !fuera(i, tabla.celdas.length)) return null;
  const { filas } = medidasPx(tabla, e);
  return {
    tabla: { ...tabla, filas: filas.filter((_, j) => j !== i), celdas: tabla.celdas.filter((_, j) => j !== i) },
    height: e.height - filas[i],
  };
};

/** Los datos de las columnas (tipos, filtros, orden) con una columna nueva en `en`. */
const datosConColumna = (tabla: PizarraTabla, en: number, copiaDe?: number): Partial<PizarraTabla> => {
  const d = tabla.datos;
  if (!d) return {};
  const filtros: Record<string, string> = {};
  for (const [k, v] of Object.entries(d.filtros ?? {})) filtros[String(+k >= en ? +k + 1 : +k)] = v;
  const tipo = copiaDe !== undefined ? d.tipos[copiaDe] : "texto";
  return {
    datos: {
      ...d,
      tipos: [...d.tipos.slice(0, en), tipo, ...d.tipos.slice(en)],
      filtros,
      ...(d.orden ? { orden: { ...d.orden, columna: d.orden.columna >= en ? d.orden.columna + 1 : d.orden.columna } } : {}),
    },
  };
};

/** Una columna nueva en `en` (vacía, o copia de la columna `copiaDe`). */
export const insertarColumna = (tabla: PizarraTabla, e: Caja, en: number, copiaDe?: number): Hecho => {
  const n = tabla.columnas.length;
  if (n >= PIZARRA_TABLA_MAX) return null;
  if (copiaDe !== undefined && !fuera(copiaDe, n)) return null;
  const { columnas } = medidasPx(tabla, e);
  const ancho = copiaDe !== undefined ? columnas[copiaDe] : e.width / n;
  const i = Math.max(0, Math.min(en, n));
  return {
    tabla: {
      ...tabla,
      columnas: [...columnas.slice(0, i), ancho, ...columnas.slice(i)],
      celdas: tabla.celdas.map((fila, f) => [
        ...fila.slice(0, i),
        copiaDe !== undefined
          ? { ...fila[copiaDe] }
          : { texto: f === 0 && tabla.estilo.cabecera ? `Columna ${n + 1}` : "" },
        ...fila.slice(i),
      ]),
      ...datosConColumna(tabla, i, copiaDe),
    },
    width: e.width + ancho,
  };
};

/** Quitar la columna `i` (la tabla encoge lo que medía). La última no. */
export const quitarColumna = (tabla: PizarraTabla, e: Caja, i: number): Hecho => {
  const n = tabla.columnas.length;
  if (n <= 1 || !fuera(i, n)) return null;
  const { columnas } = medidasPx(tabla, e);
  const d = tabla.datos;
  let datos: Partial<PizarraTabla> = {};
  if (d) {
    const filtros: Record<string, string> = {};
    for (const [k, v] of Object.entries(d.filtros ?? {})) if (+k !== i) filtros[String(+k > i ? +k - 1 : +k)] = v;
    const orden =
      !d.orden || d.orden.columna === i
        ? undefined
        : { ...d.orden, columna: d.orden.columna > i ? d.orden.columna - 1 : d.orden.columna };
    datos = { datos: { ...d, tipos: d.tipos.filter((_, j) => j !== i), filtros, orden } };
  }
  return {
    tabla: {
      ...tabla,
      columnas: columnas.filter((_, j) => j !== i),
      celdas: tabla.celdas.map((fila) => fila.filter((_, j) => j !== i)),
      ...datos,
    },
    width: e.width - columnas[i],
  };
};

/**
 * `k` filas (o columnas) de más al final, o `-k` de menos (sin bajar de una):
 * lo que añade o quita arrastrar el «+» de un borde.
 */
export const variasAlFinal = (tabla: PizarraTabla, e: Caja, que: "filas" | "columnas", k: number): Hecho => {
  let t = tabla;
  let caja = { width: e.width, height: e.height };
  let alguna = false;
  for (let i = 0; i < Math.abs(k); i++) {
    const n = que === "filas" ? t.celdas.length : t.columnas.length;
    const hecho =
      que === "filas"
        ? k > 0
          ? insertarFila(t, caja, n)
          : quitarFila(t, caja, n - 1)
        : k > 0
          ? insertarColumna(t, caja, n)
          : quitarColumna(t, caja, n - 1);
    if (!hecho) break;
    alguna = true;
    t = hecho.tabla;
    caja = { width: hecho.width ?? caja.width, height: hecho.height ?? caja.height };
  }
  return alguna ? { tabla: t, ...caja } : null;
};

/**
 * Cambiar las casillas elegidas (`casillas`: "fila-columna"), o todas si no hay
 * ninguna elegida: el relleno, el color de la letra, vaciarlas…
 */
export const enCasillas = (
  tabla: PizarraTabla,
  casillas: ReadonlySet<string> | null,
  cambio: (c: PizarraTabla["celdas"][number][number]) => PizarraTabla["celdas"][number][number],
): PizarraTabla => ({
  ...tabla,
  celdas: tabla.celdas.map((fila, f) => fila.map((c, j) => (!casillas || casillas.has(`${f}-${j}`) ? cambio(c) : c))),
});

// ── Los BORDES por casilla (2026-09-29, opción B de Alejandro: los ocho de
// Google Sheets) ──

export type ModoBorde = "todas" | "fuera" | "dentro" | "arriba" | "abajo" | "izquierda" | "derecha" | "ninguno";
type Lado = "arriba" | "abajo" | "izquierda" | "derecha";
type Raya = { color: string; grosor: number };

const VECINO: Record<Lado, [Lado, number, number]> = {
  arriba: ["abajo", -1, 0],
  abajo: ["arriba", 1, 0],
  izquierda: ["derecha", 0, -1],
  derecha: ["izquierda", 0, 1],
};

/**
 * Poner una raya en los bordes de las casillas elegidas (`null`: todas) según
 * el modo: todas, las de fuera de lo elegido, las de dentro, un lado de fuera
 * o ninguna («Sin borde»). Cada borde se pone en las DOS casillas que lo
 * comparten, para que digan lo mismo. Sin casillas elegidas y «todas», es el
 * borde de la tabla: se cambia el suyo y se quitan los de cada casilla.
 */
export const ponerBordes = (
  tabla: PizarraTabla,
  casillas: ReadonlySet<string> | null,
  modo: ModoBorde,
  raya: Raya,
): PizarraTabla => {
  const n = tabla.celdas.length;
  const m = tabla.columnas.length;
  if (!casillas && modo === "todas") {
    return {
      ...tabla,
      estilo: { ...tabla.estilo, borde: raya.color, grosor: raya.grosor },
      celdas: tabla.celdas.map((fila) =>
        fila.map((c) => {
          const sinBordes = { ...c };
          delete sinBordes.bordes;
          return sinBordes;
        }),
      ),
    };
  }
  const dentro = (f: number, c: number) => f >= 0 && c >= 0 && f < n && c < m;
  const elegida = (f: number, c: number) => dentro(f, c) && (!casillas || casillas.has(`${f}-${c}`));
  const celdas = tabla.celdas.map((fila) => fila.map((c) => ({ ...c, ...(c.bordes ? { bordes: { ...c.bordes } } : {}) })));
  const poner = (f: number, c: number, lado: Lado, r: Raya) => {
    if (!dentro(f, c)) return;
    celdas[f][c].bordes = { ...(celdas[f][c].bordes ?? {}), [lado]: r };
  };
  const r = modo === "ninguno" ? { color: raya.color, grosor: 0 } : raya;
  for (let f = 0; f < n; f++) {
    for (let c = 0; c < m; c++) {
      if (!elegida(f, c)) continue;
      for (const lado of Object.keys(VECINO) as Lado[]) {
        const [opuesto, df, dc] = VECINO[lado];
        const deFuera = !elegida(f + df, c + dc);
        const toca =
          modo === "todas" ||
          modo === "ninguno" ||
          (modo === "fuera" && deFuera) ||
          (modo === "dentro" && !deFuera) ||
          (modo === lado && deFuera);
        if (!toca) continue;
        poner(f, c, lado, r);
        poner(f + df, c + dc, opuesto, r);
      }
    }
  }
  return { ...tabla, celdas };
};
