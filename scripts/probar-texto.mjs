// Pruebas del tamaño de un texto nuevo (botón «Texto», decisión «B» del
// 2026-10-06 y punto 13 B del 2026-11-10, components/texto/tamano.ts). Se lanzan
// con `npm run probar:texto`:
//   node --experimental-strip-types --test scripts/probar-texto.mjs
//
// Un texto nuevo sale SIEMPRE del mismo tamaño en la pizarra, con cualquier zoom:
// 36 de fábrica, o el último que se eligió en un texto suelto. Si esto falla, un
// texto nuevo vuelve a cambiar de tamaño según el zoom, o se olvida lo elegido.

import assert from "node:assert/strict";
import { test } from "node:test";
import { LETRA_NUEVA, tamanoDeTextoNuevo, tamanoTextoNuevo } from "../components/texto/tamano.ts";

// los 12 de Miro (vendor components/PizarraFontSize.tsx, PIZARRA_FONT_SIZES)
const TAMANOS = [10, 12, 14, 16, 18, 24, 36, 48, 64, 80, 144, 288];

test("la letra de fábrica de un texto nuevo es 36, esté el zoom como esté", () => {
  assert.equal(LETRA_NUEVA, 36);
  // ya no hay zoom: la función ni lo recibe, así que no puede depender de él
  assert.equal(tamanoTextoNuevo.length, 1);
  assert.equal(tamanoTextoNuevo(TAMANOS), 36);
});

test("siempre uno de la lista", () => {
  assert.ok(TAMANOS.includes(tamanoTextoNuevo(TAMANOS)));
});

test("cercano en proporción: 110 queda más cerca de 144 que de 80", () => {
  assert.equal(tamanoTextoNuevo(TAMANOS, 110), 144);
  assert.equal(tamanoTextoNuevo(TAMANOS, 100), 80);
});

test("fuera de la lista, el extremo: muy grande 288, muy pequeño 10", () => {
  assert.equal(tamanoTextoNuevo(TAMANOS, 2000), 288);
  assert.equal(tamanoTextoNuevo(TAMANOS, 1), 10);
});

test("una lista vacía no rompe nada: sale la base", () => {
  assert.equal(tamanoTextoNuevo([]), 36);
  assert.equal(tamanoTextoNuevo([], 24), 24);
});

test("recuerda el último elegido (punto 13 B), también uno escrito a mano", () => {
  assert.equal(tamanoDeTextoNuevo(48, TAMANOS), 48);
  assert.equal(tamanoDeTextoNuevo(30, TAMANOS), 30);
});

test("sin último, o uno que no vale: el de fábrica", () => {
  for (const malo of [null, undefined, 0, -5, Number.NaN, Number.POSITIVE_INFINITY, 5000]) {
    assert.equal(tamanoDeTextoNuevo(malo, TAMANOS), 36);
  }
});
