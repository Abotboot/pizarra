// Pruebas del imán al girar (2026-09-28, vendor/excalidraw/packages/excalidraw/
// element/pizarraGiro.ts). Se lanzan con `npm run probar:giro`:
//   node --experimental-strip-types --test scripts/probar-giro.mjs
//
// Si algo de esto falla, al girar una cosa no se queda recta (o se pega donde
// no debe, o los grados junto al ratón dicen otra cosa).

import assert from "node:assert/strict";
import { test } from "node:test";
import {
  PIZARRA_GIRO_IMAN,
  PIZARRA_GIRO_PASO,
  pizarraAnguloComun,
  pizarraGradosGiro,
  pizarraImanGiro,
} from "../vendor/excalidraw/packages/excalidraw/element/pizarraGiro.ts";

const G = Math.PI / 180;
const VUELTA = 2 * Math.PI;
const casi = (a, b, margen = 1e-9) => assert.ok(Math.abs(a - b) < margen, `${a} ≠ ${b}`);
/** El ángulo como lo guarda Excalidraw: de 0 a 2π. */
const normal = (a) => ((a % VUELTA) + VUELTA) % VUELTA;

test("el imán: 45° y 5°", () => {
  casi(PIZARRA_GIRO_PASO, 45 * G);
  casi(PIZARRA_GIRO_IMAN, 5 * G);
});

test("cerca de recto, de lado, boca abajo o en diagonal: se pega justo ahí", () => {
  for (const [girado, sale] of [
    [3, 0],
    [87, 90],
    [93, 90],
    [176, 180],
    [271, 270],
    [44, 45],
    [131, 135],
    [229, 225],
    [318, 315],
    [359, 0],
    [4.9, 0],
  ]) {
    const r = pizarraImanGiro(girado * G);
    assert.equal(r.pegado, true, `${girado}° se tenía que pegar`);
    casi(normal(r.angulo), normal(sale * G));
  }
});

test("lejos (5° o más) no se toca", () => {
  for (const girado of [5.1, 10, 23, 40, 50, 67.5, 100, 200, 300, 354]) {
    const r = pizarraImanGiro(girado * G);
    assert.equal(r.pegado, false, `${girado}° no se tenía que pegar`);
    casi(r.angulo, girado * G);
  }
});

test("ángulos negativos o de más de una vuelta", () => {
  const menos = pizarraImanGiro(-2 * G);
  assert.equal(menos.pegado, true);
  casi(normal(menos.angulo), 0);
  const mas = pizarraImanGiro((360 + 92) * G);
  assert.equal(mas.pegado, true);
  casi(normal(mas.angulo), 90 * G);
});

test("con referencia (varias cosas giradas antes 33°): se pega lo que se ve", () => {
  // giradas 10° más = 43° → se quedan a 45°: el giro pasa a 12°
  const r = pizarraImanGiro(10 * G, 33 * G);
  assert.equal(r.pegado, true);
  casi(r.angulo, 12 * G);
  // giradas −31° = 2° → vuelven a recto: el giro pasa a −33°
  const recto = pizarraImanGiro(-31 * G, 33 * G);
  assert.equal(recto.pegado, true);
  casi(normal(recto.angulo + 33 * G), 0);
});

test("con Mayúsculas (saltos de 15°): no se mueve, solo dice si es de 45°", () => {
  const treinta = pizarraImanGiro(30 * G, 0, true);
  assert.equal(treinta.pegado, false);
  casi(treinta.angulo, 30 * G);
  // el resto de Excalidraw deja errores diminutos: 45° «casi»
  const cuarenta = pizarraImanGiro(45 * G + 1e-12, 0, true);
  assert.equal(cuarenta.pegado, true);
  casi(cuarenta.angulo, 45 * G);
  // y un ángulo de 3° con Mayúsculas no se pega (no viene de sus saltos)
  assert.equal(pizarraImanGiro(3 * G, 0, true).pegado, false);
});

test("el ángulo común de varias cosas", () => {
  assert.equal(pizarraAnguloComun([]), 0);
  casi(pizarraAnguloComun([0.5, 0.5, 0.5]), 0.5);
  casi(pizarraAnguloComun([0, VUELTA]), 0);
  casi(pizarraAnguloComun([VUELTA - 1e-9, 0]), normal(VUELTA - 1e-9));
  assert.equal(pizarraAnguloComun([0.1, 0.2]), 0);
});

test("los grados junto al ratón", () => {
  assert.equal(pizarraGradosGiro(0), 0);
  assert.equal(pizarraGradosGiro(23.4 * G), 23);
  assert.equal(pizarraGradosGiro(359.6 * G), 0);
  assert.equal(pizarraGradosGiro(-90 * G), 270);
  assert.equal(pizarraGradosGiro(Math.PI / 4), 45);
  assert.equal(pizarraGradosGiro(VUELTA), 0);
});
