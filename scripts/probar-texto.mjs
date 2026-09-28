// Pruebas del tamaño de un texto nuevo (botón «Texto», opción 3 B,
// components/texto/tamano.ts). Se lanzan con `npm run probar:texto`:
//   node --experimental-strip-types --test scripts/probar-texto.mjs
//
// Un texto nuevo se ve igual de grande en pantalla con cualquier zoom, y su
// número es uno de los de la lista. Si esto falla, un texto nuevo sale
// diminuto de lejos o gigante de cerca.

import assert from "node:assert/strict";
import { test } from "node:test";
import { LETRA_EN_PANTALLA, tamanoTextoNuevo } from "../components/texto/tamano.ts";

// los 12 de Miro (vendor components/PizarraFontSize.tsx, PIZARRA_FONT_SIZES)
const TAMANOS = [10, 12, 14, 16, 18, 24, 36, 48, 64, 80, 144, 288];

test("los zooms de la maqueta: 100 % → 24, 50 % → 48, 25 % → 80, 200 % → 12", () => {
  assert.equal(LETRA_EN_PANTALLA, 24);
  assert.equal(tamanoTextoNuevo(1, TAMANOS), 24);
  assert.equal(tamanoTextoNuevo(0.5, TAMANOS), 48);
  assert.equal(tamanoTextoNuevo(0.25, TAMANOS), 80);
  assert.equal(tamanoTextoNuevo(2, TAMANOS), 12);
});

test("siempre uno de la lista", () => {
  for (let zoom = 0.1; zoom <= 30; zoom *= 1.1) {
    assert.ok(TAMANOS.includes(tamanoTextoNuevo(zoom, TAMANOS)), `zoom ${zoom}`);
  }
});

test("en pantalla se ve cerca de 24 mientras la lista da para ello", () => {
  // entre 10 y 288 los saltos más grandes de la lista son ×2 (144 → 288) y
  // ×1,8 (80 → 144): a mitad de salto, como mucho un 42 % de diferencia
  for (const zoom of [0.1, 0.15, 0.2, 0.3, 0.4, 0.6, 0.75, 1, 1.25, 1.5, 2]) {
    const enPantalla = tamanoTextoNuevo(zoom, TAMANOS) * zoom;
    assert.ok(enPantalla / 24 < 1.42 && 24 / enPantalla < 1.42, `zoom ${zoom}: ${enPantalla}`);
  }
});

test("cercano en proporción: 110 queda más cerca de 144 que de 80", () => {
  assert.equal(tamanoTextoNuevo(24 / 110, TAMANOS), 144);
  assert.equal(tamanoTextoNuevo(24 / 100, TAMANOS), 80);
});

test("fuera de la lista, el extremo: muy lejos 288, muy cerca 10", () => {
  assert.equal(tamanoTextoNuevo(0.01, TAMANOS), 288);
  assert.equal(tamanoTextoNuevo(30, TAMANOS), 10);
});

test("un zoom raro no rompe nada", () => {
  assert.equal(tamanoTextoNuevo(0, TAMANOS), 24);
  assert.equal(tamanoTextoNuevo(Number.NaN, TAMANOS), 24);
  assert.equal(tamanoTextoNuevo(1, []), 24);
});
