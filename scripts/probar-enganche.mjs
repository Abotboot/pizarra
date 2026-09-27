// Pruebas de la geometría con la que las flechas se enganchan a las 8 formas de
// dibujo (Plan 7, vendor/excalidraw/packages/excalidraw/element/pizarraPoligono.ts).
// Se lanzan con `npm run probar:enganche`:
//   node --experimental-strip-types --test scripts/probar-enganche.mjs
//
// Lo que tiene que salir bien para que la punta de una flecha toque el
// CONTORNO de verdad: la distancia al borde, dentro/fuera en formas cóncavas
// (estrella, corazón), los cortes de un segmento con el borde y el borde
// ensanchado (el hueco entre la punta y la forma).

import assert from "node:assert/strict";
import { test } from "node:test";
import {
  pizarraAreaConSigno,
  pizarraBordeEnRayo,
  pizarraCortesConPoligono,
  pizarraDentroDePoligono,
  pizarraDistanciaAPoligono,
  pizarraEnsancharPoligono,
  pizarraMasCercano,
  pizarraSinRepetidos,
} from "../vendor/excalidraw/packages/excalidraw/element/pizarraPoligono.ts";
import { contornoEnCaja, FORMAS_DIBUJO } from "../components/formas/poligonos.ts";

const casi = (a, b, margen = 1e-6) =>
  assert.ok(Math.abs(a - b) < margen, `${a} ≠ ${b}`);

// un cuadrado de 100 cerrado como las formas (el último = el primero)
const CUADRADO = [
  [0, 0],
  [100, 0],
  [100, 100],
  [0, 100],
  [0, 0],
];
// una estrella de 5 puntas, cóncava
const ESTRELLA = Array.from({ length: 10 }, (_, i) => {
  const r = i % 2 ? 40 : 100;
  const a = -Math.PI / 2 + (i * Math.PI) / 5;
  return [r * Math.cos(a), r * Math.sin(a)];
});

test("sin repetidos: quita el cierre y los puntos dobles", () => {
  assert.equal(pizarraSinRepetidos(CUADRADO).length, 4);
  assert.equal(
    pizarraSinRepetidos([[0, 0], [0, 0], [5, 0], [5, 5], [0, 0]]).length,
    3,
  );
});

test("distancia al contorno, dentro y fuera", () => {
  casi(pizarraDistanciaAPoligono(CUADRADO, [50, 50]), 50);
  casi(pizarraDistanciaAPoligono(CUADRADO, [-10, 50]), 10);
  casi(pizarraDistanciaAPoligono(CUADRADO, [110, 110]), Math.hypot(10, 10));
  casi(pizarraDistanciaAPoligono(CUADRADO, [100, 30]), 0);
});

test("dentro/fuera en una forma cóncava", () => {
  assert.equal(pizarraDentroDePoligono(ESTRELLA, [0, 0]), true);
  assert.equal(pizarraDentroDePoligono(ESTRELLA, [0, -90]), true); // en la punta
  // entre dos puntas (el hueco de la estrella): fuera aunque esté en su caja
  const hueco = [60 * Math.cos(-Math.PI / 2 + Math.PI / 5), 60 * Math.sin(-Math.PI / 2 + Math.PI / 5)];
  assert.equal(pizarraDentroDePoligono(ESTRELLA, hueco), false);
  assert.equal(pizarraDentroDePoligono(ESTRELLA, [200, 0]), false);
});

test("cortes de un segmento: ordenados desde el principio y sin repetidos", () => {
  const cortes = pizarraCortesConPoligono(CUADRADO, [-50, 50], [150, 50]);
  assert.equal(cortes.length, 2);
  casi(cortes[0][0], 0);
  casi(cortes[1][0], 100);
  // por una esquina: un solo corte, no dos
  const esquina = pizarraCortesConPoligono(CUADRADO, [-50, -50], [0, 0]);
  assert.equal(esquina.length, 1);
  // sin tocarla
  assert.equal(pizarraCortesConPoligono(CUADRADO, [200, 0], [300, 0]).length, 0);
});

test("borde en un rayo: el más exterior", () => {
  const derecha = pizarraBordeEnRayo(CUADRADO, [50, 50], 1, 0);
  casi(derecha[0], 100);
  casi(derecha[1], 50);
  const arriba = pizarraBordeEnRayo(ESTRELLA, [0, 0], 0, -1);
  casi(arriba[1], -100); // la punta de arriba, no el hueco
  assert.equal(pizarraBordeEnRayo(CUADRADO, [50, 50], 0, 0), null);
});

test("ensanchar: los lados se apartan justo d", () => {
  const ancho = pizarraEnsancharPoligono(CUADRADO, 10);
  assert.equal(ancho.length, 4);
  // un cuadrado ensanchado 10 es otro de 120 (esquinas a 90°: sin límite)
  const xs = ancho.map(([x]) => x);
  const ys = ancho.map(([, y]) => y);
  casi(Math.min(...xs), -10);
  casi(Math.max(...xs), 110);
  casi(Math.min(...ys), -10);
  casi(Math.max(...ys), 110);
  // da igual hacia dónde gire el contorno
  const alReves = pizarraEnsancharPoligono([...CUADRADO].reverse(), 10);
  casi(Math.min(...alReves.map(([x]) => x)), -10);
  // un punto a 5 del borde, fuera del original pero dentro del ensanchado
  assert.equal(pizarraDentroDePoligono(CUADRADO, [-5, 50]), false);
  assert.equal(pizarraDentroDePoligono(ancho, [-5, 50]), true);
});

test("ensanchar una punta aguda no la dispara (límite 2×d)", () => {
  const ancha = pizarraEnsancharPoligono(ESTRELLA, 10);
  const punta = ancha[0]; // la de arriba
  const salida = Math.hypot(punta[0], punta[1]) - 100;
  assert.ok(salida <= 20 + 1e-6, `la punta sale ${salida}`);
  assert.ok(salida >= 10 - 1e-6);
});

test("más cercano", () => {
  assert.deepEqual(pizarraMasCercano([[0, 0], [10, 0], [3, 0]], [4, 1]), [3, 0]);
  assert.equal(pizarraMasCercano([], [0, 0]), null);
});

test("las 8 formas de dibujo: su borde se encuentra desde el centro en las 4 direcciones", () => {
  for (const id of FORMAS_DIBUJO) {
    const puntos = contornoEnCaja(id, 0, 0, 200, 120);
    const centro = [100, 60];
    assert.ok(Math.abs(pizarraAreaConSigno(pizarraSinRepetidos(puntos))) > 1, id);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const borde = pizarraBordeEnRayo(puntos, centro, dx, dy);
      assert.ok(borde, `${id} sin borde hacia ${dx},${dy}`);
      casi(pizarraDistanciaAPoligono(puntos, borde), 0, 1e-6);
      // dentro de su caja
      assert.ok(borde[0] >= -1e-6 && borde[0] <= 200 + 1e-6, id);
      assert.ok(borde[1] >= -1e-6 && borde[1] <= 120 + 1e-6, id);
    }
    // ensanchada 8: todo el contorno original queda dentro (a ≥ ~8 del nuevo)
    const ancha = pizarraEnsancharPoligono(puntos, 8);
    for (const p of pizarraSinRepetidos(puntos)) {
      assert.ok(pizarraDistanciaAPoligono(ancha, p) > 3, `${id}: ensanchado pisa el contorno`);
    }
  }
});
