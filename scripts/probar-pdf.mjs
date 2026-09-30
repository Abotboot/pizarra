// Pruebas de components/pdf/paginas.ts (Plan 22: el visor de PDF). Se lanzan
// con `npm run probar:pdf`:
//   node --experimental-strip-types --test scripts/probar-pdf.mjs

import assert from "node:assert/strict";
import { test } from "node:test";
import {
  anclaDePagina,
  anclaEn,
  aPintar,
  altoTotal,
  anchoDePintado,
  cajasPaginas,
  HUECO_PAGINAS,
  MAX_PINTADAS,
  paginaActual,
  scrollDePagina,
  scrollDeAncla,
  visibles,
} from "../components/pdf/paginas.ts";

// Un A4 (alto ÷ ancho = 1,414) a 400 de ancho: 566 de alto
const A4 = 1.414;
const sesenta = cajasPaginas(Array(60).fill(A4), 400);

test("las cajas: una debajo de otra, con su hueco", () => {
  assert.equal(sesenta.length, 60);
  assert.deepEqual(sesenta[0], { top: HUECO_PAGINAS, alto: 566 });
  assert.equal(sesenta[1].top, HUECO_PAGINAS + 566 + HUECO_PAGINAS);
  assert.equal(altoTotal(sesenta), 60 * (566 + HUECO_PAGINAS) + HUECO_PAGINAS);
  // una apaisada y una rara (sin proporción): la rara, como un A4
  const mezcla = cajasPaginas([A4, 0.707, NaN], 400);
  assert.equal(mezcla[1].alto, 283);
  assert.equal(mezcla[2].alto, 566);
  assert.deepEqual(cajasPaginas([], 400), []);
  assert.equal(altoTotal([]), 0);
});

test("qué se ve y qué se pinta", () => {
  // arriba del todo, 600 de alto: se ven la 1 y la 2
  assert.deepEqual(visibles(sesenta, 0, 600), [0, 1]);
  // se pintan esas y 2 más por abajo
  assert.deepEqual(aPintar(sesenta, 0, 600), [0, 1, 2, 3]);
  // en medio (la 10): 2 por arriba y 2 por abajo
  const y = sesenta[10].top;
  assert.deepEqual(visibles(sesenta, y, y + 500), [10]);
  assert.deepEqual(aPintar(sesenta, y, y + 500), [8, 9, 10, 11, 12]);
  // al final, no pasa de la última
  const fin = altoTotal(sesenta);
  assert.deepEqual(aPintar(sesenta, fin - 600, fin), [56, 57, 58, 59]);
});

test("con páginas diminutas nunca se pintan más de 12", () => {
  // la ficha muy alejada: 20 de ancho, se ven todas
  const diminutas = cajasPaginas(Array(300).fill(A4), 20);
  const y = diminutas[150].top;
  const pintar = aPintar(diminutas, y - 400, y + 400);
  assert.equal(pintar.length, MAX_PINTADAS);
  // las más cercanas a la del medio, en orden
  assert.ok(pintar.includes(paginaActual(diminutas, y - 400, y + 400)));
  assert.deepEqual(pintar, [...pintar].sort((a, b) => a - b));
});

test("el contador: la página del medio", () => {
  assert.equal(paginaActual(sesenta, 0, 600), 0);
  const y = sesenta[4].top;
  assert.equal(paginaActual(sesenta, y, y + 600), 4);
  // el medio en el hueco entre dos páginas: la más cercana
  const hueco = sesenta[5].top - HUECO_PAGINAS / 2;
  assert.ok([4, 5].includes(paginaActual(sesenta, hueco - 100, hueco + 100)));
  assert.equal(paginaActual([], 0, 100), 0);
});

test("ir a una página: su borde de arriba", () => {
  assert.equal(scrollDePagina(sesenta, 0), 0);
  assert.equal(scrollDePagina(sesenta, 4), sesenta[4].top - HUECO_PAGINAS);
  // fuera de rango: la última
  assert.equal(scrollDePagina(sesenta, 999), sesenta[59].top - HUECO_PAGINAS);
  // volver a la página 5 y contar: la 5
  const y = scrollDePagina(sesenta, 4);
  assert.equal(paginaActual(sesenta, y, y + 500), 4);
});

test("el ancho de pintado va por escalones", () => {
  assert.equal(anchoDePintado(200, 1), 240);
  assert.equal(anchoDePintado(240, 1), 240);
  assert.equal(anchoDePintado(241, 1), 360);
  // con pantalla de doble densidad, el doble
  assert.equal(anchoDePintado(400, 2), 800);
  // al hacer zoom poco a poco, el mismo escalón
  assert.equal(anchoDePintado(410, 2), anchoDePintado(420, 2));
  // con tope
  assert.equal(anchoDePintado(5000, 2), 2400);
  assert.equal(anchoDePintado(0, 0), 240);
});

test("el ancla: la página de ARRIBA y por dónde, aunque cambie el ancho", () => {
  // a mitad de la página 5 (índice 4)
  const c = sesenta[4];
  const desde = c.top + c.alto / 2;
  const ancla = anclaEn(sesenta, desde);
  assert.equal(ancla.pagina, 4);
  assert.equal(Math.round(ancla.fraccion * 100), 50);
  assert.equal(Math.round(scrollDeAncla(sesenta, ancla)), Math.round(desde));
  // el zoom cambia el ancho (400 → 250): sigue en la mitad de la misma página
  const estrechas = cajasPaginas(Array(60).fill(A4), 250);
  const y = scrollDeAncla(estrechas, ancla);
  assert.equal(anclaEn(estrechas, y).pagina, 4);
  assert.ok(Math.abs(y - (estrechas[4].top + estrechas[4].alto / 2)) < 1);
  // la página 5 arriba, con su hueco: su borde de arriba, justo debajo
  const arriba = anclaDePagina(sesenta, 4);
  assert.equal(scrollDeAncla(sesenta, arriba), sesenta[4].top - HUECO_PAGINAS);
  assert.equal(anclaEn(sesenta, scrollDeAncla(sesenta, arriba)).pagina, 4); // el hueco de encima cuenta como suyo
  // ida y vuelta con ella: no adelanta una página (lo que pasaba anclando a la del medio)
  let a = arriba;
  for (let k = 0; k < 5; k++) a = anclaEn(estrechas, scrollDeAncla(estrechas, a));
  assert.equal(Math.round(scrollDeAncla(estrechas, a)), Math.round(scrollDeAncla(estrechas, arriba)));
  // fuera de rango y vacío
  assert.equal(anclaEn(sesenta, 1e9).pagina, 59);
  assert.deepEqual(anclaEn([], 10), { pagina: 0, fraccion: 0 });
});
