/**
 * COLORES FIJOS (Plan 26, 2026-10-06): lo que Alejandro «fija» en las paletas de
 * colores y lo que «quita» de los de siempre, guardado en la base de datos
 * (tabla `wb_colores`, migración 0008) para verlo igual en el PC, la tablet y el
 * móvil. Hay 5 listas: una por lápiz del estuche (bolígrafo, rotulador y
 * subrayador), una COMÚN (relleno, borde y color del texto de formas, flechas,
 * tablas, iconos, gráficos, láser, apuntes…) y una de PÁLIDOS (resaltado, color
 * del grupo, fondo del lienzo: colores claros que no deben mezclarse con los demás).
 *
 * Los «de siempre» de cada sitio NO se guardan aquí: salen del tema de la pizarra
 * (components/temas/paletas.ts) y cambian con el Estilo. Lo que se guarda es la
 * diferencia: `fijados` (los que Alejandro añadió) y `quitados` (los de siempre
 * que quitó). Así, cambiar de Estilo cambia los de siempre y deja los fijados.
 *
 * PURO (sin imports): lo usan el servidor (lib/pizarras.ts), el navegador
 * (components/colores/) y las pruebas de node (`npm run probar:colores`).
 */

export const LISTAS = ["boligrafo", "rotulador", "subrayador", "comun", "palidos"] as const;
export type Lista = (typeof LISTAS)[number];
export const esLista = (x: unknown): x is Lista => typeof x === "string" && (LISTAS as readonly string[]).includes(x);

/**
 * La FAMILIA de una lista: de cuál de los dos mundos de colores son sus
 * «Recientes». Los pálidos (resaltado, grupos, fondo) tienen los suyos y todo lo
 * demás —los 3 lápices incluidos— comparte los de siempre: un amarillo pastel
 * elegido en Resaltado no tiene por qué salir en un Borde, ni el negro de una
 * letra en un Resaltado.
 */
export type Familia = "comun" | "palidos";
export const familiaDe = (lista: Lista): Familia => (lista === "palidos" ? "palidos" : "comun");

/** Cuántos colores se pueden fijar por lista (los de siempre no cuentan). */
export const MAX_FIJADOS = 12;
/** Cuántos «quitados» se recuerdan: al pasar, se olvidan los más viejos. */
export const MAX_QUITADOS = 64;
/** Cuántos «Recientes» se enseñan. */
export const MAX_RECIENTES = 8;

const HEX = /^#[0-9a-f]{6}([0-9a-f]{2})?$/i;

/**
 * Un color como se guarda: `#rrggbb` en minúsculas y SIN transparencia (el
 * relleno de las formas lleva `#rrggbbaa`), o `null` si no es un color.
 */
export const colorFijable = (c: unknown): string | null => {
  if (typeof c !== "string") return null;
  const limpio = c.trim();
  return HEX.test(limpio) ? limpio.slice(0, 7).toLowerCase() : null;
};

/** ¿Se ven igual? Cada canal a menos de 8 de 255 (el negro de Excalidraw y el nuestro). */
export const casiIguales = (a: string, b: string) =>
  [1, 3, 5].every((i) => Math.abs(parseInt(a.slice(i, i + 2), 16) - parseInt(b.slice(i, i + 2), 16)) < 8);

// ── Lo guardado ─────────────────────────────────────────────────────────────

export type DatosColores = {
  version: 1;
  fijados: string[];
  quitados: string[];
  /** Lo que una versión futura guarde y esta no conozca SOBREVIVE (Golden Rule #3). */
  [otro: string]: unknown;
};

const sinRepetir = (v: unknown): string[] => {
  const salida: string[] = [];
  if (Array.isArray(v)) {
    for (const c of v) {
      const k = colorFijable(c);
      if (k && !salida.includes(k)) salida.push(k);
    }
  }
  return salida;
};

/** Lo que llega (de la base de datos o de la red), comprobado campo a campo. */
export function comoDatos(crudo: unknown): DatosColores {
  const o = crudo && typeof crudo === "object" && !Array.isArray(crudo) ? (crudo as Record<string, unknown>) : {};
  return {
    ...o,
    version: 1,
    fijados: sinRepetir(o.fijados).slice(0, MAX_FIJADOS),
    quitados: sinRepetir(o.quitados).slice(-MAX_QUITADOS),
  };
}

export const DATOS_VACIOS: DatosColores = Object.freeze({ version: 1, fijados: [], quitados: [] }) as DatosColores;

// ── Operaciones ─────────────────────────────────────────────────────────────

/**
 * `deSiempre`: el color es uno de los DE SIEMPRE de la paleta desde la que se pide
 * (lo sabe el navegador, que tiene el Estilo; aquí no). Con él, quitar lo apunta en
 * `quitados` y fijar solo lo saca de ahí (vuelve a su sitio sin gastar uno de los
 * 12). Sin él, es uno fijado a mano: quitar solo lo saca de `fijados`.
 */
export type Op =
  | { op: "fijar"; color: string; deSiempre?: true }
  | { op: "quitar"; color: string; deSiempre?: true }
  | { op: "recuperar" };

/** Una operación que llega por la red, comprobada (o `null`). El color se normaliza. */
export function comoOp(crudo: unknown): Op | null {
  if (!crudo || typeof crudo !== "object") return null;
  const o = crudo as { op?: unknown; color?: unknown; deSiempre?: unknown };
  if (o.op === "recuperar") return { op: "recuperar" };
  if (o.op === "fijar" || o.op === "quitar") {
    const color = colorFijable(o.color);
    if (!color) return null;
    return o.deSiempre === true ? { op: o.op, color, deSiempre: true } : { op: o.op, color };
  }
  return null;
}

export type Resultado = { datos: DatosColores; cambio: boolean; error?: "tope" };

/**
 * Aplica una operación. Son conjuntos «tontos» a propósito: aquí no se conoce la
 * paleta de fábrica del sitio (depende del Estilo), solo qué se fijó y qué se
 * quitó. Idempotente: repetirla no cambia nada.
 */
export function aplicar(datos: DatosColores, op: Op): Resultado {
  const d = comoDatos(datos);
  if (op.op === "recuperar") {
    if (!d.quitados.length) return { datos: d, cambio: false };
    return { datos: { ...d, quitados: [] }, cambio: true };
  }
  const color = colorFijable(op.color);
  if (!color) return { datos: d, cambio: false };
  if (op.op === "fijar") {
    if (op.deSiempre) {
      // uno de los de siempre que se había quitado: vuelve a su sitio, sin gastar uno de los 12
      if (!d.quitados.includes(color)) return { datos: d, cambio: false };
      return { datos: { ...d, quitados: d.quitados.filter((q) => q !== color) }, cambio: true };
    }
    const yaFijado = d.fijados.includes(color);
    if (!yaFijado && d.fijados.length >= MAX_FIJADOS) return { datos: d, cambio: false, error: "tope" };
    const quitados = d.quitados.filter((q) => q !== color);
    const fijados = yaFijado ? d.fijados : [...d.fijados, color];
    const cambio = !yaFijado || quitados.length !== d.quitados.length;
    return cambio ? { datos: { ...d, fijados, quitados }, cambio } : { datos: d, cambio: false };
  }
  // quitar
  const estaba = d.fijados.includes(color);
  const fijados = d.fijados.filter((f) => f !== color);
  if (!op.deSiempre) {
    // uno fijado a mano: solo sale de `fijados` (no es de los de siempre: no hay nada que «recuperar»)
    return estaba ? { datos: { ...d, fijados }, cambio: true } : { datos: d, cambio: false };
  }
  const yaQuitado = d.quitados.includes(color);
  if (!estaba && yaQuitado) return { datos: d, cambio: false };
  const quitados = yaQuitado ? d.quitados : [...d.quitados, color].slice(-MAX_QUITADOS);
  return { datos: { ...d, fijados, quitados }, cambio: true };
}

// ── Lo que se ve ────────────────────────────────────────────────────────────

/**
 * La fila «Fijos»: los de siempre del sitio sin los quitados ni repetidos y,
 * detrás, los fijados que no estén ya. Lo que no es un `#rrggbb` (no debería)
 * se deja tal cual y nunca se quita.
 */
export function fijosDe(base: readonly string[], datos: Pick<DatosColores, "fijados" | "quitados">): string[] {
  const quitados = new Set(datos.quitados);
  const vistos = new Set<string>();
  const salida: string[] = [];
  for (const c of base) {
    const k = colorFijable(c);
    const clave = k ?? c.toLowerCase();
    if ((k && quitados.has(k)) || vistos.has(clave)) continue;
    vistos.add(clave);
    salida.push(k ?? c);
  }
  for (const f of datos.fijados) {
    if (vistos.has(f)) continue;
    vistos.add(f);
    salida.push(f);
  }
  return salida;
}

/** ¿Ha quitado alguno de los de siempre de ESTA paleta (para ofrecer «Recuperar»)? */
export function hayQuitadosDeSiempre(base: readonly string[], datos: Pick<DatosColores, "quitados">): boolean {
  return base.some((c) => {
    const k = colorFijable(c);
    return !!k && datos.quitados.includes(k);
  });
}

/**
 * La fila «Recientes»: los elegidos con «Otro color…» primero y los usados en el
 * dibujo después, sin repetir ni enseñar lo que ya está en «Fijos» (ni lo que se
 * ve igual), hasta `max`.
 */
export function recientesDe({
  elegidos,
  usados,
  fijos,
  max = MAX_RECIENTES,
}: {
  elegidos: readonly string[];
  usados: readonly string[];
  fijos: readonly string[];
  max?: number;
}): string[] {
  const salida: string[] = [];
  const fijosBase = fijos.map((f) => colorFijable(f)).filter((f): f is string => !!f);
  for (const c of [...elegidos, ...usados]) {
    const k = colorFijable(c);
    if (!k) continue;
    if (fijosBase.some((f) => casiIguales(f, k))) continue;
    if (salida.some((o) => casiIguales(o, k))) continue;
    salida.push(k);
    if (salida.length >= max) break;
  }
  return salida;
}

/**
 * Cuál de las muestras se marca como «el color puesto»: el mismo; y si ninguna lo
 * es, la primera que se vea igual (el negro `#1e1e1e` de Excalidraw frente al
 * `#1b1b1f` nuestro), para que el aro no se pierda.
 */
export function colorMarcado(candidatos: readonly string[], puesto: string | null): string | null {
  const p = colorFijable(puesto);
  if (!p) return null;
  const exacto = candidatos.find((c) => colorFijable(c) === p);
  if (exacto !== undefined) return exacto;
  return candidatos.find((c) => {
    const k = colorFijable(c);
    return !!k && casiIguales(k, p);
  }) ?? null;
}

// ── Guardar con comprobación de versión (servidor) ──────────────────────────

export type FilaColores = { rev: number; datos: DatosColores };

/** Lo que el servidor sabe hacer con la base de datos, para poder probar el bucle sin ella. */
export type AlmacenColores = {
  leer(lista: Lista): Promise<FilaColores | null>;
  /** Crea la fila (rev 1). `"existe"` si otro aparato se adelantó. */
  insertar(lista: Lista, datos: DatosColores): Promise<FilaColores | "existe">;
  /** Cambia la fila SOLO si sigue en `rev`. `null` si ya no lo está (alguien se adelantó). */
  actualizar(lista: Lista, rev: number, datos: DatosColores): Promise<FilaColores | null>;
};

export type Salida = { ok: true; rev: number; datos: DatosColores } | { ok: false; error: "tope" | "ocupado" };

/**
 * Aplica una operación a una lista y la guarda: lee, aplica, y escribe solo si
 * nadie se adelantó (si no, vuelve a leer, hasta `intentos`). Dos aparatos a la
 * vez no se pisan. Si la operación no cambia nada, no se escribe.
 */
export async function cambiarConReintentos(
  almacen: AlmacenColores,
  lista: Lista,
  op: Op,
  intentos = 4,
): Promise<Salida> {
  for (let i = 0; i < intentos; i++) {
    const fila = await almacen.leer(lista);
    const r = aplicar(fila?.datos ?? DATOS_VACIOS, op);
    if (r.error) return { ok: false, error: r.error };
    if (!r.cambio) return { ok: true, rev: fila?.rev ?? 0, datos: r.datos };
    if (!fila) {
      const creada = await almacen.insertar(lista, r.datos);
      if (creada !== "existe") return { ok: true, rev: creada.rev, datos: creada.datos };
    } else {
      const nueva = await almacen.actualizar(lista, fila.rev, r.datos);
      if (nueva) return { ok: true, rev: nueva.rev, datos: nueva.datos };
    }
  }
  return { ok: false, error: "ocupado" };
}
