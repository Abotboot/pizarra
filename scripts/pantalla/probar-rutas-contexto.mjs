// Las rutas REALES del Contexto (Plan 23): la Pizarra de verdad en 127.0.0.1:3000
// contra la Supabase de mentira en 127.0.0.1:54321 (ver supabase-de-mentira.mjs
// para arrancarlas). `node scripts/pantalla/probar-rutas-contexto.mjs`
// Mira: sin la migración (502, nunca 503), guardar con versión y choques, límites,
// el MCP, «cambió después», la papelera y la PRIVACIDAD (regla de oro #9: abrir y
// listar no piden la columna `contexto`).
import assert from "node:assert/strict";
import http from "node:http";
import { HOST, LLAVE, pedir, admin } from "./ayuda.mjs";

const log = () => pedir("GET", "/__admin/log", { puerto: 54321, host: "127.0.0.1" }).then((r) => r.datos);
const panel = (m, id, cuerpo) => pedir(m, `/api/pizarras/${id}/contexto`, { cuerpo, cabeceras: m === "PUT" ? { origin: `http://${HOST}` } : {} });
const mcp = (m, id, q = "", cuerpo) => pedir(m, `/api/mcp/contexto/${id}${q}`, { cuerpo, cabeceras: { "x-pizarra-mcp": LLAVE } });

const resultados = [];
const prueba = async (nombre, f) => {
  try {
    await f();
    resultados.push(["OK", nombre]);
  } catch (e) {
    resultados.push(["FALLA", `${nombre}\n      ${String(e.message).split("\n").slice(0, 6).join("\n      ")}`]);
  }
};

await admin("/__admin/reset");
const T0 = "2026-01-05T10:00:00.000Z";
const p = await admin("/__admin/sembrar", {
  pizarra: { nombre: "Prueba del contexto" },
  paginas: [{ orden: 1, titulo: "Uno", actualizada_en: T0 }],
});
const ID = p.id;

// ── 1. sin la columna (migración 0006 sin aplicar) ──────────────────────────
await prueba("sin la columna: el panel dice 502 «migracion» (GET y PUT)", async () => {
  const g = await panel("GET", ID);
  assert.equal(g.estado, 502);
  assert.equal(g.datos.error, "migracion");
  const put = await panel("PUT", ID, { contexto: { version: 1, peticion: "x" }, base: 0 });
  assert.equal(put.estado, 502);
  assert.equal(put.datos.error, "migracion");
});
await prueba("sin la columna: el MCP da 502 (NUNCA 503) en leer, resumen y escribir", async () => {
  for (const r of [await mcp("GET", ID), await mcp("GET", ID, "?resumen=1"), await mcp("PATCH", ID, "", { cambios: { peticion: "x" } })]) {
    assert.equal(r.estado, 502);
    assert.equal(r.datos.error, "migracion");
    assert.match(r.datos.detalle, /0006/);
  }
});
await prueba("sin la columna: abrir la pizarra sigue funcionando (páginas y la página /p/<id>)", async () => {
  const pag = await pedir("GET", `/api/pizarras/${ID}/paginas`);
  assert.equal(pag.estado, 200, JSON.stringify(pag.datos).slice(0, 300));
  const html = await pedir("GET", `/p/${ID}`);
  assert.equal(html.estado, 200);
});

// ── 2. la columna ya está ──────────────────────────────────────────────────
await admin("/__admin/columna", { tabla: "wb_pizarras", columna: "contexto", existe: true });
await admin("/__admin/limpiar-log");

await prueba("GET sin contexto: contexto null y la fecha del último dibujo (la de la página, no la de la pizarra)", async () => {
  const g = await panel("GET", ID);
  assert.equal(g.estado, 200);
  assert.equal(g.datos.contexto, null);
  assert.equal(Date.parse(g.datos.ultimoDibujo), Date.parse(T0));
  assert.match(g.datos.ultimoDibujo, /\+00:00$/, "con el formato de Supabase");
  assert.equal(g.cabeceras["cache-control"], "no-store");
});

let rev1;
await prueba("PUT del panel: base 0 → hecho, versión 1, creado y actualizado «a mano» con fechas del servidor", async () => {
  const antes = Date.now();
  const r = await panel("PUT", ID, { contexto: { version: 1, peticion: "Un tablero", decisiones: "Una página", fuentes: [{ tipo: "video", titulo: "T", enlace: "https://a", texto: "ENTERO" }], creado: { fecha: "1999-01-01T00:00:00Z", por: "falsa" } }, base: 0 });
  assert.equal(r.estado, 200, JSON.stringify(r.datos));
  rev1 = r.datos.contexto;
  assert.equal(rev1.rev, 1);
  assert.equal(rev1.fuentes[0].id, "f1", "el servidor da el id a la fuente nueva");
  assert.equal(rev1.actualizado.por, "a mano");
  assert.ok(Date.parse(rev1.actualizado.fecha) >= antes - 1000);
  // `creado` lo manda el cliente en su copia; con un contexto sin guardar antes lo respeta (es el que ya traía)
  assert.equal(rev1.creado.por, "falsa");
});
await prueba("PUT de un Contexto nuevo desde cero pone creado = actualizado", async () => {
  const q = await admin("/__admin/sembrar", { pizarra: { nombre: "Otra" }, paginas: [{ orden: 1 }] });
  const r = await panel("PUT", q.id, { contexto: { version: 1, peticion: "hola" }, base: 0 });
  assert.equal(r.estado, 200);
  assert.deepEqual(r.datos.contexto.creado, r.datos.contexto.actualizado);
});
await prueba("GET devuelve lo guardado (con su versión y sus claves)", async () => {
  const g = await panel("GET", ID);
  assert.equal(g.datos.contexto.rev, 1);
  assert.equal(g.datos.contexto.peticion, "Un tablero");
  assert.equal(g.datos.contexto.fuentes[0].texto, "ENTERO");
});
await prueba("PUT con base vieja y otro contenido: 409 con lo que hay; con el mismo contenido: «ya lo tengo» 200", async () => {
  // alguien guarda (rev 2)
  const a = await panel("PUT", ID, { contexto: { ...rev1, decisiones: "Dos páginas" }, base: 1 });
  assert.equal(a.estado, 200);
  assert.equal(a.datos.contexto.rev, 2);
  // otra pestaña, con la versión 1, escribe otra cosa: choca
  const b = await panel("PUT", ID, { contexto: { ...rev1, decisiones: "Tres páginas" }, base: 1 });
  assert.equal(b.estado, 409);
  assert.equal(b.datos.error, "conflicto");
  assert.equal(b.datos.contexto.decisiones, "Dos páginas");
  assert.equal(b.datos.contexto.rev, 2);
  // el mismo contenido que ya está: no es un choque
  const c = await panel("PUT", ID, { contexto: { ...rev1, decisiones: "Dos páginas" }, base: 1 });
  assert.equal(c.estado, 200);
  assert.equal(c.datos.contexto.rev, 2, "no sube la versión");
});
await prueba("PUT: sin origen 403, id malo 404, JSON roto 400, cuerpo mal formado 400, pasado de límite 413", async () => {
  const sinOrigen = await pedir("PUT", `/api/pizarras/${ID}/contexto`, { cuerpo: { contexto: { version: 1 }, base: 0 } });
  assert.equal(sinOrigen.estado, 403);
  assert.equal((await panel("PUT", "no-es-un-id", { contexto: { version: 1 }, base: 0 })).estado, 404);
  assert.equal((await panel("PUT", ID, { contexto: { version: 7 }, base: 2 })).estado, 400);
  assert.equal((await panel("PUT", ID, { contexto: { version: 1, peticion: 5 }, base: 2 })).estado, 400);
  assert.equal((await panel("PUT", ID, { contexto: { version: 1 }, base: -1 })).estado, 400);
  const grande = await panel("PUT", ID, { contexto: { version: 1, peticion: "a".repeat(20001) }, base: 2 });
  assert.equal(grande.estado, 413);
  assert.match(grande.datos.detalle, /Qué se pidió/);
  const roto = await new Promise((listo) => {
    const req = http.request({ host: "127.0.0.1", port: 3000, path: `/api/pizarras/${ID}/contexto`, method: "PUT", headers: { host: HOST, origin: `http://${HOST}`, "content-type": "application/json" } }, (res) => {
      res.resume();
      res.on("end", () => listo(res.statusCode));
    });
    req.end("{no es json");
  });
  assert.equal(roto, 400);
});

// ── 3. el MCP ───────────────────────────────────────────────────────────────
await prueba("MCP sin llave 401; con otra llave 401; pizarra que no existe 404", async () => {
  assert.equal((await pedir("GET", `/api/mcp/contexto/${ID}`)).estado, 401);
  assert.equal((await pedir("GET", `/api/mcp/contexto/${ID}`, { cabeceras: { "x-pizarra-mcp": "x".repeat(40) } })).estado, 401);
  assert.equal((await mcp("GET", "00000000-0000-4000-8000-000000000000")).estado, 404);
  assert.equal((await mcp("GET", "no-es-un-id")).estado, 404);
});
await prueba("MCP GET: sin `completo`, las fuentes SIN su texto (tamaño y principio); con `completo`, con él", async () => {
  const g = await mcp("GET", ID);
  assert.equal(g.estado, 200);
  const f = g.datos.contexto.fuentes[0];
  assert.equal("texto" in f, false);
  assert.equal(f.caracteres, 6);
  assert.equal(f.extracto, "ENTERO");
  const c = await mcp("GET", ID, "?completo=1");
  assert.equal(c.datos.contexto.fuentes[0].texto, "ENTERO");
  assert.ok(c.datos.ultimoDibujo);
  const r = await mcp("GET", ID, "?resumen=1");
  assert.equal(r.datos.resumen.decisiones, "Dos páginas");
  assert.equal(r.datos.resumen.fuentes[0].caracteres, 6);
  assert.equal("texto" in r.datos.resumen.fuentes[0], false);
  assert.equal(r.datos.resumen.fuentes.length, 1);
});
await prueba("MCP PATCH: lo que se da sustituye y lo demás se queda; firma «IA (Claude Code)»; la fuente con id conserva su texto", async () => {
  const r = await mcp("PATCH", ID, "", {
    cambios: { fuera: "Los precios", fuentes: [{ id: "f1", tipo: "video", titulo: "Título nuevo" }, { tipo: "articulo", titulo: "Otra", texto: "x".repeat(300_000 > 200_000 ? 5000 : 10) }] },
    cliente: "claude-code",
  });
  assert.equal(r.estado, 200, JSON.stringify(r.datos));
  assert.equal(r.datos.hecho, true);
  assert.equal(r.datos.rev, 3);
  const g = await mcp("GET", ID, "?completo=1");
  const c = g.datos.contexto;
  assert.equal(c.fuera, "Los precios");
  assert.equal(c.peticion, "Un tablero", "lo que no se dio, se queda");
  assert.equal(c.decisiones, "Dos páginas");
  assert.equal(c.fuentes.length, 2);
  assert.equal(c.fuentes[0].titulo, "Título nuevo");
  assert.equal(c.fuentes[0].texto, "ENTERO", "sin `texto` en una fuente con `id`: se conserva");
  assert.equal(c.fuentes[0].enlace, "https://a", "y su enlace");
  assert.equal(c.fuentes[1].id, "f2");
  assert.equal(c.actualizado.por, "IA (Claude Code)");
  assert.equal(c.creado.por, "falsa", "creado no cambia");
});
await prueba("MCP PATCH: sin nada que escribir 400, campo de más 400, 11 fuentes 400, tipo malo 400", async () => {
  assert.equal((await mcp("PATCH", ID, "", { cambios: {} })).estado, 400);
  assert.equal((await mcp("PATCH", ID, "", { cambios: { peticion: "x" }, otro: 1 })).estado, 400);
  const once = Array.from({ length: 11 }, () => ({ tipo: "otro", titulo: "t" }));
  assert.equal((await mcp("PATCH", ID, "", { cambios: { fuentes: once } })).estado, 400);
  assert.equal((await mcp("PATCH", ID, "", { cambios: { fuentes: [{ tipo: "tuit", titulo: "t" }] } })).estado, 400);
  const r = await mcp("PATCH", ID, "", { cambios: { peticion: "a".repeat(20001) } });
  assert.equal(r.estado, 400);
});
await prueba("MCP PATCH: el Contexto entero no pasa de 4 MB (413 con el motivo)", async () => {
  const fuentes = Array.from({ length: 10 }, (_, i) => ({ tipo: "otro", titulo: `f${i}`, texto: "字".repeat(200_000) }));
  const r = await mcp("PATCH", ID, "", { cambios: { fuentes } });
  assert.equal(r.estado, 413, JSON.stringify(r.datos).slice(0, 200));
  assert.match(r.datos.detalle, /4 MB/);
});
await prueba("MCP PATCH desde cero en una pizarra sin contexto, sin `cliente`: firma «IA»", async () => {
  const q = await admin("/__admin/sembrar", { pizarra: { nombre: "Sin contexto" }, paginas: [{ orden: 1 }] });
  const sin = await mcp("GET", q.id, "?resumen=1");
  assert.equal(sin.datos.resumen, null);
  const r = await mcp("PATCH", q.id, "", { cambios: { peticion: "hola" } });
  assert.equal(r.estado, 200);
  assert.equal(r.datos.rev, 1);
  const g = await mcp("GET", q.id);
  assert.equal(g.datos.contexto.actualizado.por, "IA");
  assert.equal(g.datos.contexto.fuentes.length, 0);
});

// ── 4. «cambió después» ────────────────────────────────────────────────────
await prueba("«cambió después»: solo avisa si se DIBUJÓ después (página), no por mover la pizarra", async () => {
  const antes = await mcp("GET", ID);
  assert.equal(antes.datos.aviso, undefined);
  // la pizarra se «toca» (espejo, abrir): NO es dibujar
  await admin("/__admin/actualizar", { tabla: "wb_pizarras", id: ID, cambios: { actualizada_en: "2030-01-01T00:00:00Z" } });
  assert.equal((await mcp("GET", ID)).datos.aviso, undefined, "wb_pizarras.actualizada_en no cuenta");
  // el contexto se escribió hace 2 h y se dibujó en la página hace 1 h (después de escribirlo)
  const c = (await mcp("GET", ID)).datos.contexto;
  const hace = (min) => new Date(Date.now() - min * 60_000).toISOString();
  await admin("/__admin/actualizar", { tabla: "wb_pizarras", id: ID, cambios: { contexto: { ...c, actualizado: { ...c.actualizado, fecha: hace(120) } } } });
  const paginas = await admin("/__admin/tabla", { tabla: "wb_paginas" });
  const suya = paginas.find((x) => x.pizarra_id === ID);
  await admin("/__admin/actualizar", { tabla: "wb_paginas", id: suya.id, cambios: { actualizada_en: hace(60) } });
  const g = await mcp("GET", ID);
  assert.match(g.datos.aviso, /cambió después de escribir esto/);
  assert.match((await mcp("GET", ID, "?resumen=1")).datos.resumen.aviso, /cambió después/);
  // escribirlo otra vez (a mano o la IA) lo pone al día
  const r = await mcp("PATCH", ID, "", { cambios: { peticion: "Un tablero (revisado)" } });
  assert.equal(r.estado, 200);
  assert.equal((await mcp("GET", ID)).datos.aviso, undefined);
});

// ── 5. la papelera ─────────────────────────────────────────────────────────
await prueba("en la papelera: GET, PUT y PATCH dan 404 y no se escribe", async () => {
  await admin("/__admin/actualizar", { tabla: "wb_pizarras", id: ID, cambios: { borrada_en: "2026-10-02T12:00:00Z" } });
  assert.equal((await panel("GET", ID)).estado, 404);
  assert.equal((await panel("PUT", ID, { contexto: { version: 1, peticion: "x" }, base: 3 })).estado, 404);
  assert.equal((await mcp("PATCH", ID, "", { cambios: { peticion: "x" } })).estado, 404);
  assert.equal((await mcp("GET", ID)).estado, 404);
  await admin("/__admin/actualizar", { tabla: "wb_pizarras", id: ID, cambios: { borrada_en: null } });
});

// ── 6. privacidad: ninguna petición de abrir o listar pide `contexto` ───────
await prueba("PRIVACIDAD (regla #9): abrir, listar y guardar el dibujo NUNCA piden la columna contexto", async () => {
  await admin("/__admin/limpiar-log");
  assert.equal((await pedir("GET", `/p/${ID}`)).estado, 200);
  assert.equal((await pedir("GET", `/api/pizarras/${ID}/paginas`)).estado, 200);
  assert.equal((await pedir("GET", `/`)).estado, 200);
  assert.equal((await pedir("GET", `/favoritas`)).estado, 200);
  assert.equal((await pedir("GET", `/papelera`)).estado, 200);
  assert.equal((await pedir("GET", `/api/pizarras/${ID}/notas`)).estado, 200);
  assert.equal((await pedir("GET", `/api/mcp/pizarras`, { cabeceras: { "x-pizarra-mcp": LLAVE } })).estado, 200);
  const entradas = await log();
  assert.ok(entradas.length > 5, `pocas peticiones registradas: ${entradas.length}`);
  const tocan = entradas.filter((e) => JSON.stringify(e).includes("contexto"));
  assert.deepEqual(tocan, [], "alguna petición nombra `contexto`: " + JSON.stringify(tocan));
  const resumen = [...new Set(entradas.filter((e) => e.tabla === "wb_pizarras").map((e) => `${e.metodo} ${e.select ?? "-"}`))];
  console.log("  (columnas pedidas a wb_pizarras al abrir/listar:", resumen.join(" | "), ")");
});
await prueba("PRIVACIDAD: copiar una página a otra pizarra NO lleva el contexto", async () => {
  const q = await admin("/__admin/sembrar", { pizarra: { nombre: "Destino" }, paginas: [{ orden: 1 }] });
  const r = await pedir("POST", `/api/pizarras/${q.id}/paginas`, {
    cuerpo: { copiarDe: ID, titulo: "Copiada", documento: { type: "excalidraw", version: 2, elements: [], appState: {} } },
    cabeceras: { origin: `http://${HOST}` },
  });
  assert.equal(r.estado, 200, "la copia debe hacerse: " + JSON.stringify(r.datos).slice(0, 200));
  const paginasDestino = (await admin("/__admin/tabla", { tabla: "wb_paginas" })).filter((x) => x.pizarra_id === q.id);
  assert.equal(paginasDestino.length, 2, "la página copiada está en el destino");
  const filas = await admin("/__admin/tabla", { tabla: "wb_pizarras" });
  const destino = filas.find((x) => x.id === q.id);
  assert.ok(!destino.contexto, "la pizarra de destino no tiene contexto");
});

for (const [estado, nombre] of resultados) console.log(`${estado === "OK" ? "✔" : "✘"} ${nombre}`);
const fallos = resultados.filter(([e]) => e !== "OK").length;
console.log(`\n${resultados.length - fallos} de ${resultados.length} bien`);
process.exit(fallos ? 1 : 0);
