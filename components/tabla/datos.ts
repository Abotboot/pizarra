/**
 * El «MODO DATOS» de la tabla (Plan 13, lo de Miro): cada columna con su tipo
 * (texto, número, estado, fecha), ORDENAR (reordena las filas de verdad, en un
 * paso de deshacer) y FILTRAR (apaga las filas que no cuadran: la tabla no
 * cambia de tamaño). La cabecera (la fila 0, si la tabla la tiene) no se mueve.
 *
 * Se entiende lo que escribe una persona en español: números con coma
 * decimal y punto de miles (1.234,5), fechas como 28/09/2026 o 2026-09-28, y
 * los estados de siempre en su orden (pendiente → en curso → revisión → hecho).
 *
 * PURO (solo tipos de fuera): `npm run probar:tabla-datos`.
 */

import type { PizarraTabla, PizarraTipoColumna } from "@excalidraw/excalidraw";

const sinTildes = (t: string) =>
  t
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .trim();

/** Un número escrito en español (o `null`): «1.234,5», «12 %», «−3», «1234.5». */
export const leerNumero = (texto: string): number | null => {
  let t = texto.trim().replace(/[€$%\s]/g, "").replace(/−/g, "-");
  if (!t) return null;
  if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(t)) t = t.replace(/\./g, "");
  t = t.replace(",", ".");
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
};

/** Una fecha (su tiempo en ms) o `null`: 28/09/2026, 28-9-26, 2026-09-28. */
export const leerFecha = (texto: string): number | null => {
  const t = texto.trim();
  let m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(t);
  if (m) return Date.UTC(+m[1], +m[2] - 1, +m[3]);
  m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2}|\d{4})$/.exec(t);
  if (m) {
    const ano = m[3].length === 2 ? 2000 + +m[3] : +m[3];
    return Date.UTC(ano, +m[2] - 1, +m[1]);
  }
  return null;
};

/** El orden de los estados de siempre (los demás, después y por su nombre). */
const ORDEN_ESTADOS: readonly RegExp[] = [
  /^(pendiente|por hacer|sin empezar|nuevo|nueva)$/,
  /^(en curso|en progreso|haciendo|en marcha|activo|activa)$/,
  /^(en revision|revision|revisar|en espera|pausad[oa])$/,
  /^(bloquead[oa]|atascad[oa]|urgente|error)$/,
  /^(hecho|hecha|completad[oa]|terminad[oa]|listo|lista)$/,
  /^(cancelad[oa])$/,
];
const puestoEstado = (texto: string) => {
  const t = sinTildes(texto);
  const i = ORDEN_ESTADOS.findIndex((r) => r.test(t));
  return i < 0 ? ORDEN_ESTADOS.length : i;
};

/** Comparar dos casillas según el tipo de su columna (vacías, siempre al final). */
export const comparar = (a: string, b: string, tipo: PizarraTipoColumna): number => {
  const va = a.trim() === "";
  const vb = b.trim() === "";
  if (va || vb) return va === vb ? 0 : va ? 1 : -1;
  if (tipo === "numero") {
    const na = leerNumero(a);
    const nb = leerNumero(b);
    if (na !== null && nb !== null) return na - nb;
    if (na !== null || nb !== null) return na !== null ? -1 : 1;
  }
  if (tipo === "fecha") {
    const fa = leerFecha(a);
    const fb = leerFecha(b);
    if (fa !== null && fb !== null) return fa - fb;
    if (fa !== null || fb !== null) return fa !== null ? -1 : 1;
  }
  if (tipo === "estado") {
    const d = puestoEstado(a) - puestoEstado(b);
    if (d) return d;
  }
  return a.localeCompare(b, "es", { sensitivity: "base", numeric: true });
};

/**
 * La tabla ORDENADA por una columna (sus filas y sus pesos, juntos; la
 * cabecera, quieta). El orden es estable: las iguales quedan como estaban.
 */
export const ordenarTabla = (tabla: PizarraTabla, columna: number, ascendente: boolean): PizarraTabla => {
  const desde = tabla.estilo.cabecera ? 1 : 0;
  const tipo = tabla.datos?.tipos[columna] ?? "texto";
  const cuerpo = tabla.celdas.slice(desde).map((fila, i) => ({ fila, peso: tabla.filas[desde + i], i }));
  cuerpo.sort((x, y) => {
    const d = comparar(x.fila[columna]?.texto ?? "", y.fila[columna]?.texto ?? "", tipo);
    // las vacías, al final también en descendente
    const vacias = (x.fila[columna]?.texto ?? "").trim() === "" || (y.fila[columna]?.texto ?? "").trim() === "";
    return (vacias ? d : ascendente ? d : -d) || x.i - y.i;
  });
  const siguiente: PizarraTabla = {
    ...tabla,
    celdas: [...tabla.celdas.slice(0, desde), ...cuerpo.map((c) => c.fila)],
    filas: [...tabla.filas.slice(0, desde), ...cuerpo.map((c) => c.peso)],
    datos: { ...(tabla.datos ?? { tipos: [] }), orden: { columna, ascendente } },
  };
  return { ...siguiente, datos: { ...siguiente.datos!, apagadas: filasApagadas(siguiente) } };
};

/** ¿Cuadra una casilla con lo escrito en el filtro? («>10», «<=5», «=3» en números; si no, que lo contenga). */
export const cuadra = (texto: string, filtro: string, tipo: PizarraTipoColumna): boolean => {
  const f = filtro.trim();
  if (!f) return true;
  if (tipo === "numero" || tipo === "fecha") {
    const m = /^(>=|<=|>|<|=)\s*(.+)$/.exec(f);
    if (m) {
      const leer = tipo === "numero" ? leerNumero : leerFecha;
      const v = leer(texto);
      const limite = leer(m[2]);
      if (v === null || limite === null) return false;
      switch (m[1]) {
        case ">":
          return v > limite;
        case "<":
          return v < limite;
        case ">=":
          return v >= limite;
        case "<=":
          return v <= limite;
        default:
          return v === limite;
      }
    }
  }
  return sinTildes(texto).includes(sinTildes(f));
};

/** Las filas (con la cabecera contada) que NO cuadran con los filtros: se apagan. */
export const filasApagadas = (tabla: PizarraTabla): number[] => {
  const filtros = Object.entries(tabla.datos?.filtros ?? {}).filter(([, f]) => typeof f === "string" && f.trim());
  if (!filtros.length) return [];
  const desde = tabla.estilo.cabecera ? 1 : 0;
  const apagadas: number[] = [];
  tabla.celdas.forEach((fila, f) => {
    if (f < desde) return;
    const ok = filtros.every(([c, filtro]) =>
      cuadra(fila[Number(c)]?.texto ?? "", filtro, tabla.datos?.tipos[Number(c)] ?? "texto"),
    );
    if (!ok) apagadas.push(f);
  });
  return apagadas;
};

/** El tipo que parece tener una columna por lo que hay escrito (al encender el Modo datos). */
export const adivinarTipo = (textos: readonly string[]): PizarraTipoColumna => {
  const llenos = textos.map((t) => t.trim()).filter(Boolean);
  if (!llenos.length) return "texto";
  if (llenos.every((t) => leerNumero(t) !== null)) return "numero";
  if (llenos.every((t) => leerFecha(t) !== null)) return "fecha";
  if (llenos.every((t) => puestoEstado(t) < ORDEN_ESTADOS.length)) return "estado";
  return "texto";
};
