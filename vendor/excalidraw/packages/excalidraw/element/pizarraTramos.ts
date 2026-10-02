// PIZARRA (Plan 23, 2026-10-02): la cuenta COMÚN del subrayador, para todo
// lo que tiene texto (textos sueltos, el de dentro de formas y flechas, las
// casillas de una tabla, las etiquetas de un gráfico y el nombre de un grupo):
// de la raya a las LETRAS que cubre, y cómo se recoloca el resaltado cuando el
// texto cambia. Una sola cuenta, para que el subrayador se comporte igual en
// todas partes.
//
// La regla (pedida por Alejandro): el resaltado llega hasta donde llegó el
// subrayador. Puede quedarse a mitad de una palabra, NUNCA a mitad de una
// letra: una letra entra si la raya cubre su mitad o más; si cubre menos, no.
// Los signos («%», «)», «.») son letras como las demás: solo se dejan fuera los
// espacios de las puntas.
//
// PURO (sin imports): se prueba con node (`npm run probar:subrayado`).

/** Un trozo resaltado de un texto: de `desde` (incluida) a `hasta` (excluida), en unidades de su texto plano. */
export type PizarraTramo = { desde: number; hasta: number; color: string };

/** Una letra (o grupo de marcas de una letra) de una línea: su sitio en el texto y en la línea. */
export type PizarraCelda = {
  desde: number;
  hasta: number;
  /** de dónde a dónde ocupa, en la misma medida que la raya */
  x0: number;
  x1: number;
};

export type PizarraLineaTramos = {
  /** su banda vertical: de `top` a `top + alto` */
  top: number;
  alto: number;
  /** dónde empieza y cuánto mide su texto */
  x: number;
  ancho: number;
  /** sus letras; una función si es caro calcularlas (solo se llama a las líneas tocadas) */
  celdas: readonly PizarraCelda[] | (() => readonly PizarraCelda[]);
};

export type PizarraZona = { x: number; y: number; ancho: number; alto: number };

/** Qué parte de la raya tiene que caer «sobre el texto» (o su zona) para contar. */
export const PIZARRA_MIN_SOBRE_TEXTO = 0.7;
/** Cuánto puede pasarse una raya por el final de una línea y seguir contando, en alturas de línea. */
export const PIZARRA_HOLGURA_LINEAS = 1;
/** Una raya más corta que esto en una línea (px de la pizarra) no resalta: es un toque, no una raya. */
export const PIZARRA_RAYA_MINIMA = 2;

const celdasDe = (l: PizarraLineaTramos) => (typeof l.celdas === "function" ? l.celdas() : l.celdas);

/**
 * El tramo de letras que cubre una raya, o `null` si no cubre ninguna o si
 * menos del 70 % de la raya cae sobre el texto.
 *
 * - `puntos`: la línea central de la raya.
 * - `zona` (opcional): la forma o la casilla que contiene el texto. La raya cuenta
 *   mientras esté dentro: pasarse un poco por encima o por el final de una línea
 *   ya no la anula.
 * - Entre varias líneas, el tramo es CONTINUO (de la primera letra tocada a la
 *   última, como una selección de texto): un barrido en diagonal por 3 líneas
 *   resalta todo lo que hay entre medias.
 */
export function pizarraTramoDeRaya(
  lineas: readonly PizarraLineaTramos[],
  puntos: readonly (readonly [number, number])[],
  zona?: PizarraZona | null,
): { desde: number; hasta: number } | null {
  if (!puntos.length || !lineas.length) return null;
  const altoMenor = Math.min(...lineas.map((l) => l.alto).filter((a) => a > 0));
  if (!Number.isFinite(altoMenor)) return null;

  // con puntos cada cuarto de línea, para no saltarse letras ni líneas
  const paso = Math.max(1, altoMenor / 4);
  const densos: (readonly [number, number])[] = [puntos[0]];
  for (let i = 1; i < puntos.length; i++) {
    const [ax, ay] = puntos[i - 1];
    const [bx, by] = puntos[i];
    const tramos = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / paso));
    for (let k = 1; k <= tramos; k++) densos.push([ax + ((bx - ax) * k) / tramos, ay + ((by - ay) * k) / tramos]);
  }

  const holgura = altoMenor * PIZARRA_HOLGURA_LINEAS;
  const tocada: ([number, number] | null)[] = lineas.map(() => null);
  let sobre = 0;
  for (const [x, y] of densos) {
    const i = lineas.findIndex((l) => y >= l.top && y < l.top + l.alto);
    const l = lineas[i];
    const dentroDeZona = !!zona && x >= zona.x && x <= zona.x + zona.ancho && y >= zona.y && y <= zona.y + zona.alto;
    if (l && (dentroDeZona || (x >= l.x - holgura && x <= l.x + l.ancho + holgura))) {
      sobre++;
      const t = tocada[i];
      if (t) {
        if (x < t[0]) t[0] = x;
        if (x > t[1]) t[1] = x;
      } else {
        tocada[i] = [x, x];
      }
    } else if (dentroDeZona) {
      sobre++; // dentro de su forma o casilla, aunque no encima de una línea
    }
  }
  if (sobre / densos.length < PIZARRA_MIN_SOBRE_TEXTO) return null;

  let desde = Infinity;
  let hasta = -Infinity;
  lineas.forEach((l, i) => {
    const t = tocada[i];
    if (!t || t[1] - t[0] < PIZARRA_RAYA_MINIMA) return;
    for (const c of celdasDe(l)) {
      const medio = (c.x0 + c.x1) / 2;
      // una letra entra si la raya cubre su mitad o más
      if (medio >= t[0] && medio <= t[1]) {
        if (c.desde < desde) desde = c.desde;
        if (c.hasta > hasta) hasta = c.hasta;
      }
    }
  });
  return desde < hasta ? { desde, hasta } : null;
}

// ── Las letras de un texto ────────────────────────────────────────────────────

type Segmentador = { segment: (texto: string) => Iterable<{ segment: string; index: number }> };
let segmentador: Segmentador | null | undefined;

/**
 * Las «letras» de un texto, cada una como su tramo `[desde, hasta)`: una letra
 * con su tilde suelta, un emoji con su tono o una familia de emojis cuentan como
 * UNA (el resaltado nunca parte una letra por la mitad). Con el segmentador del
 * navegador; sin él, por códigos pegando las marcas a la letra que acompañan.
 */
export function pizarraLetrasDe(texto: string): [number, number][] {
  if (segmentador === undefined) {
    const Segmenter = (globalThis as { Intl?: { Segmenter?: new (l?: string, o?: { granularity: string }) => Segmentador } }).Intl?.Segmenter;
    segmentador = Segmenter ? new Segmenter(undefined, { granularity: "grapheme" }) : null;
  }
  if (segmentador) return Array.from(segmentador.segment(texto), (s) => [s.index, s.index + s.segment.length] as [number, number]);
  const salida: [number, number][] = [];
  let i = 0;
  for (const c of Array.from(texto)) {
    const fin = i + c.length;
    const pegada = /^[\u0300-\u036f\u200d\ufe0f\u{1f3fb}-\u{1f3ff}]$/u.test(c);
    if (pegada && salida.length) salida[salida.length - 1][1] = fin;
    else salida.push([i, fin]);
    i = fin;
  }
  return salida;
}

/** Cuántas letras como mucho en cada trozo con el que se dibuja un texto con resaltado. */
export const PIZARRA_LETRAS_POR_TROZO = 12;

/**
 * Los trozos con los que se dibuja un texto con resaltado, subrayado, tachado o
 * enlace: de `PIZARRA_LETRAS_POR_TROZO` letras como mucho, sin partir ninguna.
 *
 * Por qué (Plan 23): el rectángulo del resaltado se calcula MIDIENDO el texto
 * y las letras las dibuja el navegador a su manera (el tamaño y el redondeo
 * cambian con el zoom y la pantalla: en un texto largo de 165 letras, el
 * resaltado se quedaba una letra corta, y el siguiente trozo se pegaba encima
 * de la última). Colocando cada trozo donde dice la medida, la diferencia
 * nunca pasa de lo que cabe en un trozo (menos de un píxel) y el resaltado
 * acaba justo donde acaba su letra.
 */
export function pizarraTrozosDe(texto: string, letrasPorTrozo = PIZARRA_LETRAS_POR_TROZO): [number, number][] {
  const trozos: [number, number][] = [];
  let desde = 0;
  let n = 0;
  for (const [, hasta] of pizarraLetrasDe(texto)) {
    n++;
    if (n === letrasPorTrozo) {
      trozos.push([desde, hasta]);
      desde = hasta;
      n = 0;
    }
  }
  if (desde < texto.length) trozos.push([desde, texto.length]);
  return trozos;
}

/** Quita los espacios (y saltos) de las puntas de un tramo: lo demás, signos incluidos, se queda. */
export function pizarraSinEspaciosEnLasPuntas(texto: string, desde: number, hasta: number): { desde: number; hasta: number } | null {
  const blanco = (i: number) => /\s/.test(texto[i] ?? "");
  while (desde < hasta && blanco(desde)) desde++;
  while (hasta > desde && blanco(hasta - 1)) hasta--;
  return desde < hasta ? { desde, hasta } : null;
}

// ── Recolocar el resaltado ────────────────────────────────────────────────────

/**
 * Ordenados, sin vacíos, sin pisarse (donde dos se pisan, gana el ÚLTIMO de la
 * lista) y con los vecinos del mismo color unidos.
 */
export function pizarraTramosLimpios(tramos: readonly PizarraTramo[]): PizarraTramo[] {
  const validos = tramos.filter((t) => t.hasta > t.desde);
  if (!validos.length) return [];
  const cortes = [...new Set(validos.flatMap((t) => [t.desde, t.hasta]))].sort((a, b) => a - b);
  const salida: PizarraTramo[] = [];
  for (let i = 0; i < cortes.length - 1; i++) {
    const a = cortes[i];
    const b = cortes[i + 1];
    let color: string | null = null;
    for (const t of validos) if (t.desde <= a && t.hasta >= b) color = t.color;
    if (color === null) continue;
    const ultimo = salida[salida.length - 1];
    if (ultimo && ultimo.hasta === a && ultimo.color === color) ultimo.hasta = b;
    else salida.push({ desde: a, hasta: b, color });
  }
  return salida;
}

/** Pone un resaltado nuevo encima: donde se pisa con uno anterior, manda el nuevo. */
export function pizarraAplicarTramo(tramos: readonly PizarraTramo[], desde: number, hasta: number, color: string): PizarraTramo[] {
  return pizarraTramosLimpios([...tramos, { desde, hasta, color }]);
}

/** Quita el resaltado de un tramo (o de todo el texto, sin `desde`/`hasta`): lo demás se queda. */
export function pizarraQuitarTramo(tramos: readonly PizarraTramo[], desde = 0, hasta = Infinity): PizarraTramo[] {
  const salida: PizarraTramo[] = [];
  for (const t of tramos) {
    if (t.hasta <= desde || t.desde >= hasta) {
      salida.push(t);
      continue;
    }
    if (t.desde < desde) salida.push({ ...t, hasta: desde });
    if (t.hasta > hasta) salida.push({ ...t, desde: hasta });
  }
  return pizarraTramosLimpios(salida);
}

/**
 * Los resaltados de un texto que cambió de `antes` a `despues`: lo de antes del
 * cambio se queda, lo de después se corre lo que haya crecido o encogido, y un
 * resaltado que abarcaba el cambio sigue abarcándolo. Lo que se escribe justo
 * al final de un resaltado, o al principio, no se resalta.
 */
export function pizarraAjustarTramos(tramos: readonly PizarraTramo[], antes: string, despues: string): PizarraTramo[] {
  if (antes === despues || !tramos.length) return pizarraTramosLimpios(tramos);
  const min = Math.min(antes.length, despues.length);
  let pref = 0;
  while (pref < min && antes[pref] === despues[pref]) pref++;
  let suf = 0;
  while (suf < min - pref && antes[antes.length - 1 - suf] === despues[despues.length - 1 - suf]) suf++;
  const finAntes = antes.length - suf; // hasta aquí llegaba lo cambiado, en el texto de antes
  const finDespues = despues.length - suf; // y aquí, en el de después
  const delta = despues.length - antes.length;
  const mover = (p: number, esFin: boolean) => {
    if (finAntes === pref) {
      // se ha escrito algo sin quitar nada: lo nuevo queda FUERA de un resaltado que
      // termina o empieza justo ahí, y DENTRO de uno que lo abarca
      if (p < pref) return p;
      if (p > pref) return p + delta;
      return esFin ? p : p + delta;
    }
    if (p <= pref) return p;
    if (p >= finAntes) return p + delta;
    return esFin ? finDespues : pref; // dentro de lo cambiado: se va al borde de lo nuevo
  };
  return pizarraTramosLimpios(
    tramos.map((t) => {
      const desde = mover(t.desde, false);
      const hasta = mover(t.hasta, true);
      return { ...t, desde: Math.min(desde, despues.length), hasta: Math.min(hasta, despues.length) };
    }),
  );
}

/** Los tramos que caben en un texto de `largo` unidades (tras recortarlo): lo de fuera se tira. */
export function pizarraTramosEnTexto(tramos: readonly PizarraTramo[], largo: number): PizarraTramo[] {
  return pizarraTramosLimpios(tramos.map((t) => ({ ...t, desde: Math.max(0, t.desde), hasta: Math.min(largo, t.hasta) })));
}

/** ¿Es un color de resaltado que se puede guardar y dibujar? (`#rrggbb` o `#rrggbbaa`). */
export const pizarraColorDeTramo = (c: unknown): c is string => typeof c === "string" && /^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(c);

/** Lo que llega de un archivo, comprobado: los tramos válidos y en orden (los demás, fuera). */
export function pizarraTramosValidos(valor: unknown, largo: number): PizarraTramo[] {
  if (!Array.isArray(valor)) return [];
  const buenos: PizarraTramo[] = [];
  for (const t of valor) {
    if (!t || typeof t !== "object") continue;
    const { desde, hasta, color } = t as Record<string, unknown>;
    if (typeof desde !== "number" || typeof hasta !== "number" || !Number.isInteger(desde) || !Number.isInteger(hasta)) continue;
    if (!pizarraColorDeTramo(color)) continue;
    buenos.push({ desde, hasta, color });
  }
  return pizarraTramosEnTexto(buenos, largo);
}
