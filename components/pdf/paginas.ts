/**
 * Las cuentas del visor de PDF (Plan 22, 2026-10-01). PURO y SIN imports a
 * propósito: se prueba con node sin compilar (`npm run probar:pdf`).
 *
 * El visor pone TODAS las páginas una debajo de otra (cada una, un hueco de su
 * tamaño), pero solo PINTA las que se ven y alguna de al lado: un PDF de 300
 * páginas no llena la memoria. Los índices son desde 0; al enseñarlos, +1.
 */

/** Hueco entre páginas y alrededor (px en pantalla). */
export const HUECO_PAGINAS = 8;
/** Cuántas páginas se pintan como mucho a la vez. */
export const MAX_PINTADAS = 12;
/** Cuántas de más, por encima y por debajo de lo que se ve. */
export const MARGEN_PAGINAS = 2;

export type Caja = { top: number; alto: number };

/** Dónde va cada página (alto ÷ ancho de cada una) a ese ancho. */
export function cajasPaginas(proporciones: readonly number[], ancho: number, hueco = HUECO_PAGINAS): Caja[] {
  const cajas: Caja[] = [];
  let top = hueco;
  for (const p of proporciones) {
    const alto = Math.max(1, Math.round(ancho * (Number.isFinite(p) && p > 0 ? p : 1.414)));
    cajas.push({ top, alto });
    top += alto + hueco;
  }
  return cajas;
}

/** El alto de todo (con el hueco del final). */
export function altoTotal(cajas: readonly Caja[], hueco = HUECO_PAGINAS): number {
  const ultima = cajas[cajas.length - 1];
  return ultima ? ultima.top + ultima.alto + hueco : 0;
}

/** Las páginas que tocan la franja [desde, hasta). */
export function visibles(cajas: readonly Caja[], desde: number, hasta: number): number[] {
  const salida: number[] = [];
  cajas.forEach((c, i) => {
    if (c.top < hasta && c.top + c.alto > desde) salida.push(i);
  });
  return salida;
}

/**
 * Las páginas a PINTAR: las que se ven y `margen` más por cada lado. Si con eso
 * pasan de `maximo` (páginas muy pequeñas), las más cercanas a la del medio.
 */
export function aPintar(
  cajas: readonly Caja[],
  desde: number,
  hasta: number,
  margen = MARGEN_PAGINAS,
  maximo = MAX_PINTADAS,
): number[] {
  if (!cajas.length) return [];
  const vistas = visibles(cajas, desde, hasta);
  const centro = paginaActual(cajas, desde, hasta);
  const primera = Math.max(0, (vistas[0] ?? centro) - margen);
  const ultima = Math.min(cajas.length - 1, (vistas[vistas.length - 1] ?? centro) + margen);
  const todas: number[] = [];
  for (let i = primera; i <= ultima; i++) todas.push(i);
  if (todas.length <= maximo) return todas;
  return todas
    .slice()
    .sort((a, b) => Math.abs(a - centro) - Math.abs(b - centro) || a - b)
    .slice(0, maximo)
    .sort((a, b) => a - b);
}

/**
 * La página que marca el contador: la que ocupa el medio de lo que se ve; si el
 * medio cae en un hueco, la más cercana.
 */
export function paginaActual(cajas: readonly Caja[], desde: number, hasta: number): number {
  if (!cajas.length) return 0;
  const medio = (desde + hasta) / 2;
  let mejor = 0;
  let distancia = Infinity;
  cajas.forEach((c, i) => {
    const d = medio < c.top ? c.top - medio : medio > c.top + c.alto ? medio - (c.top + c.alto) : 0;
    if (d < distancia) {
      distancia = d;
      mejor = i;
    }
  });
  // Arriba del todo, la primera; abajo del todo, la última
  if (desde <= 0) return 0;
  return mejor;
}

/**
 * El ANCLA: qué página está en el borde de arriba de lo que se ve y por dónde de
 * ella (fracción de su alto; negativa si el borde cae en el hueco de encima).
 * Con ella se vuelve al mismo sitio si cambia el ancho (zoom en la pizarra) o si
 * una página pintada trae otra forma. No es la del contador (la del medio): con
 * esa, cada cambio de ancho saltaba a la siguiente página (revisor, 2026-10-01).
 */
export type Ancla = { pagina: number; fraccion: number };

export function anclaEn(cajas: readonly Caja[], desde: number): Ancla {
  if (!cajas.length) return { pagina: 0, fraccion: 0 };
  // la primera cuyo final queda por debajo del borde de arriba
  let i = cajas.findIndex((c) => c.top + c.alto > desde);
  if (i < 0) i = cajas.length - 1;
  const c = cajas[i];
  return { pagina: i, fraccion: (desde - c.top) / c.alto };
}

/** La altura de desplazamiento que deja el ancla en el borde de arriba. */
export function scrollDeAncla(cajas: readonly Caja[], ancla: Ancla): number {
  const c = cajas[Math.max(0, Math.min(cajas.length - 1, ancla.pagina))];
  return c ? Math.max(0, c.top + c.alto * ancla.fraccion) : 0;
}

/** El ancla de «la página `i` arriba», con su hueco de encima. */
export function anclaDePagina(cajas: readonly Caja[], i: number, hueco = HUECO_PAGINAS): Ancla {
  const j = Math.max(0, Math.min(cajas.length - 1, i));
  const c = cajas[j];
  return { pagina: j, fraccion: c ? -hueco / c.alto : 0 };
}

/** A qué altura hay que desplazarse para ver la página `i` arriba. */
export function scrollDePagina(cajas: readonly Caja[], i: number, hueco = HUECO_PAGINAS): number {
  const c = cajas[Math.max(0, Math.min(cajas.length - 1, i))];
  return c ? Math.max(0, c.top - hueco) : 0;
}

/**
 * A cuántos píxeles de ancho se pinta una página: el ancho en pantalla por la
 * densidad, redondeado HACIA ARRIBA a un escalón. Así, al hacer zoom poco a poco
 * no se repinta en cada paso, solo al cambiar de escalón. Con tope.
 */
const ESCALONES = [240, 360, 480, 640, 800, 1000, 1280, 1600, 2000, 2400];
export function anchoDePintado(anchoCss: number, densidad: number): number {
  const hace = Math.max(1, anchoCss) * Math.max(1, densidad || 1);
  return ESCALONES.find((e) => e >= hace) ?? ESCALONES[ESCALONES.length - 1];
}
