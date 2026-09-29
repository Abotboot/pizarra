// Pruebas del «Modo datos» de la tabla (Plan 13, components/tabla/datos.ts).
// Se lanzan con `npm run probar:tabla-datos`:
//   node --experimental-strip-types --test scripts/probar-tabla-datos.mjs
//
// Si algo de esto falla, ordenar desordena, un número o una fecha escritos en
// español no se entienden o el filtro apaga lo que no toca.

import assert from "node:assert/strict";
import { test } from "node:test";
import {
  adivinarTipo,
  comparar,
  cuadra,
  filasApagadas,
  leerFecha,
  leerNumero,
  ordenarTabla,
} from "../components/tabla/datos.ts";

const tabla = (filas, tipos, extra = {}) => ({
  columnas: filas[0].map(() => 1),
  filas: filas.map((_, i) => i + 1),
  celdas: filas.map((f) => f.map((texto) => ({ texto }))),
  estilo: { cabecera: true, colorCabecera: "#1b1b1f", rayas: false, borde: "#ced4da" },
  tam: 16,
  datos: { tipos, ...extra },
});

test("números y fechas al estilo español", () => {
  assert.equal(leerNumero("1.234,5"), 1234.5);
  assert.equal(leerNumero("12 %"), 12);
  assert.equal(leerNumero("−3"), -3);
  assert.equal(leerNumero("3,50 €"), 3.5);
  assert.equal(leerNumero("1234.5"), 1234.5);
  assert.equal(leerNumero("hola"), null);
  assert.equal(leerFecha("28/09/2026"), Date.UTC(2026, 8, 28));
  assert.equal(leerFecha("2026-09-28"), Date.UTC(2026, 8, 28));
  assert.equal(leerFecha("1-2-26"), Date.UTC(2026, 1, 1));
  assert.equal(leerFecha("mañana"), null);
});

test("comparar por tipo; las vacías, al final", () => {
  assert.ok(comparar("9", "10", "numero") < 0);
  assert.ok(comparar("9", "10", "texto") < 0); // numérico también en texto («9» antes que «10»)
  assert.ok(comparar("01/12/2025", "02/01/2026", "fecha") < 0);
  assert.ok(comparar("Pendiente", "Hecho", "estado") < 0);
  assert.ok(comparar("En curso", "hecho", "estado") < 0);
  assert.ok(comparar("", "a", "texto") > 0);
  assert.ok(comparar("árbol", "barco", "texto") < 0);
});

test("ordenar: reordena filas y pesos juntos, la cabecera quieta, estable", () => {
  const t = tabla(
    [
      ["Tarea", "Horas"],
      ["Web", "12"],
      ["Logo", "3,5"],
      ["", ""],
      ["App", "40"],
      ["Copia", "12"],
    ],
    ["texto", "numero"],
  );
  const asc = ordenarTabla(t, 1, true);
  assert.deepEqual(asc.celdas.map((f) => f[0].texto), ["Tarea", "Logo", "Web", "Copia", "App", ""]);
  // cada fila se lleva su peso (el alto)
  assert.deepEqual(asc.filas, [1, 3, 2, 6, 5, 4]);
  assert.deepEqual(asc.datos.orden, { columna: 1, ascendente: true });
  const desc = ordenarTabla(t, 1, false);
  assert.deepEqual(desc.celdas.map((f) => f[0].texto), ["Tarea", "App", "Web", "Copia", "Logo", ""]);
});

test("filtrar apaga (no quita) las filas que no cuadran", () => {
  assert.equal(cuadra("Diseño web", "diseno", "texto"), true);
  assert.equal(cuadra("12", ">10", "numero"), true);
  assert.equal(cuadra("3,5", ">10", "numero"), false);
  assert.equal(cuadra("5", "<=5", "numero"), true);
  assert.equal(cuadra("01/10/2026", ">28/09/2026", "fecha"), true);
  const t = tabla(
    [
      ["Tarea", "Horas", "Estado"],
      ["Web", "12", "En curso"],
      ["Logo", "3,5", "Hecho"],
      ["App", "40", "En curso"],
    ],
    ["texto", "numero", "estado"],
    { filtros: { 2: "curso", 1: ">20" } },
  );
  assert.deepEqual(filasApagadas(t), [1, 2]);
  assert.equal(t.celdas.length, 4);
  assert.deepEqual(filasApagadas({ ...t, datos: { ...t.datos, filtros: {} } }), []);
});

test("adivinar el tipo de una columna", () => {
  assert.equal(adivinarTipo(["12", "3,5", ""]), "numero");
  assert.equal(adivinarTipo(["28/09/2026", "2026-10-01"]), "fecha");
  assert.equal(adivinarTipo(["Hecho", "En curso", "pendiente"]), "estado");
  assert.equal(adivinarTipo(["Web", "12"]), "texto");
  assert.equal(adivinarTipo([]), "texto");
});
