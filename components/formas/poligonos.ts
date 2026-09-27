/**
 * Las formas «de dibujo» de la cuadrícula de Formas (Plan 6): los puntos de su
 * contorno. Para Excalidraw son líneas cerradas (el último punto = el primero),
 * y así las rellena (`isPathALoop`).
 *
 * PURO: sin imports ni `enum`, para probarlo con node
 * (`npm run probar:poligonos`). El corazón no está aquí: es el de «formas
 * perfectas» (`puntosCorazon`, en formasPerfectas/reconocer.ts).
 *
 * Cada forma se describe en una caja de 1 × 1 y LLENA la caja entera (toca los
 * cuatro lados): así sale del tamaño que se arrastra, como en Miro.
 */

export type Punto = readonly [number, number];

export type FormaDibujo =
  | "triangulo"
  | "pentagono"
  | "hexagono"
  | "estrella"
  | "flechaGruesa"
  | "bocadillo"
  | "nube";

export const FORMAS_DIBUJO: readonly FormaDibujo[] = [
  "triangulo",
  "pentagono",
  "hexagono",
  "estrella",
  "flechaGruesa",
  "bocadillo",
  "nube",
];

/** Estira unos puntos para que llenen justo la caja de 1 × 1. */
const llenarCaja = (puntos: readonly Punto[]): Punto[] => {
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const [x, y] of puntos) {
    x0 = Math.min(x0, x);
    y0 = Math.min(y0, y);
    x1 = Math.max(x1, x);
    y1 = Math.max(y1, y);
  }
  const ancho = x1 - x0 || 1;
  const alto = y1 - y0 || 1;
  return puntos.map(([x, y]) => [(x - x0) / ancho, (y - y0) / alto] as Punto);
};

/** Un polígono regular de `lados`, con el primer vértice en el ángulo dado. */
const regular = (lados: number, anguloInicial: number): Punto[] =>
  Array.from({ length: lados }, (_, i) => {
    const a = anguloInicial + (i * 2 * Math.PI) / lados;
    return [Math.cos(a), Math.sin(a)] as Punto;
  });

/** Cierra el contorno repitiendo el primer punto al final. */
const cerrar = (puntos: readonly Punto[]): Punto[] => [...puntos, puntos[0]];

/** Un cuarto de elipse (esquina redondeada), sin sus extremos repetidos. */
const esquina = (
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  desde: number,
  pasos = 6,
): Punto[] =>
  Array.from({ length: pasos + 1 }, (_, i) => {
    const a = desde + (i * Math.PI) / 2 / pasos;
    return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)] as Punto;
  });

const ARRIBA = -Math.PI / 2;

const CONTORNOS: Record<FormaDibujo, () => Punto[]> = {
  triangulo: () => [
    [0.5, 0],
    [1, 1],
    [0, 1],
  ],
  pentagono: () => llenarCaja(regular(5, ARRIBA)),
  // con los lados de arriba y abajo planos, como el de Miro
  hexagono: () => llenarCaja(regular(6, 0)),
  estrella: () => {
    // estrella de 5 puntas «de verdad»: el radio de dentro es el de un
    // pentagrama (0,382 del de fuera)
    const puntos: Punto[] = [];
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 1 : 0.382;
      const a = ARRIBA + (i * Math.PI) / 5;
      puntos.push([r * Math.cos(a), r * Math.sin(a)]);
    }
    return llenarCaja(puntos);
  },
  flechaGruesa: () => [
    [0, 0.28],
    [0.6, 0.28],
    [0.6, 0],
    [1, 0.5],
    [0.6, 1],
    [0.6, 0.72],
    [0, 0.72],
  ],
  bocadillo: () => {
    // caja redondeada con el pico abajo a la izquierda
    const r = 0.12;
    const bajo = 0.78;
    return [
      ...esquina(r, r, r, r, Math.PI),
      ...esquina(1 - r, r, r, r, -Math.PI / 2),
      ...esquina(1 - r, bajo - r, r, r, 0),
      [0.4, bajo],
      [0.14, 1],
      [0.22, bajo],
      ...esquina(r, bajo - r, r, r, Math.PI / 2),
    ];
  },
  nube: () => {
    // 8 «bultos»: el radio sube y baja con |sen|, que deja las puntas hacia
    // dentro, como el borde de una nube dibujada
    const pasos = 96;
    const puntos: Punto[] = [];
    for (let i = 0; i < pasos; i++) {
      const a = (i * 2 * Math.PI) / pasos;
      const r = 0.84 + 0.16 * Math.abs(Math.sin(4 * a));
      puntos.push([r * Math.cos(a) * 1.25, r * Math.sin(a)]);
    }
    return llenarCaja(puntos);
  },
};

/** El contorno CERRADO de una forma en la caja de 1 × 1. */
export const contornoUnidad = (forma: FormaDibujo): Punto[] =>
  cerrar(CONTORNOS[forma]());

/** El contorno CERRADO de una forma dentro de una caja de la escena. */
export const contornoEnCaja = (
  forma: FormaDibujo,
  x: number,
  y: number,
  ancho: number,
  alto: number,
): Punto[] =>
  contornoUnidad(forma).map(([u, v]) => [x + u * ancho, y + v * alto] as Punto);

/**
 * Unos puntos cualesquiera (p. ej. el corazón de «formas perfectas», que no
 * llena del todo su caja), estirados para llenar justo la caja dada y cerrados.
 */
export const ajustarACaja = (
  puntos: readonly Punto[],
  x: number,
  y: number,
  ancho: number,
  alto: number,
): Punto[] => {
  const abiertos =
    puntos.length > 1 &&
    puntos[0][0] === puntos[puntos.length - 1][0] &&
    puntos[0][1] === puntos[puntos.length - 1][1]
      ? puntos.slice(0, -1)
      : puntos;
  return cerrar(llenarCaja(abiertos)).map(
    ([u, v]) => [x + u * ancho, y + v * alto] as Punto,
  );
};

export const esFormaDibujo =(valor: unknown): valor is FormaDibujo =>
  typeof valor === "string" && (FORMAS_DIBUJO as readonly string[]).includes(valor);
