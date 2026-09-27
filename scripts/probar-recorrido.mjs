// Pruebas del recorrido de una flecha, con el que su texto se desliza a lo
// largo de ella (Plan 7, vendor/excalidraw/packages/excalidraw/element/
// pizarraRecorrido.ts). Se lanzan con `npm run probar:recorrido`:
//   node --experimental-strip-types --test scripts/probar-recorrido.mjs
//
// Si algo de esto falla, el texto se va de la flecha al arrastrarlo o salta al
// soltarlo.

import assert from "node:assert/strict";
import { test } from "node:test";
import {
  PIZARRA_TEXTO_MAXIMO,
  PIZARRA_TEXTO_MINIMO,
  pizarraFraccionGuardada,
  pizarraFraccionMasCercana,
  pizarraLargosAcumulados,
  pizarraLimitarFraccion,
  pizarraMuestrearBezier,
  pizarraPuntoEnFraccion,
} from "../vendor/excalidraw/packages/excalidraw/element/pizarraRecorrido.ts";

const casi = (a, b, margen = 1e-9) => assert.ok(Math.abs(a - b) < margen, `${a} ≠ ${b}`);

// una flecha en codo: 100 a la derecha, 50 abajo, 100 a la derecha (largo 250)
const CODO = [
  [0, 0],
  [100, 0],
  [100, 50],
  [200, 50],
];

test("largos acumulados", () => {
  assert.deepEqual(pizarraLargosAcumulados(CODO), [0, 100, 150, 250]);
});

test("punto en una fracción del largo", () => {
  assert.deepEqual(pizarraPuntoEnFraccion(CODO, 0), [0, 0]);
  assert.deepEqual(pizarraPuntoEnFraccion(CODO, 1), [200, 50]);
  assert.deepEqual(pizarraPuntoEnFraccion(CODO, 0.5), [100, 25]); // 125 de 250
  assert.deepEqual(pizarraPuntoEnFraccion(CODO, 0.2), [50, 0]);
  // fuera de rango: a la punta
  assert.deepEqual(pizarraPuntoEnFraccion(CODO, 7), [200, 50]);
  // con tramos de largo 0 (puntos repetidos) no se rompe
  assert.deepEqual(pizarraPuntoEnFraccion([[0, 0], [0, 0], [10, 0]], 0.5), [5, 0]);
});

test("fracción más cercana: la vuelta de punto en fracción", () => {
  for (const f of [0.05, 0.2, 0.5, 0.63, 0.95]) {
    const p = pizarraPuntoEnFraccion(CODO, f);
    casi(pizarraFraccionMasCercana(CODO, p), f, 1e-9);
  }
  // un punto fuera de la flecha se proyecta: encima del primer tramo
  casi(pizarraFraccionMasCercana(CODO, [50, -30]), 0.2);
  assert.equal(pizarraFraccionMasCercana([[3, 3]], [0, 0]), 0.5);
});

test("fracción guardada: solo números, y limitada a 5 %–95 %", () => {
  assert.equal(pizarraFraccionGuardada(undefined), null);
  assert.equal(pizarraFraccionGuardada({}), null);
  assert.equal(pizarraFraccionGuardada({ pizarraPosicionTexto: "0.3" }), null);
  assert.equal(pizarraFraccionGuardada({ pizarraPosicionTexto: Number.NaN }), null);
  assert.equal(pizarraFraccionGuardada({ pizarraPosicionTexto: 0.3 }), 0.3);
  assert.equal(pizarraFraccionGuardada({ pizarraPosicionTexto: 0 }), PIZARRA_TEXTO_MINIMO);
  assert.equal(pizarraFraccionGuardada({ pizarraPosicionTexto: 2 }), PIZARRA_TEXTO_MAXIMO);
  assert.equal(pizarraLimitarFraccion(0.5), 0.5);
});

test("Bézier: de p0 a p3, con la cuenta de getBezierXY", () => {
  const p0 = [0, 0];
  const p1 = [0, 100];
  const p2 = [100, 100];
  const p3 = [100, 0];
  const puntos = pizarraMuestrearBezier(p0, p1, p2, p3, 10);
  assert.equal(puntos.length, 11);
  assert.deepEqual(puntos[0], [0, 0]);
  assert.deepEqual(puntos[10], [100, 0]);
  // en el medio: (50, 75), la cumbre de esta curva
  casi(puntos[5][0], 50);
  casi(puntos[5][1], 75);
});
