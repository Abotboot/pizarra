// Pruebas de las líneas con palabras de distintos tamaños (Plan 13,
// vendor/excalidraw/packages/excalidraw/element/pizarraLineas.ts). Se lanzan
// con `npm run probar:lineas`:
//   node --experimental-strip-types --test scripts/probar-lineas.mjs
//
// Si algo de esto falla, un texto con una palabra grande se dibuja pisándose,
// el editor y el lienzo no coinciden, o un texto de siempre (sin tamaños) mide
// distinto que antes.

import assert from "node:assert/strict";
import { test } from "node:test";
import {
  pizarraLineaEn,
  pizarraLineas,
  pizarraProporcion,
} from "../vendor/excalidraw/packages/excalidraw/element/pizarraLineas.ts";

test("sin tamaños por palabra: EXACTAMENTE lo de siempre", () => {
  // letra 24 con interlineado 1,25: líneas de 30, renglón a 22,8
  for (const [lh, vo] of [[30, 22.8], [28.749999, 21.3333], [17.1, 13.07]]) {
    for (const n of [1, 2, 3, 7, 13]) {
      const { lineas, alto } = pizarraLineas(Array.from({ length: n }, () => [1, 1]), lh, vo);
      // idénticos en coma flotante, no «casi»: los mismos números que antes
      assert.equal(alto, lh * n);
      lineas.forEach((l, i) => {
        assert.equal(l.top, i * lh);
        assert.equal(l.alto, lh);
        assert.equal(l.renglon, i * lh + vo);
        assert.equal(l.escala, 1);
      });
    }
  }
});

test("«18» a 44 y «horas a la semana» a la letra de la caja", () => {
  // caja de 24: «18» = 1,8333
  const { lineas, alto } = pizarraLineas([[pizarraProporcion(44, 24)], [1, 1, 1]], 30, 22.8);
  assert.equal(pizarraProporcion(44, 24), 1.8333);
  assert.ok(Math.abs(lineas[0].alto - 55) < 0.01, `${lineas[0].alto}`);
  assert.ok(Math.abs(lineas[0].renglon - 41.8) < 0.01, `${lineas[0].renglon}`);
  // la segunda empieza donde acaba la primera y mide lo normal
  assert.equal(lineas[1].top, lineas[0].alto);
  assert.equal(lineas[1].alto, 30);
  assert.ok(Math.abs(alto - 85) < 0.01);
});

test("una línea mide lo de su palabra más grande, y nunca menos que la letra de la caja", () => {
  const { lineas } = pizarraLineas([[1, 2, 0.5], [0.5, 0.6], []], 10, 8);
  assert.equal(lineas[0].escala, 2);
  assert.equal(lineas[0].alto, 20);
  assert.equal(lineas[0].renglon, 16);
  // solo palabras pequeñas: la letra de la caja (como en el editor)
  assert.equal(lineas[1].escala, 1);
  assert.equal(lineas[1].alto, 10);
  // una línea vacía, también
  assert.equal(lineas[2].alto, 10);
  assert.equal(lineas[2].top, 30);
});

test("en qué línea cae una altura", () => {
  const { lineas } = pizarraLineas([[2], [1], [3]], 10, 8);
  assert.equal(pizarraLineaEn(lineas, 0), 0);
  assert.equal(pizarraLineaEn(lineas, 19.9), 0);
  assert.equal(pizarraLineaEn(lineas, 20), 1);
  assert.equal(pizarraLineaEn(lineas, 35), 2);
  assert.equal(pizarraLineaEn(lineas, 60), -1);
  assert.equal(pizarraLineaEn(lineas, -1), -1);
});
