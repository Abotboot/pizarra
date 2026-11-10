// Pruebas del ÁRBOL de los grupos (grupos dentro de grupos, 2026-11-10:
// vendor/…/element/pizarraGruposArbol.ts). Se lanzan con `npm run probar:grupos`:
//   node --experimental-strip-types --no-warnings --test scripts/probar-grupos.mjs
//
// De quién cuelga cada cosa, antepasados y descendientes, niveles, cuándo un
// grupo puede ir dentro de otro (nunca de sí mismo ni de uno de los suyos, y con
// tope de 5 niveles), el más interior bajo el ratón, el orden de las capas y el
// contador del nombre. Calcadas de las de las carpetas (probar-carpetas.mjs).

import assert from "node:assert/strict";
import { test } from "node:test";
import {
  PIZARRA_GRUPOS_MAX_NIVELES,
  pizarraAgruparEn,
  pizarraAlturaGrupo,
  pizarraAntepasadosGrupo,
  pizarraCuentasDeGrupos,
  pizarraDescendientesDeGrupos,
  pizarraDescendientesGrupo,
  pizarraGrupoComun,
  pizarraGrupoMasInterior,
  pizarraHayGruposAnidados,
  pizarraHijosPorGrupo,
  pizarraMotivoNoPuedeIrDentro,
  pizarraOrdenarConGrupos,
  pizarraPadreGrupo,
  pizarraProfundidadGrupo,
  pizarraTextoCuentaGrupo,
} from "../vendor/excalidraw/packages/excalidraw/element/pizarraGruposArbol.ts";

const g = (id, frameId = null) => ({ id, type: "frame", frameId });
const r = (id, frameId = null) => ({ id, type: "rectangle", frameId });
const t = (id, containerId, frameId = null) => ({ id, type: "text", frameId, containerId });
const mapa = (lista) => new Map(lista.map((e) => [e.id, e]));
const ids = (lista) => lista.map((e) => e.id);

// FUERA ─ A ─ (a1, a2 con texto)
//       ├ B ─ BB ─ (bb1)
//       └ suelta1
// C (vacío) · suelta2
const ESCENA = [
  r("a1", "A"),
  r("a2", "A"),
  t("a2t", "a2", "A"),
  g("A", "FUERA"),
  r("bb1", "BB"),
  g("BB", "B"),
  g("B", "FUERA"),
  r("suelta1", "FUERA"),
  g("FUERA"),
  g("C"),
  r("suelta2"),
];
const M = mapa(ESCENA);

test("sin elementos: nada", () => {
  assert.deepEqual(pizarraAntepasadosGrupo("x", new Map()), []);
  assert.deepEqual(pizarraDescendientesGrupo("x", []), []);
  assert.equal(pizarraHayGruposAnidados([]), false);
  assert.deepEqual(pizarraOrdenarConGrupos([]), []);
});

test("el padre: solo si existe, es un grupo y no es él mismo", () => {
  assert.equal(pizarraPadreGrupo(M.get("a1"), M), "A");
  assert.equal(pizarraPadreGrupo(M.get("A"), M), "FUERA");
  assert.equal(pizarraPadreGrupo(M.get("FUERA"), M), null);
  assert.equal(pizarraPadreGrupo(r("x", "borrado"), M), null);
  assert.equal(pizarraPadreGrupo(r("x", "a1"), M), null); // a1 no es un grupo
  assert.equal(pizarraPadreGrupo(g("yo", "yo"), mapa([g("yo", "yo")])), null);
});

test("antepasados: del más cercano al de más fuera, sin él", () => {
  assert.deepEqual(pizarraAntepasadosGrupo("bb1", M), ["BB", "B", "FUERA"]);
  assert.deepEqual(pizarraAntepasadosGrupo("A", M), ["FUERA"]);
  assert.deepEqual(pizarraAntepasadosGrupo("FUERA", M), []);
  assert.deepEqual(pizarraAntepasadosGrupo("no-existe", M), []);
});

test("descendientes: todo lo de dentro, a cualquier profundidad, sin él", () => {
  assert.deepEqual(
    pizarraDescendientesGrupo("FUERA", ESCENA).sort(),
    ["A", "B", "BB", "a1", "a2", "a2t", "bb1", "suelta1"].sort(),
  );
  assert.deepEqual(pizarraDescendientesGrupo("B", ESCENA), ["BB", "bb1"]);
  assert.deepEqual(pizarraDescendientesGrupo("C", ESCENA), []);
  const hijos = pizarraHijosPorGrupo(ESCENA);
  assert.deepEqual(ids(hijos.get("FUERA")), ["A", "B", "suelta1"]);
});

test("profundidad y altura", () => {
  assert.equal(pizarraProfundidadGrupo("FUERA", M), 1);
  assert.equal(pizarraProfundidadGrupo("BB", M), 3);
  assert.equal(pizarraAlturaGrupo("FUERA", ESCENA), 3);
  assert.equal(pizarraAlturaGrupo("B", ESCENA), 2);
  assert.equal(pizarraAlturaGrupo("C", ESCENA), 1);
});

test("un bucle (no debería existir) no cuelga ni pierde nada", () => {
  const bucle = [g("x", "y"), g("y", "x"), r("dentro", "x"), g("z")];
  assert.ok(pizarraAntepasadosGrupo("x", mapa(bucle)).length <= 1);
  assert.equal(pizarraDescendientesGrupo("x", bucle).includes("x"), false);
  assert.ok(pizarraAlturaGrupo("x", bucle) >= 1);
  const orden = pizarraOrdenarConGrupos(bucle);
  assert.deepEqual(ids(orden).sort(), ["dentro", "x", "y", "z"]);
  assert.equal(new Set(ids(orden)).size, 4);
  // lo que cuelga de un grupo del bucle va justo antes de él
  assert.ok(ids(orden).indexOf("dentro") < ids(orden).indexOf("x"));
});

test("ir dentro: suelto siempre vale; un grupo que no existe, no", () => {
  assert.equal(pizarraMotivoNoPuedeIrDentro(ESCENA, ["A"], null), null);
  assert.equal(pizarraMotivoNoPuedeIrDentro(ESCENA, ["A", "C"], null, true), null);
  assert.match(pizarraMotivoNoPuedeIrDentro(ESCENA, ["C"], "borrado"), /no existe/);
  assert.match(pizarraMotivoNoPuedeIrDentro(ESCENA, ["C"], "a1"), /no existe/);
});

test("ir dentro: nunca de sí mismo ni de uno de los suyos (cercano o lejano)", () => {
  assert.match(pizarraMotivoNoPuedeIrDentro(ESCENA, ["FUERA"], "FUERA"), /sí mismo/);
  assert.match(pizarraMotivoNoPuedeIrDentro(ESCENA, ["FUERA"], "B"), /uno de sus grupos/);
  assert.match(pizarraMotivoNoPuedeIrDentro(ESCENA, ["FUERA"], "BB"), /uno de sus grupos/);
  assert.equal(pizarraMotivoNoPuedeIrDentro(ESCENA, ["C"], "BB"), null);
  assert.equal(pizarraMotivoNoPuedeIrDentro(ESCENA, ["BB"], "A"), null);
  // las cosas sueltas no añaden niveles
  assert.equal(pizarraMotivoNoPuedeIrDentro(ESCENA, ["suelta2"], "BB"), null);
});

// n1 ─ n2 ─ n3 ─ n4 ─ n5   (5 niveles, el tope)
const CADENA = [1, 2, 3, 4, 5].map((n) => g(`n${n}`, n === 1 ? null : `n${n - 1}`));

test("el tope: se puede llegar a 5 niveles y no a 6", () => {
  assert.equal(PIZARRA_GRUPOS_MAX_NIVELES, 5);
  // un grupo nuevo dentro de n4 = nivel 5
  assert.equal(pizarraMotivoNoPuedeIrDentro(CADENA.slice(0, 4), [], "n4", true), null);
  // dentro de n5 = nivel 6
  assert.match(pizarraMotivoNoPuedeIrDentro(CADENA, [], "n5", true), /5 niveles/);
  // agrupar n1 (que ya ocupa 5) en uno nuevo = 6
  assert.match(pizarraMotivoNoPuedeIrDentro(CADENA, ["n1"], null, true), /5 niveles/);
  // agrupar n2 (4 niveles) dentro de n1: 1 + 1 + 4 = 6
  assert.match(pizarraMotivoNoPuedeIrDentro(CADENA, ["n2"], "n1", true), /5 niveles/);
  // agrupar n3 (3 niveles) dentro de n1: 1 + 1 + 3 = 5
  assert.equal(pizarraMotivoNoPuedeIrDentro(CADENA, ["n3"], "n1", true), null);
});

test("el tope al meter un grupo cuenta TODO lo que tiene dentro", () => {
  const mas = [...CADENA, g("v"), g("vv", "v")];
  assert.match(pizarraMotivoNoPuedeIrDentro(mas, ["v"], "n4"), /5 niveles/); // 4 + 2
  assert.equal(pizarraMotivoNoPuedeIrDentro(mas, ["v"], "n3"), null); // 3 + 2
  assert.equal(pizarraMotivoNoPuedeIrDentro(mas, ["vv"], "n4"), null); // 4 + 1
});

test("el más interior: el de más niveles; si empatan, el de encima", () => {
  assert.equal(pizarraGrupoMasInterior([M.get("FUERA"), M.get("B"), M.get("BB")], M).id, "BB");
  // aunque la lista diga otra cosa (el de fuera va después en las capas)
  assert.equal(pizarraGrupoMasInterior([M.get("BB"), M.get("FUERA")], M).id, "BB");
  assert.equal(pizarraGrupoMasInterior([M.get("A"), M.get("B")], M).id, "B");
  assert.equal(pizarraGrupoMasInterior([], M), null);
});

test("las capas: sin grupos dentro de grupos, la MISMA lista", () => {
  const plana = [r("x", "P"), g("P"), r("y"), r("z", "Q"), g("Q")];
  assert.equal(pizarraHayGruposAnidados(plana), false);
  assert.equal(pizarraOrdenarConGrupos(plana), plana);
  // incluso con lo de dentro desordenado: eso no se toca (es lo de siempre)
  const desordenada = [r("x", "P"), r("y"), g("P")];
  assert.equal(pizarraOrdenarConGrupos(desordenada), desordenada);
});

test("las capas: ya en orden, la MISMA lista", () => {
  assert.equal(pizarraHayGruposAnidados(ESCENA), true);
  assert.equal(pizarraOrdenarConGrupos(ESCENA), ESCENA);
});

test("las capas: lo de dentro de cada grupo, justo antes de él, a cada nivel", () => {
  // recién agrupados: A y B (con lo suyo) quedan DESPUÉS de FUERA en la lista
  const revuelta = [
    r("suelta0"),
    g("FUERA"),
    r("a1", "A"),
    g("A", "FUERA"),
    r("entre"),
    r("bb1", "BB"),
    g("BB", "B"),
    g("B", "FUERA"),
  ];
  const orden = ids(pizarraOrdenarConGrupos(revuelta));
  assert.deepEqual(orden, ["suelta0", "a1", "A", "bb1", "BB", "B", "FUERA", "entre"]);
  // y volver a ordenar no cambia nada
  const otra = pizarraOrdenarConGrupos(revuelta);
  assert.equal(pizarraOrdenarConGrupos(otra), otra);
});

test("las capas: traer al frente un grupo de dentro lo deja delante, pero dentro", () => {
  // B (con BB) llevado al final de toda la lista
  const alFrente = [r("a1", "A"), g("A", "FUERA"), g("FUERA"), r("bb1", "BB"), g("BB", "B"), g("B", "FUERA")];
  assert.deepEqual(ids(pizarraOrdenarConGrupos(alFrente)), ["a1", "A", "bb1", "BB", "B", "FUERA"]);
});

test("la cuenta: grupos y cosas de dentro, y todo lo que esconde plegado", () => {
  const cuentas = pizarraCuentasDeGrupos(ESCENA);
  assert.deepEqual(cuentas.get("FUERA"), { grupos: 2, cosas: 1, cosasEnTotal: 4 });
  assert.deepEqual(cuentas.get("A"), { grupos: 0, cosas: 2, cosasEnTotal: 2 });
  assert.deepEqual(cuentas.get("B"), { grupos: 1, cosas: 0, cosasEnTotal: 1 });
  assert.deepEqual(cuentas.get("C"), { grupos: 0, cosas: 0, cosasEnTotal: 0 });
  // lo borrado no cuenta
  const conBorrado = [...ESCENA, { ...r("x", "C"), isDeleted: true }];
  assert.equal(pizarraCuentasDeGrupos(conBorrado).get("C").cosas, 0);
});

test("el texto de la cuenta", () => {
  const cuentas = pizarraCuentasDeGrupos(ESCENA);
  assert.equal(pizarraTextoCuentaGrupo(cuentas.get("FUERA")), "2 grupos · 1 cosa");
  assert.equal(pizarraTextoCuentaGrupo(cuentas.get("FUERA"), true), "2 grupos · 4 cosas");
  assert.equal(pizarraTextoCuentaGrupo(cuentas.get("A")), "2 cosas");
  assert.equal(pizarraTextoCuentaGrupo(cuentas.get("B")), "1 grupo");
  assert.equal(pizarraTextoCuentaGrupo(cuentas.get("B"), true), "1 grupo · 1 cosa");
  assert.equal(pizarraTextoCuentaGrupo(cuentas.get("C")), "0 cosas");
  assert.equal(pizarraTextoCuentaGrupo(undefined), "0 cosas");
  assert.equal(pizarraTextoCuentaGrupo({ grupos: 3, cosas: 0, cosasEnTotal: 5 }), "3 grupos");
  assert.equal(pizarraTextoCuentaGrupo({ grupos: 3, cosas: 0, cosasEnTotal: 5 }, true), "3 grupos · 5 cosas");
});

test("descendientes de varios a la vez: sin repetir, también si uno está dentro de otro", () => {
  assert.deepEqual(pizarraDescendientesDeGrupos(["A", "B"], ESCENA).sort(), ["BB", "a1", "a2", "a2t", "bb1"].sort());
  // B está dentro de FUERA: sale una vez (como lo de dentro de FUERA), en cualquier orden
  const a = pizarraDescendientesDeGrupos(["FUERA", "B"], ESCENA);
  const b = pizarraDescendientesDeGrupos(["B", "FUERA"], ESCENA);
  assert.equal(new Set(a).size, a.length);
  assert.deepEqual([...a].sort(), [...b].sort());
  assert.ok(a.includes("B") && a.includes("bb1"));
  assert.deepEqual(pizarraDescendientesDeGrupos([], ESCENA), []);
});

test("el grupo común: el más cercano que contiene a todos", () => {
  assert.equal(pizarraGrupoComun(["a1", "a2"], M), "A");
  assert.equal(pizarraGrupoComun(["a1", "bb1"], M), "FUERA");
  assert.equal(pizarraGrupoComun(["A", "B"], M), "FUERA");
  assert.equal(pizarraGrupoComun(["a1", "suelta2"], M), null);
  assert.equal(pizarraGrupoComun(["FUERA", "C"], M), null);
  assert.equal(pizarraGrupoComun([], M), null);
});

test("agrupar: el grupo nuevo va dentro del común; con 6 niveles, no", () => {
  // tres grupos de dentro de FUERA → el nuevo, dentro de FUERA (nivel 2; A, B y BB bajan uno: 4)
  assert.deepEqual(pizarraAgruparEn(ESCENA, ["A", "B", "suelta1"]), { destino: "FUERA", motivo: null });
  // sueltos
  assert.deepEqual(pizarraAgruparEn(ESCENA, ["FUERA", "C"]), { destino: null, motivo: null });
  // la cadena de 5: agrupar lo de dentro de n5 haría un nivel 6
  const conCosas = [...CADENA, r("x", "n5"), r("y", "n5")];
  assert.equal(pizarraAgruparEn(conCosas, ["x", "y"]).destino, "n5");
  assert.match(pizarraAgruparEn(conCosas, ["x", "y"]).motivo, /5 niveles/);
  // y agrupar la cadena entera también
  assert.match(pizarraAgruparEn(CADENA, ["n1"]).motivo, /5 niveles/);
});

test("las capas: lo borrado se queda en su sitio y no se lleva a nadie", () => {
  const borrado = (e) => ({ ...e, isDeleted: true });
  // un grupo borrado dentro de otro (deshacer un «Agrupar»): no cuenta como anidado
  const tras = [r("x", "P"), g("P"), borrado(g("NUEVO", "P")), r("y")];
  assert.equal(pizarraHayGruposAnidados(tras), false);
  assert.equal(pizarraOrdenarConGrupos(tras), tras);
  // con anidados de verdad, lo borrado no se mueve
  const lista = [borrado(r("viejo", "A")), g("FUERA"), r("a1", "A"), g("A", "FUERA")];
  assert.deepEqual(ids(pizarraOrdenarConGrupos(lista)), ["viejo", "a1", "A", "FUERA"]);
});

test("revisor aparte: un grupo SENCILLO no cambia de orden aunque haya otros anidados en la página", () => {
  // [c1, X, c2, T] (X ya no es de T) y aparte una rama anidada [n, I, P]
  const escena = [r("c1", "T"), r("X"), r("c2", "T"), g("T"), r("n", "I"), g("I", "P"), g("P")];
  const orden = ids(pizarraOrdenarConGrupos(escena));
  assert.deepEqual(orden.slice(0, 4), ["c1", "X", "c2", "T"]);
  // la rama anidada, en su orden: lo de dentro antes de su grupo
  assert.ok(orden.indexOf("n") < orden.indexOf("I") && orden.indexOf("I") < orden.indexOf("P"));
});
