// Pruebas del ÁRBOL de carpetas (lib/carpetas.ts, Plan 28). Se lanzan con
// `npm run probar:carpetas`:
//   node --experimental-strip-types --no-warnings --test scripts/probar-carpetas.mjs
//
// El orden en que se pinta el árbol, los ancestros y descendientes, los niveles, y
// cuándo una carpeta puede colgar de otra (nunca de sí misma ni de una hija suya, y
// con tope de niveles). Lo que la base de datos no impide: no tiene disparadores.

import assert from "node:assert/strict";
import { test } from "node:test";
import {
  alturaSubarbol,
  ancestros,
  carpetasEnOrden,
  construirArbol,
  descendientes,
  MAX_NIVELES,
  motivoNoPuedeColgar,
  profundidad,
} from "../lib/carpetas.ts";

const c = (id, nombre, padreId = null) => ({ id, nombre, padreId });

// Agencia IA ─ Vídeos ─ Clientes
//            └ Imágenes
// Escalar Orgánico Apps
// Óptica
const ARBOL = [
  c("zeta", "Escalar Orgánico Apps"),
  c("ia", "Agencia IA"),
  c("optica", "Óptica"),
  c("videos", "Vídeos", "ia"),
  c("imagenes", "Imágenes", "ia"),
  c("clientes", "Clientes", "videos"),
];

test("sin carpetas: nada", () => {
  assert.deepEqual(carpetasEnOrden([]), []);
  assert.deepEqual(ancestros([], "x"), []);
  assert.deepEqual(descendientes([], "x"), []);
});

test("el orden de pintar: cada una seguida de sus hijas, hermanas por nombre", () => {
  const orden = carpetasEnOrden(ARBOL).map((f) => [f.carpeta.id, f.nivel, f.tieneHijas]);
  assert.deepEqual(orden, [
    ["ia", 0, true],
    ["imagenes", 1, false],
    ["videos", 1, true],
    ["clientes", 2, false],
    ["zeta", 0, false],
    ["optica", 0, false],
  ]);
});

test("el árbol anidado: cada carpeta con sus hijas dentro, con su nivel", () => {
  const forma = (nodos) => nodos.map((n) => [n.carpeta.id, n.nivel, forma(n.hijas)]);
  assert.deepEqual(forma(construirArbol(ARBOL)), [
    ["ia", 0, [["imagenes", 1, []], ["videos", 1, [["clientes", 2, []]]]]],
    ["zeta", 0, []],
    ["optica", 0, []],
  ]);
  assert.deepEqual(construirArbol([]), []);
});

test("el árbol con un ciclo: cada carpeta sale UNA vez", () => {
  const ciclo = [c("a", "A", "b"), c("b", "B", "a"), c("c", "C")];
  const ids = [];
  const recorrer = (nodos) => nodos.forEach((n) => (ids.push(n.carpeta.id), recorrer(n.hijas)));
  recorrer(construirArbol(ciclo));
  assert.deepEqual(ids.sort(), ["a", "b", "c"]);
});

test("el orden entiende tildes en español (Óptica antes que Zeta)", () => {
  const orden = carpetasEnOrden([c("z", "Zeta"), c("o", "Óptica"), c("a", "Árbol")]).map((f) => f.carpeta.id);
  assert.deepEqual(orden, ["a", "o", "z"]);
});

test("una carpeta cuyo padre no existe va a la raíz y no se pierde", () => {
  const orden = carpetasEnOrden([c("a", "A", "borrada"), c("b", "B")]).map((f) => [f.carpeta.id, f.nivel]);
  assert.deepEqual(orden, [["a", 0], ["b", 0]]);
});

test("una carpeta que cuelga de sí misma va a la raíz", () => {
  assert.deepEqual(
    carpetasEnOrden([c("a", "A", "a")]).map((f) => [f.carpeta.id, f.nivel]),
    [["a", 0]],
  );
});

test("un ciclo (no debería existir) no cuelga el programa ni pierde carpetas", () => {
  const ciclo = [c("a", "A", "b"), c("b", "B", "a"), c("c", "C")];
  const orden = carpetasEnOrden(ciclo);
  assert.deepEqual(orden.map((f) => f.carpeta.id).sort(), ["a", "b", "c"]);
  assert.equal(new Set(orden.map((f) => f.carpeta.id)).size, 3);
  assert.deepEqual(ancestros(ciclo, "a").length <= 1, true);
  assert.equal(descendientes(ciclo, "a").includes("a"), false);
  assert.ok(alturaSubarbol(ciclo, "a") >= 1);
});

test("ancestros: del más alto al más cercano, sin ella", () => {
  assert.deepEqual(ancestros(ARBOL, "clientes"), ["ia", "videos"]);
  assert.deepEqual(ancestros(ARBOL, "ia"), []);
  assert.deepEqual(ancestros(ARBOL, "que-no-existe"), []);
});

test("descendientes: todo lo de abajo, a cualquier profundidad, sin ella", () => {
  assert.deepEqual(descendientes(ARBOL, "ia").sort(), ["clientes", "imagenes", "videos"]);
  assert.deepEqual(descendientes(ARBOL, "videos"), ["clientes"]);
  assert.deepEqual(descendientes(ARBOL, "optica"), []);
});

test("profundidad y altura del subárbol", () => {
  assert.equal(profundidad(ARBOL, "ia"), 1);
  assert.equal(profundidad(ARBOL, "clientes"), 3);
  assert.equal(alturaSubarbol(ARBOL, "ia"), 3);
  assert.equal(alturaSubarbol(ARBOL, "videos"), 2);
  assert.equal(alturaSubarbol(ARBOL, "optica"), 1);
});

test("colgar: la raíz siempre vale; una carpeta que no existe, no", () => {
  assert.equal(motivoNoPuedeColgar(ARBOL, "clientes", null), null);
  assert.equal(motivoNoPuedeColgar(ARBOL, null, null), null);
  assert.match(motivoNoPuedeColgar(ARBOL, "optica", "borrada"), /no existe/);
  assert.match(motivoNoPuedeColgar(ARBOL, null, "borrada"), /no existe/);
});

test("colgar: nunca de sí misma ni de una carpeta suya (directa o lejana)", () => {
  assert.match(motivoNoPuedeColgar(ARBOL, "ia", "ia"), /sí misma/);
  assert.match(motivoNoPuedeColgar(ARBOL, "ia", "videos"), /subcarpetas/);
  assert.match(motivoNoPuedeColgar(ARBOL, "ia", "clientes"), /subcarpetas/);
  assert.equal(motivoNoPuedeColgar(ARBOL, "clientes", "ia"), null);
  assert.equal(motivoNoPuedeColgar(ARBOL, "optica", "clientes"), null);
});

// a1 ─ a2 ─ a3 ─ a4 ─ a5   (5 niveles, el tope)
const CADENA = [1, 2, 3, 4, 5].map((n) => c(`a${n}`, `Nivel ${n}`, n === 1 ? null : `a${n - 1}`));

test("el tope: se puede llegar a 5 niveles y no a 6", () => {
  assert.equal(MAX_NIVELES, 5);
  assert.equal(motivoNoPuedeColgar(CADENA.slice(0, 4), null, "a4"), null); // crear el nivel 5
  assert.match(motivoNoPuedeColgar(CADENA, null, "a5"), /5 niveles/); // crear el nivel 6
});

test("el tope al mover cuenta TODO lo que cuelga de la que se mueve", () => {
  // «Vídeos» (con «Clientes») son 2 niveles: bajo a4 serían 4 + 2 = 6.
  const mas = [...CADENA, c("v", "Vídeos"), c("cl", "Clientes", "v")];
  assert.match(motivoNoPuedeColgar(mas, "v", "a4"), /5 niveles/);
  assert.equal(motivoNoPuedeColgar(mas, "v", "a3"), null); // 3 + 2 = 5
  assert.equal(motivoNoPuedeColgar(mas, "cl", "a4"), null); // sola: 4 + 1 = 5
});
