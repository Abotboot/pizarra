// Pruebas de las formas «de dibujo» de la cuadrícula de Formas (Plan 6,
// components/formas/poligonos.ts) y del corazón que reutilizan (el de «formas
// perfectas»). Se lanzan con `npm run probar:poligonos`:
//   node --experimental-strip-types --test scripts/probar-poligonos.mjs
//
// Lo que Excalidraw necesita para tratarlas como una forma: que estén CERRADAS
// (último punto = primero, así las rellena) y sin puntos repetidos seguidos
// (un tramo de largo 0 rompe el cálculo de su contorno). Y lo que necesita la
// Pizarra: que llenen justo la caja que se arrastra, a cualquier tamaño.

import assert from "node:assert/strict";
import { test } from "node:test";
import {
  FORMAS_DIBUJO,
  ajustarACaja,
  contornoEnCaja,
  contornoUnidad,
  esFormaDibujo,
} from "../components/formas/poligonos.ts";
import { puntosCorazon } from "../components/formasPerfectas/reconocer.ts";

const CASI = 1e-9;

const caja = (puntos) => {
  const xs = puntos.map(([x]) => x);
  const ys = puntos.map(([, y]) => y);
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
};

/** Área con signo (fórmula del cordón): distinta de 0 = no es una raya. */
const area = (puntos) => {
  let suma = 0;
  for (let i = 1; i < puntos.length; i++) {
    const [x0, y0] = puntos[i - 1];
    const [x1, y1] = puntos[i];
    suma += x0 * y1 - x1 * y0;
  }
  return suma / 2;
};

const comprobar = (nombre, puntos, [x, y, ancho, alto]) => {
  assert.ok(puntos.length >= 4, `${nombre}: al menos 3 vértices y el cierre`);
  assert.deepEqual(puntos[0], puntos[puntos.length - 1], `${nombre}: cerrada`);
  for (let i = 1; i < puntos.length; i++) {
    const [ax, ay] = puntos[i - 1];
    const [bx, by] = puntos[i];
    assert.ok(
      Math.hypot(bx - ax, by - ay) > CASI,
      `${nombre}: sin puntos repetidos seguidos (en ${i})`,
    );
  }
  for (const [px, py] of puntos) {
    assert.ok(Number.isFinite(px) && Number.isFinite(py), `${nombre}: números`);
  }
  const [x0, y0, x1, y1] = caja(puntos);
  const tolerancia = Math.max(ancho, alto) * 1e-9;
  assert.ok(Math.abs(x0 - x) < tolerancia, `${nombre}: toca la izquierda`);
  assert.ok(Math.abs(y0 - y) < tolerancia, `${nombre}: toca arriba`);
  assert.ok(Math.abs(x1 - (x + ancho)) < tolerancia, `${nombre}: toca la derecha`);
  assert.ok(Math.abs(y1 - (y + alto)) < tolerancia, `${nombre}: toca abajo`);
  assert.ok(Math.abs(area(puntos)) > ancho * alto * 0.2, `${nombre}: tiene área`);
};

const CAJAS = [
  [0, 0, 1, 1],
  [120, -40, 160, 100],
  [-500, 300, 2, 3], // diminuta
  [1e5, 1e5, 4000, 250], // enorme y apaisada
  [10, 10, 30, 900], // muy alta
];

test("cada forma: cerrada, sin repetidos, llena su caja y tiene área", () => {
  for (const forma of FORMAS_DIBUJO) {
    comprobar(`${forma} (unidad)`, contornoUnidad(forma), [0, 0, 1, 1]);
    for (const c of CAJAS) {
      comprobar(`${forma} en ${c.join("×")}`, contornoEnCaja(forma, ...c), c);
    }
  }
});

test("el corazón de «formas perfectas», estirado a su caja con ajustarACaja", () => {
  const unidad = puntosCorazon(0, 0, 1, 1);
  for (const c of CAJAS) {
    comprobar(`corazón en ${c.join("×")}`, ajustarACaja(unidad, ...c), c);
  }
  // si ya viene cerrado, no se repite el cierre
  const cerrado = ajustarACaja([...unidad, unidad[0]], 0, 0, 1, 1);
  assert.equal(cerrado.length, unidad.length + 1);
});

test("las formas que se reconocen y las que no", () => {
  for (const forma of FORMAS_DIBUJO) {
    assert.ok(esFormaDibujo(forma), forma);
  }
  for (const otra of ["corazon", "rectangulo", "", null, 3, "Triangulo"]) {
    assert.equal(esFormaDibujo(otra), false, String(otra));
  }
});

test("detalles de cada una", () => {
  // la estrella: 5 puntas (10 vértices + cierre)
  assert.equal(contornoUnidad("estrella").length, 11);
  // el triángulo: la punta arriba, en el centro
  assert.deepEqual(contornoUnidad("triangulo")[0], [0.5, 0]);
  // el hexágono: planos arriba y abajo (dos vértices con y = 0)
  const arriba = contornoUnidad("hexagono").slice(0, -1).filter(([, y]) => Math.abs(y) < CASI);
  assert.equal(arriba.length, 2);
  // la flecha: la punta a la derecha, a media altura
  assert.ok(contornoUnidad("flechaGruesa").some(([x, y]) => x === 1 && y === 0.5));
  // el bocadillo: su pico es lo más bajo, y a la izquierda
  const bocadillo = contornoUnidad("bocadillo");
  const pico = bocadillo.reduce((a, b) => (b[1] > a[1] ? b : a));
  assert.ok(pico[1] === 1 && pico[0] < 0.5);
});
