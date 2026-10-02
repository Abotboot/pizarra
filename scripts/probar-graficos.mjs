// Pruebas de los GRÁFICOS (Plan 13, vendor/excalidraw/packages/excalidraw/
// element/pizarraGrafico.ts). Se lanzan con `npm run probar:graficos`:
//   node --experimental-strip-types --test scripts/probar-graficos.mjs
//
// Si algo de esto falla, un gráfico se sale de su caja, dibuja mal sus datos o
// escribe los números al estilo inglés.

import assert from "node:assert/strict";
import { register } from "node:module";
import { test } from "node:test";

// pizarraGrafico.ts importa pizarraTramos.ts SIN extensión (como se escribe en el
// código que compila Excalidraw): el cargador busca el «.ts» (Plan 23)
register("./cargador-ts.mjs", import.meta.url);
const { pizarraLetra } = await import("../vendor/excalidraw/packages/excalidraw/element/pizarraDibujo.ts");
const {
  PIZARRA_GRAFICO_COLORES,
  pizarraGraficoDe,
  pizarraGraficoDibujo,
  pizarraMarcasEje,
  pizarraNumero,
  pizarraTamGrafico,
  pizarraAltoProgreso,
} = await import("../vendor/excalidraw/packages/excalidraw/element/pizarraGrafico.ts");

// una letra de mentira: cada letra mide 0,55 de su tamaño
const letra = pizarraLetra((t, tam) => Array.from(t).length * tam * 0.55);
const datos = [
  { etiqueta: "Enero", valor: 12 },
  { etiqueta: "Febrero", valor: 30.5 },
  { etiqueta: "Marzo", valor: 18 },
  { etiqueta: "Abril con un nombre larguísimo", valor: 1234.5 },
];

/** ¿Todo lo dibujado cae dentro de la caja? */
const dentro = (trazos, ancho, alto) => {
  for (const t of trazos) {
    const cajas =
      t.t === "rect"
        ? [[t.x, t.y, t.x + t.ancho, t.y + t.alto]]
        : t.t === "linea"
          ? t.puntos.map(([x, y]) => [x, y, x, y])
          : t.t === "circulo" || t.t === "sector"
            ? [[t.x - t.r, t.y - t.r, t.x + t.r, t.y + t.r]]
            : [
                [
                  t.alinear === "left" ? t.x : t.alinear === "right" ? t.x - letra.medir(t.texto, t.tam) : t.x - letra.medir(t.texto, t.tam) / 2,
                  t.y - t.tam / 2,
                  t.alinear === "left" ? t.x + letra.medir(t.texto, t.tam) : t.alinear === "right" ? t.x : t.x + letra.medir(t.texto, t.tam) / 2,
                  t.y + t.tam / 2,
                ],
              ];
    for (const [x0, y0, x1, y1] of cajas) {
      assert.ok(x0 >= -3 && y0 >= -3 && x1 <= ancho + 3 && y1 <= alto + 3, `${t.t} ${JSON.stringify(t).slice(0, 120)} fuera de ${ancho}×${alto}`);
    }
  }
};

test("números al estilo español", () => {
  assert.equal(pizarraNumero(1234.5), "1234,5");
  assert.equal(pizarraNumero(12345.678), "12.345,68");
  assert.equal(pizarraNumero(1000000), "1.000.000");
  assert.equal(pizarraNumero(-3.2), "−3,2");
  assert.equal(pizarraNumero(60, 0), "60");
  assert.equal(pizarraNumero(NaN), "");
});

test("las marcas del eje, redondas y cubriendo los datos", () => {
  const e = pizarraMarcasEje(0, 1234.5);
  assert.equal(e.desde, 0);
  assert.ok(e.hasta >= 1234.5);
  assert.ok(e.marcas.length >= 3 && e.marcas.length <= 7, `${e.marcas}`);
  const n = pizarraMarcasEje(-20, 35);
  assert.ok(n.desde <= -20 && n.hasta >= 35 && n.marcas.includes(0));
});

test("lo que llega se limpia", () => {
  const g = pizarraGraficoDe({
    type: "rectangle",
    customData: {
      pizarraGrafico: {
        tipo: "barras",
        datos: [{ etiqueta: "a", valor: 3 }, { etiqueta: 7, valor: "x" }, ...Array(20).fill({ etiqueta: "b", valor: 1 })],
        colores: ["#ff0000", "rojo"],
      },
    },
  });
  assert.equal(g.datos.length, 12);
  assert.deepEqual(g.datos[1], { etiqueta: "", valor: 0 });
  assert.deepEqual(g.colores, ["#ff0000"]);
  assert.equal(pizarraGraficoDe({ type: "rectangle", customData: { pizarraGrafico: { tipo: "radar" } } }), null);
  assert.equal(pizarraGraficoDe({ type: "ellipse", customData: { pizarraGrafico: { tipo: "barras" } } }), null);
  assert.deepEqual(pizarraGraficoDe({ type: "rectangle", customData: { pizarraGrafico: { tipo: "lineas", datos: [] } } }).colores, PIZARRA_GRAFICO_COLORES);
});

test("los 6 tipos, dentro de su caja a cualquier tamaño", () => {
  for (const tipo of ["barras", "barrasH", "lineas", "circular", "anillo", "progreso"]) {
    for (const [ancho, alto] of [[360, 240], [200, 400], [600, 120], [80, 60]]) {
      const trazos = pizarraGraficoDibujo({ tipo, datos, colores: PIZARRA_GRAFICO_COLORES, valores: true }, ancho, alto, "#1b1b1f", letra);
      assert.ok(trazos.length > 0, `${tipo} ${ancho}×${alto}: nada`);
      dentro(trazos, ancho, alto);
    }
  }
});

test("barras: una por dato, del alto de su valor, y los números en español", () => {
  const trazos = pizarraGraficoDibujo({ tipo: "barras", datos, colores: ["#111111", "#222222"], valores: true }, 400, 300, "#1b1b1f", letra);
  const barras = trazos.filter((t) => t.t === "rect" && t.relleno !== "#ffffff");
  assert.equal(barras.length, 4);
  // los colores se repiten
  assert.deepEqual(barras.map((b) => b.relleno), ["#111111", "#222222", "#111111", "#222222"]);
  // la más alta es la de 1234,5, y 30,5 mide 2,54 veces lo de 12
  const alturas = barras.map((b) => b.alto);
  assert.equal(Math.max(...alturas), alturas[3]);
  assert.ok(Math.abs(alturas[1] / alturas[0] - 30.5 / 12) < 1e-9);
  const textos = trazos.filter((t) => t.t === "texto").map((t) => t.texto);
  assert.ok(textos.includes("1234,5"), textos.join(" | "));
  // la etiqueta larga, cortada con «…»
  assert.ok(textos.some((t) => t.startsWith("Abril") && t.endsWith("…")), textos.join(" | "));
});

test("circular: los trozos suman una vuelta; anillo, con hueco", () => {
  for (const tipo of ["circular", "anillo"]) {
    const trazos = pizarraGraficoDibujo({ tipo, datos, colores: PIZARRA_GRAFICO_COLORES, valores: true }, 400, 300, "#1b1b1f", letra);
    const sectores = trazos.filter((t) => t.t === "sector");
    assert.equal(sectores.length, 4);
    const vuelta = sectores.reduce((s, t) => s + (t.hasta - t.desde), 0);
    assert.ok(Math.abs(vuelta - Math.PI * 2) < 1e-9);
    assert.equal(sectores.every((s) => (tipo === "anillo" ? s.r0 > 0 : s.r0 === 0)), true);
    // la leyenda con su porcentaje
    assert.ok(trazos.some((t) => t.t === "texto" && /%$/.test(t.texto)));
  }
});

test("progreso al 60 %: la barra llena el 60 % y dice «60 %»", () => {
  const trazos = pizarraGraficoDibujo(
    { tipo: "progreso", datos: [{ etiqueta: "Hecho", valor: 60 }], colores: ["#2f9e44"], valores: true },
    300,
    60,
    "#1b1b1f",
    letra,
  );
  const [pista, llena] = trazos.filter((t) => t.t === "rect");
  assert.equal(pista.ancho, 300);
  assert.ok(Math.abs(llena.ancho - 180) < 1e-9);
  assert.equal(llena.relleno, "#2f9e44");
  assert.ok(trazos.some((t) => t.t === "texto" && t.texto === "60 %"));
  // con un máximo que no es 100: «6 de 10»
  const otro = pizarraGraficoDibujo({ tipo: "progreso", datos: [{ etiqueta: "", valor: 6 }], colores: ["#000000"], maximo: 10 }, 300, 60, "#000000", letra);
  assert.ok(otro.some((t) => t.t === "texto" && t.texto === "6 de 10"));
});

test("progreso con 3 datos: 3 barras, una en cada franja, cada una con su color", () => {
  const trazos = pizarraGraficoDibujo(
    {
      tipo: "progreso",
      datos: [
        { etiqueta: "Ene", valor: 25 },
        { etiqueta: "Feb", valor: 60 },
        { etiqueta: "Mar", valor: 90 },
      ],
      colores: ["#1b1b1f", "#1971c2", "#2f9e44"],
    },
    300,
    180,
    "#1b1b1f",
    letra,
  );
  const rects = trazos.filter((t) => t.t === "rect");
  const pistas = rects.filter((t) => t.ancho === 300);
  const llenas = rects.filter((t) => t.ancho !== 300);
  assert.equal(pistas.length, 3);
  assert.deepEqual(llenas.map((t) => t.relleno), ["#1b1b1f", "#1971c2", "#2f9e44"]);
  assert.deepEqual(llenas.map((t) => Math.round(t.ancho)), [75, 180, 270]);
  // cada barra dentro de su franja de 60, y en orden
  pistas.forEach((t, i) => assert.ok(t.y >= 60 * i && t.y + t.alto <= 60 * (i + 1)));
  for (const cifra of ["25 %", "60 %", "90 %"]) assert.ok(trazos.some((t) => t.t === "texto" && t.texto === cifra));
  // con uno solo, lo de siempre: igual que antes de poder añadir datos
  const uno = pizarraGraficoDibujo({ tipo: "progreso", datos: [{ etiqueta: "Hecho", valor: 60 }], colores: ["#2f9e44"] }, 300, 60, "#1b1b1f", letra);
  assert.equal(uno.filter((t) => t.t === "rect").length, 2);
});

test("varias líneas: una por serie, con su color, y la leyenda (2026-09-29)", () => {
  const g = pizarraGraficoDe({
    type: "rectangle",
    customData: {
      pizarraGrafico: {
        tipo: "lineas",
        datos: [
          { etiqueta: "Ene", valor: 12, otros: [8] },
          { etiqueta: "Feb", valor: 19, otros: [10] },
          { etiqueta: "Mar", valor: 15 },
        ],
        colores: ["#1b1b1f"],
        series: [
          { nombre: "Ventas", color: "#1971c2" },
          { nombre: "Gastos", color: "#f08c00" },
        ],
      },
    },
  });
  // lo que falta se completa con 0
  assert.deepEqual(g.datos[2].otros, [0]);
  const trazos = pizarraGraficoDibujo(g, 360, 240, "#1b1b1f", letra);
  const lineas = trazos.filter((t) => t.t === "linea" && t.puntos.length === 3);
  assert.deepEqual(lineas.map((t) => t.color), ["#1971c2", "#f08c00"]);
  // la leyenda, con los dos nombres y abajo del todo
  const ventas = trazos.find((t) => t.t === "texto" && t.texto === "Ventas");
  assert.ok(ventas && trazos.some((t) => t.t === "texto" && t.texto === "Gastos"));
  assert.ok(ventas.y > 200);
  // las etiquetas de abajo, por encima de la leyenda
  assert.ok(trazos.find((t) => t.t === "texto" && t.texto === "Ene").y < ventas.y);
  // con una serie (o sin `series`), una línea como siempre
  const una = pizarraGraficoDibujo({ ...g, series: undefined }, 360, 240, "#1b1b1f", letra);
  assert.equal(una.filter((t) => t.t === "linea" && t.puntos.length === 3).length, 1);
});

test("barras con varias series: juntas por dato, cada una de su color", () => {
  const g = {
    tipo: "barras",
    datos: [
      { etiqueta: "A", valor: 10, otros: [5] },
      { etiqueta: "B", valor: 20, otros: [15] },
    ],
    colores: ["#000000"],
    series: [
      { nombre: "Uno", color: "#2f9e44" },
      { nombre: "Dos", color: "#e03131" },
    ],
  };
  const trazos = pizarraGraficoDibujo(g, 300, 200, "#1b1b1f", letra);
  const barras = trazos.filter((t) => t.t === "rect" && (t.relleno === "#2f9e44" || t.relleno === "#e03131") && t.ancho > 12);
  assert.equal(barras.length, 4);
  // las dos del dato A, una al lado de la otra y antes que las de B
  const [a1, a2, b1] = barras;
  assert.ok(a2.x > a1.x && a2.x < b1.x);
});

test("los decimales salen de TODAS las series (un 2,5 de la 2.ª no se redondea a 3)", () => {
  const g = {
    tipo: "lineas",
    datos: [
      { etiqueta: "A", valor: 10, otros: [2.5] },
      { etiqueta: "B", valor: 20, otros: [4] },
    ],
    colores: ["#000000"],
    series: [
      { nombre: "Uno", color: "#2f9e44" },
      { nombre: "Dos", color: "#e03131" },
    ],
  };
  const trazos = pizarraGraficoDibujo(g, 300, 200, "#1b1b1f", letra);
  assert.ok(trazos.some((t) => t.t === "texto" && t.texto === "2,5"));
  assert.ok(!trazos.some((t) => t.t === "texto" && t.texto === "3"));
});

test("Tamaño y Letra (2026-09-29): el elegido manda y se conserva; en «Auto», el de su tamaño", () => {
  const limpio = pizarraGraficoDe({
    type: "rectangle",
    customData: { pizarraGrafico: { tipo: "barras", datos, colores: [], tam: 30, letra: 5 } },
  });
  assert.equal(limpio.tam, 30);
  assert.equal(limpio.letra, 5);
  // fuera de 1-999, «Auto»
  const malo = pizarraGraficoDe({ type: "rectangle", customData: { pizarraGrafico: { tipo: "barras", datos, colores: [], tam: 5000 } } });
  assert.equal(malo.tam, undefined);
  const textos = (g, ancho, alto) =>
    pizarraGraficoDibujo(g, ancho, alto, "#1b1b1f", letra).filter((t) => t.t === "texto");
  // con 30, las etiquetas de abajo miden 30
  const conTam = textos({ tipo: "barras", datos, colores: PIZARRA_GRAFICO_COLORES, tam: 30 }, 600, 400);
  assert.ok(conTam.some((t) => t.texto.startsWith("Enero") && t.tam === 30));
  // «Auto»: 360 × 240 → 14,4 (el 6 % del lado corto)
  assert.equal(pizarraTamGrafico({ tipo: "barras" }, 360, 240), 14.4);
});

test("progreso en «Auto»: la letra del gráfico entero (la de su ancho), no la de su franja", () => {
  const g = {
    tipo: "progreso",
    datos: [
      { etiqueta: "Ene", valor: 25 },
      { etiqueta: "Feb", valor: 60 },
      { etiqueta: "Mar", valor: 90 },
    ],
    colores: PIZARRA_GRAFICO_COLORES,
  };
  // la misma que un gráfico de barras de 360 × 240
  assert.equal(pizarraTamGrafico(g, 360, 108), pizarraTamGrafico({ tipo: "barras" }, 360, 240));
  // con el alto que pide, cada letrero sale ENTERO con esa letra
  const alto = pizarraAltoProgreso(g, 360);
  assert.ok(alto >= 3 * 36 && alto % 3 === 0, `${alto}`);
  const trazos = pizarraGraficoDibujo(g, 360, alto, "#1b1b1f", letra);
  const letreros = trazos.filter((t) => t.t === "texto");
  assert.equal(letreros.length, 6);
  for (const t of letreros) assert.equal(t.tam, 14.4);
  // y con un tamaño elegido, el alto crece con él
  assert.ok(pizarraAltoProgreso({ ...g, tam: 32 }, 360) > alto);
  const grande = pizarraGraficoDibujo({ ...g, tam: 32 }, 360, pizarraAltoProgreso({ ...g, tam: 32 }, 360), "#1b1b1f", letra);
  assert.ok(grande.filter((t) => t.t === "texto").every((t) => t.tam === 32));
  // aplastado a mano: la letra baja lo justo para caber (no se sale de su franja)
  const aplastado = pizarraGraficoDibujo(g, 360, 90, "#1b1b1f", letra).filter((t) => t.t === "texto");
  assert.ok(aplastado.every((t) => t.tam < 14.4 && t.tam >= 7));
});
