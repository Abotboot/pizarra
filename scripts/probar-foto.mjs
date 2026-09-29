// Pruebas de la FOTO dentro de una forma (Plan 13, vendor/excalidraw/packages/
// excalidraw/element/pizarraFoto.ts). Se lanzan con `npm run probar:foto`:
//   node --experimental-strip-types --test scripts/probar-foto.mjs
//
// Si algo de esto falla, una foto no se guarda o no se carga con su forma, sale
// deformada o el letrero «Suelta aquí tu foto» se sale de ella.

import assert from "node:assert/strict";
import { test } from "node:test";
import {
  pizarraArchivoDe,
  pizarraCubrir,
  pizarraFotoDe,
  pizarraLetreroFoto,
} from "../vendor/excalidraw/packages/excalidraw/element/pizarraFoto.ts";

const casi = (a, b, margen = 1e-9) => assert.ok(Math.abs(a - b) < margen, `${a} ≠ ${b}`);

test("qué es una forma con foto", () => {
  assert.deepEqual(pizarraFotoDe({ type: "rectangle", customData: { pizarraFoto: { hueco: true } } }), {
    hueco: true,
    fileId: null,
  });
  assert.deepEqual(pizarraFotoDe({ type: "ellipse", customData: { pizarraFoto: { hueco: true, fileId: "f1" } } }), {
    hueco: true,
    fileId: "f1",
  });
  // también las formas de dibujo (líneas)
  assert.equal(pizarraFotoDe({ type: "line", customData: { pizarraFoto: { hueco: true } } })?.hueco, true);
  // un texto, una imagen o una flecha no llevan foto aunque lo diga su customData
  for (const type of ["text", "image", "arrow", "frame"]) {
    assert.equal(pizarraFotoDe({ type, customData: { pizarraFoto: { hueco: true } } }), null, type);
  }
  assert.equal(pizarraFotoDe({ type: "rectangle", customData: { pizarraFoto: { hueco: false } } }), null);
  assert.equal(pizarraFotoDe({ type: "rectangle", customData: { pizarraFoto: "sí" } }), null);
  assert.equal(pizarraFotoDe({ type: "rectangle" }), null);
  assert.equal(pizarraFotoDe(null), null);
});

test("el archivo que usa: el de la imagen o el de la foto", () => {
  assert.equal(pizarraArchivoDe({ type: "image", fileId: "img" }), "img");
  assert.equal(pizarraArchivoDe({ type: "image", fileId: null }), null);
  assert.equal(pizarraArchivoDe({ type: "rectangle", customData: { pizarraFoto: { hueco: true, fileId: "f" } } }), "f");
  assert.equal(pizarraArchivoDe({ type: "rectangle", customData: { pizarraFoto: { hueco: true } } }), null);
  assert.equal(pizarraArchivoDe({ type: "rectangle" }), null);
});

test("cubrir: llena la caja sin deformar, centrada", () => {
  // una foto apaisada en una caja cuadrada: sobra por los lados
  const a = pizarraCubrir(400, 200, 100, 100);
  casi(a.alto, 100);
  casi(a.ancho, 200);
  casi(a.x, -50);
  casi(a.y, 0);
  // una vertical en una apaisada: sobra arriba y abajo
  const b = pizarraCubrir(300, 600, 200, 100);
  casi(b.ancho, 200);
  casi(b.alto, 400);
  casi(b.y, -150);
  // la proporción de la foto se mantiene siempre
  for (const [iw, ih, w, h] of [[640, 480, 120, 300], [1, 1, 50, 20], [1920, 1080, 33, 77]]) {
    const c = pizarraCubrir(iw, ih, w, h);
    casi(c.ancho / c.alto, iw / ih, 1e-9);
    assert.ok(c.ancho >= w - 1e-9 && c.alto >= h - 1e-9);
  }
  // sin medidas, la caja entera
  assert.deepEqual(pizarraCubrir(0, 0, 10, 20), { x: 0, y: 0, ancho: 10, alto: 20 });
});

test("el letrero cabe en la forma", () => {
  for (const [w, h] of [[160, 100], [120, 120], [400, 60], [30, 30], [1000, 1000]]) {
    const l = pizarraLetreroFoto(w, h, false);
    assert.ok(l.dibujo <= Math.min(w, h), `${w}×${h}: dibujo ${l.dibujo}`);
    const alto = l.dibujo + (l.conPalabras ? 6 + l.letra * 2.4 : 0);
    assert.ok(l.arriba >= 0 && l.arriba + alto <= h + 1e-9, `${w}×${h}: se sale`);
    assert.ok(l.letra >= 7 && l.letra <= 16);
  }
  // pequeña: solo el dibujo
  assert.equal(pizarraLetreroFoto(50, 50, false).conPalabras, false);
  assert.equal(pizarraLetreroFoto(160, 100, false).conPalabras, true);
  // con texto dentro de la forma: solo el dibujo, arriba
  const t = pizarraLetreroFoto(160, 100, true);
  assert.equal(t.conPalabras, false);
  assert.ok(t.arriba < 20);
});
