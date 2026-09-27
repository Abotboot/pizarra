// Pruebas del reconocedor de «formas perfectas» (components/formasPerfectas/
// reconocer.ts). Se lanzan con `npm run probar:formas`:
//   node --experimental-strip-types --test scripts/probar-formas.mjs
// (Node 22.17: el .ts se carga sin compilar; por eso reconocer.ts no importa
// nada.)
//
// Dos partes: las formas, dibujadas con temblor, a varios tamaños y con el
// zoom al 100 % y al 50 %, tienen que reconocerse; y garabatos, letras y
// palabras NO tienen que convertirse en nada.

import assert from "node:assert/strict";
import { test } from "node:test";
import {
  combinarCruz,
  combinarFlecha,
  reconocer,
} from "../components/formasPerfectas/reconocer.ts";

// --- dibujar «a mano» -------------------------------------------------------

/** Un generador de números al azar que siempre da lo mismo (para repetir). */
const azar = (semilla) => () => {
  semilla = (semilla * 16807) % 2147483647;
  return semilla / 2147483647;
};

/** Un recorrido con puntos cada `paso` px, como llegan del ratón. */
const recorrer = (vertices, paso = 4) => {
  const salida = [];
  for (let i = 1; i < vertices.length; i++) {
    const [ax, ay] = vertices[i - 1];
    const [bx, by] = vertices[i];
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / paso));
    for (let k = i === 1 ? 0 : 1; k <= n; k++) {
      salida.push([ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n]);
    }
  }
  return salida;
};

/** Temblor de la mano: ondulación lenta + ruido, en fracción del tamaño. */
const temblar = (puntos, tamano, cuanto, semilla) => {
  const r = azar(semilla);
  const f1 = r() * 6;
  const f2 = r() * 6;
  return puntos.map(([x, y], i) => [
    x + tamano * cuanto * (0.7 * Math.sin(i * 0.11 + f1) + 0.3 * (r() - 0.5)),
    y + tamano * cuanto * (0.7 * Math.sin(i * 0.13 + f2) + 0.3 * (r() - 0.5)),
  ]);
};

const curva = (f, n = 90, desde = 0, hasta = 2 * Math.PI) => {
  const salida = [];
  for (let i = 0; i <= n; i++) {
    salida.push(f(desde + ((hasta - desde) * i) / n));
  }
  return salida;
};

// --- las formas (lado `t`, esquina en 100,100) -------------------------------

const FORMAS = {
  recta: (t) => recorrer([[100, 100], [100 + t, 100 + t * 0.05]]),
  "recta inclinada": (t) => recorrer([[100, 100], [100 + t * 0.7, 100 + t * 0.7]]),
  flecha: (t) =>
    recorrer([
      [100, 100 + t * 0.3],
      [100 + t, 100 + t * 0.3],
      [100 + t * 0.8, 100 + t * 0.18],
      [100 + t, 100 + t * 0.3],
      [100 + t * 0.8, 100 + t * 0.42],
    ]),
  "flecha larga, punta pequeña": (t) =>
    recorrer([
      [100, 100 + t * 0.3],
      [100 + t * 2, 100 + t * 0.3],
      // la punta: un 5 % del largo hacia cada lado (la de la prueba del
      // navegador: 390 px de tramo y alas de 20-22 px)
      [100 + t * 2 - t * 0.12, 100 + t * 0.3 - t * 0.1],
      [100 + t * 2, 100 + t * 0.3],
      [100 + t * 2 - t * 0.12, 100 + t * 0.3 + t * 0.11],
    ]),
  tic: (t) => recorrer([[100, 100 + t * 0.5], [100 + t * 0.3, 100 + t * 0.8], [100 + t, 100]]),
  punta: (t) => recorrer([[100, 100], [100 + t * 0.5, 100 + t * 0.4], [100, 100 + t * 0.8]]),
  rectangulo: (t) =>
    recorrer([
      [100 + t * 0.05, 100],
      [100 + t, 100],
      [100 + t, 100 + t * 0.6],
      [100, 100 + t * 0.6],
      [100, 100],
      [100 + t * 0.12, 100],
    ]),
  elipse: (t) =>
    curva((a) => [100 + t / 2 + (t / 2) * Math.cos(a), 100 + t * 0.3 + t * 0.3 * Math.sin(a)], 90, 0, 2.05 * Math.PI),
  circulo: (t) =>
    curva((a) => [100 + t / 2 + (t / 2) * Math.cos(a), 100 + t / 2 + (t / 2) * Math.sin(a)], 90, 0.3, 2.3 * Math.PI + 0.05),
  rombo: (t) =>
    recorrer([
      [100 + t / 2, 100],
      [100 + t, 100 + t * 0.4],
      [100 + t / 2, 100 + t * 0.8],
      [100, 100 + t * 0.4],
      [100 + t / 2, 100],
      [100 + t * 0.55, 100 + t * 0.04],
    ]),
  triangulo: (t) =>
    recorrer([
      [100 + t / 2, 100],
      [100 + t, 100 + t * 0.85],
      [100, 100 + t * 0.85],
      [100 + t / 2, 100],
      [100 + t * 0.53, 100 + t * 0.05],
    ]),
  estrella: (t) => {
    const v = [];
    for (let i = 0; i <= 10; i++) {
      const r = i % 2 === 0 ? t / 2 : t / 5;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      v.push([100 + t / 2 + r * Math.cos(a), 100 + t / 2 + r * Math.sin(a)]);
    }
    return recorrer(v);
  },
  corazon: (t) =>
    curva((a) => {
      const x = 16 * Math.sin(a) ** 3;
      const y = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a));
      return [100 + t / 2 + (x / 34) * t, 100 + t / 2 + (y / 34) * t];
    }, 120),
};

const TIPO_ESPERADO = {
  recta: "recta",
  "recta inclinada": "recta",
  flecha: "flecha",
  "flecha larga, punta pequeña": "flecha",
  tic: "tic",
  punta: "punta",
  rectangulo: "rectangulo",
  elipse: "elipse",
  circulo: "elipse",
  rombo: "rombo",
  triangulo: "triangulo",
  estrella: "estrella",
  corazon: "corazon",
};

// --- lo que NO son formas -----------------------------------------------------

const NO_FORMAS = {
  espiral: () => curva((a) => [300 + a * 12 * Math.cos(a), 300 + a * 12 * Math.sin(a)], 160, 0, 5 * Math.PI),
  nube: () =>
    curva((a) => {
      const r = 110 * (1 + 0.22 * Math.abs(Math.sin(4 * a)));
      return [300 + r * Math.cos(a), 300 + r * 0.7 * Math.sin(a)];
    }, 160, 0, 2.02 * Math.PI),
  zigzag: () => recorrer([[100, 100], [140, 160], [180, 100], [220, 160], [260, 100], [300, 160]]),
  ese: () => curva((a) => [200 + 60 * Math.sin(a), 100 + (a / (2 * Math.PI)) * 160], 90),
  eme: () =>
    recorrer([[100, 200], [100, 120], [130, 100], [160, 120], [160, 200], [160, 120], [190, 100], [220, 120], [220, 200]]),
  garabato: () => {
    const r = azar(7);
    const v = [[200, 200]];
    for (let i = 0; i < 25; i++) v.push([v[i][0] + (r() - 0.5) * 120, v[i][1] + (r() - 0.5) * 120]);
    return recorrer(v);
  },
  // «hola» escrito de un tirón (letra ligada, 60 px de alto)
  hola: () =>
    recorrer([
      [100, 100], [100, 160], [100, 130], [115, 118], [130, 130], [130, 160],
      [150, 150], [160, 135], [175, 132], [185, 148], [175, 162], [158, 158], [155, 145],
      [195, 150], [200, 100], [205, 160], [230, 145], [245, 135], [235, 160], [250, 158], [255, 135], [258, 160],
    ]),
  // letras y números grandes (60-80 px), escritos de un tirón
  ocho: () => curva((a) => [200 + 30 * Math.sin(2 * a), 200 + 40 * Math.sin(a)], 120),
  D: () => recorrer([[100, 100], [100, 180], [100, 100], [130, 104], [150, 125], [152, 150], [135, 175], [100, 180]]),
  dos: () => recorrer([[100, 115], [115, 100], [140, 102], [148, 120], [100, 180], [155, 180]]),
  e: () => [...recorrer([[100, 140], [160, 140]]), ...curva((a) => [130 + 30 * Math.cos(a), 140 + 30 * Math.sin(a)], 60, 0, 1.75 * Math.PI).slice(1)],
  u: () => [...recorrer([[100, 100], [100, 150]]), ...curva((a) => [125 - 25 * Math.cos(a), 150 + 25 * Math.sin(a)], 30, 0, Math.PI).slice(1), ...recorrer([[150, 150], [150, 100]]).slice(1)],
  // letras sueltas pequeñas (menos de 24 px en pantalla)
  "o pequeña": () => curva((a) => [100 + 9 * Math.cos(a), 100 + 9 * Math.sin(a)], 40),
  "v pequeña": () => recorrer([[100, 100], [108, 118], [116, 100]], 2),
  "l pequeña": () => recorrer([[100, 100], [101, 120]], 2),
  "A pequeña": () => recorrer([[100, 120], [108, 100], [116, 120]], 2),
  "x pequeña": () => recorrer([[100, 100], [116, 118]], 2),
};

// --- las pruebas --------------------------------------------------------------

const TAMANOS = [70, 160, 380];
const TEMBLORES = [0.012, 0.025];
const ZOOMS = [1, 0.5];

test("las formas se reconocen", () => {
  const fallos = [];
  let total = 0;
  for (const [nombre, dibujar] of Object.entries(FORMAS)) {
    for (const tamanoPantalla of TAMANOS) {
      for (const zoom of ZOOMS) {
        for (const [k, temblor] of TEMBLORES.entries()) {
          const t = tamanoPantalla / zoom; // en la escena
          const puntos = temblar(dibujar(t), t, temblor, 11 + k * 31 + tamanoPantalla);
          const forma = reconocer(puntos, { zoom, grosor: 4 });
          total++;
          if (forma?.tipo !== TIPO_ESPERADO[nombre]) {
            fallos.push(`${nombre} ${tamanoPantalla}px zoom ${zoom} temblor ${temblor}: ${forma?.tipo ?? "nada"}`);
          }
        }
      }
    }
  }
  console.log(`Formas: ${total - fallos.length} de ${total} reconocidas`);
  assert.deepEqual(fallos, []);
});

test("lo que no es una forma no se convierte", () => {
  const fallos = [];
  for (const [nombre, dibujar] of Object.entries(NO_FORMAS)) {
    for (const [k, temblor] of [0, 0.01].entries()) {
      const puntos = temblor ? temblar(dibujar(), 100, temblor, 5 + k) : dibujar();
      const forma = reconocer(puntos, { zoom: 1, grosor: 4 });
      // una «punta» sola no convierte nada (solo junto al extremo de una raya)
      if (forma && forma.tipo !== "punta") {
        fallos.push(`${nombre}: ${forma.tipo}`);
      }
    }
  }
  console.log(`No formas: ${Object.keys(NO_FORMAS).length * 2 - fallos.length} de ${Object.keys(NO_FORMAS).length * 2} sin convertir`);
  assert.deepEqual(fallos, []);
});

test("escribiendo, una «o» mediana no es un círculo", () => {
  const o = curva((a) => [100 + 22 * Math.cos(a), 100 + 25 * Math.sin(a)], 60, 0, 2.05 * Math.PI);
  assert.equal(reconocer(o, { zoom: 1, grosor: 4 })?.tipo, "elipse");
  assert.equal(reconocer(o, { zoom: 1, grosor: 4, escribiendo: true }), null);
});

test("un trazo muy gordo necesita más tamaño", () => {
  const recta = recorrer([[100, 100], [160, 100]]);
  assert.equal(reconocer(recta, { zoom: 1, grosor: 4 })?.tipo, "recta");
  assert.equal(reconocer(recta, { zoom: 1, grosor: 24 }), null);
});

test("las rectas casi horizontales o verticales se enderezan", () => {
  const forma = reconocer(recorrer([[100, 100], [300, 110]]), { zoom: 1, grosor: 4 });
  assert.equal(forma?.tipo, "recta");
  assert.equal(forma.a[1], forma.b[1]);
  const vertical = reconocer(recorrer([[100, 100], [108, 300]]), { zoom: 1, grosor: 4 });
  assert.equal(vertical.a[0], vertical.b[0]);
});

test("una punta pequeña (para la flecha de dos trazos) vale aunque el trazo sea gordo", () => {
  const punta = reconocer(recorrer([[680, 632], [702, 651], [680, 672]], 3), { zoom: 1, grosor: 24 });
  assert.equal(punta?.tipo, "punta");
});

test("cruz y flecha de dos trazos", () => {
  const cruz = combinarCruz({ a: [100, 100], b: [200, 200] }, { a: [200, 100], b: [100, 200] });
  assert.ok(cruz);
  assert.equal(combinarCruz({ a: [100, 100], b: [200, 200] }, { a: [300, 100], b: [400, 200] }), null);
  const flecha = combinarFlecha(
    { a: [100, 100], b: [300, 102] },
    { vertice: [302, 101], alas: [[280, 85], [280, 118]] },
  );
  assert.deepEqual(flecha, { a: [100, 100.5], b: [302, 100.5] });
  // la punta al revés (abierta hacia fuera) no es flecha
  assert.equal(
    combinarFlecha({ a: [100, 100], b: [300, 100] }, { vertice: [300, 100], alas: [[320, 85], [320, 115]] }),
    null,
  );
});
