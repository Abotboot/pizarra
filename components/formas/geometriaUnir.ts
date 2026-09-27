/**
 * Las cuentas del «+» que se arrastra para unir formas (Plan 7), PURAS (sin
 * imports ni `enum`) para probarlas con node (`npm run probar:unir`). Qué lado
 * de cada forma usa la flecha, dónde sale la forma nueva del menú, dónde va el
 * menú y el letrero. Lo que toca Excalidraw (la flecha, el enganche) está en
 * vendor: `pizarraConectar`.
 *
 * Los lados son los de Excalidraw ("up", "right", "down", "left") y las cajas,
 * la de la forma SIN girar más su ángulo (girada sobre su centro, como
 * Excalidraw).
 */

export type Lado = "up" | "right" | "down" | "left";
export type Punto = readonly [number, number];
export type Caja = { x: number; y: number; ancho: number; alto: number };
export type CajaGirada = Caja & { angulo: number };

export const RUMBO: Record<Lado, Punto> = {
  up: [0, -1],
  right: [1, 0],
  down: [0, 1],
  left: [-1, 0],
};

/** Menos que esto (px de pantalla) entre pulsar y soltar es un clic. */
export const UMBRAL_ARRASTRE = 4;
/** Soltar a menos de esto (px de pantalla) de la forma de origen no hace nada. */
export const CERCA_DEL_ORIGEN = 40;
/** Lo que se aparta del origen una forma nueva que lo pisaría (px de la escena). */
export const APARTE = 40;

/** Girar un punto sobre un centro (la misma cuenta que `pointRotateRads`). */
export const girar = (p: Punto, c: Punto, angulo: number): Punto => {
  const cos = Math.cos(angulo);
  const sin = Math.sin(angulo);
  const x = p[0] - c[0];
  const y = p[1] - c[1];
  return [x * cos - y * sin + c[0], x * sin + y * cos + c[1]];
};

export const centroDe = (c: Caja): Punto => [c.x + c.ancho / 2, c.y + c.alto / 2];

/** El lado de una dirección (en los ejes de la pantalla o de la forma). */
const ladoDeDireccion = (dx: number, dy: number): Lado =>
  Math.abs(dx) >= Math.abs(dy) ? (dx >= 0 ? "right" : "left") : dy >= 0 ? "down" : "up";

/**
 * El «+» está en un lado de la caja RECTA (la de la pantalla); con la forma
 * girada, qué lado suyo es ese: el que más mira hacia allí.
 */
export const ladoLocal = (lado: Lado, angulo: number): Lado => {
  const [dx, dy] = girar(RUMBO[lado], [0, 0], -angulo);
  return ladoDeDireccion(dx, dy);
};

/** El lado de `caja` (girada) que mira hacia `punto`, a proporción de su tamaño. */
export const ladoQueMira = (caja: CajaGirada, punto: Punto): Lado => {
  const c = centroDe(caja);
  const [x, y] = girar(punto, c, -caja.angulo);
  return ladoDeDireccion((x - c[0]) / (caja.ancho || 1), (y - c[1]) / (caja.alto || 1));
};

/**
 * Por qué lado LLEGA la flecha a la forma de destino al soltar en `puntero`:
 * el lado más cercano al puntero (soltar en el borde izquierdo = por la
 * izquierda); en la zona del medio (la mitad central de la forma), el que
 * mira a la de origen, que es lo que se espera al soltar «en la forma».
 */
export const ladoDeLlegada = (destino: CajaGirada, puntero: Punto, centroOrigen: Punto): Lado => {
  const c = centroDe(destino);
  const [x, y] = girar(puntero, c, -destino.angulo);
  const u = (x - c[0]) / ((destino.ancho || 1) / 2);
  const v = (y - c[1]) / ((destino.alto || 1) / 2);
  if (Math.max(Math.abs(u), Math.abs(v)) < 0.5) return ladoQueMira(destino, centroOrigen);
  return ladoDeDireccion(u, v);
};

/** Una caja de ese tamaño centrada en un punto. */
export const cajaCentrada = (punto: Punto, ancho: number, alto: number): Caja => ({
  x: punto[0] - ancho / 2,
  y: punto[1] - alto / 2,
  ancho,
  alto,
});

const seSolapan = (a: Caja, b: Caja) =>
  a.x < b.x + b.ancho && b.x < a.x + a.ancho && a.y < b.y + b.alto && b.y < a.y + a.alto;

/**
 * Si la forma nueva pisaría la de origen (`origen`: su caja recta), se aparta
 * hacia donde se soltó hasta quedar a `APARTE` de ella. Si no, se queda.
 */
export const apartarDelOrigen = (nueva: Caja, origen: Caja, aparte = APARTE): Caja => {
  const holgada = { x: origen.x - aparte, y: origen.y - aparte, ancho: origen.ancho + 2 * aparte, alto: origen.alto + 2 * aparte };
  if (!seSolapan(nueva, holgada)) return nueva;
  const [cx, cy] = centroDe(nueva);
  const [ox, oy] = centroDe(origen);
  const lado = ladoDeDireccion((cx - ox) / (origen.ancho || 1), (cy - oy) / (origen.alto || 1));
  switch (lado) {
    case "right":
      return { ...nueva, x: origen.x + origen.ancho + aparte };
    case "left":
      return { ...nueva, x: origen.x - aparte - nueva.ancho };
    case "down":
      return { ...nueva, y: origen.y + origen.alto + aparte };
    case "up":
      return { ...nueva, y: origen.y - aparte - nueva.alto };
  }
};

/** ¿El puntero está encima de la caja de origen o a menos de `margen` de ella? */
export const sobreOrigen = (puntero: Punto, origen: Caja, margen: number) =>
  puntero[0] >= origen.x - margen &&
  puntero[0] <= origen.x + origen.ancho + margen &&
  puntero[1] >= origen.y - margen &&
  puntero[1] <= origen.y + origen.alto + margen;

/**
 * Dónde va una ventanita de `ancho × alto` junto al punto `p` (en pantalla):
 * abajo a la derecha, y si no cabe, al otro lado; nunca fuera del contenedor.
 */
export const colocarMenu = (
  p: Punto,
  ancho: number,
  alto: number,
  contenedor: { ancho: number; alto: number },
  margen = 8,
  separacion = 12,
): { left: number; top: number } => {
  let left = p[0] + separacion;
  if (left + ancho > contenedor.ancho - margen) left = p[0] - separacion - ancho;
  let top = p[1] + separacion;
  if (top + alto > contenedor.alto - margen) top = p[1] - separacion - alto;
  left = Math.min(Math.max(left, margen), Math.max(margen, contenedor.ancho - margen - ancho));
  top = Math.min(Math.max(top, margen), Math.max(margen, contenedor.alto - margen - alto));
  return { left: Math.round(left), top: Math.round(top) };
};

/**
 * Dónde va el letrero del «+» (`ancho × alto`, en pantalla) sin tapar nada de
 * `prohibidos` (la barra, el asa de girar, la forma): el primero de los sitios
 * de alrededor del «+» que no pise nada, empezando por los que se alejan de la
 * forma sin meterse en la vista previa; si todos pisan, el primero.
 */
export const colocarLetrero = (
  mas: Punto,
  radio: number,
  lado: Lado,
  ancho: number,
  alto: number,
  prohibidos: readonly Caja[],
  separacion = 6,
): { left: number; top: number } => {
  const d = radio + separacion;
  const [x, y] = mas;
  const aLaDerecha = { left: x + d, top: y - alto / 2 };
  const aLaIzquierda = { left: x - d - ancho, top: y - alto / 2 };
  const encima = { left: x - ancho / 2, top: y - d - alto };
  const debajo = { left: x - ancho / 2, top: y + d };
  // pegados al «+» por su lado de fuera (el letrero no se mete en la forma)
  const debajoHaciaFuera =
    lado === "right" ? { left: x - radio, top: y + d } : { left: x + radio - ancho, top: y + d };
  const encimaHaciaFuera =
    lado === "right" ? { left: x - radio, top: y - d - alto } : { left: x + radio - ancho, top: y - d - alto };
  const orden =
    lado === "right" || lado === "left"
      ? [debajoHaciaFuera, encimaHaciaFuera, lado === "right" ? aLaDerecha : aLaIzquierda, debajo, encima]
      : [aLaDerecha, aLaIzquierda, lado === "down" ? debajo : encima];
  const libre = orden.find(
    (s) => !prohibidos.some((p) => seSolapan({ x: s.left, y: s.top, ancho, alto }, p)),
  );
  const sitio = libre ?? orden[0];
  return { left: Math.round(sitio.left), top: Math.round(sitio.top) };
};

/**
 * El radio de las esquinas redondeadas de Excalidraw (el «adaptativo»): un
 * cuarto del lado corto, como mucho 32.
 */
export const radioEsquina = (ladoCorto: number) => (ladoCorto < 128 ? ladoCorto * 0.25 : 32);
