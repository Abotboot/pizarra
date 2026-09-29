// Pruebas del buscador de ICONOS (Plan 13, components/iconos/buscar.ts y
// categorias.ts). Se lanzan con `npm run probar:iconos`:
//   node --experimental-strip-types --test scripts/probar-iconos.mjs
//
// Si algo de esto falla, buscar «casa» no da la casa, sale un icono de marca
// o una palabra en español no lleva a ningún icono.
//
// Las dos últimas usan el índice de verdad (public/iconos/indice.json, lo hace
// `npm run iconos` antes de `dev` y `build`); sin él, se saltan.

import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { SINONIMOS, buscarIconos, normalizar } from "../components/iconos/buscar.ts";
import { CATEGORIAS, GROSORES } from "../components/iconos/categorias.ts";

const INDICE = [
  { n: "house", c: ["maps & travel"], t: ["home", "building"] },
  { n: "house-line", c: ["maps & travel"], t: ["home"] },
  { n: "clock", c: ["system"], t: ["time", "watch"] },
  { n: "money", c: ["finances"], t: ["cash", "dollars"] },
  { n: "coins", c: ["finances"], t: ["money", "cash"] },
  { n: "user", c: ["people"], t: ["person", "account"] },
];

test("normalizar: sin tildes, sin mayúsculas, sin signos", () => {
  assert.equal(normalizar("  Relój   DÍA! "), "reloj dia");
  assert.equal(normalizar("Camión"), "camion");
  assert.equal(normalizar("año"), "ano"); // la ñ se descompone (n + ~) y se queda en n
});

test("en español y en inglés", () => {
  assert.deepEqual(buscarIconos(INDICE, "casa", null).slice(0, 2).sort(), ["house", "house-line"]);
  assert.equal(buscarIconos(INDICE, "house", null)[0], "house");
  assert.equal(buscarIconos(INDICE, "Reloj", null)[0], "clock");
  assert.ok(buscarIconos(INDICE, "dinero", null).includes("money"));
  assert.ok(buscarIconos(INDICE, "watch", null).includes("clock")); // por su etiqueta
});

test("todas las palabras tienen que encajar", () => {
  assert.deepEqual(buscarIconos(INDICE, "house line", null), ["house-line"]);
  assert.deepEqual(buscarIconos(INDICE, "casa dinero", null), []);
  assert.deepEqual(buscarIconos(INDICE, "zzzz", null), []);
});

test("la categoría y el máximo", () => {
  assert.deepEqual(buscarIconos(INDICE, "", "finances"), ["money", "coins"]); // en su orden
  assert.deepEqual(buscarIconos(INDICE, "cash", "people"), []);
  assert.equal(buscarIconos(INDICE, "", null, 2).length, 2);
});

test("categorías y grosores en español, sin marcas", () => {
  assert.equal(CATEGORIAS.length, 17);
  assert.ok(!CATEGORIAS.some((c) => c.id === "brands"));
  assert.ok(CATEGORIAS.every((c) => c.nombre && c.nombre !== c.id));
  assert.deepEqual(
    GROSORES.map((g) => g.id),
    // «Relleno» y «Dos tonos» ya no son grosores (2026-09-29): se hacen con el
    // «Relleno» del icono, como en una forma
    ["thin", "light", "regular", "bold"],
  );
});

const real = new URL("../public/iconos/indice.json", import.meta.url);
const hayReal = existsSync(real);

test("el índice de verdad: sin marcas y con las categorías del panel", { skip: !hayReal && "sin public/iconos" }, () => {
  const { iconos } = JSON.parse(readFileSync(real, "utf8"));
  assert.ok(iconos.length > 1000);
  const categorias = new Set(iconos.flatMap((i) => i.c));
  assert.ok(!categorias.has("brands"));
  assert.deepEqual([...categorias].sort(), CATEGORIAS.map((c) => c.id).sort());
  // los de marcas conocidos no están
  for (const marca of ["github-logo", "google-logo", "instagram-logo", "apple-logo"]) {
    assert.ok(!iconos.some((i) => i.n === marca), marca);
  }
});

test("cada palabra en español lleva a algún icono de verdad", { skip: !hayReal && "sin public/iconos" }, () => {
  const { iconos } = JSON.parse(readFileSync(real, "utf8"));
  const sinNada = Object.keys(SINONIMOS).filter((palabra) => buscarIconos(iconos, palabra, null).length === 0);
  assert.deepEqual(sinNada, []);
  // y las de siempre, a lo que se espera
  assert.equal(buscarIconos(iconos, "casa", null)[0], "house");
  assert.ok(buscarIconos(iconos, "reloj", null).slice(0, 3).includes("clock"));
});
