// Pruebas de los TEMAS DE COLOR (Plan 13, components/temas/catalogo.ts y
// recolorear.ts). Se lanzan con `npm run probar:temas`:
//   node --experimental-strip-types --test scripts/probar-temas.mjs
//
// Si algo de esto falla, un tema deja colores sin cambiar, cambia uno a un
// papel que no es el suyo o deja una letra ilegible sobre su relleno.

import assert from "node:assert/strict";
import { register } from "node:module";
import { test } from "node:test";
import { esTema, mezclar, TEMA_PIZARRA, TEMAS, temaPropio } from "../components/temas/catalogo.ts";
import { colorDelPapel, crearRecolor, letraLegible, luz } from "../components/temas/recolorear.ts";

test("los 10 temas, bien hechos y distintos", () => {
  assert.equal(TEMAS.length, 10);
  assert.equal(TEMAS[0].id, "pizarra");
  assert.equal(new Set(TEMAS.map((t) => t.id)).size, 10);
  // cada papel, un color distinto (aunque en «Blanco y negro» sea invisible)
  for (const t of TEMAS) {
    const todos = [t.tinta, t.gris, t.grisClaro, t.superficie, ...t.claros, ...t.medios, ...t.fuertes];
    assert.equal(new Set(todos).size, todos.length, `${t.id}: papeles repetidos`);
  }
  for (const t of TEMAS) {
    assert.ok(esTema(t), t.id);
    // la tinta se lee sobre el fondo y la superficie
    assert.ok(luz(t.fondo) - luz(t.tinta) > 0.6, `${t.id}: tinta sin contraste`);
    // los claros, claros; los fuertes, más oscuros que sus claros
    t.claros.forEach((c, i) => assert.ok(luz(c) > luz(t.fuertes[i]), `${t.id} tono ${i}`));
  }
});

test("«Crear el tuyo»: los claros y medios salen solos", () => {
  const t = temaPropio("#fafafa", "#101820", ["#e0a800", "#e8590c", "#d6336c", "#2b8a3e", "#1864ab", "#6741d9"]);
  assert.ok(esTema(t));
  assert.equal(t.claros[4], mezclar("#1864ab", "#ffffff", 0.75));
  assert.equal(temaPropio("rojo", "#000000", []), null);
});

test("cada color, al de su mismo papel", () => {
  const oceano = TEMAS.find((t) => t.id === "oceano");
  const r = crearRecolor(TEMA_PIZARRA, oceano);
  assert.equal(r(TEMA_PIZARRA.claros[2]), oceano.claros[2]);
  assert.equal(r(TEMA_PIZARRA.medios[5]), oceano.medios[5]);
  assert.equal(r(TEMA_PIZARRA.fuertes[4]), oceano.fuertes[4]);
  assert.equal(r("#1b1b1f"), oceano.tinta);
  assert.equal(r("#1e1e1e"), oceano.tinta); // la de fábrica de Excalidraw
  assert.equal(r("#ffffff"), oceano.superficie);
  // una nota amarilla y un grupo azul
  assert.equal(r("#fff3a3"), oceano.claros[0]);
  assert.equal(r("#e6f1fb"), colorDelPapel(oceano, "tenue4"));
  // la transparencia se queda
  assert.equal(r(`${TEMA_PIZARRA.claros[2]}80`), `${oceano.claros[2]}80`);
  // lo que no es un color, igual
  assert.equal(r("transparent"), "transparent");
  assert.equal(r(""), "");
  // mayúsculas, igual que minúsculas
  assert.equal(r(TEMA_PIZARRA.claros[2].toUpperCase()), oceano.claros[2]);
});

test("un color que no es de ninguna paleta, al del más parecido", () => {
  const bosque = TEMAS.find((t) => t.id === "bosque");
  const r = crearRecolor(TEMA_PIZARRA, bosque);
  // un azul casi como el fuerte de la Pizarra → el fuerte azul de Bosque
  assert.equal(r("#1a70c0"), bosque.fuertes[4]);
  // un gris casi negro → la tinta
  assert.equal(r("#202024"), bosque.tinta);
});

test("ir y volver deja los colores del tema como estaban", () => {
  for (const tema of TEMAS.slice(1)) {
    const ida = crearRecolor(TEMA_PIZARRA, tema);
    const vuelta = crearRecolor(tema, TEMA_PIZARRA);
    for (const c of [...TEMA_PIZARRA.claros, ...TEMA_PIZARRA.medios, ...TEMA_PIZARRA.fuertes, TEMA_PIZARRA.tinta]) {
      assert.equal(vuelta(ida(c)), c, `${tema.id}: ${c}`);
    }
  }
});

test("la letra, legible sobre su relleno", () => {
  assert.equal(letraLegible("#1b1b1f", "#1b1b1f", "#1b1b1f"), "#ffffff");
  assert.equal(letraLegible("#fff6b6", "#ffffff", "#0b2537"), "#0b2537");
  assert.equal(letraLegible("#fff6b6", "#1b1b1f", "#1b1b1f"), null);
  // un relleno casi transparente no cuenta
  assert.equal(letraLegible("#1b1b1f20", "#1b1b1f", "#1b1b1f"), null);
});

test("todas las paletas siguen el tema (2026-09-29); con «Pizarra», EXACTAMENTE las de antes", async () => {
  // components/temas/paletas.ts importa sin extensión: el cargador busca el «.ts»
  register("./cargador-ts.mjs", import.meta.url);
  const { gruposDe, fondosDe, coloresLapiz, resaltadosDe } = await import("../components/temas/paletas.ts");
  const { COLORES_NOTA } = await import("../components/formas/coloresNota.ts");
  const { COLORES_GRUPO } = await import("../components/grupos/catalogo.ts");
  const { LAPICES } = await import("../components/lapices.ts");
  const { nombresDeFila } = await import("../components/formas/nombresColor.ts");
  assert.deepEqual(gruposDe(TEMA_PIZARRA), [...COLORES_GRUPO]);
  for (const l of LAPICES) assert.deepEqual(coloresLapiz(l.tipo, TEMA_PIZARRA), [...l.colores]);
  // el resaltado: lo que deja el subrayador (amarillo al 50 % → #fff0a6, prueba S-1)
  assert.equal(resaltadosDe(TEMA_PIZARRA)[0], "#fff0a6");
  // los nombres de los 12 colores de nota (ya no hay fila de notas en el Relleno, Plan 27;
  // los nombres siguen sirviendo a los Estilos y al MCP)
  assert.deepEqual(nombresDeFila(COLORES_NOTA.map((c) => c.color)), COLORES_NOTA.map((c) => c.nombre));
  // el fondo del lienzo (Plan 27): con «Pizarra», el blanco y los 8 pálidos de los grupos
  assert.deepEqual(fondosDe(TEMA_PIZARRA), [...COLORES_GRUPO]);
  for (const t of TEMAS) {
    const listas = { grupos: gruposDe(t), fondos: fondosDe(t), resaltado: resaltadosDe(t) };
    for (const l of LAPICES) listas[l.tipo] = coloresLapiz(l.tipo, t);
    for (const [nombre, lista] of Object.entries(listas)) {
      assert.equal(new Set(lista).size, lista.length, `${t.id} ${nombre}: sin dos iguales`);
      assert.equal(new Set(nombresDeFila(lista)).size, lista.length, `${t.id} ${nombre}: sin dos nombres iguales`);
    }
    assert.equal(listas.grupos.length, 9);
    // el fondo del Estilo, siempre el primero del fondo del lienzo
    assert.equal(listas.fondos[0], t.fondo, `${t.id}: el fondo del estilo va primero`);
    // el rotulador, los de los bordes del tema
    if (t.id !== TEMA_PIZARRA.id) assert.equal(listas.rotulador[0], t.tinta);
  }
});
