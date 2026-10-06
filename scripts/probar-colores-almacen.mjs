// Pruebas del ALMACÉN de los colores fijos en el navegador (Plan 26,
// components/colores/almacenFijos.ts), con un servidor y un almacenamiento de
// mentira. La lógica pura, en probar-colores.mjs.
// `npm run probar:colores`
import { register } from "node:module";
import { test } from "node:test";
import assert from "node:assert/strict";

register("./cargador-ts.mjs", import.meta.url);

const c = await import("../lib/colores.ts");
const { crearAlmacenFijos, CLAVE_CACHE } = await import("../components/colores/almacenFijos.ts");

function servidorDeMentira({ retrasoGet = 0, retrasoPatch = 0 } = {}) {
  const listas = {};
  const llamadas = [];
  let fallar = null; // { estado, cuerpo } para la próxima PATCH
  const dormir = (ms) => (ms ? new Promise((r) => setTimeout(r, ms)) : Promise.resolve());
  const respuesta = (estado, cuerpo) => ({ ok: estado >= 200 && estado < 300, status: estado, json: async () => structuredClone(cuerpo) });
  const fetch = async (url, init = {}) => {
    const metodo = init.method ?? "GET";
    llamadas.push(`${metodo} ${url}${init.body ? ` ${init.body}` : ""}`);
    if (metodo === "GET") {
      // como un servidor de verdad: lo que había al LLEGAR la petición, aunque tarde en contestar
      const foto = structuredClone(listas);
      await dormir(retrasoGet);
      return respuesta(200, { listas: foto });
    }
    await dormir(retrasoPatch);
    if (fallar) {
      const f = fallar;
      fallar = null;
      return respuesta(f.estado, f.cuerpo);
    }
    const lista = url.split("/").pop();
    const op = JSON.parse(init.body);
    const actual = listas[lista] ?? { rev: 0, datos: c.comoDatos({}) };
    const r = c.aplicar(actual.datos, op);
    if (r.error) return respuesta(409, { error: r.error });
    if (r.cambio) listas[lista] = { rev: actual.rev + 1, datos: r.datos };
    return respuesta(200, { lista, ...(listas[lista] ?? actual) });
  };
  return { fetch, listas, llamadas, fallarLaSiguiente: (estado, cuerpo) => (fallar = { estado, cuerpo }) };
}

const memoria = (inicial = {}) => {
  const m = { ...inicial };
  return { getItem: (k) => m[k] ?? null, setItem: (k, v) => void (m[k] = v), datos: m };
};

const doce = () => Array.from({ length: 12 }, (_, i) => `#0000${i.toString(16).padStart(2, "0")}`);

test("almacén: arranca con la copia del navegador y el servidor la sustituye al leer", async () => {
  const srv = servidorDeMentira();
  srv.listas.comun = { rev: 3, datos: c.comoDatos({ fijados: ["#aa0000"] }) };
  const mem = memoria({ [CLAVE_CACHE]: JSON.stringify({ comun: { rev: 1, datos: { fijados: ["#00ff00"] } }, rotulador: "roto" }) });
  const a = crearAlmacenFijos({ fetch: srv.fetch, storage: mem });
  assert.equal(a.getEstado().cargado, false);
  assert.deepEqual(a.getEstado().listas.comun.datos.fijados, ["#00ff00"]);
  assert.equal(a.getEstado().listas.rotulador, undefined);
  await a.refrescar();
  assert.equal(a.getEstado().cargado, true);
  assert.deepEqual(a.getEstado().listas.comun.datos.fijados, ["#aa0000"]);
  assert.deepEqual(JSON.parse(mem.datos[CLAVE_CACHE]).comun.datos.fijados, ["#aa0000"]);
});

test("almacén: un cambio se ve al momento y el servidor lo confirma", async () => {
  const srv = servidorDeMentira({ retrasoPatch: 5 });
  const a = crearAlmacenFijos({ fetch: srv.fetch, storage: memoria() });
  let avisos = 0;
  a.suscribir(() => avisos++);
  const p = a.cambiar("rotulador", { op: "fijar", color: "#aa0000" });
  // antes de que conteste el servidor, ya se ve
  assert.deepEqual(a.getEstado().listas.rotulador.datos.fijados, ["#aa0000"]);
  assert.deepEqual(await p, { ok: true });
  assert.equal(a.getEstado().listas.rotulador.rev, 1);
  assert.deepEqual(srv.listas.rotulador.datos.fijados, ["#aa0000"]);
  assert.ok(avisos >= 2);
});

test("almacén: los cambios salen de uno en uno y en orden", async () => {
  const srv = servidorDeMentira({ retrasoPatch: 6 });
  const a = crearAlmacenFijos({ fetch: srv.fetch, storage: memoria() });
  const todos = await Promise.all([
    a.cambiar("comun", { op: "fijar", color: "#110000" }),
    a.cambiar("comun", { op: "fijar", color: "#220000" }),
    a.cambiar("comun", { op: "quitar", color: "#110000" }),
  ]);
  assert.ok(todos.every((r) => r.ok));
  assert.deepEqual(srv.llamadas, [
    'PATCH /api/colores/comun {"op":"fijar","color":"#110000"}',
    'PATCH /api/colores/comun {"op":"fijar","color":"#220000"}',
    'PATCH /api/colores/comun {"op":"quitar","color":"#110000"}',
  ]);
  assert.deepEqual(a.getEstado().listas.comun.datos.fijados, ["#220000"]);
  // era uno fijado a mano (sin `deSiempre`): no se apunta como quitado
  assert.deepEqual(a.getEstado().listas.comun.datos.quitados, []);
  // y uno de los de siempre, sí
  assert.deepEqual(await a.cambiar("comun", { op: "quitar", color: "#1b1b1f", deSiempre: true }), { ok: true });
  assert.deepEqual(a.getEstado().listas.comun.datos.quitados, ["#1b1b1f"]);
  assert.deepEqual(srv.listas.comun.datos.quitados, ["#1b1b1f"]);
});

test("almacén: con 12 fijados, no se manda nada y dice «tope»", async () => {
  const srv = servidorDeMentira();
  const a = crearAlmacenFijos({ fetch: srv.fetch, storage: memoria() });
  for (const color of doce()) await a.cambiar("comun", { op: "fijar", color });
  const antes = srv.llamadas.length;
  assert.deepEqual(await a.cambiar("comun", { op: "fijar", color: "#ff0000" }), { ok: false, error: "tope" });
  assert.equal(srv.llamadas.length, antes);
  assert.equal(a.getEstado().listas.comun.datos.fijados.length, 12);
});

test("almacén: si el servidor falla, se vuelve a lo del servidor y lo que quedaba en cola se cancela", async () => {
  const srv = servidorDeMentira({ retrasoPatch: 4 });
  const a = crearAlmacenFijos({ fetch: srv.fetch, storage: memoria() });
  await a.cambiar("comun", { op: "fijar", color: "#110000" });
  srv.fallarLaSiguiente(500, { error: "caido" });
  const [uno, dos] = await Promise.all([
    a.cambiar("comun", { op: "fijar", color: "#220000" }),
    a.cambiar("comun", { op: "fijar", color: "#330000" }),
  ]);
  assert.deepEqual(uno, { ok: false, error: "red" });
  assert.deepEqual(dos, { ok: false, error: "red" });
  // lo de más (#2 y #3) desaparece: el servidor solo tiene #1
  assert.deepEqual(a.getEstado().listas.comun.datos.fijados, ["#110000"]);
  assert.equal(srv.llamadas.filter((l) => l.startsWith("PATCH")).length, 2); // la 3.ª nunca salió
});

test("almacén: si el servidor dice «tope» (otro aparato llenó la lista), se avisa y se corrige", async () => {
  const srv = servidorDeMentira();
  const a = crearAlmacenFijos({ fetch: srv.fetch, storage: memoria() });
  await a.refrescar();
  // otro aparato llena la lista sin que este se entere
  srv.listas.comun = { rev: 9, datos: c.comoDatos({ fijados: doce() }) };
  const r = await a.cambiar("comun", { op: "fijar", color: "#ff0000" });
  assert.deepEqual(r, { ok: false, error: "tope" });
  assert.equal(a.getEstado().listas.comun.datos.fijados.length, 12);
  assert.equal(a.getEstado().listas.comun.rev, 9);
});

test("almacén: una lectura lenta que empezó antes de un cambio no lo pisa", async () => {
  const srv = servidorDeMentira({ retrasoGet: 30, retrasoPatch: 2 });
  const a = crearAlmacenFijos({ fetch: srv.fetch, storage: memoria() });
  const lectura = a.refrescar(); // sale ya, tarda 30 ms
  await a.cambiar("rotulador", { op: "fijar", color: "#aa0000" });
  await lectura;
  assert.deepEqual(a.getEstado().listas.rotulador.datos.fijados, ["#aa0000"]);
  assert.equal(a.getEstado().cargado, false); // esa lectura se descartó
  await a.refrescar();
  assert.equal(a.getEstado().cargado, true);
  assert.deepEqual(a.getEstado().listas.rotulador.datos.fijados, ["#aa0000"]);
});

test("almacén: una lectura que salió con un cambio en vuelo y llega DESPUÉS de confirmarse no lo pisa", async () => {
  const srv = servidorDeMentira({ retrasoGet: 40, retrasoPatch: 5 });
  const a = crearAlmacenFijos({ fetch: srv.fetch, storage: memoria() });
  const cambio = a.cambiar("rotulador", { op: "fijar", color: "#aa0000" }); // sale ya, tarda 5 ms
  const lectura = a.refrescar(); // sale con el cambio en vuelo: el servidor aún no lo tenía
  await cambio;
  await lectura; // llega 35 ms después de confirmarse, con la foto vieja
  assert.deepEqual(a.getEstado().listas.rotulador.datos.fijados, ["#aa0000"]);
  assert.equal(a.getEstado().cargado, false);
  await a.refrescar();
  assert.deepEqual(a.getEstado().listas.rotulador.datos.fijados, ["#aa0000"]);
  assert.equal(a.getEstado().cargado, true);
});

test("almacén: no se vuelve a preguntar hasta que pase el tiempo mínimo, salvo que se fuerce", async () => {
  const srv = servidorDeMentira();
  let reloj = 1000;
  const a = crearAlmacenFijos({ fetch: srv.fetch, storage: memoria(), ahora: () => reloj });
  const lecturas = () => srv.llamadas.filter((l) => l === "GET /api/colores").length;
  await a.refrescar({ minimoMs: 10_000 });
  reloj += 3000;
  await a.refrescar({ minimoMs: 10_000 });
  assert.equal(lecturas(), 1);
  reloj += 8000;
  await a.refrescar({ minimoMs: 10_000 });
  assert.equal(lecturas(), 2);
  await a.refrescar({ forzar: true });
  assert.equal(lecturas(), 3);
});

test("almacén: dos pedidos a la vez son uno solo; sin red, se sigue con lo que hay", async () => {
  const srv = servidorDeMentira({ retrasoGet: 5 });
  const a = crearAlmacenFijos({ fetch: srv.fetch, storage: memoria() });
  await Promise.all([a.refrescar(), a.refrescar(), a.refrescar()]);
  assert.equal(srv.llamadas.length, 1);
  const sinRed = crearAlmacenFijos({
    fetch: async () => {
      throw new TypeError("Failed to fetch");
    },
    storage: memoria({ [CLAVE_CACHE]: JSON.stringify({ comun: { rev: 2, datos: { fijados: ["#00ff00"] } } }) }),
  });
  await sinRed.refrescar();
  assert.equal(sinRed.getEstado().cargado, false);
  assert.deepEqual(sinRed.getEstado().listas.comun.datos.fijados, ["#00ff00"]);
  const r = await sinRed.cambiar("comun", { op: "fijar", color: "#ff0000" });
  assert.deepEqual(r, { ok: false, error: "red" });
  // no hay red para pedir todo otra vez, pero lo de más desaparece igual: se queda lo que había (la copia)
  assert.deepEqual(sinRed.getEstado().listas.comun.datos.fijados, ["#00ff00"]);
});
