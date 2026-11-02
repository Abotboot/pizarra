// Pruebas de lo PURO que trajo la auditoría 3 (2026-09-29): sin navegador ni
// servidor. `npm run probar:auditoria`
//   - AU-12: los caracteres nulos (lib/limpiar.ts)
//   - AU-27: los apuntes con versión (lib/apuntes.ts)
//   - AU-3:  de dónde viene una petición (lib/origen.ts)
//   - AU-7:  leer un cuerpo con tope (lib/cuerpo.ts)
//   - AU-6:  la llave de pestaña (lib/pestana.ts)
import assert from "node:assert/strict";
import { test } from "node:test";
import { canonico, comoNotas, mismosApuntes, revDe } from "../lib/apuntes.ts";
import { leerBytesConTope, leerJsonConTope } from "../lib/cuerpo.ts";
import { sinCaracteresNulos } from "../lib/limpiar.ts";
import { anfitrionPermitido, canalDelMismoSitio, vieneDeLaPizarra } from "../lib/origen.ts";
import { llavePestanaValida, nuevaLlavePestana } from "../lib/pestana.ts";

test("AU-12: los caracteres nulos se quitan de textos y claves, lo demás igual", () => {
  const dentro = { a: "ho\u0000la", "cl\u0000ave": ["x\u0000", 3, null, { b: "\u0000" }], n: 1.5, s: true };
  assert.deepEqual(sinCaracteresNulos(dentro), { a: "hola", clave: ["x", 3, null, { b: "" }], n: 1.5, s: true });
  const limpio = { a: "hola", b: [1, 2] };
  assert.equal(sinCaracteresNulos(limpio), limpio, "sin nulos: el MISMO objeto (sin copiar)");
  assert.equal(sinCaracteresNulos("a\u0000b"), "ab");
  assert.equal(sinCaracteresNulos(null), null);
});

test("AU-27: la versión de los apuntes se lee, se compara y lo de antes cuenta como 0", () => {
  const doc = { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "hola" }] }] };
  assert.equal(revDe(comoNotas({ version: 1, general: doc, rev: 4 })), 4);
  assert.equal(revDe(comoNotas({ version: 1, general: doc })), 0);
  assert.equal(comoNotas({ version: 1, general: doc, rev: -1 })?.rev, undefined, "una versión rara no cuenta");
  assert.equal(comoNotas({ version: 1, general: doc, rev: 1.5 })?.rev, undefined);
  // la base de datos cambia el orden de las claves: lo mismo es lo mismo
  const aLoBd = { content: [{ content: [{ text: "hola", type: "text" }], type: "paragraph" }], type: "doc" };
  assert.equal(canonico(doc), canonico(aLoBd));
  assert.equal(mismosApuntes({ version: 1, general: doc, rev: 3 }, { version: 1, general: aLoBd, rev: 7 }), true);
  assert.equal(mismosApuntes({ version: 1, general: doc }, { version: 1, general: null }), false);
  assert.equal(mismosApuntes(null, { version: 1, general: null }), true);
});

test("AU-3: solo tu ordenador (y *.localhost) puede ser el anfitrión", () => {
  for (const bueno of ["localhost:3000", "pizarra.localhost:3000", "127.0.0.1:3000", "[::1]:3000", "LOCALHOST"]) {
    assert.equal(anfitrionPermitido(bueno), true, bueno);
  }
  for (const malo of ["malvado.example:3000", "localhost.malvado.example", "192.168.1.20:3000", "", null]) {
    assert.equal(anfitrionPermitido(malo), false, String(malo));
  }
  const peticion = (host, origin) => new Request("http://x/", { method: "POST", headers: { host, ...(origin ? { origin } : {}) } });
  assert.equal(vieneDeLaPizarra(peticion("pizarra.localhost:3000", "http://pizarra.localhost:3000")), true);
  assert.equal(vieneDeLaPizarra(peticion("localhost:3000", "http://localhost:3000")), true);
  // DNS rebinding: Host y Origin iguales, pero de fuera
  assert.equal(vieneDeLaPizarra(peticion("malvado.example:3000", "http://malvado.example:3000")), false);
  // otra web
  assert.equal(vieneDeLaPizarra(peticion("localhost:3000", "https://malvado.example")), false);
  // sin Origin
  assert.equal(vieneDeLaPizarra(peticion("localhost:3000", null)), false);
});

test("AU-6b: el canal del MCP se abre también por la dirección de Tailscale (sin Sec-Fetch-*)", () => {
  const antes = process.env.PIZARRA_RED;
  const canal = (host, cabeceras = {}) => new Request("http://x/", { headers: { host, ...cabeceras } });
  try {
    process.env.PIZARRA_RED = "100.79.70.74";
    // como lo manda el navegador en http://100.79.70.74:3000: ni Origin ni Sec-Fetch-*
    assert.equal(canalDelMismoSitio(canal("100.79.70.74:3000"), true), true);
    // en pizarra.localhost, el navegador sí manda Sec-Fetch-Site
    assert.equal(canalDelMismoSitio(canal("pizarra.localhost:3000", { "sec-fetch-site": "same-origin" }), true), true);
    // con Origin, como siempre
    assert.equal(canalDelMismoSitio(canal("100.79.70.74:3000", { origin: "http://100.79.70.74:3000" }), true), true);
    // desde otra web: el navegador dice de dónde viene, y no vale
    assert.equal(canalDelMismoSitio(canal("100.79.70.74:3000", { origin: "https://malvado.example" }), true), false);
    assert.equal(canalDelMismoSitio(canal("pizarra.localhost:3000", { "sec-fetch-site": "cross-site" }), true), false);
    assert.equal(canalDelMismoSitio(canal("pizarra.localhost:3000", { "sec-fetch-site": "same-site" }), true), false);
    // una pestaña con el código de antes (no se turna): sin cabeceras, no
    assert.equal(canalDelMismoSitio(canal("100.79.70.74:3000"), false), false);
    // con Sec-Fetch-Site (pizarra.localhost, con candado) no hace falta turnarse
    assert.equal(canalDelMismoSitio(canal("pizarra.localhost:3000", { "sec-fetch-site": "same-origin" }), false), true);
    // un anfitrión que no es tu ordenador, aunque no traiga nada
    assert.equal(canalDelMismoSitio(canal("malvado.example:3000"), true), false);
    assert.equal(canalDelMismoSitio(canal("192.168.1.47:3000"), true), false);
    // sin PIZARRA_RED, la dirección de Tailscale no es tu ordenador
    delete process.env.PIZARRA_RED;
    assert.equal(canalDelMismoSitio(canal("100.79.70.74:3000"), true), false);
  } finally {
    if (antes === undefined) delete process.env.PIZARRA_RED;
    else process.env.PIZARRA_RED = antes;
  }
});

test("AU-7: el cuerpo se deja de leer al pasar del tope", async () => {
  const cuerpo = (texto) => new Request("http://x/", { method: "POST", body: texto });
  assert.deepEqual(await leerJsonConTope(cuerpo('{"a":1}'), 100), { ok: true, valor: { a: 1 } });
  assert.deepEqual(await leerJsonConTope(cuerpo("x".repeat(101)), 100), { ok: false, estado: 413 });
  assert.deepEqual(await leerJsonConTope(cuerpo("{roto"), 100), { ok: false, estado: 400 });
  const bytes = await leerBytesConTope(cuerpo("abc"), 3);
  assert.equal(bytes.ok, true);
  assert.equal(bytes.ok && bytes.valor.length, 3);
  // la cabecera de tamaño miente: cuenta lo que llega
  const mentira = new Request("http://x/", { method: "POST", body: "x".repeat(50), headers: { "content-length": "5" } });
  assert.equal((await leerBytesConTope(mentira, 10)).ok, false);
});

test("AU-6: la llave de pestaña: la firmada vale, una inventada o tocada no", async () => {
  const antes = process.env.PIZARRA_MCP_LLAVE;
  process.env.PIZARRA_MCP_LLAVE = "p".repeat(40);
  try {
    const llave = await nuevaLlavePestana();
    assert.ok(llave && llave.includes("."));
    assert.equal(await llavePestanaValida(llave), true);
    const [azar, firma] = llave.split(".");
    assert.equal(await llavePestanaValida(`${azar}x.${firma}`), false, "otro número con la misma firma");
    // la firma con su última letra cambiada (si ya acababa en «A», por «B»: antes salía igual 1 de cada 64)
    assert.equal(await llavePestanaValida(`${azar}.${firma.slice(0, -1)}${firma.endsWith("A") ? "B" : "A"}`), false);
    assert.equal(await llavePestanaValida("inventada"), false);
    assert.equal(await llavePestanaValida(`${llave}.sobra`), false);
    assert.equal(await llavePestanaValida(null), false);
    // otro servidor (otra llave) no la reconoce
    process.env.PIZARRA_MCP_LLAVE = "q".repeat(40);
    assert.equal(await llavePestanaValida(llave), false);
    // sin llave en el servidor, ninguna
    process.env.PIZARRA_MCP_LLAVE = "";
    assert.equal(await nuevaLlavePestana(), null);
  } finally {
    process.env.PIZARRA_MCP_LLAVE = antes;
  }
});
