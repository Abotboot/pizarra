// Pruebas del imán para poner recta una flecha o una línea (2026-10-06, vendor/
// excalidraw/packages/excalidraw/element/pizarraImanRecta.ts). Se lanzan con
// `npm run probar:iman-recta`:
//   node --experimental-strip-types --test scripts/probar-iman-recta.mjs
//
// Si algo de esto falla, una flecha no se queda recta al soltarla cerca de
// horizontal, vertical o diagonal (o se pega donde no debe, o queda torcida un
// pelín: horizontal y vertical tienen que ser EXACTAS).

import assert from "node:assert/strict";
import { test } from "node:test";
import {
  PIZARRA_IMAN_RECTA_GRADOS,
  PIZARRA_IMAN_RECTA_PASO,
  pizarraImanRecta,
  pizarraTramoRecto,
} from "../vendor/excalidraw/packages/excalidraw/element/pizarraImanRecta.ts";

const G = Math.PI / 180;
const casi = (a, b, margen = 1e-9) => assert.ok(Math.abs(a - b) < margen, `${a} ≠ ${b}`);
/** El punto a `largo` del origen, con el ángulo dado (en grados, como la pantalla: y hacia abajo). */
const punto = (origen, grados, largo) => [
  origen[0] + Math.cos(grados * G) * largo,
  origen[1] + Math.sin(grados * G) * largo,
];

test("el imán: 45° y 5°", () => {
  casi(PIZARRA_IMAN_RECTA_PASO, 45 * G);
  casi(PIZARRA_IMAN_RECTA_GRADOS, 5 * G);
});

test("las 8 direcciones, a ±3°: se pega justo (horizontal y vertical, EXACTAS)", () => {
  const origen = [100.3, -40.7];
  for (let k = 0; k < 8; k++) {
    for (const desvio of [-3, 3]) {
      const destino = punto(origen, k * 45 + desvio, 300);
      const r = pizarraImanRecta(destino, [origen]);
      assert.equal(r.pegado, true, `dirección ${k * 45}°, desvío ${desvio}°`);
      if (k % 4 === 0) assert.equal(r.punto[1], origen[1], `horizontal ${k * 45}°: y exacta`);
      else if (k % 4 === 2) assert.equal(r.punto[0], origen[0], `vertical ${k * 45}°: x exacta`);
      else casi(Math.abs(r.punto[0] - origen[0]), Math.abs(r.punto[1] - origen[1]), 1e-9);
    }
  }
});

test("queda donde el ratón, en la recta (proyecta, no gira)", () => {
  const origen = [0, 0];
  const destino = [300, 10]; // ~1,9° de la horizontal
  const r = pizarraImanRecta(destino, [origen]);
  assert.deepEqual(r.punto, [300, 0]);
  // y nunca se mueve más de largo · sen(5°)
  const largo = Math.hypot(...destino);
  assert.ok(Math.hypot(r.punto[0] - destino[0], r.punto[1] - destino[1]) <= largo * Math.sin(5 * G) + 1e-9);
});

test("lejos de una dirección, no toca nada", () => {
  const origen = [10, 10];
  for (const grados of [5.1, 10, 22.5, 30, 40, 50.1, 67.5, 95.1, 112.5]) {
    const destino = punto(origen, grados, 250);
    const r = pizarraImanRecta(destino, [origen]);
    assert.equal(r.pegado, false, `${grados}°`);
    assert.deepEqual(r.punto, destino, `${grados}° no se mueve`);
  }
});

test("el límite: 4,99° se pega y 5,01° no", () => {
  const origen = [0, 0];
  assert.equal(pizarraImanRecta(punto(origen, 4.99, 400), [origen]).pegado, true);
  assert.equal(pizarraImanRecta(punto(origen, 5.01, 400), [origen]).pegado, false);
  assert.equal(pizarraImanRecta(punto(origen, 45 - 4.99, 400), [origen]).pegado, true);
  assert.equal(pizarraImanRecta(punto(origen, 45 - 5.01, 400), [origen]).pegado, false);
});

test("la vuelta por ±180° y los cuatro cuadrantes", () => {
  const origen = [-20, 35];
  for (const [grados, esperado] of [
    [177, "h"],
    [-177, "h"],
    [183, "h"],
    [-3, "h"],
    [87, "v"],
    [-87, "v"],
    [93, "v"],
    [-93, "v"],
    [42, "d"],
    [138, "d"],
    [-42, "d"],
    [-138, "d"],
  ]) {
    const r = pizarraImanRecta(punto(origen, grados, 220), [origen]);
    assert.equal(r.pegado, true, `${grados}°`);
    assert.equal(pizarraTramoRecto(origen, r.punto)?.eje, esperado, `${grados}°`);
  }
});

test("longitud cero: sin NaN y sin pegarse", () => {
  const r = pizarraImanRecta([5, 5], [[5, 5]]);
  assert.equal(r.pegado, false);
  assert.deepEqual(r.punto, [5, 5]);
  assert.equal(pizarraTramoRecto([5, 5], [5, 5]), null);
  // y sin referencias
  assert.deepEqual(pizarraImanRecta([1, 2], []), { punto: [1, 2], pegado: false });
});

test("un punto del medio: pegado a las dos (cruce) con horizontal y vertical EXACTOS", () => {
  // A y B son sus vecinos; el vértice, cerca de (100, 0): de A sale casi horizontal
  // y de B baja casi vertical
  const A = [0, 0];
  const B = [101, 200];
  const r = pizarraImanRecta([100, 3], [A, B]);
  assert.equal(r.pegado, true);
  assert.equal(r.punto[1], A[1], "horizontal con A");
  assert.equal(r.punto[0], B[0], "vertical con B");
});

test("un punto del medio: solo vale una de las dos", () => {
  const A = [0, 0];
  const B = [100, 200];
  const r = pizarraImanRecta([300, 3], [A, B]); // de A, casi horizontal; de B, torcida
  assert.deepEqual(r.punto, [300, 0]);
});

test("dos paralelas: gana la de menos desvío", () => {
  const r = pizarraImanRecta([300, 1], [[0, 0], [0, 3]]);
  assert.deepEqual(r.punto, [300, 0]);
});

test("dos diagonales que se cruzan: las dos quedan rectas", () => {
  // de A (0,0) baja a 45°; de B (200,0) baja a 135°: se cruzan en (100, 100)
  const r = pizarraImanRecta([101, 99], [[0, 0], [200, 0]]);
  assert.equal(r.pegado, true);
  casi(r.punto[0], 100);
  casi(r.punto[1], 100);
});

test("diagonal con horizontal y con vertical: el cruce sale justo", () => {
  // A (0,0) diagonal ↘ y B (300, 100) horizontal: se cruzan en (100, 100)
  const r = pizarraImanRecta([102, 99], [[0, 0], [300, 100]]);
  assert.equal(r.punto[1], 100, "horizontal con B: y exacta");
  casi(r.punto[0], 100);
  // A (0,0) diagonal ↘ y B (100, 300) vertical: se cruzan en (100, 100)
  const v = pizarraImanRecta([99, 102], [[0, 0], [100, 300]]);
  assert.equal(v.punto[0], 100, "vertical con B: x exacta");
  casi(v.punto[1], 100);
});

test("pizarraTramoRecto: lo recto sí, lo de 30° y 15° no", () => {
  assert.deepEqual(pizarraTramoRecto([0, 0], [10, 0]), { paso: 0, eje: "h" });
  assert.deepEqual(pizarraTramoRecto([0, 0], [0, 10]), { paso: 2, eje: "v" });
  assert.deepEqual(pizarraTramoRecto([0, 0], [-10, 0]), { paso: 4, eje: "h" });
  assert.deepEqual(pizarraTramoRecto([0, 0], [0, -10]), { paso: 6, eje: "v" });
  assert.equal(pizarraTramoRecto([0, 0], [10, 10])?.eje, "d");
  assert.equal(pizarraTramoRecto([0, 0], [-10, 10])?.eje, "d");
  assert.equal(pizarraTramoRecto([0, 0], punto([0, 0], 30, 100)), null);
  assert.equal(pizarraTramoRecto([0, 0], punto([0, 0], 15, 100)), null);
  assert.equal(pizarraTramoRecto([0, 0], punto([0, 0], 0.1, 100)), null);
});

test("barrido de 0° a 360° cada 0,25°: pega solo a menos de 5° y siempre queda recto y estable", () => {
  const origen = [50, -70];
  for (let grados = 0; grados < 360; grados += 0.25) {
    const destino = punto(origen, grados, 200);
    const cerca = Math.abs(((grados + 22.5) % 45) - 22.5); // lo que falta al múltiplo de 45°
    const r = pizarraImanRecta(destino, [origen]);
    // justo en el límite (5°) manda el último decimal del seno: ahí no se afirma nada
    if (Math.abs(cerca - 5) > 1e-6) assert.equal(r.pegado, cerca < 5, `${grados}° (falta ${cerca})`);
    if (!r.pegado) {
      assert.deepEqual(r.punto, destino);
      continue;
    }
    assert.ok(pizarraTramoRecto(origen, r.punto), `${grados}°: queda recto`);
    // estable: si se vuelve a pegar, no se mueve
    const otra = pizarraImanRecta(r.punto, [origen]);
    casi(otra.punto[0], r.punto[0]);
    casi(otra.punto[1], r.punto[1]);
    assert.ok(Math.hypot(r.punto[0] - destino[0], r.punto[1] - destino[1]) <= 200 * Math.sin(5 * G) + 1e-9);
  }
});
