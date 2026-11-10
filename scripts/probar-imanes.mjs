// Pruebas de los imanes nuevos (2026-11-10, punto 10 «A, B, C, D» y la cruz del
// punto 3; vendor/excalidraw/packages/excalidraw/element/pizarraImanes.ts). Se
// lanzan con `npm run probar:imanes`:
//   node --experimental-strip-types --test scripts/probar-imanes.mjs
//
// Si algo de esto falla, al mover una pieza la distancia sale mal medida, el imán
// del hueco en cruz no pega donde debe o la cruz de centrar no sale.

import assert from "node:assert/strict";
import { test } from "node:test";
import {
  pizarraContenedor,
  pizarraCruzCentrado,
  pizarraDistancias,
  pizarraDistanciasEntre,
  pizarraHuecoCruzado,
  pizarraMismoTamano,
  pizarraVecinos,
} from "../vendor/excalidraw/packages/excalidraw/element/pizarraImanes.ts";

// los 4 rombos de la captura de Alejandro (en cruz), con decimales
const ARRIBA = [427.3, 78.1, 558.6, 213.4];
const ABAJO = [427.3, 478.2, 558.6, 612.9];
const DERECHA = [648.5, 276.25, 779.75, 410.5];
const huecoVertical = { largo: ABAJO[1] - ARRIBA[3], medida: { desde: [493, 213.4], hasta: [493, 478.2], direccion: "vertical", valor: ABAJO[1] - ARRIBA[3] } };

test("A: la vecina de cada lado (solo las que se solapan en el otro eje) y su hueco", () => {
  const izquierda = [172.2, 271.6, 313.4, 414.1];
  const v = pizarraVecinos(izquierda, [ARRIBA, ABAJO, DERECHA]);
  assert.deepEqual(Object.keys(v), ["derecha"]);
  assert.ok(Math.abs(v.derecha.hueco - (648.5 - 313.4)) < 1e-9);
  // las que tocan o se meten dentro, no
  assert.deepEqual(pizarraVecinos([0, 0, 10, 10], [[10, 0, 20, 10], [5, 5, 30, 30]]), {});
});

test("A: la raya de una distancia va por en medio de lo que comparten y mide el hueco", () => {
  const [m] = pizarraDistancias([0, 0, 100, 50], [[160, 20, 260, 120]]);
  assert.equal(m.direccion, "horizontal");
  assert.equal(m.valor, 60);
  assert.deepEqual(m.desde, [100, 35]);
  assert.deepEqual(m.hasta, [160, 35]);
});

test("A con Alt: la distancia entre dos piezas, en horizontal y en vertical", () => {
  const medidas = pizarraDistanciasEntre([0, 0, 100, 100], [300, 250, 400, 350]);
  assert.deepEqual(medidas.map((m) => [m.direccion, m.valor]), [["horizontal", 200], ["vertical", 150]]);
  assert.deepEqual(pizarraDistanciasEntre([0, 0, 100, 100], [50, 50, 150, 150]), []);
});

test("B: mover el rombo de la izquierda se pega cuando su hueco es el de arriba-abajo", () => {
  // el hueco vertical mide 264,8; el de izquierda-derecha, si el rombo está en x 2 → 336,6
  const casi = [180, 271.6, 321.2 + 60, 414.1]; // un rombo de 201,2 de ancho, hueco 648,5 - 381,2 = 267,3
  const r = pizarraHuecoCruzado(casi, [ARRIBA, ABAJO, DERECHA], [huecoVertical], "x", 8);
  assert.ok(r, "tiene que pegarse");
  // con la vecina a la DERECHA, para agrandar el hueco hay que ir a la izquierda
  assert.ok(Math.abs(r.desplazar - (267.3 - huecoVertical.largo)) < 1e-9);
  assert.ok(Math.abs(r.medidas[0].valor - huecoVertical.largo) < 1e-9);
  assert.equal(r.medidas[1], huecoVertical.medida);
});

test("B: lejos (más que la distancia del imán), no se pega", () => {
  const lejos = [0, 271.6, 141.2, 414.1];
  assert.equal(pizarraHuecoCruzado(lejos, [ARRIBA, ABAJO, DERECHA], [huecoVertical], "x", 8), null);
});

test("C: mismo tamaño al estirar: el más cercano dentro del imán", () => {
  assert.deepEqual(pizarraMismoTamano(136, [140, 300], 8), { cambio: 4, igualA: 140 });
  assert.equal(pizarraMismoTamano(120, [140], 8), null);
  assert.deepEqual(pizarraMismoTamano(141, [140, 142], 8), { cambio: -1, igualA: 140 });
});

test("la cruz: la forma más pequeña que contiene y, centrado, sus dos rayas", () => {
  const rect = [85, 67, 530, 188];
  const grande = [0, 0, 1000, 1000];
  const texto = [290, 118, 325, 137]; // centro 307,5 · 127,5 = el del rectángulo
  assert.equal(pizarraContenedor(texto, [grande, rect]), rect);
  const cruz = pizarraCruzCentrado(texto, [grande, rect]);
  assert.deepEqual(cruz.vertical, [[307.5, 67], [307.5, 188]]);
  assert.deepEqual(cruz.horizontal, [[85, 127.5], [530, 127.5]]);
  // centrado solo en x: solo la vertical
  const soloX = pizarraCruzCentrado([290, 70, 325, 89], [rect]);
  assert.ok(soloX.vertical && !soloX.horizontal);
  // sin forma debajo, nada
  assert.deepEqual(pizarraCruzCentrado(texto, []), { vertical: null, horizontal: null });
});
