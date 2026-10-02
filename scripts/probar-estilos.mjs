// Pruebas del modelo de los ESTILOS (Plan 20, lib/estilos/modelo.ts): un solo
// «Estilo» = un tema (los colores) y, si quiere, sus letras.
// `npm run probar:estilos`
import { register } from "node:module";
import { test } from "node:test";
import assert from "node:assert/strict";

register("./cargador-ts.mjs", import.meta.url);

const m = await import("../lib/estilos/modelo.ts");
const { ESTILO_NICO, ESTILO_PIZARRA } = await import("../lib/plantillas/estilos.ts");
const { TEMAS, TEMA_PIZARRA } = await import("../components/temas/catalogo.ts");
const { LETRAS } = await import("../lib/mcp/esquemas.ts");

const letras = new Set(Object.keys(LETRAS));

test("estilos: los de fábrica son 11 (Pizarra, Nico y los 9 temas), valen y sus letras existen", () => {
  assert.equal(m.ESTILOS_FABRICA.length, 11);
  assert.deepEqual(m.ESTILOS_FABRICA.slice(0, 2).map((e) => e.id), ["pizarra", "nico"]);
  for (const e of m.ESTILOS_FABRICA) assert.ok(m.esEstiloPizarra(e, letras), e.id);
  // los 8 temas de antes, sin letras (no tocan las letras: se portan como antes)
  for (const t of TEMAS) {
    const e = m.estiloDeFabrica(t.id);
    assert.ok(e && !e.letras && e.tema === t, t.id);
  }
});

test("estilos: por id o por nombre, con o sin tildes", () => {
  assert.equal(m.estiloDeFabrica("Océano")?.id, "oceano");
  assert.equal(m.estiloDeFabrica("oceano")?.id, "oceano");
  assert.equal(m.estiloDeFabrica("NICO")?.id, "nico");
  assert.equal(m.estiloDeFabrica("no existe"), null);
});

test("estilos: en las plantillas, Nico y Pizarra son los de la tanda 1 (idénticos)", () => {
  assert.equal(m.estiloDePlantilla(m.ESTILO_FABRICA_NICO), ESTILO_NICO);
  assert.equal(m.estiloDePlantilla(m.ESTILO_FABRICA_PIZARRA), ESTILO_PIZARRA);
});

test("estilos: un tema en una plantilla lleva sus colores por papel y las letras de la Pizarra", () => {
  const oceano = m.estiloDeFabrica("oceano");
  const p = m.estiloDePlantilla(oceano);
  assert.equal(p.fondo, oceano.tema.fondo);
  assert.equal(p.tinta, oceano.tema.tinta);
  assert.equal(p.acento, oceano.tema.fuertes[4]);
  assert.equal(p.etiqueta.relleno, oceano.tema.claros[0]);
  assert.deepEqual(p.colores, [...oceano.tema.claros]);
  assert.deepEqual(p.letras, ESTILO_PIZARRA.letras);
  // todos los colores, #rrggbb
  const colores = JSON.stringify(p).match(/#[0-9a-f]+/gi);
  for (const c of colores) assert.match(c, /^#[0-9a-f]{6}$/i);
});

test("estilos: uno propio con lo del editor, y de vuelta al editor igual", () => {
  const campos = {
    nombre: "Mi marca",
    fondo: "#FDF6EC",
    tinta: "#3b2f2f",
    fuertes: ["#f59f00", "#f76707", "#e03131", "#2f9e44", "#1971c2", "#7048e8"],
    acento: 3,
    letras: { titulo: "Montserrat", cuerpo: "Inter" },
  };
  const e = m.estiloPropio(campos, "abc");
  assert.ok(e && m.esEstiloPizarra(e, letras));
  assert.equal(e.tema.fondo, "#fdf6ec");
  const vuelta = m.camposDe(e);
  assert.deepEqual({ ...vuelta, fondo: vuelta.fondo.toUpperCase() }, { ...campos });
  const p = m.estiloDePlantilla(e);
  assert.equal(p.acento, "#2f9e44");
  assert.equal(p.letras.titulo, "Montserrat");
  assert.equal(p.tituloConNegrita, true);
  // mal: sin nombre, un color que no es, un acento de fuera
  assert.equal(m.estiloPropio({ ...campos, nombre: " " }), null);
  assert.equal(m.estiloPropio({ ...campos, fondo: "rojo" }), null);
  assert.equal(m.estiloPropio({ ...campos, acento: 9 }), null);
  // y lo que viene roto no vale
  assert.equal(m.esEstiloPizarra({ ...e, letras: { titulo: "Comic Sans", cuerpo: "Inter" } }, letras), false);
  assert.equal(m.esEstiloPizarra({ ...e, tema: { ...e.tema, claros: ["#fff"] } }), false);
});

test("estilos: un tema guardado de antes (en el navegador) se lee como su estilo", () => {
  const oceano = TEMAS.find((t) => t.id === "oceano");
  assert.equal(m.estiloDeTema(oceano).id, "oceano");
  const propio = { ...TEMA_PIZARRA, id: "propio", nombre: "El tuyo", fondo: "#fafafa" };
  const e = m.estiloDeTema(propio);
  assert.equal(e.nombre, "El tuyo");
  assert.equal(e.letras, undefined);
});

test("estilos: «Guardar el estilo de esta pizarra» saca el fondo y las letras más usadas", () => {
  const nombre = (n) => Object.entries(LETRAS).find(([, v]) => v === n)?.[0] ?? null;
  const elementos = [
    { type: "text", fontFamily: 37, fontSize: 104 },
    { type: "text", fontFamily: 37, fontSize: 50 },
    { type: "text", fontFamily: 36, fontSize: 15 },
    { type: "text", fontFamily: 36, fontSize: 15 },
    { type: "text", fontFamily: 17, fontSize: 16 },
    { type: "rectangle" },
  ];
  const c = m.estiloDesdePizarra(elementos, "#F4F4F4", m.estiloDeFabrica("oceano"), nombre);
  assert.equal(c.fondo, "#f4f4f4");
  assert.deepEqual(c.letras, { titulo: "Archivo Black", cuerpo: "Archivo" });
  assert.deepEqual(c.fuertes, [...m.estiloDeFabrica("oceano").tema.fuertes]);
});
