// Pruebas de la letra que se ajusta a la forma (Plan 17, 2026-09-30, vendor/
// excalidraw/packages/excalidraw/element/pizarraAjuste.ts). Se lanzan con
// `npm run probar:ajuste`:
//   node --experimental-strip-types --test scripts/probar-ajuste.mjs
//
// Si algo de esto falla, al abrir una pizarra de antes las notas no pasan a ser
// formas, o una forma de antes cambia de letra.

import assert from "node:assert/strict";
import { test } from "node:test";
import {
  pizarraAjustaLetra,
  pizarraConMarcaDeAjuste,
  pizarraEncoge,
  pizarraLetraFija,
  pizarraLetraMaxima,
  pizarraMargenDe,
  pizarraMigrarAjuste,
  pizarraTopeDe,
} from "../vendor/excalidraw/packages/excalidraw/element/pizarraAjuste.ts";

test("qué formas ajustan su letra: las que llevan texto, no flechas ni piezas", () => {
  for (const type of ["rectangle", "diamond", "ellipse"]) assert.equal(pizarraEncoge({ type, width: 1, height: 1 }), true);
  assert.equal(pizarraEncoge({ type: "arrow", width: 1, height: 1 }), false);
  assert.equal(pizarraEncoge({ type: "text", width: 1, height: 1 }), false);
  assert.equal(pizarraEncoge({ type: "rectangle", width: 1, height: 1, customData: { pizarraTabla: {} } }), false);
  // una silueta es un rectángulo: sí
  assert.equal(pizarraEncoge({ type: "rectangle", width: 1, height: 1, customData: { pizarraSilueta: "cilindro" } }), true);
});

test("«Auto»: el 20 % del lado corto; con tope, el tope", () => {
  assert.equal(pizarraLetraMaxima({ type: "rectangle", width: 160, height: 100 }), 20);
  assert.equal(pizarraLetraMaxima({ type: "rectangle", width: 120, height: 120 }), 24);
  assert.equal(pizarraLetraMaxima({ type: "rectangle", width: 160, height: 100, customData: { pizarraTexto: { tope: 36 } } }), 36);
  assert.equal(pizarraTopeDe({ type: "rectangle", width: 1, height: 1, customData: { pizarraTexto: {} } }), null);
});

test("una forma nueva nace con su marca («Auto»); lo demás, no", () => {
  assert.deepEqual(pizarraConMarcaDeAjuste("rectangle", undefined), { pizarraTexto: {} });
  assert.deepEqual(pizarraConMarcaDeAjuste("ellipse", { pizarraSilueta: "pildora" }), { pizarraSilueta: "pildora", pizarraTexto: {} });
  // la que ya la trae (una copia con tope) se queda como está
  assert.deepEqual(pizarraConMarcaDeAjuste("rectangle", { pizarraTexto: { tope: 18 } }), { pizarraTexto: { tope: 18 } });
  assert.equal(pizarraConMarcaDeAjuste("text", undefined), undefined);
  assert.deepEqual(pizarraConMarcaDeAjuste("rectangle", { pizarraIcono: {} }), { pizarraIcono: {} });
});

test("al abrir lo de antes: las notas pasan a cuadrados y todo con su misma letra", () => {
  const elementos = [
    // una nota de 200 en «Auto» con su texto a 21 px
    { id: "n1", type: "rectangle", width: 200, height: 200, customData: { pizarraNota: { v: 1 } } },
    { id: "t1", type: "text", containerId: "n1", fontSize: 21 },
    // una nota con tamaño elegido (tope 48) y su letra encogida a 30
    { id: "n2", type: "rectangle", width: 200, height: 200, customData: { pizarraNota: { v: 1, tamano: 48 } } },
    { id: "t2", type: "text", containerId: "n2", fontSize: 30 },
    // una forma de antes con texto a 20
    { id: "f1", type: "diamond", customData: { pizarraSilueta: undefined } },
    { id: "t3", type: "text", containerId: "f1", fontSize: 20 },
    // una forma de antes vacía, una nueva y una pieza
    { id: "f2", type: "ellipse" },
    { id: "f3", type: "rectangle", customData: { pizarraTexto: {} } },
    { id: "p1", type: "rectangle", customData: { pizarraTabla: {} } },
  ];
  const hechos = pizarraMigrarAjuste(elementos);
  const de = (id) => hechos.find((e) => e.id === id).customData;
  // la nota en «Auto»: su tope, el «Auto» de las notas (12 % de 200 = 24); y su margen de nota
  assert.deepEqual(de("n1"), { pizarraTexto: { tope: 24, nota: true } });
  assert.deepEqual(de("n2"), { pizarraTexto: { tope: 48, nota: true } });
  assert.equal(de("f1").pizarraTexto.tope, 20);
  assert.deepEqual(de("f2"), { pizarraTexto: {} });
  // lo nuevo, los textos y las piezas: los MISMOS objetos
  for (const id of ["f3", "p1", "t1", "t2", "t3"]) assert.equal(hechos.find((e) => e.id === id), elementos.find((e) => e.id === id));
  // sin nada que convertir, la misma lista
  const nada = [{ id: "a", type: "rectangle", customData: { pizarraTexto: {} } }];
  assert.equal(pizarraMigrarAjuste(nada), nada);
});

test("el margen de una forma que fue nota: el 7 % del lado; las demás, el de siempre", () => {
  assert.ok(Math.abs(pizarraMargenDe({ type: "rectangle", width: 200, height: 200, customData: { pizarraTexto: { nota: true } } }) - 14) < 1e-9);
  assert.equal(pizarraMargenDe({ type: "rectangle", width: 200, height: 200, customData: { pizarraTexto: {} } }), null);
});

test("tamaño FIJO (punto 9 A, 2026-11-10): la letra no se ajusta y la forma crece", () => {
  const fija = { type: "ellipse", width: 400, height: 400, customData: { pizarraTexto: { tope: 16, fijo: true } } };
  const tope = { type: "ellipse", width: 400, height: 400, customData: { pizarraTexto: { tope: 16 } } };
  const auto = { type: "ellipse", width: 400, height: 400, customData: { pizarraTexto: {} } };
  assert.equal(pizarraLetraFija(fija), true);
  assert.equal(pizarraAjustaLetra(fija), false);
  // sigue teniendo «Tamaño» con «Auto» (la barra): pizarraEncoge no cambia
  assert.equal(pizarraEncoge(fija), true);
  assert.equal(pizarraLetraMaxima(fija), 16);
  // las de antes (tope sin `fijo`) y «Auto»: se ajustan como siempre
  assert.equal(pizarraLetraFija(tope), false);
  assert.equal(pizarraAjustaLetra(tope), true);
  assert.equal(pizarraAjustaLetra(auto), true);
  // `fijo` sin número no vale (sería «Auto»)
  assert.equal(pizarraLetraFija({ type: "ellipse", width: 1, height: 1, customData: { pizarraTexto: { fijo: true } } }), false);
  // ni las flechas ni las piezas
  assert.equal(pizarraAjustaLetra({ type: "arrow", width: 1, height: 1 }), false);
});
