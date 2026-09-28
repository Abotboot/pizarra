// Pruebas de las cuentas del MINIMAPA (traído de AI Studio,
// components/minimapa/geometria.ts). Se lanzan con `npm run probar:minimapa`:
//   node --experimental-strip-types --test scripts/probar-minimapa.mjs
//
// Si esto falla, el recuadro del mapa no coincide con lo que se ve en pantalla,
// o pinchar en el mapa lleva la vista a otro sitio.

import assert from "node:assert/strict";
import { test } from "node:test";
import {
  aMapa,
  aPizarra,
  cajaDeVista,
  cajaEnMapa,
  centrarEn,
  centroDeVista,
  dentro,
  encuadrar,
  unir,
  ZOOM_MAX,
  ZOOM_MIN,
  zoomConRueda,
} from "../components/minimapa/geometria.ts";

const cerca = (a, b, msg) => assert.ok(Math.abs(a - b) < 1e-6, `${msg}: ${a} ≠ ${b}`);

test("lo que se ve: con el tablero en su sitio y con zoom", () => {
  const quieto = cajaDeVista({ scrollX: 0, scrollY: 0, zoom: 1, ancho: 1600, alto: 900 });
  cerca(quieto.x, 0, "x");
  cerca(quieto.y, 0, "y");
  assert.equal(quieto.ancho, 1600);
  assert.equal(quieto.alto, 900);
  // movido 100 a la izquierda y 50 arriba, al 50 %: se ve el doble
  assert.deepEqual(cajaDeVista({ scrollX: -100, scrollY: -50, zoom: 0.5, ancho: 1600, alto: 900 }), {
    x: 100,
    y: 50,
    ancho: 3200,
    alto: 1800,
  });
});

test("unir: la caja de las dos, y sin la segunda la primera", () => {
  const a = { x: 0, y: 0, ancho: 100, alto: 100 };
  assert.deepEqual(unir(a, { x: 300, y: -50, ancho: 100, alto: 60 }), { x: 0, y: -50, ancho: 400, alto: 150 });
  assert.deepEqual(unir(a, null), a);
});

test("encuadrar: cabe entero, centrado y con su margen", () => {
  // 2000 × 1000 en un mapa de 200 × 140 con 6 de margen: manda el ancho
  const e = encuadrar({ x: -500, y: 200, ancho: 2000, alto: 1000 }, 200, 140, 6);
  cerca(e.escala, 188 / 2000, "escala");
  const arribaIzq = aMapa(e, -500, 200);
  const abajoDer = aMapa(e, 1500, 1200);
  cerca(arribaIzq.x, 6, "izquierda");
  cerca(abajoDer.x, 194, "derecha");
  // en alto sobra: centrado
  cerca((arribaIzq.y + abajoDer.y) / 2, 70, "centro en alto");
  // alto (manda el alto)
  const f = encuadrar({ x: 0, y: 0, ancho: 100, alto: 1000 }, 200, 140, 6);
  cerca(aMapa(f, 0, 0).y, 6, "arriba");
  cerca(aMapa(f, 0, 1000).y, 134, "abajo");
});

test("encuadrar una caja sin tamaño no divide por cero", () => {
  const e = encuadrar({ x: 10, y: 10, ancho: 0, alto: 0 }, 200, 140, 6);
  assert.ok(Number.isFinite(e.escala) && e.escala > 0);
  assert.ok(Number.isFinite(e.dx) && Number.isFinite(e.dy));
});

test("ida y vuelta: pizarra → mapa → pizarra", () => {
  const e = encuadrar({ x: -3000, y: 800, ancho: 9000, alto: 4000 }, 200, 140, 6);
  for (const [x, y] of [
    [-3000, 800],
    [0, 0],
    [4321, 2345],
  ]) {
    const m = aMapa(e, x, y);
    const p = aPizarra(e, m.x, m.y);
    cerca(p.x, x, "x");
    cerca(p.y, y, "y");
  }
  const c = cajaEnMapa(e, { x: 0, y: 1000, ancho: 900, alto: 400 });
  cerca(c.ancho, 900 * e.escala, "ancho en el mapa");
  assert.ok(dentro(c, c.x + 1, c.y + 1));
  assert.ok(!dentro(c, c.x - 1, c.y));
});

test("centrar en un punto: ese punto queda en el centro de lo que se ve", () => {
  for (const zoom of [0.01, 0.37, 1, 2.5, 5]) {
    const { scrollX, scrollY } = centrarEn(1234, -567, zoom, 1700, 1100);
    const c = centroDeVista({ scrollX, scrollY, zoom, ancho: 1700, alto: 1100 });
    cerca(c.x, 1234, `x a zoom ${zoom}`);
    cerca(c.y, -567, `y a zoom ${zoom}`);
  }
});

test("la rueda: la misma cuenta que la de la pizarra, sin mover el centro", () => {
  const v = { scrollX: -200, scrollY: 300, zoom: 1, ancho: 1700, alto: 1100 };
  const antes = centroDeVista(v);
  const alejar = zoomConRueda(v, 100, 0);
  cerca(alejar.zoom, 2 ** -0.2, "un giro hacia abajo (× 0,87)");
  const despues = centroDeVista({ ...v, ...alejar });
  cerca(despues.x, antes.x, "centro x");
  cerca(despues.y, antes.y, "centro y");
  // y el de vuelta deja el zoom como estaba
  cerca(zoomConRueda({ ...v, ...alejar }, -100, 0).zoom, 1, "ida y vuelta");
  // por líneas (Firefox)
  cerca(zoomConRueda(v, 3, 1).zoom, 2 ** -0.15, "3 líneas");
});

test("la rueda no pasa de los topes (1 % y 500 %)", () => {
  assert.equal(zoomConRueda({ scrollX: 0, scrollY: 0, zoom: 0.011, ancho: 100, alto: 100 }, 1000, 0).zoom, ZOOM_MIN);
  assert.equal(zoomConRueda({ scrollX: 0, scrollY: 0, zoom: 4.9, ancho: 100, alto: 100 }, -1000, 0).zoom, ZOOM_MAX);
});
