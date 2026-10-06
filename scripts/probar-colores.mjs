// Pruebas de los COLORES FIJOS (Plan 26): lib/colores.ts (la lógica pura, la que
// usan servidor y navegador) y components/colores/ (el almacén del navegador, con
// `fetch` y almacenamiento de mentira).
// `npm run probar:colores`
import { register } from "node:module";
import { test } from "node:test";
import assert from "node:assert/strict";

register("./cargador-ts.mjs", import.meta.url);

const c = await import("../lib/colores.ts");

test("colorFijable: #rrggbb en minúsculas y sin transparencia; lo demás, nada", () => {
  assert.equal(c.colorFijable("#E03131"), "#e03131");
  assert.equal(c.colorFijable("  #e03131  "), "#e03131");
  assert.equal(c.colorFijable("#ffc6c680"), "#ffc6c6");
  for (const malo of ["#fff", "rojo", "#12345g", "e03131", "", null, undefined, 12, {}]) assert.equal(c.colorFijable(malo), null, String(malo));
});

test("comoDatos: lo roto se limpia, no se repite, se recorta y lo desconocido sobrevive", () => {
  assert.deepEqual(c.comoDatos(null), { version: 1, fijados: [], quitados: [] });
  assert.deepEqual(c.comoDatos("hola"), { version: 1, fijados: [], quitados: [] });
  assert.deepEqual(c.comoDatos([1, 2]), { version: 1, fijados: [], quitados: [] });
  const d = c.comoDatos({ fijados: ["#AA0000", "#aa0000", "mal", "#00ff00ff"], quitados: "no", futuro: { a: 1 }, version: 9 });
  assert.deepEqual(d.fijados, ["#aa0000", "#00ff00"]);
  assert.deepEqual(d.quitados, []);
  assert.equal(d.version, 1);
  assert.deepEqual(d.futuro, { a: 1 });
  // topes: 12 fijados (los primeros) y 64 quitados (los últimos)
  const muchos = Array.from({ length: 100 }, (_, i) => `#${(i + 1).toString(16).padStart(6, "0")}`);
  const t = c.comoDatos({ fijados: muchos, quitados: muchos });
  assert.equal(t.fijados.length, 12);
  assert.equal(t.fijados[0], muchos[0]);
  assert.equal(t.quitados.length, 64);
  assert.equal(t.quitados.at(-1), muchos.at(-1));
});

test("comoOp: solo fijar, quitar y recuperar, con su color normalizado", () => {
  assert.deepEqual(c.comoOp({ op: "fijar", color: "#E03131" }), { op: "fijar", color: "#e03131" });
  assert.deepEqual(c.comoOp({ op: "quitar", color: "#ffc6c680" }), { op: "quitar", color: "#ffc6c6" });
  assert.deepEqual(c.comoOp({ op: "recuperar", color: "x" }), { op: "recuperar" });
  // `deSiempre` solo vale si es EXACTAMENTE true
  assert.deepEqual(c.comoOp({ op: "quitar", color: "#E03131", deSiempre: true }), { op: "quitar", color: "#e03131", deSiempre: true });
  assert.deepEqual(c.comoOp({ op: "fijar", color: "#e03131", deSiempre: "si" }), { op: "fijar", color: "#e03131" });
  assert.deepEqual(c.comoOp({ op: "fijar", color: "#e03131", deSiempre: false }), { op: "fijar", color: "#e03131" });
  for (const malo of [null, "fijar", {}, { op: "fijar" }, { op: "fijar", color: "rojo" }, { op: "borrar", color: "#000000" }, { op: "restaurar" }])
    assert.equal(c.comoOp(malo), null, JSON.stringify(malo));
});

test("aplicar fijar: añade, no repite y respeta el tope de 12", () => {
  let d = c.comoDatos({});
  let r = c.aplicar(d, { op: "fijar", color: "#aa0000" });
  assert.equal(r.cambio, true);
  assert.deepEqual(r.datos.fijados, ["#aa0000"]);
  // idempotente
  const otra = c.aplicar(r.datos, { op: "fijar", color: "#AA0000" });
  assert.equal(otra.cambio, false);
  d = r.datos;
  for (let i = 1; i < 12; i++) d = c.aplicar(d, { op: "fijar", color: `#00${i.toString(16).padStart(2, "0")}00` }).datos;
  assert.equal(d.fijados.length, 12);
  const tope = c.aplicar(d, { op: "fijar", color: "#123456" });
  assert.equal(tope.error, "tope");
  assert.equal(tope.cambio, false);
  assert.equal(tope.datos.fijados.length, 12);
  // uno ya fijado no es «tope»
  assert.equal(c.aplicar(d, { op: "fijar", color: "#aa0000" }).error, undefined);
});

test("aplicar fijar: un color quitado deja de estar quitado", () => {
  const d = c.comoDatos({ quitados: ["#e03131", "#2f9e44"] });
  const r = c.aplicar(d, { op: "fijar", color: "#e03131" });
  assert.deepEqual(r.datos.quitados, ["#2f9e44"]);
  assert.deepEqual(r.datos.fijados, ["#e03131"]);
  // ya fijado y también quitado: arregla el quitado
  const d2 = c.comoDatos({ fijados: ["#e03131"], quitados: ["#e03131"] });
  const r2 = c.aplicar(d2, { op: "fijar", color: "#e03131" });
  assert.equal(r2.cambio, true);
  assert.deepEqual(r2.datos.quitados, []);
});

test("aplicar quitar: uno fijado a mano solo sale de fijados (no se apunta como quitado)", () => {
  const d = c.comoDatos({ fijados: ["#aa0000", "#bb0000"] });
  const r = c.aplicar(d, { op: "quitar", color: "#AA0000" });
  assert.deepEqual(r.datos.fijados, ["#bb0000"]);
  assert.deepEqual(r.datos.quitados, []);
  assert.equal(c.aplicar(r.datos, { op: "quitar", color: "#aa0000" }).cambio, false);
  // quitar algo que no estaba fijado ni es de siempre: nada
  assert.equal(c.aplicar(c.comoDatos({}), { op: "quitar", color: "#1b1b1f" }).cambio, false);
});

test("aplicar quitar con `deSiempre`: se apunta como quitado; los más viejos se olvidan", () => {
  const s = c.aplicar(c.comoDatos({}), { op: "quitar", color: "#1b1b1f", deSiempre: true });
  assert.equal(s.cambio, true);
  assert.deepEqual(s.datos.quitados, ["#1b1b1f"]);
  assert.equal(c.aplicar(s.datos, { op: "quitar", color: "#1b1b1f", deSiempre: true }).cambio, false);
  // uno que es de siempre Y estaba fijado: sale de fijados y se apunta
  const ambos = c.aplicar(c.comoDatos({ fijados: ["#1b1b1f", "#aa0000"] }), { op: "quitar", color: "#1b1b1f", deSiempre: true });
  assert.deepEqual(ambos.datos.fijados, ["#aa0000"]);
  assert.deepEqual(ambos.datos.quitados, ["#1b1b1f"]);
  // tope de 64: se olvida el más viejo
  let q = c.comoDatos({});
  for (let i = 1; i <= 70; i++) q = c.aplicar(q, { op: "quitar", color: `#${i.toString(16).padStart(6, "0")}`, deSiempre: true }).datos;
  assert.equal(q.quitados.length, 64);
  assert.equal(q.quitados[0], `#${(7).toString(16).padStart(6, "0")}`);
  assert.equal(q.quitados.at(-1), `#${(70).toString(16).padStart(6, "0")}`);
});

test("aplicar fijar con `deSiempre`: vuelve a su sitio sin gastar uno de los 12", () => {
  const doce = Array.from({ length: 12 }, (_, i) => `#0000${i.toString(16).padStart(2, "0")}`);
  const d = c.comoDatos({ fijados: doce, quitados: ["#e03131", "#2f9e44"] });
  // sin el aviso, un de siempre quitado con 12 fijados diría «tope»
  assert.equal(c.aplicar(d, { op: "fijar", color: "#e03131" }).error, "tope");
  const r = c.aplicar(d, { op: "fijar", color: "#e03131", deSiempre: true });
  assert.equal(r.error, undefined);
  assert.equal(r.cambio, true);
  assert.deepEqual(r.datos.quitados, ["#2f9e44"]);
  assert.equal(r.datos.fijados.length, 12);
  assert.ok(!r.datos.fijados.includes("#e03131"));
  // si no estaba quitado: nada
  assert.equal(c.aplicar(r.datos, { op: "fijar", color: "#e03131", deSiempre: true }).cambio, false);
});

test("aplicar recuperar: vacía solo los quitados, nunca los fijados", () => {
  const d = c.comoDatos({ fijados: ["#aa0000"], quitados: ["#bb0000", "#cc0000"] });
  const r = c.aplicar(d, { op: "recuperar" });
  assert.equal(r.cambio, true);
  assert.deepEqual(r.datos.fijados, ["#aa0000"]);
  assert.deepEqual(r.datos.quitados, []);
  assert.equal(c.aplicar(r.datos, { op: "recuperar" }).cambio, false);
});

test("aplicar conserva los campos que no conoce", () => {
  const d = c.comoDatos({ extra: [1, 2, 3] });
  assert.deepEqual(c.aplicar(d, { op: "fijar", color: "#aa0000" }).datos.extra, [1, 2, 3]);
  assert.deepEqual(c.aplicar(d, { op: "quitar", color: "#aa0000" }).datos.extra, [1, 2, 3]);
});

test("fijosDe: los de siempre sin los quitados, y detrás los fijados; nunca repetidos", () => {
  const base = ["#1b1b1f", "#E03131", "#f76707", "#2f9e44"];
  assert.deepEqual(c.fijosDe(base, { fijados: [], quitados: [] }), ["#1b1b1f", "#e03131", "#f76707", "#2f9e44"]);
  assert.deepEqual(c.fijosDe(base, { fijados: ["#ff00ff"], quitados: ["#e03131"] }), ["#1b1b1f", "#f76707", "#2f9e44", "#ff00ff"]);
  // un fijado que ya está entre los de siempre (o repetido en la base) no sale dos veces
  assert.deepEqual(c.fijosDe([...base, "#1B1B1F"], { fijados: ["#f76707", "#ff00ff"], quitados: [] }), ["#1b1b1f", "#e03131", "#f76707", "#2f9e44", "#ff00ff"]);
  // lo que no es un color de 6 cifras se deja y no se puede quitar
  assert.deepEqual(c.fijosDe(["#fff", "#000000"], { fijados: [], quitados: ["#fff", "#000000"] }), ["#fff"]);
});

test("fijosDe con otro Estilo: lo quitado de un Estilo no esconde los de otro; los fijados se quedan", () => {
  const pizarra = ["#1b1b1f", "#e03131", "#2f9e44"];
  const oceano = ["#0b2537", "#0c8599", "#1971c2"];
  const datos = { fijados: ["#ff00ff"], quitados: ["#e03131"] };
  assert.deepEqual(c.fijosDe(pizarra, datos), ["#1b1b1f", "#2f9e44", "#ff00ff"]);
  assert.deepEqual(c.fijosDe(oceano, datos), ["#0b2537", "#0c8599", "#1971c2", "#ff00ff"]);
  assert.equal(c.hayQuitadosDeSiempre(pizarra, datos), true);
  assert.equal(c.hayQuitadosDeSiempre(oceano, datos), false);
});

test("recientesDe: los elegidos primero, sin lo que ya está en Fijos ni lo que se ve igual, hasta 8", () => {
  const fijos = ["#1b1b1f", "#e03131"];
  const r = c.recientesDe({
    elegidos: ["#00FF00", "#e03131"],
    usados: ["#1e1e1e", "#00ff00", "#123456", "mal", "#ffd43b80"],
    fijos,
  });
  // #e03131 ya es fijo; #1e1e1e se ve igual que #1b1b1f; #00ff00 sale una vez
  assert.deepEqual(r, ["#00ff00", "#123456", "#ffd43b"]);
  const muchos = Array.from({ length: 20 }, (_, i) => `#${((i + 1) * 0x0a0a0a).toString(16).padStart(6, "0")}`);
  assert.equal(c.recientesDe({ elegidos: [], usados: muchos, fijos: [] }).length, 8);
  assert.equal(c.recientesDe({ elegidos: [], usados: muchos, fijos: [], max: 3 }).length, 3);
});

test("colorMarcado: el mismo; si no, el que se ve igual; si no, ninguno", () => {
  assert.equal(c.colorMarcado(["#1b1b1f", "#e03131"], "#E03131"), "#e03131");
  assert.equal(c.colorMarcado(["#1b1b1f", "#e03131"], "#1e1e1e"), "#1b1b1f");
  assert.equal(c.colorMarcado(["#1b1b1f", "#e03131"], "#00ff00"), null);
  assert.equal(c.colorMarcado(["#1b1b1f"], null), null);
  assert.equal(c.colorMarcado(["#1b1b1f"], "transparent"), null);
  // con transparencia, se compara sin ella
  assert.equal(c.colorMarcado(["#ffc6c6"], "#ffc6c680"), "#ffc6c6");
});

// ── El bucle de escritura con `rev`, con una «base de datos» en memoria ─────

function baseDeMentira({ retraso = 0, fallosActualizar = 0, fallosInsertar = 0 } = {}) {
  const filas = new Map();
  const espera = () => (retraso ? new Promise((r) => setTimeout(r, Math.random() * retraso)) : Promise.resolve());
  let falloA = fallosActualizar;
  let falloI = fallosInsertar;
  const almacen = {
    async leer(lista) {
      await espera();
      const f = filas.get(lista);
      return f ? { rev: f.rev, datos: structuredClone(f.datos) } : null;
    },
    async insertar(lista, datos) {
      await espera();
      if (falloI > 0) {
        falloI--;
        filas.set(lista, { rev: 1, datos: c.comoDatos({ fijados: ["#0000ff"] }) }); // otro aparato se adelantó
        return "existe";
      }
      if (filas.has(lista)) return "existe";
      filas.set(lista, { rev: 1, datos: structuredClone(datos) });
      return { rev: 1, datos: structuredClone(datos) };
    },
    async actualizar(lista, rev, datos) {
      await espera();
      const f = filas.get(lista);
      if (falloA > 0) {
        falloA--;
        filas.set(lista, { rev: f.rev + 1, datos: c.comoDatos({ ...f.datos, fijados: [...f.datos.fijados, "#0000ee"] }) });
        return null;
      }
      if (!f || f.rev !== rev) return null;
      f.rev++;
      f.datos = structuredClone(datos);
      return { rev: f.rev, datos: structuredClone(f.datos) };
    },
  };
  return { almacen, filas };
}

test("cambiarConReintentos: crea la fila la primera vez y después sube la versión", async () => {
  const { almacen, filas } = baseDeMentira();
  const a = await c.cambiarConReintentos(almacen, "rotulador", { op: "fijar", color: "#aa0000" });
  assert.deepEqual([a.ok, a.rev, a.datos.fijados], [true, 1, ["#aa0000"]]);
  const b = await c.cambiarConReintentos(almacen, "rotulador", { op: "quitar", color: "#1b1b1f", deSiempre: true });
  assert.deepEqual([b.ok, b.rev], [true, 2]);
  assert.equal(filas.get("rotulador").rev, 2);
});

test("cambiarConReintentos: lo que no cambia nada no escribe (ni crea la fila)", async () => {
  const { almacen, filas } = baseDeMentira();
  const a = await c.cambiarConReintentos(almacen, "comun", { op: "recuperar" });
  assert.deepEqual([a.ok, a.rev], [true, 0]);
  assert.equal(filas.size, 0);
  await c.cambiarConReintentos(almacen, "comun", { op: "fijar", color: "#aa0000" });
  const b = await c.cambiarConReintentos(almacen, "comun", { op: "fijar", color: "#aa0000" });
  assert.deepEqual([b.ok, b.rev], [true, 1]);
});

test("cambiarConReintentos: si alguien se adelanta, vuelve a leer y no pierde lo suyo", async () => {
  const { almacen, filas } = baseDeMentira({ fallosActualizar: 2 });
  await c.cambiarConReintentos(almacen, "comun", { op: "fijar", color: "#aa0000" });
  const r = await c.cambiarConReintentos(almacen, "comun", { op: "fijar", color: "#bb0000" });
  assert.equal(r.ok, true);
  const f = filas.get("comun");
  // lo de «los otros aparatos» (#0000ee, dos veces sin repetir) y lo nuestro, todo
  assert.ok(f.datos.fijados.includes("#aa0000") && f.datos.fijados.includes("#bb0000") && f.datos.fijados.includes("#0000ee"));
});

test("cambiarConReintentos: si otro aparato crea la fila a la vez, se lee y se aplica encima", async () => {
  const { almacen, filas } = baseDeMentira({ fallosInsertar: 1 });
  const r = await c.cambiarConReintentos(almacen, "subrayador", { op: "fijar", color: "#aa0000" });
  assert.equal(r.ok, true);
  assert.deepEqual(filas.get("subrayador").datos.fijados.sort(), ["#0000ff", "#aa0000"]);
});

test("cambiarConReintentos: tras 4 intentos fallidos, «ocupado»; con 12 fijados, «tope»", async () => {
  const { almacen } = baseDeMentira({ fallosActualizar: 99 });
  await almacen.insertar("comun", c.comoDatos({}));
  const r = await c.cambiarConReintentos(almacen, "comun", { op: "fijar", color: "#aa0000" });
  assert.deepEqual([r.ok, r.error], [false, "ocupado"]);
  const { almacen: lleno } = baseDeMentira();
  await lleno.insertar("comun", c.comoDatos({ fijados: Array.from({ length: 12 }, (_, i) => `#0000${i.toString(16).padStart(2, "0")}`) }));
  const t = await c.cambiarConReintentos(lleno, "comun", { op: "fijar", color: "#aa0000" });
  assert.deepEqual([t.ok, t.error], [false, "tope"]);
});

test("cambiarConReintentos: dos aparatos a la vez, cada uno con lo suyo, no se pisan", async () => {
  for (let ronda = 0; ronda < 20; ronda++) {
    const { almacen, filas } = baseDeMentira({ retraso: 3 });
    const ops = Array.from({ length: 6 }, (_, i) => ({ op: "fijar", color: `#00${i.toString(16).padStart(2, "0")}00` }));
    const salidas = await Promise.all(ops.map((op) => c.cambiarConReintentos(almacen, "comun", op, 12)));
    assert.ok(salidas.every((s) => s.ok), `ronda ${ronda}: ${JSON.stringify(salidas.filter((s) => !s.ok))}`);
    assert.equal(filas.get("comun").datos.fijados.length, 6, `ronda ${ronda}`);
  }
});

// ── Plan 27: la lista de los pálidos y «Recientes» por familia ───────────────

test("las 5 listas: la de los pálidos existe, y cada lista tiene su familia", () => {
  assert.deepEqual([...c.LISTAS], ["boligrafo", "rotulador", "subrayador", "comun", "palidos"]);
  assert.equal(c.esLista("palidos"), true);
  assert.equal(c.esLista("notas"), false);
  // los pálidos tienen los suyos; los 3 lápices y lo común comparten los de siempre
  assert.equal(c.familiaDe("palidos"), "palidos");
  for (const l of ["boligrafo", "rotulador", "subrayador", "comun"]) assert.equal(c.familiaDe(l), "comun", l);
});

test("la lista de los pálidos se guarda aparte de la común", async () => {
  const { almacen, filas } = baseDeMentira();
  await c.cambiarConReintentos(almacen, "palidos", { op: "fijar", color: "#fcc2d7" });
  await c.cambiarConReintentos(almacen, "comun", { op: "fijar", color: "#aa0000" });
  assert.deepEqual(filas.get("palidos").datos.fijados, ["#fcc2d7"]);
  assert.deepEqual(filas.get("comun").datos.fijados, ["#aa0000"]);
  // quitar uno de los de siempre en una no toca la otra
  await c.cambiarConReintentos(almacen, "palidos", { op: "quitar", color: "#fff0a6", deSiempre: true });
  assert.deepEqual(filas.get("palidos").datos.quitados, ["#fff0a6"]);
  assert.deepEqual(filas.get("comun").datos.quitados, []);
});

const u = await import("../components/colores/usados.ts");
const el = (extra) => ({
  type: "rectangle",
  strokeColor: "#1b1b1f",
  backgroundColor: "transparent",
  updated: 1,
  isDeleted: false,
  ...extra,
});

test("usados: el resaltado y el fondo de un grupo van a los pálidos; lo demás, a lo común", () => {
  const r = u.coloresUsados([
    el({ type: "rectangle", strokeColor: "#e03131", backgroundColor: "#c6dcff80", updated: 5 }),
    // un grupo (marco): su fondo es pálido, su raya es de las de siempre
    el({ type: "frame", strokeColor: "#1b1b1f", backgroundColor: "#e6f1fb", updated: 4 }),
    // un texto con una palabra roja y otra resaltada
    el({
      type: "text",
      updated: 3,
      richText: { paragraphs: [{ runs: [{ color: "#2f9e44" }, { highlight: "#fff0a6" }] }] },
    }),
  ]);
  assert.deepEqual(r.palidos.slice().sort(), ["#e6f1fb", "#fff0a6"]);
  assert.ok(r.comun.includes("#e03131") && r.comun.includes("#c6dcff") && r.comun.includes("#2f9e44") && r.comun.includes("#1b1b1f"));
  // ni un resaltado ni un fondo de grupo se cuelan en lo común, ni lo común en los pálidos
  assert.ok(!r.comun.includes("#fff0a6") && !r.comun.includes("#e6f1fb"));
  assert.ok(!r.palidos.includes("#e03131") && !r.palidos.includes("#1b1b1f"));
});

test("usados: el resaltado de una casilla, de un gráfico y del nombre de un grupo cuenta como pálido", () => {
  const r = u.coloresUsados([
    el({
      type: "rectangle",
      updated: 9,
      customData: {
        pizarraTabla: {
          celdas: [[{ color: "#7048e8", relleno: "#adf0c7", resaltados: [{ desde: 0, hasta: 2, color: "#ffc9c9" }] }]],
        },
      },
    }),
    el({
      type: "rectangle",
      updated: 8,
      customData: {
        pizarraGrafico: {
          tipo: "barras",
          datos: [1],
          colores: ["#1971c2"],
          resaltados: { eje: { texto: "x", tramos: [{ desde: 0, hasta: 1, color: "#d0ebff" }] } },
        },
      },
    }),
    el({
      type: "frame",
      updated: 7,
      backgroundColor: "#ffffff",
      customData: { pizarraGrupo: { resaltado: { texto: "Ideas", tramos: [{ desde: 0, hasta: 5, color: "#c3fae8" }] } } },
    }),
  ]);
  for (const p of ["#ffc9c9", "#d0ebff", "#c3fae8"]) assert.ok(r.palidos.includes(p), `${p} es pálido`);
  for (const p of ["#ffc9c9", "#d0ebff", "#c3fae8"]) assert.ok(!r.comun.includes(p), `${p} no es de los de siempre`);
  // lo de la casilla (letra y relleno) y del gráfico (datos) sigue siendo de lo común
  for (const p of ["#7048e8", "#adf0c7", "#1971c2"]) assert.ok(r.comun.includes(p), `${p} es de los de siempre`);
});

test("usados: lo borrado y lo que no es un color no cuentan; dos que se ven igual, uno; el último, primero", () => {
  const r = u.coloresUsados([
    el({ strokeColor: "#1b1b1f", updated: 1 }),
    el({ strokeColor: "#1e1e1e", updated: 2 }), // el negro de Excalidraw: se ve igual que el nuestro
    el({ strokeColor: "#aa0000", backgroundColor: "transparent", updated: 3, isDeleted: true }),
    el({ strokeColor: "#fff", backgroundColor: "rojo", updated: 4 }),
  ]);
  assert.deepEqual(r.comun, ["#1e1e1e"]);
  assert.deepEqual(r.palidos, []);
});

test("usados: como mucho 40 por familia", () => {
  // 60 colores bien distintos (a más de 8 de 255 en algún canal: dos parecidos cuentan como uno)
  const hex = (n) => n.toString(16).padStart(2, "0");
  const muchos = Array.from({ length: 60 }, (_, i) =>
    el({ strokeColor: `#${hex((i % 6) * 40)}${hex(Math.floor(i / 6) * 25)}40`, updated: i }),
  );
  assert.equal(u.coloresUsados(muchos).comun.length, 40);
});

test("recientes de los pálidos: sin lo que ya está en sus fijos, y sin el negro de una letra", () => {
  const usados = u.coloresUsados([
    el({ type: "text", strokeColor: "#1b1b1f", updated: 2, richText: { paragraphs: [{ runs: [{ highlight: "#fcc2d7" }, { highlight: "#fff0a6" }] }] } }),
  ]);
  const fijos = c.fijosDe(["#fff0a6", "#ffd8a8"], { fijados: [], quitados: [] });
  const recientes = c.recientesDe({ elegidos: [], usados: usados.palidos, fijos });
  assert.deepEqual(recientes, ["#fcc2d7"]);
});
