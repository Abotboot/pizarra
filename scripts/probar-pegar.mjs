// Pruebas de lo que se PEGA desde Excel o Google Sheets (Plan 21, lib/pegarDatos.ts).
// Se lanzan con `npm run probar:pegar`.
//
// Si algo de esto falla, un gráfico pegado sale mal leído (decimales, series),
// una tabla pierde casillas o un texto normal deja de pegarse como texto.

import { register } from "node:module";
import { test } from "node:test";
import assert from "node:assert/strict";

register("./cargador-ts.mjs", import.meta.url);
const { leerPegado, rejilla, numero } = await import("../lib/pegarDatos.ts");

test("rejilla: tabuladores, saltos, comillas de Excel y el salto del final", () => {
  assert.deepEqual(rejilla("a\tb\r\nc\td\r\n"), [["a", "b"], ["c", "d"]]);
  assert.deepEqual(rejilla('"dos\nlíneas"\t"con ""comillas"""\nx\ty\n'), [["dos\nlíneas", 'con "comillas"'], ["x", "y"]]);
  assert.deepEqual(rejilla("a\tb\tc\nd\n"), [["a", "b", "c"], ["d", "", ""]]);
  assert.deepEqual(rejilla("a\tb\n\n\n"), [["a", "b"]]);
});

test("números de una hoja: en español y en inglés", () => {
  assert.equal(numero("1,5"), 1.5);
  assert.equal(numero("1.234,5"), 1234.5);
  assert.equal(numero("1,234.5"), 1234.5);
  assert.equal(numero("12 %"), 12);
  assert.equal(numero("−3"), -3);
  assert.equal(numero("19 €"), 19);
  assert.equal(numero("Ene"), null);
  assert.equal(numero(""), null);
});

test("dos columnas (nombres y números) con su título → gráfico", () => {
  const p = leerPegado("Mes\tVentas\nEne\t10\nFeb\t20,5\nMar\t15\n");
  assert.equal(p.tipo, "grafico");
  assert.deepEqual(p.datos, [
    { etiqueta: "Ene", valor: 10 },
    { etiqueta: "Feb", valor: 20.5 },
    { etiqueta: "Mar", valor: 15 },
  ]);
  assert.equal(p.series, null);
  assert.equal(p.filas.length, 4);
});

test("sin título, varias series y al revés", () => {
  const sin = leerPegado("Ene\t10\nFeb\t20\n");
  assert.equal(sin.tipo, "grafico");
  assert.equal(sin.datos.length, 2);
  const series = leerPegado("Mes\tIngresos\tGastos\nEne\t10\t6\nFeb\t20\t9\n");
  assert.deepEqual(series.series, ["Ingresos", "Gastos"]);
  assert.deepEqual(series.datos[1], { etiqueta: "Feb", valor: 20, otros: [9] });
  const alReves = leerPegado("Ene\tFeb\tMar\n10\t20\t15\n");
  assert.equal(alReves.tipo, "grafico");
  assert.deepEqual(alReves.datos.map((d) => d.etiqueta), ["Ene", "Feb", "Mar"]);
});

test("una sola columna de números (con o sin título), también con decimales en español", () => {
  const p = leerPegado("1,5\n2,5\n3\n");
  assert.equal(p.tipo, "grafico");
  assert.deepEqual(p.datos.map((d) => d.valor), [1.5, 2.5, 3]);
  const t = leerPegado("Ventas\n10\n20\n");
  assert.deepEqual(t.datos.map((d) => d.valor), [10, 20]);
});

test("lo que no encaja en un gráfico → tabla (3 columnas de texto, más de 12 filas, 6 series)", () => {
  const texto = leerPegado("Nombre\tEmail\tCiudad\nAna\ta@x.com\tMadrid\nLuis\tl@x.com\tSevilla\n");
  assert.equal(texto.tipo, "tabla");
  assert.equal(texto.filas.length, 3);
  const muchas = leerPegado(Array.from({ length: 20 }, (_, i) => `D${i}\t${i}`).join("\n"));
  assert.equal(muchas.tipo, "tabla");
  // 6 columnas de números en 8 filas: ni de arriba abajo (6 series) ni al revés (8 series)
  const seis = leerPegado(Array.from({ length: 8 }, (_, i) => `F${i}\t1\t2\t3\t4\t5\t6`).join("\n"));
  assert.equal(seis.tipo, "tabla");
  // y al revés SÍ vale: 2 filas de números debajo de 6 nombres → 2 series
  const alReves = leerPegado("X\ta\tb\tc\td\te\tf\nA\t1\t2\t3\t4\t5\t6\nB\t1\t2\t3\t4\t5\t6\n");
  assert.equal(alReves.tipo, "grafico");
  assert.deepEqual(alReves.series, ["A", "B"]);
});

test("una tabla de más de 30 × 30 se recorta y lo dice", () => {
  const fila = Array.from({ length: 40 }, (_, c) => `c${c}`).join("\t");
  const p = leerPegado(Array.from({ length: 40 }, () => fila).join("\n"));
  assert.equal(p.tipo, "tabla");
  assert.equal(p.recortada, true);
  assert.equal(p.filas.length, 30);
  assert.equal(p.filas[0].length, 30);
});

test("revisor aparte: años de título, código con sangrías y teléfonos", () => {
  const anos = leerPegado("Producto\t2023\t2024\nA\t10\t20\nB\t30\t40\n");
  assert.equal(anos.tipo, "grafico");
  assert.deepEqual(anos.series, ["2023", "2024"]);
  assert.deepEqual(anos.datos.map((d) => d.etiqueta), ["A", "B"]);
  assert.equal(leerPegado("function f() {\n\treturn 1;\n}"), null);
  assert.equal(leerPegado("Índice\n\tuno\n\tdos\n\ttres"), null);
  assert.equal(leerPegado("600 123 456\n611 222 333\n"), null);
  assert.equal(numero("600 123 456"), null);
  // una fila sola copiada de una hoja sí es una tabla
  assert.equal(leerPegado("a\tb\tc").tipo, "tabla");
});

test("lo que NO es de una hoja se pega como siempre", () => {
  assert.equal(leerPegado("hola"), null);
  assert.equal(leerPegado("Un párrafo\ncon varias líneas\nde texto normal"), null);
  assert.equal(leerPegado("https://www.youtube.com/watch?v=abc"), null);
  assert.equal(leerPegado("42"), null);
  assert.equal(leerPegado("uno\t"), null);
  assert.equal(leerPegado(""), null);
});
