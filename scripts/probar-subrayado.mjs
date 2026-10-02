// Pruebas de la cuenta COMÚN del subrayador (Plan 23): de la raya a las letras que
// cubre y cómo se recoloca el resaltado al cambiar el texto. Sin navegador:
// `npm run probar:subrayado` (vendor/…/element/pizarraTramos.ts, PURO).
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { register } from "node:module";
import { test } from "node:test";
import {
  pizarraAjustarTramos,
  pizarraAplicarTramo,
  pizarraColorDeTramo,
  pizarraLetrasDe,
  pizarraQuitarTramo,
  pizarraSinEspaciosEnLasPuntas,
  pizarraTramoDeRaya,
  pizarraTramosEnTexto,
  pizarraTramosLimpios,
  pizarraTramosValidos,
  pizarraTrozosDe,
} from "../vendor/excalidraw/packages/excalidraw/element/pizarraTramos.ts";

// pizarraTabla.ts importa pizarraTramos.ts SIN extensión: el cargador busca el «.ts»
register("./cargador-ts.mjs", import.meta.url);
const {
  pizarraCeldaConResaltado,
  pizarraCeldaSinResaltado,
  pizarraDesdeLineas,
  pizarraResaltadosDeCelda,
  pizarraTablaConResaltado,
  pizarraTablaDe,
  pizarraTablaDibujo,
  pizarraTablaMedidas,
  pizarraTablaRebasada,
  pizarraTablaTramoDeRaya,
} = await import("../vendor/excalidraw/packages/excalidraw/element/pizarraTabla.ts");
const {
  pizarraGraficoConResaltado,
  pizarraGraficoDe,
  pizarraGraficoDibujo,
  pizarraGraficoTramoDeRaya,
  pizarraResaltadoDeClave,
  pizarraResaltadosConTramo,
  pizarraResaltadosSin,
} = await import("../vendor/excalidraw/packages/excalidraw/element/pizarraGrafico.ts");
const { pizarraLetra } = await import("../vendor/excalidraw/packages/excalidraw/element/pizarraDibujo.ts");

/** Una línea de texto: cada letra mide `w` y la línea empieza en `x`. `inicio` = dónde empieza en el texto plano. */
const linea = (texto, { x = 0, top = 0, alto = 20, w = 10, inicio = 0 } = {}) => ({
  top,
  alto,
  x,
  ancho: texto.length * w,
  celdas: Array.from(texto, (_, i) => ({ desde: inicio + i, hasta: inicio + i + 1, x0: x + i * w, x1: x + (i + 1) * w })),
});
/** Una raya horizontal a media altura de la línea 0, de `a` a `b`. */
const raya = (a, b, y = 10) => [[a, y], [b, y]];
const tramo = (lineas, puntos, zona) => pizarraTramoDeRaya(lineas, puntos, zona);

test("SB-1: una raya que cubre todo el texto lo resalta entero, con los signos de las puntas", () => {
  const t = "del 5 %).";
  assert.deepEqual(tramo([linea(t)], raya(-4, 100)), { desde: 0, hasta: t.length });
  // captura 2 del usuario: «…engagement de más del 5 %)»: antes dejaba fuera «%)»
  const t2 = "engagement de más del 5 %)";
  assert.deepEqual(tramo([linea(t2)], raya(0, t2.length * 10)), { desde: 0, hasta: t2.length });
});

test("SB-2: llega EXACTAMENTE hasta donde llegó la raya, a media palabra y nunca a media letra", () => {
  const l = [linea("Hola mundo")];
  // letras de 10: la raya de 0 a 44 cubre H, o, l, a enteras y 4 de las 10 de « »: menos de la mitad → fuera
  assert.deepEqual(tramo(l, raya(0, 44)), { desde: 0, hasta: 4 });
  // 45 justo = la mitad exacta de « »: entra
  assert.deepEqual(tramo(l, raya(0, 45)), { desde: 0, hasta: 5 });
  // 56: cubre la «m» (50..60) por 6 → entra; una raya de 54 cubre 4 → no
  assert.deepEqual(tramo(l, raya(0, 56)), { desde: 0, hasta: 6 });
  assert.deepEqual(tramo(l, raya(0, 54)), { desde: 0, hasta: 5 });
  // por la izquierda: empieza a media letra
  assert.deepEqual(tramo(l, raya(36, 100)), { desde: 4, hasta: 10 }); // «a» (30..40) cubierta 4 → no; « » (40..50) sí
  assert.deepEqual(tramo(l, raya(34, 100)), { desde: 3, hasta: 10 }); // «a» cubierta 6 → sí
  // una letra justa
  assert.deepEqual(tramo(l, raya(10.5, 19.5)), { desde: 1, hasta: 2 });
  // y de derecha a izquierda es lo mismo
  assert.deepEqual(tramo(l, raya(56, 0)), tramo(l, raya(0, 56)));
});

test("SB-3: las letras no miden lo mismo (kerning, mayúsculas): se cuenta con su sitio de verdad", () => {
  const celdas = [[0, 4], [4, 16], [16, 20], [20, 36]].map(([x0, x1], i) => ({ desde: i, hasta: i + 1, x0, x1 }));
  const l = [{ top: 0, alto: 20, x: 0, ancho: 36, celdas }];
  // la letra 1 mide 12 (de 4 a 16): su mitad es 10
  assert.deepEqual(tramo(l, raya(0, 9.9)), { desde: 0, hasta: 1 });
  assert.deepEqual(tramo(l, raya(0, 10)), { desde: 0, hasta: 2 });
});

test("SB-4: pasarse por el final no anula la raya; pasarse mucho, sí", () => {
  const t = "Hola";
  const l = [linea(t)]; // mide 40; la holgura es una altura de línea (20)
  assert.deepEqual(tramo(l, raya(0, 58)), { desde: 0, hasta: 4 }, "se pasa 18 px: vale");
  assert.equal(tramo(l, raya(0, 400)), null, "se pasa por 360 px: no era para este texto");
  // dentro de la forma que lo contiene, la raya cuenta aunque se pase más
  const zona = { x: -10, y: -10, ancho: 460, alto: 40 };
  assert.deepEqual(tramo(l, raya(0, 400), zona), { desde: 0, hasta: 4 });
  // captura 4: una raya que se sale de la casilla por arriba y por los lados
  assert.deepEqual(tramo(l, [[-30, 10], [0, 10], [60, 10], [90, 10]], { x: -40, y: -4, ancho: 150, alto: 28 }), { desde: 0, hasta: 4 });
});

test("SB-5: una raya fuera de las líneas, o sobre otro sitio, no resalta nada", () => {
  const l = [linea("Hola mundo")];
  assert.equal(tramo(l, raya(0, 100, 60)), null, "muy por debajo");
  assert.equal(tramo(l, raya(0, 100, -40)), null, "muy por encima");
  assert.equal(tramo(l, [[200, 10], [260, 10]]), null, "al lado");
  assert.equal(tramo(l, []), null);
  assert.equal(tramo([], raya(0, 10)), null);
});

test("SB-6: un toque o una raya vertical no resalta (no es una raya)", () => {
  const l = [linea("Hola mundo")];
  assert.equal(tramo(l, [[25, 10], [25, 10]]), null);
  assert.equal(tramo(l, [[25, 2], [25, 18]]), null, "vertical");
  assert.equal(tramo(l, raya(25, 26)), null, "1 px");
});

test("SB-7: varias líneas: el tramo es continuo, de la primera letra tocada a la última", () => {
  // «Hola mundo» (0..10) y «bonito dia» (10..20), una debajo de la otra
  const l = [linea("Hola mundo", { top: 0 }), linea("bonito dia", { top: 20, inicio: 10 })];
  // barrido en diagonal de la mitad de la 1.ª a la mitad de la 2.ª
  const r = tramo(l, [[55, 10], [60, 20], [45, 30]]);
  // (en la 2.ª la raya va de 45 a 60: cubre la mitad o más de «i» y de «t»)
  assert.deepEqual(r, { desde: 5, hasta: 16 });
  // una raya por cada línea, enteras
  assert.deepEqual(tramo(l, [[0, 10], [100, 10], [100, 30], [0, 30]]), { desde: 0, hasta: 20 });
  // solo la segunda
  assert.deepEqual(tramo(l, raya(0, 30, 30)), { desde: 10, hasta: 13 });
  // 3 líneas, tocando la 1.ª y la 3.ª con un trazo que baja: lo del medio entra
  const tres = [linea("aaaaaaaaaa", { top: 0 }), linea("bbbbbbbbbb", { top: 20, inicio: 10 }), linea("cccccccccc", { top: 40, inicio: 20 })];
  assert.deepEqual(tramo(tres, [[20, 10], [80, 10], [80, 30], [20, 50], [80, 50]]), { desde: 2, hasta: 28 });
  // un trazo que baja de una línea a otra y apenas roza la 1.ª no la cuenta entera: solo lo que cubre
  assert.deepEqual(tramo(tres, [[70, 10], [80, 30], [20, 50]]), { desde: 15, hasta: 25 });
});

test("SB-8: líneas con otro alto (palabras de otro tamaño) y texto que no empieza en 0 (centrado)", () => {
  const l = [linea("grande", { top: 0, alto: 40, w: 20, x: 30 }), linea("pequeño", { top: 40, alto: 20, w: 10, x: 65, inicio: 6 })];
  assert.deepEqual(tramo(l, raya(30, 90, 20)), { desde: 0, hasta: 3 }); // «gra» = 30..90
  assert.deepEqual(tramo(l, raya(65, 105, 50)), { desde: 6, hasta: 10 });
  assert.equal(tramo(l, raya(0, 20, 20)), null, "antes de que empiece el texto centrado (a 30)");
});

test("SB-9: las letras se calculan solo en las líneas tocadas", () => {
  let calculadas = 0;
  const perezosa = (t, o) => ({ ...linea(t, o), celdas: () => { calculadas++; return linea(t, o).celdas; } });
  const l = [perezosa("aaaaaaaaaa", { top: 0 }), perezosa("bbbbbbbbbb", { top: 20, inicio: 10 }), perezosa("cccccccccc", { top: 40, inicio: 20 })];
  assert.deepEqual(tramo(l, raya(0, 100, 30)), { desde: 10, hasta: 20 });
  assert.equal(calculadas, 1, "solo la línea del medio");
});

test("SB-10: sin espacios en las puntas, y los signos se quedan", () => {
  assert.deepEqual(pizarraSinEspaciosEnLasPuntas("  hola, mundo. ", 0, 15), { desde: 2, hasta: 14 });
  assert.deepEqual(pizarraSinEspaciosEnLasPuntas("a (ROI).", 1, 8), { desde: 2, hasta: 8 });
  assert.equal(pizarraSinEspaciosEnLasPuntas("   ", 0, 3), null);
  assert.deepEqual(pizarraSinEspaciosEnLasPuntas("a\nb", 0, 3), { desde: 0, hasta: 3 }, "un salto en medio no se toca");
  assert.deepEqual(pizarraSinEspaciosEnLasPuntas("\na b\n", 0, 5), { desde: 1, hasta: 4 });
});

test("SB-11: poner, quitar y limpiar resaltados", () => {
  const a = { desde: 0, hasta: 5, color: "#ffff00" };
  assert.deepEqual(pizarraAplicarTramo([], 2, 6, "#ff0000"), [{ desde: 2, hasta: 6, color: "#ff0000" }]);
  // encima de otro: manda el nuevo y el de antes se queda en lo que no se pisa
  assert.deepEqual(pizarraAplicarTramo([a], 3, 8, "#00ff00"), [
    { desde: 0, hasta: 3, color: "#ffff00" },
    { desde: 3, hasta: 8, color: "#00ff00" },
  ]);
  // el mismo color junto a otro se une
  assert.deepEqual(pizarraAplicarTramo([a], 5, 9, "#ffff00"), [{ desde: 0, hasta: 9, color: "#ffff00" }]);
  assert.deepEqual(pizarraAplicarTramo([a], 2, 3, "#ffff00"), [{ desde: 0, hasta: 5, color: "#ffff00" }]);
  // quitar: un trozo, todo
  assert.deepEqual(pizarraQuitarTramo([a], 1, 3), [{ desde: 0, hasta: 1, color: "#ffff00" }, { desde: 3, hasta: 5, color: "#ffff00" }]);
  assert.deepEqual(pizarraQuitarTramo([a]), []);
  assert.deepEqual(pizarraQuitarTramo([a], 7, 9), [a]);
  // limpiar: vacíos fuera, orden, y gana el último donde se pisan
  assert.deepEqual(pizarraTramosLimpios([{ desde: 4, hasta: 4, color: "#000000" }, { desde: 6, hasta: 8, color: "#111111" }, { desde: 0, hasta: 3, color: "#222222" }]), [
    { desde: 0, hasta: 3, color: "#222222" },
    { desde: 6, hasta: 8, color: "#111111" },
  ]);
});

test("SB-12: al cambiar el texto, el resaltado se recoloca", () => {
  const t = [{ desde: 5, hasta: 10, color: "#ffff00" }]; // «mundo» de «Hola mundo»
  // se escribe al principio: se corre
  assert.deepEqual(pizarraAjustarTramos(t, "Hola mundo", "Oye, Hola mundo"), [{ desde: 10, hasta: 15, color: "#ffff00" }]);
  // se borra al principio
  assert.deepEqual(pizarraAjustarTramos(t, "Hola mundo", "mundo"), [{ desde: 0, hasta: 5, color: "#ffff00" }]);
  // se escribe DENTRO del resaltado: lo abarca
  assert.deepEqual(pizarraAjustarTramos(t, "Hola mundo", "Hola mun--do"), [{ desde: 5, hasta: 12, color: "#ffff00" }]);
  // se escribe justo después: no se resalta lo nuevo
  assert.deepEqual(pizarraAjustarTramos(t, "Hola mundo", "Hola mundo!!"), [{ desde: 5, hasta: 10, color: "#ffff00" }]);
  // se escribe justo antes: tampoco
  assert.deepEqual(pizarraAjustarTramos(t, "Hola mundo", "Hola  mundo"), [{ desde: 6, hasta: 11, color: "#ffff00" }]);
  // se borra TODO lo resaltado: desaparece
  assert.deepEqual(pizarraAjustarTramos(t, "Hola mundo", "Hola "), []);
  // se reemplaza una parte
  assert.deepEqual(pizarraAjustarTramos(t, "Hola mundo", "Hola mapa"), [{ desde: 5, hasta: 9, color: "#ffff00" }]);
  // sin cambios, igual; sin tramos, nada
  assert.deepEqual(pizarraAjustarTramos(t, "igual", "igual"), t);
  assert.deepEqual(pizarraAjustarTramos([], "a", "ab"), []);
});

test("SB-13: lo que llega de un archivo se comprueba", () => {
  assert.deepEqual(pizarraTramosValidos([{ desde: 0, hasta: 3, color: "#aabbcc" }, { desde: 1, hasta: 2, color: "rojo" }, { desde: 1.5, hasta: 2, color: "#aabbcc" }, null, 7], 10), [{ desde: 0, hasta: 3, color: "#aabbcc" }]);
  assert.deepEqual(pizarraTramosValidos([{ desde: 2, hasta: 50, color: "#aabbcc80" }], 10), [{ desde: 2, hasta: 10, color: "#aabbcc80" }], "recortado al texto");
  assert.deepEqual(pizarraTramosValidos("no", 10), []);
  assert.deepEqual(pizarraTramosEnTexto([{ desde: 8, hasta: 12, color: "#aabbcc" }], 5), []);
  assert.equal(pizarraColorDeTramo("#aabbcc"), true);
  assert.equal(pizarraColorDeTramo("#aabbccdd"), true);
  assert.equal(pizarraColorDeTramo("#abc"), false);
  assert.equal(pizarraColorDeTramo(5), false);
});

test("SB-14: una letra con su tilde, un emoji con su tono o una familia cuentan como UNA", () => {
  assert.deepEqual(pizarraLetrasDe("hola"), [[0, 1], [1, 2], [2, 3], [3, 4]]);
  assert.deepEqual(pizarraLetrasDe("e\u0301a"), [[0, 2], [2, 3]], "e + tilde suelta");
  assert.deepEqual(pizarraLetrasDe("á"), [[0, 1]]);
  assert.deepEqual(pizarraLetrasDe("a😀b"), [[0, 1], [1, 3], [3, 4]], "un emoji ocupa 2 unidades");
  assert.deepEqual(pizarraLetrasDe("👍🏽"), [[0, 4]], "con su tono");
  assert.deepEqual(pizarraLetrasDe("👨‍👩‍👧"), [[0, 8]], "una familia entera");
  assert.deepEqual(pizarraLetrasDe(""), []);
  // los tramos que salen de ahí nunca parten una letra: la raya que cubre más de media «😀» la coge entera
  const letras = pizarraLetrasDe("a😀b");
  const celdas = letras.map(([desde, hasta], i) => ({ desde, hasta, x0: i * 10, x1: (i + 1) * 10 }));
  const r = pizarraTramoDeRaya([{ top: 0, alto: 20, x: 0, ancho: 30, celdas }], [[0, 10], [16, 10]]);
  assert.deepEqual(r, { desde: 0, hasta: 3 });
});

test("SB-15: el texto con resaltado se dibuja en trozos de 12 letras, sin partir ninguna", () => {
  assert.deepEqual(pizarraTrozosDe(""), []);
  assert.deepEqual(pizarraTrozosDe("hola"), [[0, 4]]);
  const largo = "x".repeat(30);
  assert.deepEqual(pizarraTrozosDe(largo), [[0, 12], [12, 24], [24, 30]]);
  assert.deepEqual(pizarraTrozosDe("x".repeat(24)), [[0, 12], [12, 24]], "justo: sin un trozo vacío al final");
  // con emojis y tildes sueltas: los trozos cubren TODO el texto, seguidos, y empiezan donde empieza una letra
  const raro = "e\u0301".repeat(7) + "😀".repeat(7) + "ab";
  const trozos = pizarraTrozosDe(raro);
  assert.equal(trozos[0][0], 0);
  assert.equal(trozos[trozos.length - 1][1], raro.length);
  trozos.forEach(([a, b], i) => {
    if (i) assert.equal(a, trozos[i - 1][1], "seguidos");
    assert.ok(b > a);
  });
  const letras = new Set(pizarraLetrasDe(raro).map(([a]) => a));
  for (const [a] of trozos) assert.ok(letras.has(a), `el trozo empieza en ${a}: parte una letra`);
  assert.deepEqual(trozos.map(([a, b]) => pizarraLetrasDe(raro.slice(a, b)).length), [12, 4], "7 + 7 + 2 = 16 letras");
});

// ── La tabla ──────────────────────────────────────────────────────────────────

/** Medir sin navegador: cada letra, `tam × 0,55` (`0,6` en negrita). */
const letraDePrueba = {
  medir: (t, tam, negrita) => Array.from(t).length * tam * (negrita ? 0.6 : 0.55),
  cortar: (texto, ancho, tam, negrita) => {
    const w = (t) => Array.from(t).length * tam * (negrita ? 0.6 : 0.55);
    if (w(texto) <= ancho) return texto;
    const r = Array.from(texto);
    while (r.length && w(r.join("") + "…") > ancho) r.pop();
    return r.length ? r.join("") + "…" : "";
  },
};
const cel = (texto, mas = {}) => ({ texto, ...mas });
const tablaDe = (celdas, extra = {}) => ({
  columnas: celdas[0].map(() => 1),
  filas: celdas.map(() => 1),
  celdas,
  estilo: { cabecera: true, colorCabecera: "#1b1b1f", rayas: false, borde: "#ced4da" },
  tam: 16,
  ...extra,
});
const hash = (valor) => createHash("sha256").update(JSON.stringify(valor)).digest("hex").slice(0, 16);

test("SB-16: una tabla SIN resaltado se dibuja IDÉNTICA a como se dibujaba antes del subrayador de tablas", () => {
  // los «hash» de lo que dibujaba el código de antes (HEAD e596bf2), con estas mismas tablas
  const casos = [
    ["3x3 normal", 360, 120, tablaDe([[cel("Plan"), cel("Precio"), cel("Notas")], [cel("Básico"), cel("10"), cel("Para empezar")], [cel("Pro"), cel("49"), cel("Todo incluido")]]), "6f55f1d7266add8c", 16],
    ["texto largo (varias líneas y «…»)", 240, 90, tablaDe([[cel("Cabecera"), cel("Otra")], [cel("Un texto muy largo que no cabe en una sola línea de la casilla y tiene que partirse en varias"), cel("corto")], [cel("Palabraenormesinespaciosquenocabeenelanchodelacasilla"), cel("x")]]), "dca6d23c233c62a0", 12],
    ["modo datos", 420, 150, tablaDe([[cel("Tarea"), cel("Importe"), cel("Estado")], [cel("Uno"), cel("1250,5"), cel("Hecho")], [cel("Dos"), cel("30"), cel("En curso")], [cel("Tres"), cel("7"), cel("Pendiente")]], { datos: { tipos: ["texto", "numero", "estado"], orden: { columna: 1, ascendente: false }, apagadas: [2] } }), "8b75c5dc1079792d", 27],
    ["formato y bordes", 400, 160, tablaDe([[cel("A", { alinear: "center" }), cel("B", { alinear: "right" }), cel("C")], [cel("negrita", { negrita: true, relleno: "#ffc6c6" }), cel("cursiva", { cursiva: true, color: "#1971c2" }), cel("sub", { subrayado: true, bordes: { arriba: { color: "#ff0000", grosor: 3 } } })], [cel("tach", { tachado: true, alinear: "center" }), cel("dos\nlíneas"), cel("")]], { estilo: { cabecera: false, colorCabecera: "#1b1b1f", rayas: true, borde: "#999999", grosor: 2 }, tam: 20 }), "d3c086a2be55d0d6", 22],
  ];
  for (const [nombre, ancho, alto, tabla, esperado, trazos] of casos) {
    const t = pizarraTablaDibujo(tabla, ancho, alto, "#1b1b1f", "#ffffff", letraDePrueba);
    assert.equal(t.length, trazos, `${nombre}: otro número de trazos`);
    assert.equal(hash(t), esperado, `${nombre}: se dibuja distinto que antes`);
  }
});

test("SB-17: lo resaltado de una casilla se dibuja DETRÁS de sus letras, del color del resaltado y del ancho justo", () => {
  // casilla de 120 de ancho; letra de 10 (0,55 → 5,5 por letra); relleno 5
  const t = tablaDe([[cel("Cabecera")], [cel("hola mundo", { resaltados: [{ desde: 5, hasta: 10, color: "#ffc6c6" }] })]], { tam: 10, columnas: [1], filas: [1, 1] });
  const trazos = pizarraTablaDibujo(t, 120, 40, "#000000", "#ffffff", letraDePrueba);
  const i = trazos.findIndex((x) => x.t === "rect" && x.relleno === "#ffc6c6");
  assert.ok(i >= 0, "no hay rectángulo del resaltado");
  const r = trazos[i];
  assert.equal(trazos[i + 1].t, "texto", "el texto va justo DESPUÉS (encima)");
  assert.equal(trazos[i + 1].texto, "hola mundo");
  // empieza donde acaba «hola » (5 letras × 5,5) y mide «mundo» (5 × 5,5)
  assert.ok(Math.abs(r.x - (5 + 27.5)) < 1e-9, `x = ${r.x}`);
  assert.ok(Math.abs(r.ancho - 27.5) < 1e-9, `ancho = ${r.ancho}`);
  assert.ok(r.alto > 10 && r.alto < 20, "alto de una línea");
  // la tabla sin resaltado no lo lleva
  const sin = pizarraTablaDibujo(tablaDe([[cel("Cabecera")], [cel("hola mundo")]], { tam: 10 }), 120, 40, "#000", "#fff", letraDePrueba);
  assert.equal(sin.some((x) => x.t === "rect" && x.relleno === "#ffc6c6"), false);
});

test("SB-18: si el texto de la casilla cambia, el resaltado se recoloca al dibujar", () => {
  const celda = cel("Oye, hola mundo", { resaltados: [{ desde: 5, hasta: 10, color: "#ffc6c6" }], resaltadoTexto: "hola mundo" });
  // se resaltó «mundo» (5..10) de «hola mundo»; ahora hay «Oye, » delante
  assert.deepEqual(pizarraResaltadosDeCelda(celda), [{ desde: 10, hasta: 15, color: "#ffc6c6" }]);
  assert.deepEqual(pizarraResaltadosDeCelda(cel("sin nada")), []);
  assert.deepEqual(pizarraResaltadosDeCelda(cel("", { resaltados: [{ desde: 0, hasta: 4, color: "#ffc6c6" }], resaltadoTexto: "xxxx" })), [], "se borró todo lo resaltado");
  // se reescribió TODO lo resaltado con otra cosa: lo nuevo sigue resaltado (como al escribir encima de una selección)
  assert.deepEqual(pizarraResaltadosDeCelda(cel("borrado", { resaltados: [{ desde: 0, hasta: 4, color: "#ffc6c6" }], resaltadoTexto: "xxxx" })), [{ desde: 0, hasta: 7, color: "#ffc6c6" }]);
  // se dibuja donde toca
  const t = tablaDe([[cel("Cabecera")], [celda]], { tam: 10 });
  const trazos = pizarraTablaDibujo(t, 160, 40, "#000", "#fff", letraDePrueba);
  const r = trazos.find((x) => x.t === "rect" && x.relleno === "#ffc6c6");
  assert.ok(Math.abs(r.x - (5 + 10 * 5.5)) < 1e-9, `x = ${r.x}`);
});

test("SB-19: resaltar y quitar el resaltado de una casilla: sin espacios en las puntas, encima de lo de antes", () => {
  const c0 = cel("hola mundo cruel");
  const a = pizarraCeldaConResaltado(c0, 4, 11, "#ffc6c6"); // « mundo » con espacios
  assert.deepEqual(a.resaltados, [{ desde: 5, hasta: 10, color: "#ffc6c6" }]);
  const b = pizarraCeldaConResaltado(a, 8, 16, "#c6dcff"); // encima: lo nuevo manda
  assert.deepEqual(b.resaltados, [{ desde: 5, hasta: 8, color: "#ffc6c6" }, { desde: 8, hasta: 16, color: "#c6dcff" }]);
  assert.equal(b.resaltadoTexto, "hola mundo cruel", "queda sobre el texto de ahora");
  assert.deepEqual(pizarraCeldaConResaltado(c0, 4, 5, "#ffc6c6"), c0, "solo un espacio: nada");
  const sin = pizarraCeldaSinResaltado(b);
  assert.equal("resaltados" in sin, false);
  assert.deepEqual(pizarraCeldaSinResaltado(b, 5, 8).resaltados, [{ desde: 8, hasta: 16, color: "#c6dcff" }]);
  assert.equal(pizarraTablaConResaltado(tablaDe([[c0]])), false);
  assert.equal(pizarraTablaConResaltado(tablaDe([[b]])), true);
  // si el texto cambió desde que se resaltó, lo nuevo se pone sobre el de ahora
  const vieja = cel("Oye, hola mundo", { resaltados: [{ desde: 5, hasta: 10, color: "#ffc6c6" }], resaltadoTexto: "hola mundo" });
  const nueva = pizarraCeldaConResaltado(vieja, 0, 3, "#c6dcff");
  assert.deepEqual(nueva.resaltados, [{ desde: 0, hasta: 3, color: "#c6dcff" }, { desde: 10, hasta: 15, color: "#ffc6c6" }]);
});

test("SB-20: lo resaltado de una tabla guardada se comprueba al leerla y sobrevive", () => {
  const elemento = (celdas) => ({ type: "rectangle", customData: { pizarraTabla: { columnas: [1], filas: [1], celdas: [celdas], estilo: {}, tam: 16 } } });
  const ok = pizarraTablaDe(elemento([{ texto: "hola mundo", resaltados: [{ desde: 5, hasta: 10, color: "#ffc6c6" }] }]));
  assert.deepEqual(ok.celdas[0][0].resaltados, [{ desde: 5, hasta: 10, color: "#ffc6c6" }]);
  // el texto sobre el que se resaltó se guarda SIEMPRE (aunque sea el de ahora): quien cambia
  // solo el `texto` deja ese dato como estaba y el dibujo recoloca
  assert.equal(ok.celdas[0][0].resaltadoTexto, "hola mundo");
  // el texto de cuando se resaltó, si es otro, se guarda
  const otro = pizarraTablaDe(elemento([{ texto: "Oye, hola mundo", resaltados: [{ desde: 5, hasta: 10, color: "#ffc6c6" }], resaltadoTexto: "hola mundo" }]));
  assert.equal(otro.celdas[0][0].resaltadoTexto, "hola mundo");
  // lo que no vale, fuera: color malo, tramo roto, más largo que el texto
  const roto = pizarraTablaDe(elemento([{ texto: "hola", resaltados: [{ desde: 0, hasta: 99, color: "#ffc6c6" }, { desde: 1, hasta: 2, color: "rojo" }, { desde: "a", hasta: 2, color: "#ffc6c6" }] }]));
  assert.deepEqual(roto.celdas[0][0].resaltados, [{ desde: 0, hasta: 4, color: "#ffc6c6" }]);
  assert.equal("resaltados" in pizarraTablaDe(elemento([{ texto: "hola", resaltados: "no" }])).celdas[0][0], false);
});

test("SB-21: de la línea a su sitio en el texto de la casilla (los espacios donde se corta no cuentan)", () => {
  assert.deepEqual(pizarraDesdeLineas("hola mundo", ["hola mundo"]), [{ desde: 0, hasta: 10 }]);
  assert.deepEqual(pizarraDesdeLineas("hola mundo cruel", ["hola mundo", "cruel"]), [{ desde: 0, hasta: 10 }, { desde: 11, hasta: 16 }]);
  // una línea vacía no tiene letras: se salta los saltos y la siguiente empieza donde está su letra
  assert.deepEqual(pizarraDesdeLineas("a\n\nb", ["a", "", "b"]), [{ desde: 0, hasta: 1 }, { desde: 3, hasta: 3 }, { desde: 3, hasta: 4 }]);
  assert.deepEqual(pizarraDesdeLineas("palabraenorme", ["palabra", "enorme"]), [{ desde: 0, hasta: 7 }, { desde: 7, hasta: 13 }]);
});

/** Una tabla 3 × 2 (tam 10, cada letra mide 5,5): columnas de 100, filas de 30. */
const tabla32 = (extra = {}, celdasExtra = {}) =>
  tablaDe(
    [
      [cel("Plan"), cel("Precio"), cel("Notas")],
      [cel("Básico", celdasExtra.a), cel("hola mundo", celdasExtra.b), cel("Para empezar a usarlo con calma", celdasExtra.c)],
    ],
    { tam: 10, ...extra },
  );
const medidas32 = () => pizarraTablaMedidas(tabla32(), 300, 60);

test("SB-22: subrayar una casilla: las letras que cubre la raya, con los signos y pasándose un poco", () => {
  const t = tabla32();
  const { xs, ys } = medidas32();
  const y = (ys[1] + ys[2]) / 2; // el medio de la fila 2 (el texto de una línea va centrado)
  // «hola mundo» empieza en xs[1] + relleno (5) y cada letra mide 5,5: «hola » son 27,5
  const x0 = xs[1] + 5;
  // la raya entera, pasándose por los dos lados
  let r = pizarraTablaTramoDeRaya(t, 300, 60, [[xs[1] + 1, y], [xs[2] - 1, y]], letraDePrueba);
  assert.deepEqual(r, [{ f: 1, c: 1, desde: 0, hasta: 10 }]);
  // solo «mundo»: de justo antes de la «m» (x0 + 27,5) hasta el final
  r = pizarraTablaTramoDeRaya(t, 300, 60, [[x0 + 27.5 - 1, y], [x0 + 55 + 2, y]], letraDePrueba);
  assert.deepEqual(r, [{ f: 1, c: 1, desde: 5, hasta: 10 }]);
  // a media letra: cubre 2 letras y un poco menos de la mitad de la 3.ª
  r = pizarraTablaTramoDeRaya(t, 300, 60, [[x0, y], [x0 + 2 * 5.5 + 2.5, y]], letraDePrueba);
  assert.deepEqual(r, [{ f: 1, c: 1, desde: 0, hasta: 2 }]);
  r = pizarraTablaTramoDeRaya(t, 300, 60, [[x0, y], [x0 + 2 * 5.5 + 3, y]], letraDePrueba);
  assert.deepEqual(r, [{ f: 1, c: 1, desde: 0, hasta: 3 }]);
  // se sale de la casilla por arriba y por abajo (un trazo a mano): sigue valiendo
  r = pizarraTablaTramoDeRaya(t, 300, 60, [[xs[1] + 3, y - 8], [xs[1] + 40, y + 6], [xs[2] - 3, y - 6]], letraDePrueba);
  assert.deepEqual(r, [{ f: 1, c: 1, desde: 0, hasta: 10 }]);
});

test("SB-23: la raya por varias casillas de la fila: cada una con lo suyo", () => {
  const t = tabla32();
  const { xs, ys } = medidas32();
  const y = (ys[1] + ys[2]) / 2;
  // de la mitad de «Básico» a la mitad de «hola mundo»
  const x1 = xs[0] + 5 + 3 * 5.5 - 0.5; // desde 0,5 antes del final de la «s»: de ella cubre menos de la mitad, así que empieza en la «i»
  const r = pizarraTablaTramoDeRaya(t, 300, 60, [[x1, y], [xs[1] + 5 + 5 * 5.5 + 1, y]], letraDePrueba);
  assert.equal(r.length, 2);
  assert.deepEqual(r[0], { f: 1, c: 0, desde: 3, hasta: 6 }); // «ico» (hasta el final de la casilla)
  assert.deepEqual(r[1], { f: 1, c: 1, desde: 0, hasta: 5 }); // «hola »
  // en las TRES casillas de una punta a la otra
  const todas = pizarraTablaTramoDeRaya(t, 300, 60, [[-10, y], [310, y]], letraDePrueba);
  assert.deepEqual(todas.map((x) => x.c), [0, 1, 2]);
  assert.deepEqual(todas[0], { f: 1, c: 0, desde: 0, hasta: 6 });
  assert.equal(todas[2].desde, 0);
});

test("SB-24: la raya que no es de una tabla: en vertical, por varias filas, fuera, o sobre una casilla vacía", () => {
  const t = tabla32();
  const { xs, ys } = medidas32();
  assert.equal(pizarraTablaTramoDeRaya(t, 300, 60, [[xs[1] + 20, 2], [xs[1] + 20, 58]], letraDePrueba), null, "vertical por dos filas");
  assert.equal(pizarraTablaTramoDeRaya(t, 300, 60, [[2, 2], [298, 58]], letraDePrueba), null, "en diagonal por dos filas");
  assert.equal(pizarraTablaTramoDeRaya(t, 300, 60, [[2, 100], [298, 100]], letraDePrueba), null, "debajo de la tabla");
  assert.equal(pizarraTablaTramoDeRaya(t, 300, 60, [[500, 40], [900, 40]], letraDePrueba), null, "a la derecha");
  assert.equal(pizarraTablaTramoDeRaya(t, 300, 60, [], letraDePrueba), null);
  const vacia = tablaDe([[cel("a"), cel("")], [cel("b"), cel("")]], { tam: 10 });
  assert.equal(pizarraTablaTramoDeRaya(vacia, 200, 60, [[110, 15], [190, 15]], letraDePrueba), null, "una casilla sin texto");
  assert.equal(pizarraTablaTramoDeRaya(t, 300, 60, [[xs[1] + 20, ys[1] + 15], [xs[1] + 21, ys[1] + 15]], letraDePrueba), null, "un toque");
});

test("SB-25: la casilla de una columna «estado» (una etiqueta) y la cabecera", () => {
  const datos = { tipos: ["texto", "estado"] };
  const t = tablaDe([[cel("Tarea"), cel("Estado")], [cel("Uno"), cel("Hecho")]], { tam: 10, datos });
  const { xs, ys } = pizarraTablaMedidas(t, 200, 60);
  // la etiqueta de un estado no se resalta
  assert.equal(pizarraTablaTramoDeRaya(t, 200, 60, [[xs[1] + 2, (ys[1] + ys[2]) / 2], [xs[2] - 2, (ys[1] + ys[2]) / 2]], letraDePrueba), null);
  // el nombre de la cabecera sí
  const r = pizarraTablaTramoDeRaya(t, 200, 60, [[xs[0] + 1, (ys[0] + ys[1]) / 2], [xs[1] - 1, (ys[0] + ys[1]) / 2]], letraDePrueba);
  assert.equal(r.length, 1);
  assert.equal(r[0].f, 0);
});

test("SB-26: una casilla de varias líneas: la raya de una línea resalta solo esa; la que baja, de una a otra", () => {
  const t = tablaDe([[cel("Cab")], [cel("uno dos tres cuatro cinco seis siete ocho")]], { tam: 10, filas: [1, 3] });
  const { xs, ys } = pizarraTablaMedidas(t, 100, 120);
  const lineas = pizarraDesdeLineas; // (solo para que quede claro que se parte en varias)
  assert.equal(typeof lineas, "function");
  const alto = 10 * 1.3;
  const celda = pizarraTablaTramoDeRaya(t, 100, 120, [[xs[0], ys[1] + 40], [xs[1], ys[1] + 40]], letraDePrueba);
  assert.ok(celda && celda.length === 1);
  // una línea más abajo cubre otras letras, más adelante en el texto
  const abajo = pizarraTablaTramoDeRaya(t, 100, 120, [[xs[0], ys[1] + 40 + alto], [xs[1], ys[1] + 40 + alto]], letraDePrueba);
  assert.ok(abajo && abajo[0].desde > celda[0].desde, "otra línea, otras letras");
});

// ── Gráficos ──────────────────────────────────────────────────────────────────

const letraGrafico = pizarraLetra((t, tam) => Array.from(t).length * tam * 0.5);
const graficoDe = (extra = {}) =>
  pizarraGraficoDe({
    type: "rectangle",
    customData: {
      pizarraGrafico: {
        tipo: "barras",
        datos: [
          { etiqueta: "Enero", valor: 10 },
          { etiqueta: "Febrero (ROI).", valor: 20 },
          { etiqueta: "Marzo", valor: 15 },
        ],
        colores: ["#1971c2"],
        ...extra,
      },
    },
  });
const textosDe = (g) => pizarraGraficoDibujo(g, 360, 240, "#1b1b1f", letraGrafico).filter((t) => t.t === "texto");

test("SB-27: cada texto de un gráfico lleva su clave y su texto entero", () => {
  const g = graficoDe();
  const t = textosDe(g);
  const etiquetas = t.filter((x) => x.clave?.startsWith("etiqueta:"));
  assert.deepEqual(etiquetas.map((x) => x.clave), ["etiqueta:0", "etiqueta:1", "etiqueta:2"]);
  assert.deepEqual(etiquetas.map((x) => x.completo), ["Enero", "Febrero (ROI).", "Marzo"]);
  assert.ok(t.filter((x) => x.clave?.startsWith("valor:")).length === 3);
  assert.ok(t.filter((x) => x.clave?.startsWith("eje:")).length >= 3);
  // todos los textos tienen clave (se puede subrayar CUALQUIERA)
  assert.ok(t.every((x) => x.clave));
});

test("SB-28: un gráfico sin resaltado se dibuja idéntico (mismo arreglo, ningún rectángulo de más)", () => {
  const g = graficoDe();
  assert.equal(pizarraGraficoConResaltado(g), false);
  const sin = pizarraGraficoDibujo(g, 360, 240, "#1b1b1f", letraGrafico);
  const conOtraClave = pizarraGraficoDibujo(graficoDe({ resaltados: { "etiqueta:9": { texto: "x", tramos: [{ desde: 0, hasta: 1, color: "#ffeb3b" }] } } }), 360, 240, "#1b1b1f", letraGrafico);
  // una clave que no existe en el dibujo no pinta nada
  assert.deepEqual(conOtraClave, sin);
});

test("SB-29: lo resaltado de un gráfico se comprueba al leerlo: claves raras y tramos malos, fuera", () => {
  const g = graficoDe({
    resaltados: {
      "etiqueta:0": { texto: "Enero", tramos: [{ desde: 0, hasta: 3, color: "#ffeb3b" }, { desde: 1, hasta: 2, color: "rojo" }] },
      "__proto__": { texto: "x", tramos: [{ desde: 0, hasta: 1, color: "#ffeb3b" }] },
      "etiqueta:1": { texto: 5, tramos: [] },
      "no valida": { texto: "x", tramos: [{ desde: 0, hasta: 1, color: "#ffeb3b" }] },
      "etiqueta:2": { texto: "Marzo", tramos: [{ desde: 0, hasta: 99, color: "#ffeb3b" }] },
    },
  });
  assert.deepEqual(Object.keys(g.resaltados).sort(), ["etiqueta:0", "etiqueta:2"]);
  assert.deepEqual(g.resaltados["etiqueta:0"].tramos, [{ desde: 0, hasta: 3, color: "#ffeb3b" }]);
  assert.deepEqual(g.resaltados["etiqueta:2"].tramos, [{ desde: 0, hasta: 5, color: "#ffeb3b" }]);
});

test("SB-30: el resaltado de un texto de gráfico se pinta detrás de SUS letras, hasta el signo del final", () => {
  const res = pizarraResaltadosConTramo(undefined, "etiqueta:1", "Febrero (ROI).", 0, 14, "#ffeb3b");
  const g = graficoDe({ resaltados: res });
  const trazos = pizarraGraficoDibujo(g, 360, 240, "#1b1b1f", letraGrafico);
  const i = trazos.findIndex((t) => t.t === "texto" && t.clave === "etiqueta:1");
  const rect = trazos[i - 1];
  assert.equal(rect.t, "rect");
  assert.equal(rect.relleno, "#ffeb3b");
  const texto = trazos[i];
  // el texto está centrado: el rectángulo cubre su ancho entero (14 letras de 0,5 × tam)
  const ancho = 14 * texto.tam * 0.5;
  assert.ok(Math.abs(rect.ancho - ancho) < 1e-6, `${rect.ancho} frente a ${ancho}`);
  assert.ok(Math.abs(rect.x - (texto.x - ancho / 2)) < 1e-6);
  assert.ok(Math.abs(rect.y + rect.alto / 2 - texto.y) < 1e-6);
});

test("SB-31: un resaltado a media palabra pinta hasta esa letra; si el texto se corta con «…», solo lo que se ve", () => {
  const res = pizarraResaltadosConTramo(undefined, "etiqueta:1", "Febrero (ROI).", 0, 5, "#ffeb3b");
  const g = graficoDe({ resaltados: res });
  const trazos = pizarraGraficoDibujo(g, 360, 240, "#1b1b1f", letraGrafico);
  const i = trazos.findIndex((t) => t.t === "texto" && t.clave === "etiqueta:1");
  assert.ok(Math.abs(trazos[i - 1].ancho - 5 * trazos[i].tam * 0.5) < 1e-6);
  // un gráfico estrecho: la etiqueta se corta con «…» y el resaltado no pasa de lo que se ve
  const estrecho = pizarraGraficoDibujo(g, 120, 240, "#1b1b1f", letraGrafico);
  const j = estrecho.findIndex((t) => t.t === "texto" && t.clave === "etiqueta:1");
  assert.ok(estrecho[j].texto.endsWith("…"), estrecho[j].texto);
  const rect = estrecho[j - 1];
  assert.equal(rect.t, "rect");
  assert.ok(rect.ancho <= (estrecho[j].texto.length - 1) * estrecho[j].tam * 0.5 + 1e-6);
});

test("SB-32: al cambiar el texto, el resaltado se recoloca; al borrarlo todo, desaparece", () => {
  const res = pizarraResaltadosConTramo(undefined, "etiqueta:0", "Enero", 0, 5, "#ffeb3b");
  const g = pizarraGraficoDe({ type: "rectangle", customData: { pizarraGrafico: { tipo: "barras", datos: [{ etiqueta: "Enero", valor: 1 }], colores: ["#1971c2"], resaltados: res } } });
  assert.deepEqual(pizarraResaltadoDeClave(g, "etiqueta:0", "Enero"), [{ desde: 0, hasta: 5, color: "#ffeb3b" }]);
  // «Enero» → «Enero 2025»: lo escrito al final de un resaltado no se resalta
  assert.deepEqual(pizarraResaltadoDeClave(g, "etiqueta:0", "Enero 2025"), [{ desde: 0, hasta: 5, color: "#ffeb3b" }]);
  // «Enero» → «Ene»: se queda en lo que queda
  assert.deepEqual(pizarraResaltadoDeClave(g, "etiqueta:0", "Ene"), [{ desde: 0, hasta: 3, color: "#ffeb3b" }]);
  assert.deepEqual(pizarraResaltadoDeClave(g, "etiqueta:0", ""), []);
});

test("SB-33: quitar el resaltado de un texto (o de un trozo) y dejar el resto", () => {
  let res = pizarraResaltadosConTramo(undefined, "etiqueta:0", "Enero", 0, 5, "#ffeb3b");
  res = pizarraResaltadosConTramo(res, "etiqueta:2", "Marzo", 0, 5, "#a5d8ff");
  const sin = pizarraResaltadosSin(res, "etiqueta:0", "Enero");
  assert.deepEqual(Object.keys(sin), ["etiqueta:2"]);
  const medio = pizarraResaltadosSin(res, "etiqueta:0", "Enero", 1, 3);
  assert.deepEqual(medio["etiqueta:0"].tramos, [{ desde: 0, hasta: 1, color: "#ffeb3b" }, { desde: 3, hasta: 5, color: "#ffeb3b" }]);
  assert.deepEqual(pizarraResaltadosSin(res), {});
});

test("SB-34: sin espacios en las puntas al resaltar una etiqueta", () => {
  const res = pizarraResaltadosConTramo(undefined, "etiqueta:1", "  Abril 5 % ", 0, 12, "#ffeb3b");
  assert.deepEqual(res["etiqueta:1"].tramos, [{ desde: 2, hasta: 11, color: "#ffeb3b" }]);
});

test("SB-35: subrayar etiquetas de abajo: la raya cubre unas letras de cada texto del renglón", () => {
  const g = graficoDe();
  const t = textosDe(g).filter((x) => x.clave.startsWith("etiqueta:"));
  const tam = t[0].tam;
  const y = t[0].y;
  // una raya de punta a punta de la fila de etiquetas, por el medio de su altura
  const r = pizarraGraficoTramoDeRaya(g, 360, 240, "#1b1b1f", letraGrafico, [[0, y], [360, y]]);
  assert.ok(r, "debería resaltar");
  assert.deepEqual(r.map((x) => x.clave), ["etiqueta:0", "etiqueta:1", "etiqueta:2"]);
  assert.deepEqual(r.map((x) => [x.desde, x.hasta]), [[0, 5], [0, 14], [0, 5]]);
  assert.equal(r[1].texto, "Febrero (ROI).");
  // media etiqueta: de su principio a 2,5 letras, sin pasar de la mitad de la letra
  const centro = t[0].x;
  const ancho = 5 * tam * 0.5;
  const ini = centro - ancho / 2;
  const media = pizarraGraficoTramoDeRaya(g, 360, 240, "#1b1b1f", letraGrafico, [[ini - 3, y], [ini + 2.5 * tam * 0.5 + 0.01, y]]);
  assert.deepEqual(media.map((x) => [x.clave, x.desde, x.hasta]), [["etiqueta:0", 0, 3]]);
});

test("SB-36: la raya de un gráfico que no es un subrayado no hace nada (en vertical, por fuera, sobre una barra)", () => {
  const g = graficoDe();
  const t = textosDe(g).filter((x) => x.clave.startsWith("etiqueta:"));
  const y = t[0].y;
  assert.equal(pizarraGraficoTramoDeRaya(g, 360, 240, "#1b1b1f", letraGrafico, [[t[0].x, 0], [t[0].x, 240]]), null);
  assert.equal(pizarraGraficoTramoDeRaya(g, 360, 240, "#1b1b1f", letraGrafico, [[0, y + 80], [360, y + 80]]), null);
  assert.equal(pizarraGraficoTramoDeRaya(g, 360, 240, "#1b1b1f", letraGrafico, []), null);
});

test("SB-37: en todos los tipos de gráfico se puede subrayar (leyenda, barra de progreso, circular, horizontales)", () => {
  const base = { datos: [{ etiqueta: "Alfa", valor: 40 }, { etiqueta: "Beta (x).", valor: 60 }], colores: ["#1971c2", "#2f9e44"] };
  for (const tipo of ["barras", "barrasH", "lineas", "circular", "anillo", "progreso"]) {
    const g = pizarraGraficoDe({ type: "rectangle", customData: { pizarraGrafico: { tipo, ...base, series: tipo === "barras" ? [{ nombre: "Ventas (€)" }, { nombre: "Gastos" }] : undefined } } });
    assert.ok(g, tipo);
    const alto = tipo === "progreso" ? 120 : 240;
    const textos = pizarraGraficoDibujo(g, 360, alto, "#1b1b1f", letraGrafico).filter((t) => t.t === "texto");
    assert.ok(textos.length >= 2 && textos.every((t) => t.clave), tipo);
    for (const objetivo of textos) {
      const ancho = Array.from(objetivo.texto).length * objetivo.tam * 0.5;
      const x0 = objetivo.alinear === "left" ? objetivo.x : objetivo.alinear === "right" ? objetivo.x - ancho : objetivo.x - ancho / 2;
      const r = pizarraGraficoTramoDeRaya(g, 360, alto, "#1b1b1f", letraGrafico, [[x0 - 2, objetivo.y], [x0 + ancho + 2, objetivo.y]]);
      const suyo = r?.find((x) => x.clave === objetivo.clave);
      assert.ok(suyo, `${tipo} · ${objetivo.clave} · «${objetivo.texto}»`);
      // desde la primera letra hasta la última que se ve (sin el «…» de un texto cortado)
      assert.equal(suyo.desde, 0);
      assert.equal(suyo.hasta, objetivo.texto.replace("…", "").length, `${tipo} · ${objetivo.clave}`);
    }
  }
});

test("SB-38: cada cambio que se guarda deja lo resaltado sobre el texto de ahora (ediciones sucesivas, una a una)", () => {
  const base = tablaDe([[pizarraCeldaConResaltado(cel("Hola mundo"), 5, 10, "#ffc6c6")]]);
  // el editor cambia solo el texto: «Hola mundo» → «Hola gran mundo»
  const editada = { ...base, celdas: [[{ ...base.celdas[0][0], texto: "Hola gran mundo" }]] };
  assert.deepEqual(pizarraResaltadosDeCelda(editada.celdas[0][0]), [{ desde: 10, hasta: 15, color: "#ffc6c6" }]);
  // al guardar, se pone al día
  const guardada = pizarraTablaRebasada(editada);
  assert.equal(guardada.celdas[0][0].resaltadoTexto, "Hola gran mundo");
  assert.deepEqual(guardada.celdas[0][0].resaltados, [{ desde: 10, hasta: 15, color: "#ffc6c6" }]);
  // y la siguiente edición (por el principio) parte de ahí
  const otra = pizarraTablaRebasada({ ...guardada, celdas: [[{ ...guardada.celdas[0][0], texto: "Adiós, Hola gran mundo" }]] });
  assert.deepEqual(otra.celdas[0][0].resaltados, [{ desde: 17, hasta: 22, color: "#ffc6c6" }]);
  // una tabla sin resaltado sale tal cual (el mismo objeto)
  const sin = tablaDe([[cel("a")]]);
  assert.equal(pizarraTablaRebasada(sin), sin);
});
