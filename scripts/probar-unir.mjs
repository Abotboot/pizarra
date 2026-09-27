// Pruebas de las cuentas del «+» que une formas (Plan 7,
// components/formas/geometriaUnir.ts). Se lanzan con `npm run probar:unir`:
//   node --experimental-strip-types --test scripts/probar-unir.mjs
//
// Lo que decide por dónde entra la flecha, dónde sale la forma nueva del menú y
// dónde van el menú y el letrero. Si algo de esto falla, la flecha llega por un
// lado raro o la forma nueva pisa a la de origen.

import assert from "node:assert/strict";
import { test } from "node:test";
import {
  apartarDelOrigen,
  cajaCentrada,
  colocarLetrero,
  colocarMenu,
  girar,
  ladoDeLlegada,
  ladoLocal,
  ladoQueMira,
  radioEsquina,
  sobreOrigen,
} from "../components/formas/geometriaUnir.ts";

const casi = (a, b, margen = 1e-9) => assert.ok(Math.abs(a - b) < margen, `${a} ≠ ${b}`);
const GRADOS = Math.PI / 180;

test("girar: como pointRotateRads (y hacia abajo)", () => {
  const [x, y] = girar([1, 0], [0, 0], 90 * GRADOS);
  casi(x, 0);
  casi(y, 1); // la derecha, girada 90°, apunta abajo
});

test("ladoLocal: el «+» de la caja recta en una forma girada", () => {
  assert.equal(ladoLocal("right", 0), "right");
  assert.equal(ladoLocal("right", 30 * GRADOS), "right");
  // girada 90°: lo que en pantalla es la derecha era su «arriba»
  assert.equal(ladoLocal("right", 90 * GRADOS), "up");
  assert.equal(ladoLocal("down", 90 * GRADOS), "right");
  assert.equal(ladoLocal("left", 180 * GRADOS), "right");
});

test("ladoQueMira: a proporción del tamaño", () => {
  const caja = { x: 0, y: 0, ancho: 400, alto: 100, angulo: 0 };
  assert.equal(ladoQueMira(caja, [1000, 50]), "right");
  assert.equal(ladoQueMira(caja, [-1000, 50]), "left");
  // 150 arriba y 150 a la derecha del borde: en una caja ancha, gana arriba
  assert.equal(ladoQueMira(caja, [350, -150]), "up");
  // girada 90°: su derecha mira ahora hacia abajo en pantalla
  assert.equal(ladoQueMira({ ...caja, angulo: 90 * GRADOS }, [200, 1000]), "right");
});

test("ladoDeLlegada: por el borde donde se suelta; en el centro, el que mira al origen", () => {
  const destino = { x: 0, y: 0, ancho: 200, alto: 100, angulo: 0 };
  const origen = [-500, 50];
  assert.equal(ladoDeLlegada(destino, [195, 50], origen), "right");
  assert.equal(ladoDeLlegada(destino, [5, 50], origen), "left");
  assert.equal(ladoDeLlegada(destino, [100, 3], origen), "up");
  assert.equal(ladoDeLlegada(destino, [100, 97], origen), "down");
  // en el medio: el lado que mira al origen (a la izquierda)
  assert.equal(ladoDeLlegada(destino, [110, 55], origen), "left");
  assert.equal(ladoDeLlegada(destino, [100, 50], [100, 900]), "down");
  // girada 90°: su borde «de arriba» está ahora a la derecha en pantalla
  const girado = { ...destino, angulo: 90 * GRADOS };
  const bordeDerechoEnPantalla = girar([100, 0], [100, 50], 90 * GRADOS);
  assert.equal(ladoDeLlegada(girado, bordeDerechoEnPantalla, origen), "up");
});

test("cajaCentrada y apartarDelOrigen", () => {
  const nueva = cajaCentrada([100, 50], 160, 100);
  assert.deepEqual(nueva, { x: 20, y: 0, ancho: 160, alto: 100 });
  const origen = { x: 0, y: 0, ancho: 200, alto: 100 };
  // soltar un poco a la derecha del origen: la nueva lo pisaría → se aparta a la derecha
  const apartada = apartarDelOrigen(cajaCentrada([260, 60], 160, 100), origen);
  assert.equal(apartada.x, 240);
  assert.equal(apartada.y, 10);
  // debajo
  const abajo = apartarDelOrigen(cajaCentrada([100, 160], 160, 100), origen);
  assert.equal(abajo.y, 140);
  // lejos: no se toca
  const lejos = cajaCentrada([900, 900], 160, 100);
  assert.equal(apartarDelOrigen(lejos, origen), lejos);
});

test("sobreOrigen: dentro o a menos del margen", () => {
  const origen = { x: 0, y: 0, ancho: 200, alto: 100 };
  assert.equal(sobreOrigen([100, 50], origen, 40), true);
  assert.equal(sobreOrigen([230, 50], origen, 40), true);
  assert.equal(sobreOrigen([250, 50], origen, 40), false);
});

test("colocarMenu: abajo a la derecha y nunca fuera", () => {
  const contenedor = { ancho: 1000, alto: 800 };
  assert.deepEqual(colocarMenu([100, 100], 200, 300, contenedor), { left: 112, top: 112 });
  // pegado a la derecha: al otro lado
  assert.deepEqual(colocarMenu([950, 100], 200, 300, contenedor), { left: 738, top: 112 });
  // pegado abajo: encima
  assert.deepEqual(colocarMenu([100, 700], 200, 300, contenedor), { left: 112, top: 388 });
  // más grande que el hueco: dentro por arriba
  const grande = colocarMenu([500, 400], 200, 900, contenedor);
  assert.equal(grande.top, 8);
});

test("colocarLetrero: fuera de la barra, del asa y de la forma", () => {
  const forma = { x: 100, y: 100, ancho: 200, alto: 100 };
  // «+» de la derecha (a 26 del borde): debajo y hacia fuera
  const derecha = colocarLetrero([326, 150], 11, "right", 90, 36, [forma]);
  assert.ok(derecha.left >= 300, `se mete en la forma: ${derecha.left}`);
  // «+» de la izquierda: debajo y hacia fuera (acaba antes de la forma)
  const izquierda = colocarLetrero([74, 150], 11, "left", 90, 36, [forma]);
  assert.ok(izquierda.left + 90 <= 100, `se mete en la forma: ${izquierda.left}`);
  // «+» de abajo con el asa justo debajo: a la derecha
  const asa = { x: 195, y: 243, ancho: 10, alto: 10 };
  const abajo = colocarLetrero([200, 226], 11, "down", 90, 36, [forma, asa]);
  assert.equal(abajo.left, 217);
  // «+» de arriba con la barra encima: no la pisa
  const barra = { x: 50, y: 10, ancho: 300, alto: 42 };
  const arriba = colocarLetrero([200, 74], 11, "up", 90, 36, [forma, barra]);
  assert.ok(arriba.top >= 52, `pisa la barra: ${arriba.top}`);
});

test("radioEsquina: el adaptativo de Excalidraw", () => {
  assert.equal(radioEsquina(100), 25);
  assert.equal(radioEsquina(400), 32);
});
