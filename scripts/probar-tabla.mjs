// Pruebas de la TABLA (Plan 13, vendor/excalidraw/packages/excalidraw/element/
// pizarraTabla.ts). Se lanzan con `npm run probar:tabla`:
//   node --experimental-strip-types --test scripts/probar-tabla.mjs
//
// Si algo de esto falla, una tabla reparte mal sus columnas, se sale de su
// caja, corta el texto donde no toca o no crece lo que debe al escribir.

import assert from "node:assert/strict";
import { register } from "node:module";
import { test } from "node:test";

// pizarraTabla.ts importa pizarraTramos.ts SIN extensión (como se escribe en el
// código que compila Excalidraw): el cargador busca el «.ts» (Plan 23)
register("./cargador-ts.mjs", import.meta.url);
const { pizarraLetra } = await import("../vendor/excalidraw/packages/excalidraw/element/pizarraDibujo.ts");
const {
  PIZARRA_TABLA_INTERLINEADO,
  pizarraColorEstado,
  pizarraPartir,
  pizarraTablaAltosNecesarios,
  pizarraTablaDe,
  pizarraTablaDibujo,
  pizarraTablaMedidas,
  pizarraTablaRaya,
} = await import("../vendor/excalidraw/packages/excalidraw/element/pizarraTabla.ts");

const letra = pizarraLetra((t, tam) => Array.from(t).length * tam * 0.5);
const celda = (texto, extra = {}) => ({ texto, ...extra });
const tabla = (celdas, extra = {}) =>
  pizarraTablaDe({
    type: "rectangle",
    customData: {
      pizarraTabla: {
        columnas: celdas[0].map(() => 1),
        filas: celdas.map(() => 1),
        celdas,
        estilo: { cabecera: true, colorCabecera: "#1b1b1f", rayas: false, borde: "#ced4da" },
        tam: 16,
        ...extra,
      },
    },
  });

test("lo que llega se limpia: casillas de más o de menos, colores raros", () => {
  const t = pizarraTablaDe({
    type: "rectangle",
    customData: {
      pizarraTabla: {
        columnas: [1, 2, "x"],
        filas: [1],
        celdas: [[{ texto: "a", color: "rojo", negrita: true }, { texto: 3 }]],
        estilo: { colorCabecera: "#123456" },
      },
    },
  });
  assert.deepEqual(t.columnas, [1, 2, 1]);
  assert.equal(t.celdas[0].length, 3);
  assert.deepEqual(t.celdas[0][0], { texto: "a", negrita: true });
  assert.deepEqual(t.celdas[0][1], { texto: "" });
  assert.equal(t.estilo.colorCabecera, "#123456");
  assert.equal(t.estilo.cabecera, true);
  assert.equal(t.tam, 16);
  assert.equal(pizarraTablaDe({ type: "rectangle", customData: {} }), null);
});

test("anchos y altos por pesos", () => {
  const { xs, ys } = pizarraTablaMedidas({ columnas: [1, 2, 1], filas: [1, 1] }, 400, 100);
  assert.deepEqual(xs, [0, 100, 300, 400]);
  assert.deepEqual(ys, [0, 50, 100]);
});

test("partir en líneas: por palabras y, una enorme, por letras", () => {
  const medir = (t) => t.length * 10;
  assert.deepEqual(pizarraPartir("hola que tal", 70, medir), ["hola", "que tal"]);
  assert.deepEqual(pizarraPartir("supercalifragilistico", 50, medir), ["super", "calif", "ragil", "istic", "o"]);
  assert.deepEqual(pizarraPartir("uno\ndos", 500, medir), ["uno", "dos"]);
});

test("el texto que no cabe se corta con «…» y nada se sale de su casilla", () => {
  const t = tabla([
    [celda("Tarea"), celda("Estado")],
    [celda("Una tarea con un nombre larguísimo que no cabe de ninguna manera"), celda("Hecho")],
  ]);
  const trazos = pizarraTablaDibujo(t, 300, 80, "#1b1b1f", "#ffffff", letra);
  const textos = trazos.filter((x) => x.t === "texto");
  assert.ok(textos.some((x) => x.texto.endsWith("…")), textos.map((x) => x.texto).join(" | "));
  for (const x of textos) {
    assert.ok(x.recorte, "cada texto, recortado a su casilla");
    assert.ok(x.y >= x.recorte.y && x.y <= x.recorte.y + x.recorte.alto);
  }
  // la cabecera, en negrita y blanca sobre el negro
  const cabecera = textos.find((x) => x.texto === "Tarea");
  assert.equal(cabecera.negrita, true);
  assert.equal(cabecera.color, "#ffffff");
});

test("el alto que necesita cada fila (para que crezca al escribir)", () => {
  const t = tabla([
    [celda("A"), celda("B")],
    [celda("una línea"), celda("esto ocupa bastante más de una línea seguro")],
  ]);
  const altos = pizarraTablaAltosNecesarios(t, 200, letra);
  const linea = 16 * PIZARRA_TABLA_INTERLINEADO;
  assert.equal(altos[0], linea + 16); // una línea + el relleno (la mitad de la letra arriba y abajo)
  assert.ok(altos[1] >= linea * 3 + 16, `${altos[1]}`);
});

test("Modo datos: números a la derecha, estados como etiquetas y filas apagadas", () => {
  const t = tabla(
    [
      [celda("Tarea"), celda("Horas"), celda("Estado")],
      [celda("Web"), celda("12"), celda("En curso")],
      [celda("Logo"), celda("3,5"), celda("Hecho")],
    ],
    { datos: { tipos: ["texto", "numero", "estado"], apagadas: [2] } },
  );
  const trazos = pizarraTablaDibujo(t, 450, 120, "#1b1b1f", "#ffffff", letra);
  const horas = trazos.find((x) => x.t === "texto" && x.texto === "12");
  assert.equal(horas.alinear, "right");
  const estado = trazos.find((x) => x.t === "texto" && x.texto === "En curso");
  assert.equal(estado.color, pizarraColorEstado("En curso"));
  assert.ok(trazos.some((x) => x.t === "rect" && x.radio && x.relleno?.startsWith(pizarraColorEstado("En curso"))));
  // la fila 2 (Logo), apagada; la 1, no
  assert.equal(trazos.find((x) => x.t === "texto" && x.texto === "Logo").opacidad, 0.3);
  assert.equal(trazos.find((x) => x.t === "texto" && x.texto === "Web").opacidad, undefined);
});

test("los colores de los estados de siempre", () => {
  assert.equal(pizarraColorEstado("Hecho"), "#2f9e44");
  assert.equal(pizarraColorEstado("completado"), "#2f9e44");
  assert.equal(pizarraColorEstado("En progreso"), "#1971c2");
  assert.equal(pizarraColorEstado("Pendiente"), "#868e96");
  assert.equal(pizarraColorEstado("Bloqueado"), "#e03131");
  assert.equal(pizarraColorEstado("En revisión"), "#f08c00");
  // otro: siempre el mismo para el mismo nombre
  assert.equal(pizarraColorEstado("Marketing"), pizarraColorEstado("marketing"));
});

test("la letra, legible sobre el relleno de su casilla; el grosor de las rayas (2026-09-29)", () => {
  const t = tabla(
    [
      [celda("Cabecera blanca", { relleno: "#ffffff" }), celda("Cabecera negra")],
      [celda("Negro al 10 %", { relleno: "#1b1b1f1a" }), celda("Negro entero", { relleno: "#1b1b1f" })],
    ],
    { estilo: { cabecera: true, colorCabecera: "#1b1b1f", rayas: false, borde: "#ced4da", grosor: 3 } },
  );
  const trazos = pizarraTablaDibujo(t, 400, 80, "#1b1b1f", "#ffffff", letra);
  const color = (texto) => trazos.find((x) => x.t === "texto" && x.texto === texto)?.color;
  // una casilla de la cabecera con relleno blanco: la letra oscura (antes, blanca sobre blanco)
  assert.equal(color("Cabecera blanca"), "#1b1b1f");
  assert.equal(color("Cabecera negra"), "#ffffff");
  // un negro con poca opacidad es un gris muy claro: la letra oscura
  assert.equal(color("Negro al 10 %"), "#1b1b1f");
  assert.equal(color("Negro entero"), "#ffffff");
  // las rayas y el borde, del grosor elegido
  assert.ok(trazos.filter((x) => x.t === "linea").every((x) => x.grosor === 3));
  assert.equal(trazos.find((x) => x.t === "rect" && x.borde)?.grosor, 3);
  assert.equal(t.estilo.grosor, 3);
});

test("Modo datos: la cabecera enseña el tipo de cada columna y la flecha del orden (2026-09-29)", () => {
  const t = tabla(
    [
      [celda("Tarea"), celda("Precio"), celda("Estado"), celda("Día")],
      [celda("A"), celda("12"), celda("Hecho"), celda("2026-09-29")],
    ],
    { datos: { tipos: ["texto", "numero", "estado", "fecha"], orden: { columna: 1, ascendente: false } } },
  );
  const trazos = pizarraTablaDibujo(t, 600, 80, "#1b1b1f", "#ffffff", letra);
  const textos = trazos.filter((x) => x.t === "texto");
  assert.ok(textos.some((x) => x.texto === "Aa"));
  assert.ok(textos.some((x) => x.texto === "#"));
  assert.equal(trazos.filter((x) => x.t === "circulo").length, 1);
  // el nombre, detrás de la marca (no encima)
  const aa = textos.find((x) => x.texto === "Aa");
  const tarea = textos.find((x) => x.texto === "Tarea");
  assert.ok(tarea.x >= aa.x + 16);
  // la flecha del orden: una línea de 3 puntos en la columna «Precio»
  assert.ok(trazos.some((x) => x.t === "linea" && x.puntos.length === 3 && x.puntos[1][0] > 150 && x.puntos[1][0] < 300));
  // sin Modo datos, ni marcas ni flecha
  const sin = pizarraTablaDibujo(tabla([[celda("Tarea")], [celda("A")]]), 200, 80, "#1b1b1f", "#ffffff", letra);
  assert.ok(!sin.some((x) => x.t === "texto" && x.texto === "Aa"));
});

test("bordes por casilla (opción B): cada borde con su raya; si difieren, la más gruesa (2026-09-29)", () => {
  const rojo = { color: "#e03131", grosor: 3 };
  const t = tabla([
    [celda("A", { bordes: { arriba: rojo, abajo: rojo, izquierda: rojo, derecha: rojo } }), celda("B")],
    [celda("C", { bordes: { arriba: { color: "#1971c2", grosor: 1 } } }), celda("D", { bordes: { izquierda: { color: "#000000", grosor: 0 } } })],
  ]);
  // lo que llega raro, fuera
  assert.equal(tabla([[celda("x", { bordes: { arriba: { color: "rojo", grosor: 2 } } })]]).celdas[0][0].bordes, undefined);
  // arriba de A: la suya
  assert.deepEqual(pizarraTablaRaya(t, "h", 0, 0), rojo);
  // entre A y C: A dice rojo de 3, C azul de 1 → gana la más gruesa
  assert.deepEqual(pizarraTablaRaya(t, "h", 1, 0), rojo);
  // entre C y D: D dice «sin raya» y C no dice nada → sin raya
  assert.equal(pizarraTablaRaya(t, "v", 1, 1).grosor, 0);
  // un borde que nadie toca: el de la tabla
  assert.deepEqual(pizarraTablaRaya(t, "h", 2, 1), { color: "#ced4da", grosor: 1 });
  // al dibujar: rayas rojas alrededor de A y ninguna entre C y D
  const trazos = pizarraTablaDibujo(t, 200, 80, "#1b1b1f", "#ffffff", letra);
  const lineas = trazos.filter((x) => x.t === "linea");
  assert.ok(lineas.filter((x) => x.color === "#e03131").length >= 4);
  assert.ok(!lineas.some((x) => x.puntos[0][0] === 100 && x.puntos[0][1] === 40 && x.puntos[1][1] === 80));
  assert.ok(!trazos.some((x) => x.t === "rect" && x.borde), "sin el rectángulo de fuera: cada lado va por su cuenta");
});

test("Modo datos: el nombre alineado a la derecha y su flecha no pisan la ▾ de la cabecera", () => {
  const t = tabla(
    [[celda("Precio", { alinear: "right" })], [celda("12")]],
    { datos: { tipos: ["numero"], orden: { columna: 0, ascendente: true } } },
  );
  const trazos = pizarraTablaDibujo(t, 200, 80, "#1b1b1f", "#ffffff", letra);
  const hueco = 16 * 1.3;
  const precio = trazos.find((x) => x.t === "texto" && x.texto === "Precio");
  const flecha = trazos.find((x) => x.t === "linea" && x.puntos.length === 3);
  // el texto acaba antes de la flecha, y la flecha antes del hueco de la ▾
  assert.ok(precio.x < flecha.puntos[0][0]);
  assert.ok(flecha.puntos[2][0] <= 200 - 8 - hueco + 0.01, `${flecha.puntos[2][0]}`);
});

test("Letra, tamaño y Formato de la tabla (2026-09-29): se conservan, y subrayado y tachado se dibujan", () => {
  const t = tabla(
    [[celda("Nombre")], [celda("hola", { subrayado: true, tachado: true, alinear: "right" })]],
    { tam: 300, letra: 5 },
  );
  // de 1 a 999, los del «Tamaño» de los textos (antes, hasta 200)
  assert.equal(t.tam, 300);
  assert.equal(t.letra, 5);
  assert.equal(t.celdas[1][0].subrayado, true);
  assert.equal(t.celdas[1][0].tachado, true);
  // lo que no es verdadero no se guarda
  assert.equal(tabla([[celda("a", { subrayado: "sí" })]]).celdas[0][0].subrayado, undefined);
  const chico = tabla([[celda("Nombre")], [celda("hola", { subrayado: true, tachado: true, alinear: "right" })]]);
  const trazos = pizarraTablaDibujo(chico, 200, 80, "#1b1b1f", "#ffffff", letra);
  const hola = trazos.find((x) => x.t === "texto" && x.texto === "hola");
  // dos rayas, del ancho de «hola» y acabando donde acaba él (alineado a la derecha)
  const rayas = trazos.filter(
    (x) => x.t === "linea" && x.puntos.length === 2 && x.puntos[0][1] === x.puntos[1][1] && x.puntos[0][1] > hola.y - 1,
  );
  assert.equal(rayas.length, 2);
  for (const r of rayas) {
    assert.equal(r.puntos[1][0], hola.x);
    assert.equal(r.puntos[1][0] - r.puntos[0][0], letra.medir("hola", 16));
  }
  // la de abajo (subrayado), más abajo que la del medio (tachado)
  assert.ok(Math.max(...rayas.map((r) => r.puntos[0][1])) - hola.y > 6);
});
