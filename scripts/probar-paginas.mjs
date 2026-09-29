// Pruebas de las piezas puras de las PÁGINAS (lib/paginas.ts). Se lanzan con
// `npm run probar:paginas`:
//   node --experimental-strip-types --test scripts/probar-paginas.mjs
//
// El orden de las páginas, el id repetible de la «Recuperada», qué imágenes y
// adjuntos usa una página (lo que se copia al pegarla en otra pizarra) y el
// nombre del PNG al descargarla.

import assert from "node:assert/strict";
import { test } from "node:test";
import {
  adjuntosDe,
  hayQueRenumerar,
  imagenesDe,
  nombreDescarga,
  ordenAlMover,
  ordenarPaginas,
  ordenEntre,
  TITULO_MAX,
  tituloLimpio,
  uuidDe,
  vecinaAlQuitar,
} from "../lib/paginas.ts";

test("orden entre dos: en medio, antes de la primera, después de la última", () => {
  assert.equal(ordenEntre(null, null), 0);
  assert.equal(ordenEntre(null, 0), -1);
  assert.equal(ordenEntre(3, null), 4);
  assert.equal(ordenEntre(1, 2), 1.5);
});

test("mover una página: solo cambia la suya y queda donde se soltó", () => {
  const p = [
    { id: "a", orden: 0 },
    { id: "b", orden: 1 },
    { id: "c", orden: 2 },
  ];
  // la c a la primera posición
  const nuevo = ordenAlMover(p, "c", 0);
  assert.ok(nuevo < 0);
  const tras = ordenarPaginas(p.map((x) => (x.id === "c" ? { ...x, orden: nuevo } : x)));
  assert.deepEqual(tras.map((x) => x.id), ["c", "a", "b"]);
  // la a al final
  const alFinal = ordenAlMover(p, "a", 9);
  assert.deepEqual(
    ordenarPaginas(p.map((x) => (x.id === "a" ? { ...x, orden: alFinal } : x))).map((x) => x.id),
    ["b", "c", "a"],
  );
  // la a entre la b y la c
  const enMedio = ordenAlMover(p, "a", 1);
  assert.deepEqual(
    ordenarPaginas(p.map((x) => (x.id === "a" ? { ...x, orden: enMedio } : x))).map((x) => x.id),
    ["b", "a", "c"],
  );
});

test("empate de orden: decide el id (como el servidor)", () => {
  const p = [
    { id: "z", orden: 1 },
    { id: "m", orden: 1 },
    { id: "a", orden: 0 },
  ];
  assert.deepEqual(ordenarPaginas(p).map((x) => x.id), ["a", "m", "z"]);
});

test("renumerar solo cuando ya no cabe otra en medio", () => {
  assert.equal(hayQueRenumerar([0, 1, 2]), false);
  assert.equal(hayQueRenumerar([0, 0.5, 0.5000000000001]), true);
  assert.equal(hayQueRenumerar([1, 1]), true);
  // 60 veces a medio camino entre las mismas dos: al final hay que renumerar
  let a = 0;
  const b = 1;
  for (let i = 0; i < 60; i++) a = ordenEntre(a, b);
  assert.equal(hayQueRenumerar([0, a, b]), true);
});

test("al quitar una página: la siguiente, o la anterior si era la última", () => {
  assert.equal(vecinaAlQuitar(["a", "b", "c"], "a"), "b");
  assert.equal(vecinaAlQuitar(["a", "b", "c"], "b"), "c");
  assert.equal(vecinaAlQuitar(["a", "b", "c"], "c"), "b");
  assert.equal(vecinaAlQuitar(["a"], "a"), null);
});

test("uuid repetible: mismo texto, mismo id; con forma de UUID v5", () => {
  const uno = uuidDe("pizarra-1:7");
  assert.equal(uno, uuidDe("pizarra-1:7"));
  assert.notEqual(uno, uuidDe("pizarra-1:8"));
  assert.notEqual(uno, uuidDe("pizarra-2:7"));
  assert.match(uno, /^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  // sin choques en 20.000 seguidos
  const vistos = new Set();
  for (let i = 0; i < 20000; i++) vistos.add(uuidDe(`b:${i}`));
  assert.equal(vistos.size, 20000);
});

test("imágenes y adjuntos de una página: sin borrados, sin repetir, lo raro fuera", () => {
  const documento = {
    elements: [
      { type: "image", fileId: "abc123" },
      { type: "image", fileId: "abc123" },
      { type: "image", fileId: "borrada", isDeleted: true },
      { type: "image", fileId: "../malo" },
      { type: "rectangle" },
      {
        type: "image",
        fileId: "ficha-1",
        customData: { pizarraAdjunto: { pizarra: "p1", archivo: "adjunto-x.mp4" } },
      },
      {
        type: "image",
        fileId: "ficha-2",
        customData: { pizarraAdjunto: { pizarra: "p1", archivo: "adjunto-x.mp4" } },
      },
      { type: "image", customData: { pizarraAdjunto: { pizarra: 3, archivo: "adjunto-y.mp3" } } },
    ],
  };
  assert.deepEqual(imagenesDe(documento).sort(), ["abc123", "ficha-1", "ficha-2"]);
  assert.deepEqual(adjuntosDe(documento), [{ pizarra: "p1", archivo: "adjunto-x.mp4" }]);
  assert.deepEqual(imagenesDe(null), []);
  assert.deepEqual(adjuntosDe({ elements: "no" }), []);
});

test("imágenes: también las FOTOS de dentro de las formas (Plan 13)", () => {
  const documento = {
    elements: [
      { type: "rectangle", customData: { pizarraFoto: { hueco: true, fileId: "foto-1" } } },
      { type: "ellipse", customData: { pizarraFoto: { hueco: true, fileId: "foto-1" } } },
      // un hueco vacío no tiene archivo
      { type: "diamond", customData: { pizarraFoto: { hueco: true } } },
      // una borrada no cuenta, ni un id raro
      { type: "rectangle", isDeleted: true, customData: { pizarraFoto: { hueco: true, fileId: "foto-2" } } },
      { type: "rectangle", customData: { pizarraFoto: { hueco: true, fileId: "../fuera" } } },
      { type: "image", fileId: "img-1" },
    ],
  };
  assert.deepEqual(imagenesDe(documento).sort(), ["foto-1", "img-1"]);
});

test("título limpio: espacios, largo y lo que no es texto", () => {
  assert.equal(tituloLimpio("  Mapa   del  cliente "), "Mapa del cliente");
  assert.equal(tituloLimpio("x".repeat(500)).length, TITULO_MAX);
  assert.equal(tituloLimpio(42), "");
});

test("nombre del PNG: sin caracteres prohibidos y con «Página N» si no hay título", () => {
  assert.equal(nombreDescarga("Lanzamiento", "Ideas", 1), "Lanzamiento - Ideas.png");
  assert.equal(nombreDescarga("Lanzamiento", "", 3), "Lanzamiento - Página 3.png");
  assert.equal(nombreDescarga('a<b>:"c"/d', "e|f?*", 1), "a b c d - e f.png");
  assert.equal(nombreDescarga("", "  ", 2), "Pizarra - Página 2.png");
  assert.equal(nombreDescarga("Fin.", "Uno. ", 1), "Fin - Uno.png");
});
