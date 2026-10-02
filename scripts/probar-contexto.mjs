// Pruebas de lo PURO del «Contexto» de una pizarra (Plan 23): sin navegador ni
// servidor. `npm run probar:contexto`
//   - lib/contexto.ts: comprobar lo que llega (sin perder campos que no conoce),
//     límites, fusionar los cambios de la IA, «ya lo tengo», el aviso de
//     «cambió después», el resumen y quién escribe
//   - lib/mcp/contexto.ts: lo que acepta el MCP, con los MISMOS números
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  anticuado,
  APARTADOS,
  autorDeCliente,
  avisoAnticuado,
  comoContexto,
  conAutoria,
  conIds,
  contextoVacio,
  fallosContexto,
  fusionarContexto,
  hayContexto,
  lineaAutoria,
  LIMITES,
  MARGEN_ANTICUADO_MS,
  mismoContenido,
  resumenContexto,
  revDeContexto,
  sinTextos,
  TIPOS_FUENTE,
} from "../lib/contexto.ts";
import { CambiosContextoMcp, FuenteMcp, LIMITES_MCP, TIPOS_FUENTE_MCP } from "../lib/mcp/contexto.ts";

const valido = () => ({
  version: 1,
  rev: 2,
  fuentes: [{ id: "f1", tipo: "video", titulo: "Cómo vender con IA", enlace: "https://youtu.be/x", texto: "hola ".repeat(200) }],
  peticion: "Un tablero con los pasos del vídeo",
  decisiones: "Una sola página, sin plantilla",
  fuera: "Los precios",
  anadido: "El título",
  creado: { fecha: "2026-10-02T10:00:00.000Z", por: "IA (Claude Code)" },
  actualizado: { fecha: "2026-10-02T10:00:00.000Z", por: "IA (Claude Code)" },
});

const fmt = (iso) => iso.slice(0, 10);

test("CX-1: lo que llega se comprueba: lo válido pasa, lo roto no", () => {
  const c = comoContexto(valido());
  assert.ok(c);
  assert.equal(c.fuentes[0].id, "f1");
  assert.equal(c.peticion, "Un tablero con los pasos del vídeo");
  assert.equal(comoContexto(null), null);
  assert.equal(comoContexto("hola"), null);
  assert.equal(comoContexto([]), null);
  assert.equal(comoContexto({ ...valido(), version: 2 }), null, "otra versión: no se toca");
  assert.equal(comoContexto({ ...valido(), peticion: 3 }), null);
  assert.equal(comoContexto({ ...valido(), fuentes: "x" }), null);
  assert.equal(comoContexto({ ...valido(), fuentes: [3] }), null);
  assert.equal(comoContexto({ ...valido(), fuentes: [{ tipo: "video", titulo: "x", texto: 5 }] }), null);
  assert.equal(comoContexto({ ...valido(), creado: { fecha: "x" } }), null);
});

test("CX-2: lo que falta se rellena (apartados vacíos, fuentes con id, tipo «otro»)", () => {
  const c = comoContexto({ version: 1 });
  assert.deepEqual(c, contextoVacio());
  const d = comoContexto({ version: 1, fuentes: [{ titulo: "a" }, { titulo: "b", id: "f7" }, { titulo: "c" }] });
  assert.deepEqual(d.fuentes.map((f) => f.id), ["f8", "f7", "f9"], "sigue por el número más alto");
  assert.equal(d.fuentes[0].tipo, "otro");
  assert.equal(revDeContexto(d), 0, "sin versión cuenta como 0");
  assert.equal(revDeContexto(comoContexto({ version: 1, rev: 4 })), 4);
  assert.equal(revDeContexto(comoContexto({ version: 1, rev: -1 })), 0);
  assert.equal(revDeContexto(comoContexto({ version: 1, rev: 1.5 })), 0);
  assert.equal(revDeContexto(null), 0);
});

test("CX-3: los campos que no se conocen SOBREVIVEN (regla de oro #3), en el Contexto y en cada fuente", () => {
  const c = comoContexto({
    ...valido(),
    futuro: { a: [1, 2] },
    fuentes: [{ id: "f1", tipo: "video", titulo: "x", idioma: "es", duracion: 3600 }],
  });
  assert.deepEqual(c.futuro, { a: [1, 2] });
  assert.equal(c.fuentes[0].idioma, "es");
  assert.equal(c.fuentes[0].duracion, 3600);
  // y al fusionar y al poner autoría, también
  const f = conAutoria(fusionarContexto(c, { peticion: "otra" }), "a mano", "2026-10-03T00:00:00.000Z", 3);
  assert.deepEqual(f.futuro, { a: [1, 2] });
  assert.equal(f.fuentes[0].idioma, "es");
});

test("CX-4: ids de fuentes: nuevos a partir del más alto y los repetidos se arreglan", () => {
  const ids = conIds([
    { id: "f2", tipo: "x", titulo: "a" },
    { id: "", tipo: "x", titulo: "b" },
    { id: "f2", tipo: "x", titulo: "c" },
  ]).map((f) => f.id);
  assert.deepEqual(ids, ["f2", "f3", "f4"]);
  assert.deepEqual(conIds([]), []);
});

test("CX-5: los límites: cada apartado, la fuente, las fuentes y el peso", () => {
  const c = comoContexto(valido());
  assert.deepEqual(fallosContexto(c), []);
  const justo = { ...c, peticion: "a".repeat(LIMITES.apartado) };
  assert.deepEqual(fallosContexto(justo), []);
  const pasa = fallosContexto({ ...c, decisiones: "a".repeat(LIMITES.apartado + 1) });
  assert.equal(pasa.length, 1);
  assert.match(pasa[0], /Decisiones/);
  assert.match(pasa[0], /20\.000/);
  // el texto de una fuente: 200.000 vale y 200.001 no
  const fuente = (texto) => ({ ...c, fuentes: [{ id: "f1", tipo: "video", titulo: "t", texto }] });
  assert.deepEqual(fallosContexto(fuente("a".repeat(LIMITES.texto))), []);
  const larga = fallosContexto(fuente("a".repeat(LIMITES.texto + 1)));
  assert.equal(larga.length, 1);
  assert.match(larga[0], /fuente 1/);
  // fuentes de más
  const once = Array.from({ length: LIMITES.fuentes + 1 }, (_, i) => ({ id: `f${i + 1}`, tipo: "otro", titulo: "t" }));
  const muchas = fallosContexto({ ...c, fuentes: once });
  assert.equal(muchas.length, 1);
  assert.match(muchas[0], /11 fuentes/);
  // título y enlace
  assert.equal(fallosContexto({ ...c, fuentes: [{ id: "f1", tipo: "otro", titulo: "t".repeat(301) }] }).length, 1);
  assert.equal(fallosContexto({ ...c, fuentes: [{ id: "f1", tipo: "otro", titulo: "t", enlace: "e".repeat(2001) }] }).length, 1);
  // el peso entero: 10 fuentes de 200.000 letras de 3 bytes pasan de 4 MB
  const pesadas = Array.from({ length: 10 }, (_, i) => ({ id: `f${i + 1}`, tipo: "otro", titulo: "t", texto: "字".repeat(LIMITES.texto) }));
  const pesa = fallosContexto({ ...c, fuentes: pesadas });
  assert.equal(pesa.length, 1);
  assert.match(pesa[0], /4 MB/);
});

test("CX-6: fusionar: solo cambia lo que se da y lo demás se queda", () => {
  const c = comoContexto(valido());
  const f = fusionarContexto(c, { decisiones: "Nueva" });
  assert.equal(f.decisiones, "Nueva");
  assert.equal(f.peticion, c.peticion);
  assert.equal(f.fuera, c.fuera);
  assert.deepEqual(f.fuentes, c.fuentes);
  // un apartado vacío SÍ lo vacía (se da, aunque esté vacío)
  assert.equal(fusionarContexto(c, { fuera: "" }).fuera, "");
  // desde cero
  const nuevo = fusionarContexto(null, { peticion: "x" });
  assert.equal(nuevo.peticion, "x");
  assert.equal(nuevo.version, 1);
  assert.deepEqual(nuevo.fuentes, []);
});

test("CX-7: fusionar fuentes: con id conserva su texto y sus campos; sin id es nueva", () => {
  const c = comoContexto({ ...valido(), fuentes: [{ id: "f1", tipo: "video", titulo: "T", enlace: "https://a", texto: "ENTERO", idioma: "es" }] });
  // mismo id, sin texto ni enlace: se conservan
  const a = fusionarContexto(c, { fuentes: [{ id: "f1", tipo: "video", titulo: "T2" }] });
  assert.equal(a.fuentes[0].titulo, "T2");
  assert.equal(a.fuentes[0].texto, "ENTERO");
  assert.equal(a.fuentes[0].enlace, "https://a");
  assert.equal(a.fuentes[0].idioma, "es");
  // texto y enlace dados: sustituyen; «» los quita
  const b = fusionarContexto(c, { fuentes: [{ id: "f1", tipo: "video", titulo: "T", texto: "OTRO", enlace: "" }] });
  assert.equal(b.fuentes[0].texto, "OTRO");
  assert.equal("enlace" in b.fuentes[0], false);
  // una sin id: nueva con el siguiente número; la que no se nombra se quita
  const d = fusionarContexto(c, { fuentes: [{ tipo: "articulo", titulo: "Nueva", texto: "x" }] });
  assert.equal(d.fuentes.length, 1);
  assert.equal(d.fuentes[0].id, "f2");
  assert.equal("idioma" in d.fuentes[0], false);
  // una lista vacía quita todas
  assert.deepEqual(fusionarContexto(c, { fuentes: [] }).fuentes, []);
  // un id que no existe: es nueva (recibe el siguiente, no el que dijo)
  const e = fusionarContexto(c, { fuentes: [{ id: "f9", tipo: "otro", titulo: "x" }] });
  assert.equal(e.fuentes[0].id, "f2");
  // sin tocar las fuentes, se quedan
  assert.equal(fusionarContexto(c, { peticion: "y" }).fuentes[0].texto, "ENTERO");
});

test("CX-8: «ya lo tengo»: el mismo contenido da igual su versión, sus fechas y el orden de claves", () => {
  const a = comoContexto(valido());
  const b = conAutoria(a, "a mano", "2026-11-01T00:00:00.000Z", 9);
  assert.ok(mismoContenido(a, b));
  const otra = { ...b, decisiones: "distinta" };
  assert.equal(mismoContenido(a, otra), false);
  const alReves = (v) =>
    Array.isArray(v)
      ? v.map(alReves)
      : v && typeof v === "object"
        ? Object.fromEntries(Object.keys(v).sort().reverse().map((k) => [k, alReves(v[k])]))
        : v;
  const orden = alReves(a);
  assert.notEqual(JSON.stringify(orden), JSON.stringify(a), "control: las claves cambiaron de orden");
  assert.ok(mismoContenido(a, comoContexto(orden)));
  assert.equal(mismoContenido(a, null), false);
  assert.ok(mismoContenido(null, null));
});

test("CX-9: la autoría: creado solo si faltaba, actualizado siempre, con su versión", () => {
  const vacio = contextoVacio();
  const a = conAutoria(vacio, "IA (Codex)", "2026-10-02T10:00:00.000Z", 1);
  assert.deepEqual(a.creado, { fecha: "2026-10-02T10:00:00.000Z", por: "IA (Codex)" });
  assert.deepEqual(a.actualizado, a.creado);
  assert.equal(a.rev, 1);
  const b = conAutoria(a, "a mano", "2026-10-05T10:00:00.000Z", 2);
  assert.deepEqual(b.creado, a.creado, "creado no cambia");
  assert.deepEqual(b.actualizado, { fecha: "2026-10-05T10:00:00.000Z", por: "a mano" });
  assert.equal(b.rev, 2);
});

test("CX-10: «cambió después»: con margen, y con las fechas como las da Supabase", () => {
  const c = comoContexto(valido()); // actualizado 10:00:00
  assert.equal(anticuado(c, null), null);
  assert.equal(anticuado(null, "2026-10-02T11:00:00Z"), null);
  assert.equal(anticuado(contextoVacio(), "2026-10-02T11:00:00Z"), null, "sin fecha de escribir: nada que avisar");
  // antes o dentro del margen: no
  assert.equal(anticuado(c, "2026-10-02T09:59:00.000Z"), null);
  assert.equal(anticuado(c, new Date(Date.parse(c.actualizado.fecha) + MARGEN_ANTICUADO_MS - 1).toISOString()), null);
  // después del margen: sí, y devuelve la fecha del dibujo
  assert.equal(anticuado(c, "2026-10-07T10:00:00.000Z"), "2026-10-07T10:00:00.000Z");
  // el formato de Supabase: seis decimales y +00:00
  assert.equal(anticuado(c, "2026-10-07T10:00:00.123456+00:00"), "2026-10-07T10:00:00.123456+00:00");
  assert.equal(anticuado(c, "2026-10-02T10:00:00.123456+00:00"), null, "dentro del margen, aun con ese formato");
  // fechas rotas: sin aviso
  assert.equal(anticuado(c, "no es una fecha"), null);
  // el aviso lleva su frase y su fecha
  const aviso = avisoAnticuado(c, "2026-10-07T10:00:00.000Z", fmt);
  assert.match(aviso, /La pizarra cambió después de escribir esto \(2026-10-07\)/);
  assert.equal(avisoAnticuado(c, null, fmt), null);
});

test("CX-11: leer sin el texto entero: su tamaño y su principio, nunca el texto", () => {
  const c = comoContexto({ ...valido(), fuentes: [{ id: "f1", tipo: "video", titulo: "T", enlace: "https://a", texto: "x".repeat(5000), idioma: "es" }, { id: "f2", tipo: "nota", titulo: "N" }] });
  const v = sinTextos(c);
  assert.equal(v.fuentes[0].caracteres, 5000);
  assert.equal(v.fuentes[0].extracto.length, LIMITES.extracto + 1, "el principio, con «…»");
  assert.ok(v.fuentes[0].extracto.endsWith("…"));
  assert.equal("texto" in v.fuentes[0], false);
  assert.equal("idioma" in v.fuentes[0], false);
  assert.equal(v.fuentes[1].caracteres, 0);
  assert.equal("extracto" in v.fuentes[1], false);
  assert.equal(v.peticion, c.peticion);
  assert.equal(v.rev, 2);
  // el texto corto sale entero y sin «…»
  const corto = sinTextos(comoContexto({ version: 1, fuentes: [{ id: "f1", tipo: "otro", titulo: "t", texto: "poco" }] }));
  assert.equal(corto.fuentes[0].extracto, "poco");
});

test("CX-12: el resumen: apartados recortados con su total, fuentes sin texto, aviso y guía", () => {
  const c = comoContexto({ ...valido(), peticion: "p".repeat(2000) });
  const r = resumenContexto(c, "2026-10-07T10:00:00.000Z");
  assert.ok(r.peticion.length < 900);
  assert.match(r.peticion, /\(2000 caracteres en total\)$/);
  assert.equal(r.decisiones, "Una sola página, sin plantilla", "lo corto, entero");
  assert.deepEqual(r.fuentes, [{ id: "f1", tipo: "video", titulo: "Cómo vender con IA", enlace: "https://youtu.be/x", caracteres: 1000 }]);
  assert.match(r.aviso, /cambió después/);
  assert.match(r.mas, /contexto_leer/);
  assert.equal(resumenContexto(c, null).aviso, undefined, "sin dibujo posterior, sin aviso");
  // no corta un emoji por la mitad
  const emojis = comoContexto({ version: 1, peticion: "😀".repeat(1000) });
  const re = resumenContexto(emojis, null);
  const dentro = re.peticion.split("…")[0];
  assert.ok(!/[\uD800-\uDBFF]$/.test(dentro), "no acaba a mitad de un emoji");
});

test("CX-13: quién escribe por el nombre del programa", () => {
  assert.equal(autorDeCliente("claude-code"), "IA (Claude Code)");
  assert.equal(autorDeCliente("Claude Code"), "IA (Claude Code)");
  assert.equal(autorDeCliente("codex-mcp-client"), "IA (Codex)");
  assert.equal(autorDeCliente("cursor"), "IA (cursor)");
  assert.equal(autorDeCliente("x".repeat(100)), `IA (${"x".repeat(40)})`);
  assert.equal(autorDeCliente(""), "IA");
  assert.equal(autorDeCliente(undefined), "IA");
  assert.equal(autorDeCliente(null), "IA");
});

test("CX-14: la línea de quién lo escribió y quién lo editó", () => {
  assert.equal(lineaAutoria(null), null);
  assert.equal(lineaAutoria(contextoVacio()), null);
  const c = comoContexto(valido());
  assert.equal(lineaAutoria(c, fmt), "Escrito por IA (Claude Code) el 2026-10-02");
  const editado = conAutoria(c, "a mano", "2026-10-05T10:00:00.000Z", 3);
  assert.equal(lineaAutoria(editado, fmt), "Escrito por IA (Claude Code) el 2026-10-02 · editado a mano el 2026-10-05");
  const otraIa = conAutoria(c, "IA (Codex)", "2026-10-06T10:00:00.000Z", 3);
  assert.equal(lineaAutoria(otraIa, fmt), "Escrito por IA (Claude Code) el 2026-10-02 · actualizado por IA (Codex) el 2026-10-06");
  const aMano = conAutoria(contextoVacio(), "a mano", "2026-10-05T10:00:00.000Z", 1);
  assert.equal(lineaAutoria(aMano, fmt), "Escrito a mano el 2026-10-05");
  // el mismo de antes: el mismo día no repite nada; otro día, «actualizado el»
  const mismoDia = conAutoria(aMano, "a mano", "2026-10-05T18:30:00.000Z", 2);
  assert.equal(lineaAutoria(mismoDia, fmt), "Escrito a mano el 2026-10-05");
  const otroDia = conAutoria(aMano, "a mano", "2026-10-09T09:00:00.000Z", 2);
  assert.equal(lineaAutoria(otroDia, fmt), "Escrito a mano el 2026-10-05 · actualizado el 2026-10-09");
  // otra persona o IA el mismo día: sí se nombra
  const otroAutorMismoDia = conAutoria(aMano, "IA (Codex)", "2026-10-05T18:30:00.000Z", 2);
  assert.equal(lineaAutoria(otroAutorMismoDia, fmt), "Escrito a mano el 2026-10-05 · actualizado por IA (Codex) el 2026-10-05");
});

test("CX-15: ¿hay algo escrito?", () => {
  assert.equal(hayContexto(null), false);
  assert.equal(hayContexto(contextoVacio()), false);
  assert.equal(hayContexto({ ...contextoVacio(), fuera: "   " }), false);
  assert.equal(hayContexto({ ...contextoVacio(), fuera: "algo" }), true);
  assert.equal(hayContexto({ ...contextoVacio(), fuentes: [{ id: "f1", tipo: "otro", titulo: "" }] }), true);
});

test("CX-16: el MCP acepta lo mismo que el servidor: los MISMOS números y tipos", () => {
  assert.equal(LIMITES_MCP.apartado, LIMITES.apartado);
  assert.equal(LIMITES_MCP.titulo, LIMITES.titulo);
  assert.equal(LIMITES_MCP.enlace, LIMITES.enlace);
  assert.equal(LIMITES_MCP.texto, LIMITES.texto);
  assert.equal(LIMITES_MCP.fuentes, LIMITES.fuentes);
  assert.deepEqual([...TIPOS_FUENTE_MCP], [...TIPOS_FUENTE]);
  assert.deepEqual([...APARTADOS], ["peticion", "decisiones", "fuera", "anadido"]);
});

test("CX-17: lo que acepta el MCP, en sus límites", () => {
  const ok = (v) => CambiosContextoMcp.safeParse(v).success;
  assert.ok(ok({}));
  assert.ok(ok({ peticion: "a".repeat(LIMITES.apartado) }));
  assert.equal(ok({ peticion: "a".repeat(LIMITES.apartado + 1) }), false);
  assert.ok(ok({ fuentes: [{ tipo: "video", titulo: "t", texto: "a".repeat(LIMITES.texto) }] }));
  assert.equal(ok({ fuentes: [{ tipo: "video", titulo: "t", texto: "a".repeat(LIMITES.texto + 1) }] }), false);
  assert.equal(ok({ fuentes: Array.from({ length: 11 }, () => ({ tipo: "otro", titulo: "t" })) }), false);
  assert.ok(ok({ fuentes: Array.from({ length: 10 }, () => ({ tipo: "otro", titulo: "t" })) }));
  assert.equal(FuenteMcp.safeParse({ tipo: "tuit", titulo: "t" }).success, false, "un tipo que no existe");
  assert.equal(FuenteMcp.safeParse({ tipo: "otro", titulo: "" }).success, false, "sin título");
  assert.equal(FuenteMcp.safeParse({ id: "f1", tipo: "otro", titulo: "t" }).success, true);
  assert.equal(FuenteMcp.safeParse({ id: "uno", tipo: "otro", titulo: "t" }).success, false);
  assert.equal(FuenteMcp.safeParse({ id: "f12345", tipo: "otro", titulo: "t" }).success, false);
});
