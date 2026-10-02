// Pruebas de las herramientas del MCP del «Contexto» (Plan 23): `contexto_leer`,
// `contexto_escribir` y el resumen que lleva `pizarra_leer`. La Pizarra se
// SIMULA con un servidor de mentira en 127.0.0.1 (no hay base de datos): lo que
// se comprueba es lo que MANDA y cómo CONTESTA el programa MCP.
//   node --experimental-strip-types --no-warnings --test scripts/probar-contexto-mcp.mjs
import assert from "node:assert/strict";
import http from "node:http";
import { after, test } from "node:test";
import { avisoDeCampo, camposDeMas } from "../lib/mcp/esquemas.ts";

const ID = "0f8e1c2a-3b4d-4e5f-8a9b-0c1d2e3f4a5b";
const LLAVE = "k".repeat(40);

const peticiones = [];
let respuestas = {};
const servidor = http.createServer(async (req, res) => {
  let cuerpo = "";
  for await (const trozo of req) cuerpo += trozo;
  peticiones.push({ metodo: req.method, ruta: req.url, llave: req.headers["x-pizarra-mcp"], cuerpo: cuerpo ? JSON.parse(cuerpo) : null });
  const sinQuery = req.url.split("?")[0];
  const r = respuestas[`${req.method} ${req.url}`] ?? respuestas[`${req.method} ${sinQuery}`] ?? { estado: 404, datos: {} };
  res.writeHead(r.estado, { "content-type": "application/json" });
  res.end(JSON.stringify(r.datos));
});
await new Promise((listo) => servidor.listen(0, "127.0.0.1", listo));
// ANTES de cargar el MCP: lee la dirección y la llave al importarse
process.env.PIZARRA_URL = `http://127.0.0.1:${servidor.address().port}`;
process.env.PIZARRA_MCP_LLAVE = LLAVE;
const { HERRAMIENTAS, esquemaJson } = await import("../mcp/herramientas.mjs");
after(() => servidor.close());

const herramienta = (nombre) => HERRAMIENTAS.find((h) => h.nombre === nombre);
/** Como lo hace mcp/servidor.mjs: comprobar lo que llega y llamar. */
const llamar = (nombre, args, extra) => {
  const h = herramienta(nombre);
  return h.hacer(h.esquema.parse(args), extra);
};
const texto = (r) => r.content[0].text;
const reiniciar = (nuevas) => {
  peticiones.length = 0;
  respuestas = nuevas;
};

test("CX-18: las dos herramientas existen, con su esquema y la guía de qué mandar", () => {
  const leer = esquemaJson(herramienta("contexto_leer").esquema);
  const escribir = esquemaJson(herramienta("contexto_escribir").esquema);
  assert.deepEqual(Object.keys(leer.properties), ["pizarra", "completo"]);
  assert.deepEqual(Object.keys(escribir.properties), ["pizarra", "fuentes", "peticion", "decisiones", "fuera", "anadido"]);
  assert.deepEqual(leer.required, ["pizarra"]);
  assert.deepEqual(escribir.required, ["pizarra"]);
  assert.match(herramienta("contexto_escribir").descripcion, /SUSTITUYEN/);
  assert.match(herramienta("contexto_leer").descripcion, /completo/);
  assert.match(herramienta("pizarra_leer").descripcion, /contexto_leer/);
  // 11 fuentes, no
  const once = Array.from({ length: 11 }, () => ({ tipo: "otro", titulo: "t" }));
  assert.equal(herramienta("contexto_escribir").esquema.safeParse({ pizarra: ID, fuentes: once }).success, false);
});

test("CX-19: un campo que no existe («decision») se avisa con el que se le parece", () => {
  const avisos = camposDeMas(herramienta("contexto_escribir").esquema, { pizarra: ID, decision: "x" }).map(avisoDeCampo);
  assert.equal(avisos.length, 1);
  assert.match(avisos[0], /decision/);
  assert.match(avisos[0], /decisiones/);
});

test("CX-20: contexto_escribir sin nada que escribir se queja ANTES de llamar al servidor", async () => {
  reiniciar({});
  await assert.rejects(llamar("contexto_escribir", { pizarra: ID }), /nada que escribir/);
  assert.equal(peticiones.length, 0);
});

test("CX-21: contexto_escribir manda un PATCH con la llave, los cambios y el nombre del programa", async () => {
  reiniciar({ [`PATCH /api/mcp/contexto/${ID}`]: { estado: 200, datos: { hecho: true, rev: 1, resumen: { peticion: "hola" } } } });
  const r = await llamar(
    "contexto_escribir",
    { pizarra: ID, peticion: "hola", fuentes: [{ tipo: "video", titulo: "T", enlace: "https://a", texto: "ENTERO" }] },
    { cliente: "claude-code" },
  );
  assert.equal(peticiones.length, 1);
  const p = peticiones[0];
  assert.equal(p.metodo, "PATCH");
  assert.equal(p.llave, LLAVE);
  assert.equal(p.cuerpo.cliente, "claude-code");
  assert.equal(p.cuerpo.cambios.peticion, "hola");
  assert.equal(p.cuerpo.cambios.fuentes[0].texto, "ENTERO");
  assert.equal("decisiones" in p.cuerpo.cambios, false, "lo que no se da, no se manda (se queda)");
  assert.deepEqual(JSON.parse(texto(r)), { hecho: true, rev: 1, resumen: { peticion: "hola" } });
});

test("CX-22: contexto_escribir: los errores del servidor llegan con su motivo", async () => {
  reiniciar({ [`PATCH /api/mcp/contexto/${ID}`]: { estado: 413, datos: { error: "grande", detalle: "La fuente 1: el texto tiene 300.000 caracteres" } } });
  await assert.rejects(llamar("contexto_escribir", { pizarra: ID, peticion: "x" }), /No se pudo escribir el contexto: La fuente 1: el texto tiene 300\.000/);
  reiniciar({ [`PATCH /api/mcp/contexto/${ID}`]: { estado: 404, datos: { motivo: "pizarra" } } });
  await assert.rejects(llamar("contexto_escribir", { pizarra: ID, peticion: "x" }), /no existe o está en la papelera/);
  reiniciar({ [`PATCH /api/mcp/contexto/${ID}`]: { estado: 502, datos: { error: "migracion", detalle: "Falta aplicar la migración 0006" } } });
  await assert.rejects(llamar("contexto_escribir", { pizarra: ID, peticion: "x" }), /migración 0006/);
  reiniciar({ [`PATCH /api/mcp/contexto/${ID}`]: { estado: 409, datos: { error: "conflicto", detalle: "vuelve a intentarlo" } } });
  await assert.rejects(llamar("contexto_escribir", { pizarra: ID, peticion: "x" }), /vuelve a intentarlo/);
});

test("CX-23: contexto_leer: sin `completo`, sin texto entero; con `completo`, se pide; sin contexto, lo dice", async () => {
  const contexto = { version: 1, fuentes: [{ id: "f1", tipo: "video", titulo: "T", caracteres: 5000, extracto: "hola…" }], peticion: "p", decisiones: "", fuera: "", anadido: "" };
  reiniciar({ [`GET /api/mcp/contexto/${ID}`]: { estado: 200, datos: { contexto, aviso: "cambió después" } } });
  const r = await llamar("contexto_leer", { pizarra: ID });
  assert.equal(peticiones[0].ruta, `/api/mcp/contexto/${ID}`);
  assert.equal(peticiones[0].metodo, "GET");
  assert.deepEqual(JSON.parse(texto(r)), { contexto, aviso: "cambió después" });
  await llamar("contexto_leer", { pizarra: ID, completo: true });
  assert.equal(peticiones[1].ruta, `/api/mcp/contexto/${ID}?completo=1`);
  // sin contexto
  reiniciar({ [`GET /api/mcp/contexto/${ID}`]: { estado: 200, datos: { contexto: null } } });
  assert.match(texto(await llamar("contexto_leer", { pizarra: ID })), /no tiene contexto todavía/);
  // pizarra que no existe
  reiniciar({ [`GET /api/mcp/contexto/${ID}`]: { estado: 404, datos: { motivo: "pizarra" } } });
  await assert.rejects(llamar("contexto_leer", { pizarra: ID }), /no existe o está en la papelera/);
});

test("CX-24: pizarra_leer lleva el resumen del contexto al principio; sin él, «sin contexto»; si falla, como siempre", async () => {
  const leido = { pagina: "p1", piezas: [{ id: "a" }] };
  const orden = { [`POST /api/mcp/orden`]: { estado: 200, datos: { resultado: leido } } };
  // con contexto
  reiniciar({ ...orden, [`GET /api/mcp/contexto/${ID}`]: { estado: 200, datos: { resumen: { peticion: "hola", aviso: "cambió" } } } });
  let r = JSON.parse(texto(await llamar("pizarra_leer", { pizarra: ID })));
  assert.deepEqual(Object.keys(r), ["contexto", "pagina", "piezas"], "el contexto, primero");
  assert.equal(r.contexto.peticion, "hola");
  assert.equal(peticiones.find((p) => p.ruta.startsWith("/api/mcp/contexto")).ruta, `/api/mcp/contexto/${ID}?resumen=1`);
  // sin contexto escrito
  reiniciar({ ...orden, [`GET /api/mcp/contexto/${ID}`]: { estado: 200, datos: { resumen: null } } });
  r = JSON.parse(texto(await llamar("pizarra_leer", { pizarra: ID })));
  assert.match(r.contexto, /^sin contexto: /);
  assert.match(r.contexto, /contexto_escribir/);
  // el servidor del contexto falla (sin la columna): pizarra_leer, como siempre, sin la clave
  reiniciar({ ...orden, [`GET /api/mcp/contexto/${ID}`]: { estado: 502, datos: { error: "migracion" } } });
  r = JSON.parse(texto(await llamar("pizarra_leer", { pizarra: ID })));
  assert.deepEqual(r, leido);
  // y si ni existe la ruta (404): lo mismo
  reiniciar({ ...orden });
  r = JSON.parse(texto(await llamar("pizarra_leer", { pizarra: ID })));
  assert.deepEqual(r, leido);
});
