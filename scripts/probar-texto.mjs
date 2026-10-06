// Pruebas del tamaño de un texto nuevo (botón «Texto», decisión «B» del
// 2026-10-06, components/texto/tamano.ts). Se lanzan con `npm run probar:texto`:
//   node --experimental-strip-types --test scripts/probar-texto.mjs
//
// Un texto nuevo sale SIEMPRE del mismo tamaño en la pizarra (24), con cualquier
// zoom, y su número es uno de los de la lista (como en Miro y Canva, medidos el
// 2026-10-06). Antes (2026-09-28) se dividía por el zoom para verse igual de
// grande en pantalla. Si esto falla, un texto nuevo vuelve a cambiar de tamaño
// según el zoom con el que se escribió.

import assert from "node:assert/strict";
import { test } from "node:test";
import { LETRA_NUEVA, tamanoTextoNuevo } from "../components/texto/tamano.ts";

// los 12 de Miro (vendor components/PizarraFontSize.tsx, PIZARRA_FONT_SIZES)
const TAMANOS = [10, 12, 14, 16, 18, 24, 36, 48, 64, 80, 144, 288];

test("la letra de un texto nuevo es 24, esté el zoom como esté", () => {
  assert.equal(LETRA_NUEVA, 24);
  // ya no hay zoom: la función ni lo recibe, así que no puede depender de él
  assert.equal(tamanoTextoNuevo.length, 1);
  assert.equal(tamanoTextoNuevo(TAMANOS), 24);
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
  assert.equal(tamanoTextoNuevo([]), 24);
  assert.equal(tamanoTextoNuevo([], 36), 36);
});
