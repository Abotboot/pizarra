// Pruebas de la TABLA (Plan 13, vendor/excalidraw/packages/excalidraw/element/
// pizarraTabla.ts). Se lanzan con `npm run probar:tabla`:
//   node --experimental-strip-types --test scripts/probar-tabla.mjs
//
// Si algo de esto falla, una tabla reparte mal sus columnas, se sale de su
// caja, corta el texto donde no toca o no crece lo que debe al escribir.

import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { register } from "node:module";
import { test } from "node:test";
import { TABLAS_DE_ANTES, tablaDeAntes } from "./tablas-de-antes.mjs";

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
  pizarraTablaTramoDeRaya,
  pizarraPartirTramos,
  pizarraTrozosDeCelda,
  pizarraCeldaConTrozos,
  pizarraCeldaSinMarcasDeTrozo,
  pizarraCeldaConMarca,
  pizarraTamVistoDeCelda,
  pizarraTamDeCelda,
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

// ── Tamaño y formato por casilla y por palabra (2026-11-10, punto 5 B) ──

const hash = (v) => createHash("sha256").update(JSON.stringify(v)).digest("hex").slice(0, 16);
// una letra que distingue la negrita y la cursiva (para ver que cada trozo se mide con la suya)
const letraFina = pizarraLetra((t, tam, n, c) => Array.from(t).length * tam * (n ? 0.55 : 0.5) * (c ? 1.02 : 1));

test("una tabla de ANTES (sin tamaño ni formato por casilla) se dibuja, mide y subraya EXACTAMENTE igual", () => {
  // las huellas, sacadas con el código de antes del cambio (mismas tablas, misma letra)
  const esperadas = {
    sencilla: ["eb8622f3c784663c", "df11d8014dd366e6", "ca3f3dde4a2489a9"],
    "partida y cortada": ["85b76e366849c48c", "0c947e6bf9ecb6d9", "74234e98afe7498f"],
    "modo datos": ["a0664a8c90bd2647", "b9aebce186ae1c5e", "e1d08101fb3a3165"],
    "estilos de casilla": ["db91eea727b7358c", "89a21e9be693cfd1", "62d97d2926a8594c"],
    "bordes y resaltado": ["8ba031b2c872cc5c", "76b9f752220ab48f", "f3c7fbc71a9a8a79"],
  };
  for (const [nombre, datos, w, h] of TABLAS_DE_ANTES) {
    const t = pizarraTablaDe(tablaDeAntes(datos));
    const dibujo = pizarraTablaDibujo(t, w, h, "#1b1b1f", "#ffffff", letraFina);
    const altos = pizarraTablaAltosNecesarios(t, w, letraFina);
    const raya = pizarraTablaTramoDeRaya(t, w, h, [[2, h * 0.75], [w - 2, h * 0.75]], letraFina);
    assert.deepEqual([hash(dibujo), hash(altos), hash(raya)], esperadas[nombre], `${nombre}: distinto que antes`);
  }
});

test("lo que llega de tamaño y formato por palabra se limpia; lo desconocido se conserva", () => {
  const t = tabla([
    [
      celda("hola mundo", {
        tam: 24,
        rico: [
          { text: "hola " },
          { text: "mun", bold: true, color: "#e03131", size: 1.5, raro: 1 },
          { text: "do", bold: true, color: "#e03131", size: 1.5 },
        ],
        futuro: { algo: 1 },
      }),
      celda("no casa", { rico: [{ text: "otra cosa", bold: true }], tam: 5000 }),
    ],
    [celda("sin marcas", { rico: [{ text: "sin " }, { text: "marcas" }] }), celda("x", { rico: [{ text: "x", size: 1, color: "rojo" }] })],
  ]);
  const a = t.celdas[0][0];
  assert.equal(a.tam, 24);
  // los dos trozos iguales, en uno; la marca desconocida de un trozo, fuera
  assert.deepEqual(a.rico, [{ text: "hola " }, { text: "mundo", bold: true, color: "#e03131", size: 1.5 }]);
  // lo que esta versión no conoce, tal cual (Golden Rule #3)
  assert.deepEqual(a.futuro, { algo: 1 });
  // los trozos que no dan su texto, fuera (alguien cambió el texto sin tocarlos); el tamaño imposible, fuera
  assert.equal(t.celdas[0][1].rico, undefined);
  assert.equal(t.celdas[0][1].tam, undefined);
  // sin ninguna marca (o con marcas que no valen), es texto llano
  assert.equal(t.celdas[1][0].rico, undefined);
  assert.equal(t.celdas[1][1].rico, undefined);
  // y lo desconocido de la tabla entera, también
  const conExtra = pizarraTablaDe({ type: "rectangle", customData: { pizarraTabla: { celdas: [[{ texto: "a" }]], nuevo: [1, 2] } } });
  assert.deepEqual(conExtra.nuevo, [1, 2]);
});

test("el tamaño POR CASILLA: su letra, sus rayas y lo que pide de alto", () => {
  const t = tabla([[celda("A"), celda("B")], [celda("grande", { tam: 32, subrayado: true }), celda("normal")]]);
  assert.equal(pizarraTamDeCelda(t, t.celdas[1][0]), 32);
  assert.equal(pizarraTamDeCelda(t, t.celdas[1][1]), 16);
  const trazos = pizarraTablaDibujo(t, 400, 160, "#1b1b1f", "#ffffff", letra);
  assert.equal(trazos.find((x) => x.t === "texto" && x.texto === "grande").tam, 32);
  assert.equal(trazos.find((x) => x.t === "texto" && x.texto === "normal").tam, 16);
  // el subrayado, del ancho de «grande» con SU letra
  const grande = trazos.find((x) => x.t === "texto" && x.texto === "grande");
  const raya = trazos.find((x) => x.t === "linea" && x.puntos.length === 2 && x.puntos[0][1] === x.puntos[1][1] && x.puntos[0][1] > grande.y);
  assert.equal(raya.puntos[1][0] - raya.puntos[0][0], letra.medir("grande", 32));
  // la fila pide lo de su letra más grande (el relleno, el de la tabla)
  const altos = pizarraTablaAltosNecesarios(t, 400, letra);
  assert.equal(altos[1], 32 * PIZARRA_TABLA_INTERLINEADO + 16);
});

test("partir por tramos: con un solo formato, las MISMAS líneas que `pizarraPartir`", () => {
  const medir = (t) => t.length * 10;
  for (const [texto, ancho] of [
    ["hola que tal", 70],
    ["supercalifragilistico", 50],
    ["uno\ndos", 500],
    ["  con espacios delante y detrás  ", 90],
    ["aa supercalifragilistico bb", 60],
    ["\n\nvacías\n", 100],
  ]) {
    const lineas = pizarraPartir(texto, ancho, medir);
    const tramos = pizarraPartirTramos(texto, ancho, (a, b) => medir(texto.slice(a, b)));
    assert.deepEqual(tramos.map((l) => texto.slice(l.desde, l.hasta)), lineas, texto);
  }
});

test("formato POR PALABRA: cada trozo con su letra, su color y su tamaño, en el mismo renglón", () => {
  const t = tabla([
    [celda("Nombre")],
    [
      celda("hola gran mundo", {
        rico: [{ text: "hola " }, { text: "gran", bold: true, size: 2, color: "#e03131" }, { text: " mundo", italic: true, underline: true }],
      }),
    ],
  ]);
  const trazos = pizarraTablaDibujo(t, 400, 120, "#1b1b1f", "#ffffff", letraFina);
  const textos = trazos.filter((x) => x.t === "texto");
  const hola = textos.find((x) => x.texto === "hola ");
  const gran = textos.find((x) => x.texto === "gran");
  const mundo = textos.find((x) => x.texto === " mundo");
  assert.ok(hola && gran && mundo, textos.map((x) => x.texto).join(" | "));
  assert.equal(gran.tam, 32);
  assert.equal(gran.negrita, true);
  assert.equal(gran.color, "#e03131");
  assert.equal(hola.color, "#1b1b1f");
  assert.equal(mundo.cursiva, true);
  // uno detrás de otro, cada uno medido con SU letra
  assert.equal(gran.x, hola.x + letraFina.medir("hola ", 16));
  assert.equal(mundo.x, gran.x + letraFina.medir("gran", 32, true));
  // la pequeña, apoyada en el renglón de la grande (su medio, más abajo)
  assert.ok(Math.abs(hola.y + 0.35 * 16 - (gran.y + 0.35 * 32)) < 1e-9);
  // el subrayado, solo debajo de « mundo»
  const rayas = trazos.filter((x) => x.t === "linea" && x.puntos.length === 2 && x.puntos[0][1] === x.puntos[1][1] && x.puntos[0][1] > mundo.y);
  assert.equal(rayas.length, 1);
  assert.equal(rayas[0].puntos[0][0], mundo.x);
  // la fila pide la línea de la letra grande
  const altos = pizarraTablaAltosNecesarios(t, 400, letraFina);
  assert.equal(altos[1], 32 * PIZARRA_TABLA_INTERLINEADO + 16);
  // con un solo formato en toda la línea, el texto queda donde el de siempre
  const llana = tabla([[celda("Nombre")], [celda("hola")]]);
  const conRico = tabla([[celda("Nombre")], [celda("hola", { rico: [{ text: "hola", color: "#1b1b1f" }] })]]);
  const a = pizarraTablaDibujo(llana, 200, 80, "#1b1b1f", "#ffffff", letraFina).find((x) => x.texto === "hola");
  const b = pizarraTablaDibujo(conRico, 200, 80, "#1b1b1f", "#ffffff", letraFina).find((x) => x.texto === "hola");
  assert.deepEqual([a.x, a.y, a.tam], [b.x, b.y, b.tam]);
});

test("formato por palabra: lo que no cabe se corta con «…» y nada se sale de su casilla", () => {
  const largo = "una tarea con un nombre larguísimo que no cabe de ninguna manera en esta casilla";
  const t = tabla([[celda("A")], [celda(largo, { rico: [{ text: "una " }, { text: largo.slice(4), bold: true }] })]]);
  const trazos = pizarraTablaDibujo(t, 160, 80, "#1b1b1f", "#ffffff", letraFina);
  const textos = trazos.filter((x) => x.t === "texto" && x.recorte?.y === 40);
  assert.ok(textos.some((x) => x.texto === "…"), textos.map((x) => x.texto).join(" | "));
  for (const x of textos) {
    const w = letraFina.medir(x.texto, x.tam, x.negrita, x.cursiva);
    assert.ok(x.x >= 8 - 1e-9 && x.x + w <= 160 - 8 + 1e-9, `${x.texto}: ${x.x} + ${w}`);
  }
});

test("las ayudas de los trozos: unir, quitar marcas, ¿todo con la marca?, el tamaño que se ve", () => {
  const base = { texto: "hola mundo" };
  const c = pizarraCeldaConTrozos(base, [{ text: "hola " }, { text: "mundo", bold: true, size: 1.5 }]);
  assert.equal(c.texto, "hola mundo");
  assert.equal(c.rico.length, 2);
  assert.deepEqual(pizarraTrozosDeCelda(c), c.rico);
  // texto llano: un solo trozo; vacía, ninguno; con trozos que ya no casan, el texto llano
  assert.deepEqual(pizarraTrozosDeCelda({ texto: "x" }), [{ text: "x" }]);
  assert.deepEqual(pizarraTrozosDeCelda({ texto: "" }), []);
  assert.deepEqual(pizarraTrozosDeCelda({ ...c, texto: "otra" }), [{ text: "otra" }]);
  // sin marcas, sin `rico`
  assert.equal(pizarraCeldaConTrozos(base, [{ text: "hola mundo" }]).rico, undefined);
  // quitar la negrita de sus palabras (la barra, a la casilla entera)
  const sin = pizarraCeldaSinMarcasDeTrozo(c, ["bold"]);
  assert.deepEqual(sin.rico, [{ text: "hola " }, { text: "mundo", size: 1.5 }]);
  assert.equal(pizarraCeldaSinMarcasDeTrozo(c, ["bold", "size"]).rico, undefined);
  // ¿todo en negrita? la casilla entera, o todos sus trozos con letras
  assert.equal(pizarraCeldaConMarca(c, "bold"), false);
  assert.equal(pizarraCeldaConMarca({ texto: "a b", rico: [{ text: "a", bold: true }, { text: " " }, { text: "b", bold: true }] }, "bold"), true);
  assert.equal(pizarraCeldaConMarca({ texto: "a", negrita: true }, "bold"), true);
  // el tamaño que se ve: el de la casilla, el de todas sus palabras, o varios (null)
  assert.equal(pizarraTamVistoDeCelda({ tam: 16 }, { texto: "a", tam: 20 }), 20);
  assert.equal(pizarraTamVistoDeCelda({ tam: 16 }, c), null);
  assert.equal(pizarraTamVistoDeCelda({ tam: 16 }, { texto: "ab", rico: [{ text: "ab", size: 2 }] }), 32);
});

test("el subrayador sobre una casilla con formato: las letras que se ven", () => {
  const t = tabla([[celda("A")], [celda("hola gran mundo", { rico: [{ text: "hola " }, { text: "gran", size: 2 }, { text: " mundo" }] })]]);
  // una raya por toda la fila del cuerpo: todo el texto
  const todo = pizarraTablaTramoDeRaya(t, 400, 120, [[2, 80], [398, 80]], letraFina);
  assert.deepEqual(todo, [{ f: 1, c: 0, desde: 0, hasta: 15 }]);
  // una raya que acaba en medio de «gran» (la grande): hasta donde llega (con «gr»)
  const finGr = 8 + letraFina.medir("hola ", 16) + letraFina.medir("gr", 32) + 2;
  const media = pizarraTablaTramoDeRaya(t, 400, 120, [[2, 80], [finGr, 80]], letraFina);
  assert.equal(media[0].desde, 0);
  assert.equal(media[0].hasta, 7);
});
