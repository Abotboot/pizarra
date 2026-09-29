// Pruebas de las 6 formas «de silueta» (Plan 13, vendor/excalidraw/packages/
// excalidraw/element/pizarraSilueta.ts). Se lanzan con `npm run probar:siluetas`:
//   node --experimental-strip-types --test scripts/probar-siluetas.mjs
//
// Si algo de esto falla, una forma nueva se dibuja fuera de su caja, el texto
// se sale de ella o la flecha no llega a su borde.

import assert from "node:assert/strict";
import { test } from "node:test";
import {
  PIZARRA_SILUETAS,
  esPizarraSiluetaId,
  pizarraSiluetaCrecer,
  pizarraSiluetaDe,
  pizarraSiluetaInterior,
  pizarraSiluetaPoligono,
  pizarraSiluetaRuta,
  pizarraSiluetaTramos,
  pizarraVolteoDe,
} from "../vendor/excalidraw/packages/excalidraw/element/pizarraSilueta.ts";

const casi = (a, b, margen = 1e-6) => assert.ok(Math.abs(a - b) < margen, `${a} ≠ ${b}`);

/** ¿El punto cae dentro del polígono? (regla par-impar) */
const dentro = (poligono, [x, y]) => {
  let si = false;
  for (let i = 0, j = poligono.length - 1; i < poligono.length; j = i++) {
    const [xi, yi] = poligono[i];
    const [xj, yj] = poligono[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) si = !si;
  }
  return si;
};

const TAMANOS = [
  [160, 100],
  [120, 140],
  [400, 60],
  [60, 300],
  [20, 20],
];

test("son 6 y se reconocen", () => {
  assert.deepEqual([...PIZARRA_SILUETAS], [
    "pildora",
    "paralelogramo",
    "cilindro",
    "documento",
    "trapecio",
    "flechaProceso",
  ]);
  assert.equal(esPizarraSiluetaId("cilindro"), true);
  assert.equal(esPizarraSiluetaId("estrella"), false);
  assert.equal(pizarraSiluetaDe({ type: "rectangle", customData: { pizarraSilueta: "trapecio" } }), "trapecio");
  // solo en un rectángulo, y solo las suyas
  assert.equal(pizarraSiluetaDe({ type: "ellipse", customData: { pizarraSilueta: "trapecio" } }), null);
  assert.equal(pizarraSiluetaDe({ type: "rectangle", customData: { pizarraSilueta: "nube" } }), null);
  assert.equal(pizarraSiluetaDe({ type: "rectangle" }), null);
  assert.equal(pizarraSiluetaDe(null), null);
  assert.deepEqual(pizarraVolteoDe({ type: "rectangle", customData: { pizarraSiluetaVolteo: { v: true } } }), {
    h: false,
    v: true,
  });
});

test("el contorno, cerrado y llenando su caja", () => {
  for (const id of PIZARRA_SILUETAS) {
    for (const [w, h] of TAMANOS) {
      const { contorno } = pizarraSiluetaTramos(id, w, h);
      assert.equal(contorno[0][0], "M", id);
      assert.equal(contorno.at(-1)[0], "Z", id);
      const p = pizarraSiluetaPoligono(id, w, h);
      assert.ok(p.length >= 4, `${id}: ${p.length} puntos`);
      const xs = p.map(([x]) => x);
      const ys = p.map(([, y]) => y);
      // toca los cuatro lados de la caja y no se sale
      casi(Math.min(...xs), 0, 0.05);
      casi(Math.max(...xs), w, 0.05);
      casi(Math.min(...ys), 0, 0.05);
      casi(Math.max(...ys), h, 0.05);
      // sin puntos repetidos seguidos ni el primero al final
      for (let i = 1; i < p.length; i++) {
        assert.ok(Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]) > 1e-9, `${id}: repetido`);
      }
      assert.ok(Math.hypot(p[0][0] - p.at(-1)[0], p[0][1] - p.at(-1)[1]) > 1e-9, `${id}: cierre repetido`);
      // el centro de la caja está dentro de la forma
      assert.ok(dentro(p, [w / 2, h / 2]), `${id} ${w}×${h}: el centro fuera`);
    }
  }
});

test("la píldora sigue redonda al estirarla", () => {
  for (const [w, h] of [[160, 70], [400, 70], [70, 300]]) {
    const r = Math.min(w, h) / 2;
    const p = pizarraSiluetaPoligono("pildora", w, h, undefined, 24);
    // todos los puntos de las puntas están a `r` de su centro
    const centros = w >= h ? [[r, h / 2], [w - r, h / 2]] : [[w / 2, r], [w / 2, h - r]];
    for (const [x, y] of p) {
      const cerca = Math.min(...centros.map(([cx, cy]) => Math.hypot(x - cx, y - cy)));
      const enRecta = w >= h ? x >= r - 1e-9 && x <= w - r + 1e-9 : y >= r - 1e-9 && y <= h - r + 1e-9;
      if (!enRecta) casi(cerca, r, r * 0.003);
    }
  }
});

test("la caja del texto cabe DENTRO de la forma (a media altura)", () => {
  for (const id of PIZARRA_SILUETAS) {
    for (const [w, h] of TAMANOS.slice(0, 4)) {
      const c = pizarraSiluetaInterior(id, w, h);
      assert.ok(c.ancho > 0 && c.alto > 0, `${id} ${w}×${h}: sin sitio`);
      assert.ok(c.x >= 0 && c.y >= 0 && c.x + c.ancho <= w + 1e-9 && c.y + c.alto <= h + 1e-9, `${id}: fuera de la caja`);
      const p = pizarraSiluetaPoligono(id, w, h, undefined, 24);
      const medio = c.y + c.alto / 2;
      // una línea de texto a media altura, con 5 px de margen, no toca el borde
      for (const x of [c.x + 5, c.x + c.ancho - 5, c.x + c.ancho / 2]) {
        assert.ok(dentro(p, [x, medio]), `${id} ${w}×${h}: (${x.toFixed(1)}, ${medio.toFixed(1)}) fuera`);
      }
      // y el texto más alto posible, arriba y abajo en el centro, tampoco
      assert.ok(dentro(p, [w / 2, c.y + 2]), `${id}: arriba fuera`);
      assert.ok(dentro(p, [w / 2, c.y + c.alto - 2]), `${id}: abajo fuera`);
    }
  }
});

test("cada una, su hueco: el cilindro deja libre la tapa y el documento la onda", () => {
  const cil = pizarraSiluetaInterior("cilindro", 120, 140);
  casi(cil.y, 2 * 21); // media tapa: 15 % del alto (140) = 21
  casi(cil.alto, 140 - 3 * 21);
  const doc = pizarraSiluetaInterior("documento", 160, 100);
  casi(doc.y, 0);
  casi(doc.alto, 100 - 2 * 10);
  const fl = pizarraSiluetaInterior("flechaProceso", 160, 100);
  casi(fl.x, 42); // la muesca: 42 % del alto
  // el cilindro lleva su detalle (la tapa); las demás, no
  assert.notEqual(pizarraSiluetaTramos("cilindro", 120, 140).detalle, null);
  for (const id of PIZARRA_SILUETAS.filter((i) => i !== "cilindro")) {
    assert.equal(pizarraSiluetaTramos(id, 160, 100).detalle, null, id);
  }
});

test("voltear da la vuelta a la silueta y a la caja del texto", () => {
  const normal = pizarraSiluetaPoligono("trapecio", 160, 100);
  const boca = pizarraSiluetaPoligono("trapecio", 160, 100, { h: false, v: true });
  // arriba estrecho → arriba ancho (el embudo)
  const arriba = (p) => p.filter(([, y]) => y < 1e-9).map(([x]) => x);
  assert.deepEqual(arriba(normal).map(Math.round).sort((a, b) => a - b), [35, 125]);
  assert.deepEqual(arriba(boca).map(Math.round).sort((a, b) => a - b), [0, 160]);
  const fl = pizarraSiluetaInterior("flechaProceso", 160, 100, { h: true, v: false });
  casi(fl.x + fl.ancho, 160 - 42);
  const cil = pizarraSiluetaInterior("cilindro", 120, 140, { h: false, v: true });
  casi(cil.y, 21); // volteada: la tapa, abajo
});

test("el camino SVG", () => {
  assert.equal(
    pizarraSiluetaRuta(pizarraSiluetaTramos("paralelogramo", 160, 100).contorno),
    "M 40 0 L 160 0 L 120 100 L 0 100 Z",
  );
});

test("crecer: el tamaño justo para que quepa el texto", () => {
  for (const id of PIZARRA_SILUETAS) {
    for (const eje of ["ancho", "alto"]) {
      const d = pizarraSiluetaCrecer(id, eje, 180, 160, 100);
      const c = eje === "ancho" ? pizarraSiluetaInterior(id, d, 100) : pizarraSiluetaInterior(id, 160, d);
      assert.ok((eje === "ancho" ? c.ancho : c.alto) >= 180, `${id} ${eje}: ${d} no basta`);
      const menos = eje === "ancho" ? pizarraSiluetaInterior(id, d - 2, 100) : pizarraSiluetaInterior(id, 160, d - 2);
      assert.ok((eje === "ancho" ? menos.ancho : menos.alto) < 180, `${id} ${eje}: ${d} sobra`);
    }
  }
});
