/**
 * Las cuentas del MCP (Plan 14) que no necesitan Excalidraw: dónde toca una
 * flecha el BORDE de una pieza, por qué lado sale una flecha en codo, qué
 * piezas nuevas se pisan. PURO (sin imports): `npm run probar:mcp`.
 */

export type Punto = readonly [number, number];
export type Caja = { x: number; y: number; ancho: number; alto: number };

/** La silueta de una pieza para cortar la flecha: caja, óvalo, rombo o polígono. */
export type Silueta =
  | { tipo: "caja"; caja: Caja }
  | { tipo: "ovalo"; caja: Caja }
  | { tipo: "rombo"; caja: Caja }
  | { tipo: "poligono"; puntos: readonly Punto[] };

export type Lado = "up" | "right" | "down" | "left";

export const centro = (c: Caja): Punto => [c.x + c.ancho / 2, c.y + c.alto / 2];

/** La caja que envuelve unos puntos. */
export const cajaDePuntos = (puntos: readonly Punto[]): Caja => {
  const xs = puntos.map(([x]) => x);
  const ys = puntos.map(([, y]) => y);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return { x, y, ancho: Math.max(...xs) - x, alto: Math.max(...ys) - y };
};

export const cajaDeSilueta = (s: Silueta): Caja => (s.tipo === "poligono" ? cajaDePuntos(s.puntos) : s.caja);

/** Corte de los segmentos p→q y a→b: la fracción t en p→q (0..1) o null. */
const corte = (p: Punto, q: Punto, a: Punto, b: Punto): number | null => {
  const r: Punto = [q[0] - p[0], q[1] - p[1]];
  const s: Punto = [b[0] - a[0], b[1] - a[1]];
  const d = r[0] * s[1] - r[1] * s[0];
  if (Math.abs(d) < 1e-12) return null;
  const t = ((a[0] - p[0]) * s[1] - (a[1] - p[1]) * s[0]) / d;
  const u = ((a[0] - p[0]) * r[1] - (a[1] - p[1]) * r[0]) / d;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? t : null;
};

const verticesDe = (s: Silueta): readonly Punto[] => {
  if (s.tipo === "poligono") return s.puntos;
  const { x, y, ancho: w, alto: h } = s.caja;
  if (s.tipo === "rombo") return [[x + w / 2, y], [x + w, y + h / 2], [x + w / 2, y + h], [x, y + h / 2]];
  return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
};

/**
 * Dónde SALE del borde de `s` el segmento que va de su centro `desde` hacia
 * `hacia` (el centro de la otra pieza, o un punto suelto). Con `aparte`, esa
 * distancia más allá del borde (el hueco de las flechas de la Pizarra).
 */
export const puntoDeBorde = (s: Silueta, hacia: Punto, aparte = 0): Punto => {
  const caja = cajaDeSilueta(s);
  const c = centro(caja);
  const dx = hacia[0] - c[0];
  const dy = hacia[1] - c[1];
  const largo = Math.hypot(dx, dy);
  if (largo < 1e-9) return c;
  const ux = dx / largo;
  const uy = dy / largo;
  let t: number;
  if (s.tipo === "ovalo") {
    const a = caja.ancho / 2;
    const b = caja.alto / 2;
    t = 1 / Math.sqrt((ux * ux) / (a * a || 1e-9) + (uy * uy) / (b * b || 1e-9));
  } else {
    // el corte más lejano del rayo largo con el contorno (en un polígono cóncavo, el de fuera)
    const lejos: Punto = [c[0] + ux * (caja.ancho + caja.alto + 1) * 2, c[1] + uy * (caja.ancho + caja.alto + 1) * 2];
    const v = verticesDe(s);
    let mejor = -1;
    for (let i = 0; i < v.length; i++) {
      const f = corte(c, lejos, v[i], v[(i + 1) % v.length]);
      if (f !== null && f > mejor) mejor = f;
    }
    t = mejor < 0 ? 0 : mejor * Math.hypot(lejos[0] - c[0], lejos[1] - c[1]);
  }
  return [c[0] + ux * (t + aparte), c[1] + uy * (t + aparte)];
};

/**
 * El ancho que necesita una forma para que su palabra más ancha quepa en UNA
 * línea: lo contrario de `getBoundTextMaxWidth` de Excalidraw (5 de margen por
 * lado; el óvalo deja su rectángulo inscrito, ancho · √2 / 2; el rombo, la
 * mitad), con 1 de más por su redondeo. Así una palabra nunca se parte
 * (medido el 2026-09-29: «MCP» en un rombo de Mermaid salió «MC / P»).
 */
export const anchoParaPalabra = (tipo: string, palabra: number, margen = 5): number => {
  // Plan 19: con el margen de dentro pedido (un rectángulo de plantilla); si no, los 5 px de Excalidraw
  const conMargen = palabra + margen * 2 + 1;
  if (tipo === "ellipse") return Math.ceil(conMargen * Math.SQRT2);
  if (tipo === "diamond") return Math.ceil(conMargen * 2);
  return Math.ceil(conMargen);
};

/** Por qué lado sale una flecha en codo de `a` hacia `b` (el que mira más a la otra). */
export const ladoHacia = (a: Caja, b: Caja): Lado => {
  const [ax, ay] = centro(a);
  const [bx, by] = centro(b);
  const dx = (bx - ax) / Math.max(a.ancho + b.ancho, 1);
  const dy = (by - ay) / Math.max(a.alto + b.alto, 1);
  if (Math.abs(dx) >= Math.abs(dy)) return dx >= 0 ? "right" : "left";
  return dy >= 0 ? "down" : "up";
};

export const opuesto: Record<Lado, Lado> = { up: "down", down: "up", left: "right", right: "left" };

/** El punto intermedio de una flecha CURVA: a un lado del medio, un 15 % del largo. */
export const puntoDeCurva = (a: Punto, b: Punto, cuanto = 0.15): Punto => {
  const mx = (a[0] + b[0]) / 2;
  const my = (a[1] + b[1]) / 2;
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  return [mx - dy * cuanto, my + dx * cuanto];
};

/** Área que comparten dos cajas (0 si no se tocan). */
export const areaComun = (a: Caja, b: Caja) => {
  const w = Math.min(a.x + a.ancho, b.x + b.ancho) - Math.max(a.x, b.x);
  const h = Math.min(a.y + a.alto, b.y + b.alto) - Math.max(a.y, b.y);
  return w > 0 && h > 0 ? w * h : 0;
};

/** ¿`dentro` cabe entera en `fuera`? */
export const contiene = (fuera: Caja, dentro: Caja) =>
  dentro.x >= fuera.x - 0.5 &&
  dentro.y >= fuera.y - 0.5 &&
  dentro.x + dentro.ancho <= fuera.x + fuera.ancho + 0.5 &&
  dentro.y + dentro.alto <= fuera.y + fuera.alto + 0.5;

/**
 * Las parejas de piezas que se PISAN (más de un 4 % de la menor), para avisar a
 * la IA. No cuenta lo que va dentro de un grupo contra el propio grupo.
 */
export const pisadas = (
  piezas: readonly { id: string; caja: Caja; esGrupo?: boolean }[],
): [string, string][] => {
  const res: [string, string][] = [];
  for (let i = 0; i < piezas.length; i++) {
    for (let j = i + 1; j < piezas.length; j++) {
      const a = piezas[i];
      const b = piezas[j];
      if (a.esGrupo || b.esGrupo) continue;
      const comun = areaComun(a.caja, b.caja);
      const menor = Math.min(a.caja.ancho * a.caja.alto, b.caja.ancho * b.caja.alto);
      if (menor > 0 && comun / menor > 0.04) res.push([a.id, b.id]);
    }
  }
  return res;
};

/** La caja de un grupo alrededor de sus piezas, con su margen. */
export const cajaDeGrupo = (cajas: readonly Caja[], margen = 24): Caja => {
  const x = Math.min(...cajas.map((c) => c.x)) - margen;
  const y = Math.min(...cajas.map((c) => c.y)) - margen;
  const x2 = Math.max(...cajas.map((c) => c.x + c.ancho)) + margen;
  const y2 = Math.max(...cajas.map((c) => c.y + c.alto)) + margen;
  return { x, y, ancho: x2 - x, alto: y2 - y };
};

/** Redondeo para contestar (px enteros; así la respuesta pesa poco). */
export const redondear = (c: Caja): Caja => ({
  x: Math.round(c.x),
  y: Math.round(c.y),
  ancho: Math.round(c.ancho),
  alto: Math.round(c.alto),
});

// ── Plan 17: la flecha que RODEA lo que hay en medio ─────────────────────────

/** ¿El segmento a-b pasa por DENTRO de la caja c (encogida `margen`)? (Liang-Barsky) */
export const segmentoCruzaCaja = (a: Punto, b: Punto, c: Caja, margen = 2): boolean => {
  const x0 = c.x + margen;
  const y0 = c.y + margen;
  const x1 = c.x + c.ancho - margen;
  const y1 = c.y + c.alto - margen;
  if (x1 <= x0 || y1 <= y0) return false;
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  let t0 = 0;
  let t1 = 1;
  for (const [p, q] of [
    [-dx, a[0] - x0],
    [dx, x1 - a[0]],
    [-dy, a[1] - y0],
    [dy, y1 - a[1]],
  ] as const) {
    if (p === 0) {
      if (q < 0) return false;
      continue;
    }
    const t = q / p;
    if (p < 0) {
      if (t > t1) return false;
      if (t > t0) t0 = t;
    } else {
      if (t < t0) return false;
      if (t < t1) t1 = t;
    }
  }
  return t0 < t1;
};

/** ¿Está el punto dentro de la caja? */
const dentro = (p: Punto, c: Caja) => p[0] >= c.x && p[0] <= c.x + c.ancho && p[1] >= c.y && p[1] <= c.y + c.alto;

/**
 * Las piezas que una flecha RECTA de a a b (de centro a centro) pisaría por el
 * camino. No cuentan las que contienen a las dos (un fondo, un panel: la flecha
 * va dentro de ellas).
 */
export const piezasEnMedio = (a: Caja, b: Caja, otras: readonly Caja[]): Caja[] => {
  const ca = centro(a);
  const cb = centro(b);
  return otras.filter((c) => !(dentro(ca, c) && dentro(cb, c)) && segmentoCruzaCaja(ca, cb, c));
};

/**
 * Las piezas que NO cuentan como estorbo para una flecha de a a b: las que
 * contienen el centro de una de sus puntas (un fondo, un panel, un carril: la
 * flecha sale o llega de dentro de ellas).
 */
export const sinFondos = (a: Caja, b: Caja, otras: readonly Caja[]): Caja[] => {
  const ca = centro(a);
  const cb = centro(b);
  return otras.filter((c) => !dentro(ca, c) && !dentro(cb, c));
};

/**
 * Por dónde RODEAR (la vuelta de la última caja de una fila a la primera): las
 * dos puntas por el MISMO lado (abajo o arriba si van en horizontal; derecha o
 * izquierda si van en vertical) y el CARRIL de su tramo largo. El camino es
 * una «U»: de cada punta, recto hasta el carril (desde el centro de su lado,
 * como las pone Excalidraw), y el carril de una a otra. El carril empieza
 * `hueco` más allá de las dos puntas y, si pisa algo, se aparta hasta pasarlo;
 * si lo que se pisa es una de las patas (una pieza pegada a una punta), ese
 * lado no vale. Sale el lado con el rodeo más corto (a igualdad, abajo o la
 * derecha), o `undefined` si ninguno vale.
 */
export const rodeo = (
  a: Caja,
  b: Caja,
  obstaculos: readonly Caja[],
  hueco = 40,
): { lado: Lado; carril: number } | undefined => {
  const [ax, ay] = centro(a);
  const [bx, by] = centro(b);
  const horizontal = Math.abs(bx - ax) >= Math.abs(by - ay);
  const probar = (lado: Lado): { lado: Lado; carril: number; coste: number } | undefined => {
    const mas = lado === "down" || lado === "right";
    // el borde de cada caja por ese lado
    const bordeA = horizontal ? (mas ? a.y + a.alto : a.y) : mas ? a.x + a.ancho : a.x;
    const bordeB = horizontal ? (mas ? b.y + b.alto : b.y) : mas ? b.x + b.ancho : b.x;
    let carril = mas ? Math.max(bordeA, bordeB) + hueco : Math.min(bordeA, bordeB) - hueco;
    for (let i = 0; i < 50; i++) {
      // las dos patas y el tramo largo
      const tramos: [Punto, Punto][] = horizontal
        ? [
            [[ax, bordeA], [ax, carril]],
            [[bx, bordeB], [bx, carril]],
            [[ax, carril], [bx, carril]],
          ]
        : [
            [[bordeA, ay], [carril, ay]],
            [[bordeB, by], [carril, by]],
            [[carril, ay], [carril, by]],
          ];
      const enPatas = obstaculos.some((c) => segmentoCruzaCaja(tramos[0][0], tramos[0][1], c) || segmentoCruzaCaja(tramos[1][0], tramos[1][1], c));
      if (enPatas) return undefined;
      // el carril, con aire: tampoco pegado a una pieza (a menos de medio hueco)
      const enCarril = obstaculos.filter((c) => segmentoCruzaCaja(tramos[2][0], tramos[2][1], c, -hueco / 2));
      if (!enCarril.length) {
        const coste = Math.abs(carril - bordeA) + Math.abs(carril - bordeB);
        return { lado, carril, coste };
      }
      carril = horizontal
        ? mas
          ? Math.max(...enCarril.map((c) => c.y + c.alto)) + hueco
          : Math.min(...enCarril.map((c) => c.y)) - hueco
        : mas
          ? Math.max(...enCarril.map((c) => c.x + c.ancho)) + hueco
          : Math.min(...enCarril.map((c) => c.x)) - hueco;
    }
    return undefined;
  };
  const opciones = (horizontal ? (["down", "up"] as const) : (["right", "left"] as const))
    .map(probar)
    .filter((o): o is { lado: Lado; carril: number; coste: number } => !!o)
    .sort((x, y) => x.coste - y.coste);
  return opciones[0] ? { lado: opciones[0].lado, carril: opciones[0].carril } : undefined;
};
