// Pruebas del motor de las plantillas (Plan 19, lib/plantillas/): con una
// medida FALSA (0,55 × tamaño por letra, partir por palabras, 1,25 de
// interlineado), así que se prueban las REGLAS (nada se pisa, todo cabe, las
// flechas no cruzan piezas, las refs son únicas y existen, las piezas valen),
// no los píxeles: esos se miden en la pestaña.
// `npm run probar:plantillas`
import { register } from "node:module";
import { test } from "node:test";
import assert from "node:assert/strict";

register("./cargador-ts.mjs", import.meta.url);

const { CONTENIDOS, Pieza, PiezaBloque, camposDeMas, comprobarPieza, PLANTILLAS_MCP, z } = await import("../lib/mcp/esquemas.ts");
const { montarPlantilla, aPiezas, expandirBloque } = await import("../lib/plantillas/montar.ts");
const { repasar } = await import("../lib/plantillas/repaso.ts");
const { EJEMPLOS } = await import("../lib/plantillas/ejemplos.ts");
const { ESTILO_NICO } = await import("../lib/plantillas/estilos.ts");

/** La medida falsa: cada letra 0,55 del tamaño (0,6 en negrita), partir por palabras. */
function medir({ texto, tamano, negrita, ancho }) {
  const parrafos =
    typeof texto === "string"
      ? texto.split("\n").map((l) => [{ texto: l, tamano, negrita }])
      : texto.parrafos.map((p) => p.trozos.map((t) => ({ texto: t.texto, tamano: t.tamano ?? tamano, negrita: t.negrita ?? negrita })));
  let alto = 0;
  let maxAncho = 0;
  let palabra = 0;
  for (const trozos of parrafos) {
    const palabras = trozos.flatMap((t) =>
      t.texto
        .split(/(\s+)/)
        .filter((w) => w.length)
        .map((w) => ({ w, t: t.tamano, a: w.length * t.tamano * (t.negrita ? 0.6 : 0.55), espacio: /^\s+$/.test(w) })),
    );
    let linea = 0;
    let altoLinea = Math.max(...trozos.map((t) => t.tamano)) * 1.25;
    let lineas = 1;
    for (const p of palabras) {
      if (!p.espacio) palabra = Math.max(palabra, p.a);
      if (ancho && !p.espacio && linea + p.a > ancho && linea > 0) {
        maxAncho = Math.max(maxAncho, linea);
        lineas++;
        linea = p.a;
      } else linea += p.a;
    }
    maxAncho = Math.max(maxAncho, linea);
    alto += lineas * altoLinea;
  }
  return { ancho: ancho ? Math.min(ancho, maxAncho) : maxAncho, alto, palabra };
}

/** Comprueba un lienzo: sin avisos del repaso, piezas válidas, refs únicas y las de las flechas, existentes. */
function comprobar(lienzo, nombre) {
  assert.deepEqual(lienzo.avisos, [], `${nombre}: el repaso avisa`);
  const piezas = aPiezas(lienzo);
  assert.ok(piezas.length >= 5, `${nombre}: pocas piezas (${piezas.length})`);
  const refs = new Set();
  for (const p of piezas) {
    const r = comprobarPieza(p);
    assert.ok(r.ok, `${nombre}: una pieza no vale (${r.ok ? "" : r.motivo}) ${JSON.stringify(p).slice(0, 200)}`);
    if (p.ref) {
      assert.ok(!refs.has(p.ref), `${nombre}: la ref «${p.ref}» está repetida`);
      refs.add(p.ref);
    }
  }
  for (const p of piezas) {
    if (p.tipo !== "flecha") continue;
    for (const x of [p.desde, p.hasta]) if (typeof x === "string") assert.ok(refs.has(x), `${nombre}: la flecha va a «${x}», que no existe`);
  }
  // todo en px enteros (x, y)
  for (const n of lienzo.nodos) {
    if (n.pieza.tipo === "flecha") continue;
    assert.ok(Number.isInteger(n.pieza.x) && Number.isInteger(n.pieza.y), `${nombre}: posición no entera ${n.pieza.ref}`);
  }
  return piezas.length;
}

const clonar = (o) => JSON.parse(JSON.stringify(o));
const largo = (n) => "palabra ".repeat(n).trim();

test("plantillas: los 5 ejemplos valen con su esquema", () => {
  for (const id of PLANTILLAS_MCP) {
    const r = CONTENIDOS[id].safeParse(EJEMPLOS[id]);
    assert.ok(r.success, `${id}: ${r.success ? "" : JSON.stringify(r.error.issues[0])}`);
  }
});

for (const id of PLANTILLAS_MCP) {
  for (const estilo of ["nico", "pizarra"]) {
    test(`plantillas: ${id} (${estilo}), el ejemplo`, () => {
      const contenido = CONTENIDOS[id].parse(EJEMPLOS[id]);
      const l = montarPlantilla(id, contenido, estilo, medir, 0, 0);
      comprobar(l, `${id}/${estilo}`);
      // el tablero, del ancho del estilo (más o menos lo que ocupa)
      assert.ok(l.caja.ancho <= ESTILO_NICO.ancho + 2, `${id}: más ancho que el tablero (${l.caja.ancho})`);
    });
  }
}

test("plantillas: movida a otro sitio, lo mismo movido", () => {
  const contenido = CONTENIDOS.fases.parse(EJEMPLOS.fases);
  const a = montarPlantilla("fases", contenido, "nico", medir, 0, 0);
  const b = montarPlantilla("fases", contenido, "nico", medir, 4000, 800);
  assert.equal(b.caja.x - a.caja.x, 4000);
  assert.equal(b.caja.y - a.caja.y, 800);
});

test("plantillas: con lo mínimo y con lo máximo", () => {
  const base = { titulo: "Título" };
  const punto = (i) => `Punto ${i}`;
  const casos = {
    fases: [2, 3, 8].map((n) => ({ ...base, fases: Array.from({ length: n }, (_, i) => ({ nombre: `Fase ${i + 1}`, puntos: [punto(1), punto(2)] })) })),
    serpiente: [3, 7].map((n) => ({ ...base, pasos: Array.from({ length: n }, (_, i) => ({ nombre: `Paso ${i + 1}`, puntos: [punto(1)] })) })),
    cerebro: [3, 6].map((n) => ({ ...base, centro: { nombre: "Centro" }, ramas: Array.from({ length: n }, (_, i) => ({ nombre: `Rama ${i + 1}`, puntos: [punto(1)] })) })),
    duelo: [3, 8].map((n) => ({
      antes: { palabra: "Antes" },
      despues: { palabra: "Después" },
      filas: Array.from({ length: n }, (_, i) => ({ eje: `Eje ${i}`, antes: { titulo: "A" }, despues: { titulo: "B" } })),
    })),
    cadena: [
      [2, 3],
      [5, 7],
    ].map(([k, t]) => ({
      ...base,
      tiempos: Array.from({ length: t }, (_, j) => `T${j + 1}`),
      carriles: Array.from({ length: k }, (_, i) => ({ nombre: `Carril ${i + 1}`, celdas: Array.from({ length: t }, (_, j) => (j % 2 ? [] : [`Cosa ${j}`])) })),
    })),
  };
  for (const [id, lista] of Object.entries(casos)) {
    for (const bruto of lista) {
      const contenido = CONTENIDOS[id].parse(bruto);
      for (const estilo of ["nico", "pizarra"]) comprobar(montarPlantilla(id, contenido, estilo, medir), `${id}/${estilo}/mínimo-máximo`);
    }
  }
});

test("plantillas: textos larguísimos (las cajas crecen, nada se pisa)", () => {
  const f = clonar(EJEMPLOS.fases);
  f.fases[0].puntos = [largo(45), { titulo: largo(10), texto: largo(45) }];
  f.fases[1].nombre = "Supercalifragilisticoespialidoso";
  f.titulo = largo(18);
  comprobar(montarPlantilla("fases", CONTENIDOS.fases.parse(f), "nico", medir), "fases largas");
  const d = clonar(EJEMPLOS.duelo);
  d.filas[1].despues.detalle = largo(24);
  comprobar(montarPlantilla("duelo", CONTENIDOS.duelo.parse(d), "nico", medir), "duelo largo");
  const s = clonar(EJEMPLOS.serpiente);
  s.pasos[2].puntos = [largo(50), largo(50)];
  comprobar(montarPlantilla("serpiente", CONTENIDOS.serpiente.parse(s), "nico", medir), "serpiente larga");
});

test("plantillas: con todas las secciones del cierre", () => {
  const cierre = {
    conclusion: "La frase de remate",
    pruebas: { etiqueta: "cadena de prueba", capturas: [{ pie: "El antes" }, { pie: "El durante" }, { pie: "El después" }] },
    cta: { titulo: "Llévate el sistema", etiqueta: "lead magnet", entregables: ["La plantilla", "El guion", "La checklist"], palabra: "sistema", captura: { pie: "La guía" } },
    testimonio: { cita: "Me cambió la semana entera.", nombre: "Ana G.", rol: "Coach" },
  };
  for (const id of PLANTILLAS_MCP) {
    const contenido = CONTENIDOS[id].parse({ ...EJEMPLOS[id], ...cierre });
    const n = comprobar(montarPlantilla(id, contenido, "nico", medir), `${id}/cierre`);
    assert.ok(n > 30);
  }
});

test("plantillas: el repaso ve lo que se pisa y la letra pequeña", () => {
  const nodo = (ref, x, y, letras = [16]) => ({ pieza: { tipo: "forma", ref, forma: "rectangulo", x, y }, caja: { x, y, ancho: 100, alto: 50 }, letras });
  const avisos = repasar({ nodos: [nodo("a", 0, 0), nodo("b", 50, 20), nodo("c", 400, 0, [9])], caja: { x: 0, y: 0, ancho: 500, alto: 70 } }, ESTILO_NICO);
  assert.ok(avisos.some((a) => a.includes("«a» y «b» se pisan")));
  assert.ok(avisos.some((a) => a.includes("«c»: letra de 9")));
});

test("bloques: cada uno, en piezas que valen, y su ref en la principal", () => {
  const bloques = [
    { bloque: "cifra", valor: "31 h", etiqueta: "horas", heroe: true },
    { bloque: "seccion", texto: "Lo que entra" },
    { bloque: "caja", punto: { titulo: "Tu oferta", texto: "y a quién va" } },
    { bloque: "destacada", punto: "Lo que duele" },
    { bloque: "remate", texto: "La frase de remate" },
    { bloque: "lista", etiqueta: "Lista", puntos: ["Uno", "Dos", "Tres"] },
    { bloque: "pasos", etiqueta: "Pasos", pasos: ["Uno", "Dos"] },
    { bloque: "nodo", texto: "Centro", sub: "de todo" },
    { bloque: "captura", pie: "La captura" },
    { bloque: "grafico", titulo: "Ventas", grafico: "barras", datos: [{ etiqueta: "A", valor: 1 }, { etiqueta: "B", valor: 2 }] },
    { bloque: "calendario", dias: 30, marcados: [1, 2, 3], destacados: [10] },
    { bloque: "embudo", niveles: ["Visitas", "Registros", "Ventas"] },
    { bloque: "testimonio", cita: "Genial", nombre: "Ana" },
    { bloque: "cta", titulo: "Llévatelo", entregables: ["Uno", "Dos"], palabra: "YA" },
  ];
  for (const estilo of ["nico", "pizarra"]) {
    for (const b of bloques) {
      const bruto = { tipo: "bloque", ref: `b-${b.bloque}`, x: 100, y: 200, estilo, ...b };
      const r = PiezaBloque.safeParse(bruto);
      assert.ok(r.success, `${b.bloque}: ${r.success ? "" : JSON.stringify(r.error.issues[0])}`);
      assert.ok(Pieza.safeParse(bruto).success, `${b.bloque}: no vale como pieza`);
      const h = expandirBloque(r.data, medir);
      const piezas = aPiezas(h);
      assert.ok(piezas.length >= 1);
      const conRef = piezas.filter((p) => p.ref === `b-${b.bloque}`);
      assert.equal(conRef.length, 1, `${b.bloque}: su ref, en una sola pieza`);
      for (const p of piezas) assert.ok(comprobarPieza(p).ok, `${b.bloque}: ${JSON.stringify(p).slice(0, 160)}`);
      assert.deepEqual(repasar(h, ESTILO_NICO), [], `${b.bloque}: el repaso avisa`);
    }
  }
});

test("bloques: un campo que no existe dentro de un bloque se avisa (uniones dentro de uniones)", () => {
  const mal = { tipo: "bloque", bloque: "cifra", x: 0, y: 0, valor: "3", colorr: "#fff" };
  const fuera = camposDeMas(z.array(Pieza), [mal]);
  assert.ok(fuera.some((f) => f.campo === "colorr"), JSON.stringify(fuera));
  // y en una forma, como siempre
  const fuera2 = camposDeMas(z.array(Pieza), [{ tipo: "forma", forma: "rectangulo", x: 0, y: 0, alineacion: "centro" }]);
  assert.ok(fuera2.some((f) => f.campo === "alineacion"));
});


// ── Lo que encontró el revisor (2026-09-30) ──────────────────────────────────

test("revisor: la ref de un bloque va a su caja (la tarjeta), no a su primer texto", () => {
  for (const b of [
    { bloque: "testimonio", cita: "Hola", nombre: "Ana" },
    { bloque: "cta", titulo: "Llévatelo", entregables: ["Uno"] },
    { bloque: "grafico", titulo: "Ventas", grafico: "barras", datos: [{ etiqueta: "A", valor: 1 }] },
  ]) {
    const h = expandirBloque(PiezaBloque.parse({ tipo: "bloque", ref: "B", x: 0, y: 0, ...b }), medir);
    const principal = h.nodos.find((n) => n.pieza.ref === "B");
    assert.ok(principal?.fondo, `${b.bloque}: su ref no está en su caja`);
    assert.deepEqual(principal.caja, h.caja, `${b.bloque}: su caja no abarca el bloque`);
  }
});

test("revisor: un salto de la cadena no pasa por encima de las otras cajas de su celda", () => {
  const cont = CONTENIDOS.cadena.parse({
    titulo: "T",
    tiempos: ["A", "B", "C"],
    carriles: [
      { nombre: "Uno", celdas: [[], ["Uno", "Dos", "Tres"], []] },
      { nombre: "Dos", celdas: [[], ["Cuatro", "Cinco"], []] },
    ],
    saltos: [{ columna: 2, desde: 1, hasta: 2 }, { columna: 2, desde: 2, hasta: 1 }],
  });
  const l = montarPlantilla("cadena", cont, "nico", medir);
  assert.deepEqual(l.avisos, []);
  // y lo que no existe, avisado (no se pierde callado)
  const mal = CONTENIDOS.cadena.parse({ ...cont, saltos: [{ columna: 7, desde: 1, hasta: 2 }, { columna: 1, desde: 1, hasta: 2 }] });
  const avisos = montarPlantilla("cadena", mal, "nico", medir).avisos;
  assert.equal(avisos.filter((a) => a.startsWith("salto")).length, 2, JSON.stringify(avisos));
});

test("revisor: el título largo de la tarjeta de cierre no pisa su captura", () => {
  const cont = CONTENIDOS.cerebro.parse({
    ...EJEMPLOS.cerebro,
    pruebas: { capturas: [{ pie: "a" }, { pie: "b" }] },
    cta: { titulo: "Un título de cierre largo que ocupa bastante sitio de verdad", etiqueta: "LEAD MAGNET", entregables: ["a"], captura: { pie: "x" } },
  });
  assert.deepEqual(montarPlantilla("cerebro", cont, "nico", medir).avisos, []);
});

test("revisor: en el embudo cada palabra cabe en su nivel (y ninguno baja de 52)", () => {
  const h = expandirBloque(PiezaBloque.parse({ tipo: "bloque", bloque: "embudo", x: 0, y: 0, ancho: 330, niveles: ["Visitas", "Registros", "Compradores", "Electroencefalografistas"] }), medir);
  for (const n of h.nodos) {
    const w = n.caja.ancho;
    const m = Math.min(w * 0.22, n.caja.alto * 0.6);
    const dentro = w - m * 1.4 - 10;
    const med = medir({ texto: n.pieza.texto, letra: "Inter", tamano: n.pieza.tamano, negrita: true });
    assert.ok(med.palabra <= dentro, `«${n.pieza.texto}»: ${med.palabra} en ${dentro}`);
    assert.ok(n.caja.alto >= 52);
  }
});

test("revisor: la plantilla no se sale de su ancho (cifras largas, palabras enormes)", () => {
  const f = clonar(EJEMPLOS.fases);
  f.metricas = Array.from({ length: 5 }, (_, i) => ({ etiqueta: "una etiqueta bastante larga de verdad para ver " + i, valor: "12.345" }));
  const lf = montarPlantilla("fases", CONTENIDOS.fases.parse(f), "nico", medir);
  assert.ok(lf.caja.ancho <= 3462, `fases: ${lf.caja.ancho}`);
  assert.deepEqual(lf.avisos, []);
  const d = clonar(EJEMPLOS.duelo);
  d.antes.palabra = "Desorganizadamente";
  d.despues.palabra = "Sistematizadamente";
  const ld = montarPlantilla("duelo", CONTENIDOS.duelo.parse(d), "nico", medir);
  assert.ok(ld.caja.x >= 0 && ld.caja.ancho <= 3462, `duelo: ${ld.caja.x} ${ld.caja.ancho}`);
});

test("revisor: lo que no cabe en la plantilla se avisa (uniones de más)", () => {
  const s = clonar(EJEMPLOS.serpiente);
  s.uniones = ["a", "b", "c", "d", "e", "f"];
  const avisos = montarPlantilla("serpiente", CONTENIDOS.serpiente.parse(s), "nico", medir).avisos;
  assert.ok(avisos.some((a) => a.startsWith("uniones")), JSON.stringify(avisos));
});
