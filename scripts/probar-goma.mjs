// Pruebas del borrador «A trozos» (Plan 17, 2026-09-30, vendor/excalidraw/
// packages/excalidraw/element/pizarraGoma.ts). Se lanzan con `npm run probar:goma`:
//   node --experimental-strip-types --test scripts/probar-goma.mjs
//
// Si algo de esto falla, la goma se lleva de más o de menos (o deja trozos de
// un punto, o cambia lo que no ha tocado).

import assert from "node:assert/strict";
import { test } from "node:test";
import {
  pizarraGomaAbsolutos,
  pizarraGomaDensificar,
  pizarraGomaIndices,
  pizarraGomaMarcar,
  pizarraGomaTrozos,
} from "../vendor/excalidraw/packages/excalidraw/element/pizarraGoma.ts";

const casi = (a, b, margen = 1e-9) => assert.ok(Math.abs(a - b) < margen, `${a} ≠ ${b}`);

/** Una raya horizontal de 0 a 100 con un punto cada 10 (11 puntos). */
const raya = () => Array.from({ length: 11 }, (_, i) => [i * 10, 0]);

test("densificar: ningún hueco mayor que el paso, y los de verdad marcados", () => {
  const { puntos, original } = pizarraGomaDensificar([[0, 0], [10, 0]], null, 2);
  for (let i = 1; i < puntos.length; i++) {
    assert.ok(puntos[i][0] - puntos[i - 1][0] <= 2 + 1e-9);
  }
  assert.deepEqual([...original], [1, 0, 0, 0, 0, 1]);
  casi(puntos.at(-1)[0], 10);
});

test("densificar reparte las presiones", () => {
  const { presiones } = pizarraGomaDensificar([[0, 0], [10, 0]], [0, 1], 5);
  assert.deepEqual(presiones.map((p) => Math.round(p * 100) / 100), [0, 0.5, 1]);
});

test("una pasada por el medio parte la raya en dos", () => {
  const { puntos, original } = pizarraGomaDensificar(raya(), null, 1);
  const quitar = new Uint8Array(puntos.length);
  // la goma baja de arriba abajo por x = 50, radio 5
  assert.equal(pizarraGomaMarcar(puntos, quitar, [50, -20], [50, 20], 5), true);
  const trozos = pizarraGomaTrozos(quitar);
  assert.equal(trozos.length, 2);
  // el primero acaba justo antes de 45, el segundo empieza justo después de 55
  const [a, b] = trozos;
  assert.ok(puntos[a[1]][0] < 45 && puntos[a[1]][0] >= 44);
  assert.ok(puntos[b[0]][0] > 55 && puntos[b[0]][0] <= 56);
  // cada trozo lleva sus puntas y, entre medias, solo los del trazo de verdad
  const indices = pizarraGomaIndices(a[0], a[1], original);
  assert.equal(indices[0], a[0]);
  assert.equal(indices.at(-1), a[1]);
  for (const i of indices.slice(1, -1)) assert.equal(original[i], 1);
  assert.deepEqual(indices.slice(0, -1).map((i) => puntos[i][0]), [0, 10, 20, 30, 40]);
});

test("lo que no toca, no cambia", () => {
  const { puntos } = pizarraGomaDensificar(raya(), null, 1);
  const quitar = new Uint8Array(puntos.length);
  assert.equal(pizarraGomaMarcar(puntos, quitar, [50, 30], [60, 30], 5), false);
  assert.deepEqual(pizarraGomaTrozos(quitar), [[0, puntos.length - 1]]);
});

test("borrar una punta deja un solo trozo; borrarlo todo, ninguno", () => {
  const { puntos } = pizarraGomaDensificar(raya(), null, 1);
  const quitar = new Uint8Array(puntos.length);
  pizarraGomaMarcar(puntos, quitar, [0, -10], [0, 10], 5);
  assert.equal(pizarraGomaTrozos(quitar).length, 1);
  pizarraGomaMarcar(puntos, quitar, [0, 0], [100, 0], 5);
  assert.deepEqual(pizarraGomaTrozos(quitar), []);
});

test("un punto suelto no es un trozo", () => {
  const quitar = Uint8Array.from([1, 0, 1, 0, 0, 1]);
  assert.deepEqual(pizarraGomaTrozos(quitar), [[3, 4]]);
});

test("se acumula: cada tramo solo mira lo suyo", () => {
  const { puntos } = pizarraGomaDensificar(raya(), null, 1);
  const quitar = new Uint8Array(puntos.length);
  pizarraGomaMarcar(puntos, quitar, [20, -10], [20, 10], 3);
  pizarraGomaMarcar(puntos, quitar, [80, -10], [80, 10], 3);
  assert.equal(pizarraGomaTrozos(quitar).length, 3);
});

test("absolutos: relativos a x, y y girados alrededor del centro", () => {
  assert.deepEqual(pizarraGomaAbsolutos(100, 50, [[0, 0], [10, 0]], 0, 0, 0), [
    [100, 50],
    [110, 50],
  ]);
  // media vuelta alrededor de (105, 50): los extremos se cambian de sitio
  const girados = pizarraGomaAbsolutos(100, 50, [[0, 0], [10, 0]], Math.PI, 105, 50);
  casi(girados[0][0], 110);
  casi(girados[0][1], 50);
  casi(girados[1][0], 100);
});
