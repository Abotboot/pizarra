// Pruebas del MCP de la Pizarra (Plan 14): el relevo de órdenes, las cuentas
// de las flechas y lo que vale como pieza. Sin navegador ni servidor:
//   node --experimental-strip-types --no-warnings --test scripts/probar-mcp.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { _reiniciar, conectar, desconectar, mandar, pestanasDe, responder } from "../lib/mcp/relevo.ts";
import { anchoParaPalabra, cajaDeGrupo, ladoHacia, piezasEnMedio, pisadas, puntoDeBorde, puntoDeCurva, rodeo, segmentoCruzaCaja, sinFondos } from "../lib/mcp/geometria.ts";
import { campoParecido, camposDeMas, Cambio, comprobarPieza, conFormatoDeTodo, Orden, Pieza, textoPlano, z } from "../lib/mcp/esquemas.ts";
import { cajaDeImagen, celdaDeMcp, colorLargo, graficoDeMcp, proporcionDeTamano, tablaDeMcp } from "../lib/mcp/piezas.ts";
import { firmaValida, tipoDeImagen } from "../lib/imagenes.ts";
import { crearTurno, esMensajeTurno } from "../components/mcp/eleccion.ts";

const cerca = (a, b, margen = 0.01) => Math.abs(a - b) <= margen;

test("relevo: sin pestaña, «sin-pestana» al momento", async () => {
  _reiniciar();
  assert.deepEqual(await mandar("p1", { tipo: "estado" }, 1000), { ok: false, motivo: "sin-pestana" });
});

test("relevo: la orden llega a la pestaña y su respuesta vuelve", async () => {
  _reiniciar();
  const recibidas = [];
  conectar("p1", (evento, datos) => recibidas.push({ evento, datos: JSON.parse(datos) }));
  const promesa = mandar("p1", { tipo: "leer" }, 1000);
  assert.equal(recibidas.length, 1);
  assert.equal(recibidas[0].evento, "orden");
  assert.deepEqual(recibidas[0].datos.orden, { tipo: "leer" });
  assert.equal(responder("p1", recibidas[0].datos.id, { ok: true, resultado: { piezas: 3 } }), true);
  assert.deepEqual(await promesa, { ok: true, resultado: { piezas: 3 } });
  // una segunda respuesta a la misma orden ya no se entrega
  assert.equal(responder("p1", recibidas[0].datos.id, { ok: true, resultado: 1 }), false);
});

test("relevo: con dos pestañas, la orden va a la ÚLTIMA; al cerrarla, a la otra", async () => {
  _reiniciar();
  const a = [];
  const b = [];
  conectar("p1", (_e, d) => a.push(JSON.parse(d)));
  const idB = conectar("p1", (_e, d) => b.push(JSON.parse(d)));
  assert.equal(pestanasDe("p1"), 2);
  void mandar("p1", { tipo: "estado" }, 50);
  assert.equal(a.length, 0);
  assert.equal(b.length, 1);
  desconectar("p1", idB);
  void mandar("p1", { tipo: "estado" }, 50);
  assert.equal(a.length, 1);
});

test("relevo: se pasa de tiempo, y la pestaña que se cierra falla sus órdenes al momento", async () => {
  _reiniciar();
  conectar("p1", () => {});
  assert.deepEqual(await mandar("p1", { tipo: "estado" }, 30), { ok: false, motivo: "tiempo" });
  const id = conectar("p2", () => {});
  const promesa = mandar("p2", { tipo: "estado" }, 5000);
  desconectar("p2", id);
  assert.deepEqual(await promesa, { ok: false, motivo: "pestana-cerrada" });
  assert.equal(pestanasDe("p2"), 0);
});

test("relevo: una respuesta con la pizarra equivocada no se entrega", async () => {
  _reiniciar();
  let id = "";
  conectar("p1", (_e, d) => (id = JSON.parse(d).id));
  const promesa = mandar("p1", { tipo: "estado" }, 200);
  assert.equal(responder("otra", id, { ok: true, resultado: 1 }), false);
  assert.equal((await promesa).motivo, "tiempo");
});

test("geometría: el borde de una caja, un óvalo, un rombo y un polígono", () => {
  const caja = { x: 0, y: 0, ancho: 200, alto: 100 };
  // hacia la derecha: sale por el lado derecho (x 200), a su altura
  let p = puntoDeBorde({ tipo: "caja", caja }, [1000, 50]);
  assert.ok(cerca(p[0], 200) && cerca(p[1], 50));
  // con 6 de hueco
  p = puntoDeBorde({ tipo: "caja", caja }, [1000, 50], 6);
  assert.ok(cerca(p[0], 206));
  // hacia abajo del óvalo: su punto de abajo
  p = puntoDeBorde({ tipo: "ovalo", caja }, [100, 900]);
  assert.ok(cerca(p[0], 100) && cerca(p[1], 100));
  // rombo en diagonal: sobre su lado (x/100 + y/50 = 1 desde el centro)
  p = puntoDeBorde({ tipo: "rombo", caja }, [300, 150]);
  const dx = Math.abs(p[0] - 100) / 100;
  const dy = Math.abs(p[1] - 50) / 50;
  assert.ok(cerca(dx + dy, 1, 0.001));
  // triángulo (punta arriba): hacia arriba, sale por la punta
  const tri = { tipo: "poligono", puntos: [[50, 0], [100, 100], [0, 100], [50, 0]] };
  p = puntoDeBorde(tri, [50, -500]);
  assert.ok(cerca(p[0], 50) && cerca(p[1], 0));
});

test("geometría: lado de un codo, curva, pisadas y caja de grupo", () => {
  const a = { x: 0, y: 0, ancho: 100, alto: 100 };
  assert.equal(ladoHacia(a, { x: 300, y: 10, ancho: 100, alto: 100 }), "right");
  assert.equal(ladoHacia(a, { x: 0, y: 400, ancho: 100, alto: 100 }), "down");
  assert.equal(ladoHacia(a, { x: -300, y: 0, ancho: 100, alto: 100 }), "left");
  const c = puntoDeCurva([0, 0], [100, 0]);
  assert.ok(cerca(c[0], 50) && cerca(Math.abs(c[1]), 15));
  assert.deepEqual(
    pisadas([
      { id: "a", caja: a },
      { id: "b", caja: { x: 50, y: 50, ancho: 100, alto: 100 } },
      { id: "c", caja: { x: 500, y: 0, ancho: 10, alto: 10 } },
      { id: "g", caja: { x: -10, y: -10, ancho: 700, alto: 700 }, esGrupo: true },
    ]),
    [["a", "b"]],
  );
  assert.deepEqual(cajaDeGrupo([a, { x: 200, y: 0, ancho: 50, alto: 50 }]), { x: -24, y: -24, ancho: 298, alto: 148 });
});

test("esquemas: piezas que valen y que no", () => {
  assert.equal(comprobarPieza({ tipo: "forma", forma: "rombo", x: 0, y: 0, texto: "¿Sí?" }).ok, true);
  assert.equal(comprobarPieza({ tipo: "nota", x: 0, y: 0, color: "verde", texto: "Idea" }).ok, true);
  assert.equal(comprobarPieza({ tipo: "flecha", desde: "a", hasta: { x: 5, y: 5 }, estilo: "codo" }).ok, true);
  assert.equal(comprobarPieza({ tipo: "grupo", contiene: ["a", "b"], color: "azul" }).ok, true);
  const texto = comprobarPieza({
    tipo: "texto",
    x: 0,
    y: 0,
    texto: { parrafos: [{ lista: "puntos", trozos: [{ texto: "hola ", negrita: true }, { texto: "mundo", color: "#e03131" }] }] },
  });
  assert.equal(texto.ok, true);
  const malo = comprobarPieza({ tipo: "forma", forma: "embudo", x: 0, y: 0 });
  assert.equal(malo.ok, false);
  assert.match(malo.motivo, /forma/);
  // AU-22 (auditoría 3): en la Pizarra existen; el MCP aún no sabe ponerlas, y lo dice
  const espera = comprobarPieza({ tipo: "video", x: 0, y: 0 });
  assert.equal(espera.ok, false);
  assert.match(espera.motivo, /el MCP todavía no sabe ponerlas/);
  assert.match(comprobarPieza({ tipo: "foto", x: 0, y: 0 }).motivo, /«imagen»/);
  assert.equal(comprobarPieza({ tipo: "nota", x: 0, y: 0, color: "#ff0000" }).ok, false);
  assert.equal(comprobarPieza({ tipo: "texto", x: 0, y: 0, texto: { parrafos: [{ trozos: [{ texto: "x", enlace: "javascript:alert(1)" }] }] } }).ok, false);
});

test("esquemas: texto plano y órdenes", () => {
  assert.equal(textoPlano("a\nb"), "a\nb");
  assert.equal(textoPlano({ parrafos: [{ trozos: [{ texto: "a" }, { texto: "b" }] }, { trozos: [{ texto: "c" }] }] }), "ab\nc");
  assert.equal(Orden.safeParse({ tipo: "anadir", piezas: [{}] }).success, true);
  assert.equal(Orden.safeParse({ tipo: "anadir", piezas: [] }).success, false);
  assert.equal(Orden.safeParse({ tipo: "borrarPizarra" }).success, false);
  assert.equal(Orden.safeParse({ tipo: "leer", pagina: "no-es-un-id" }).success, false);
  // AU-45: la tanda (para no poner dos veces lo mismo si se repite)
  assert.equal(Orden.safeParse({ tipo: "anadir", piezas: [{}], tanda: "0b6f1c1e-2a44-4c1f-9d1e-5d6d0c8a1b2c" }).success, true);
  assert.equal(Orden.safeParse({ tipo: "anadir", piezas: [{}], tanda: "corta" }).success, false);
  assert.equal(Orden.safeParse({ tipo: "mermaid", mermaid: "graph TD; a-->b", tanda: "0b6f1c1e-2a44-4c1f-9d1e-5d6d0c8a1b2c" }).success, true);
});

test("formato de TODO el texto: la negrita en la pieza llega a cada trozo", () => {
  // lo que mandó Codex el 2026-09-29 (antes se perdía sin aviso)
  const r = Pieza.safeParse({ tipo: "texto", x: 0, y: 0, texto: "Hecho por Codex", tamano: 32, negrita: true });
  assert.equal(r.success, true);
  assert.equal(r.data.negrita, true);
  assert.deepEqual(conFormatoDeTodo("Hola\n\nmundo", { negrita: true }), {
    parrafos: [{ trozos: [{ texto: "Hola", negrita: true }] }, { trozos: [] }, { trozos: [{ texto: "mundo", negrita: true }] }],
  });
  assert.equal(textoPlano(conFormatoDeTodo("Hola\n\nmundo", { negrita: true })), "Hola\n\nmundo");
  // lo que dice un trozo manda
  const rico = conFormatoDeTodo({ parrafos: [{ lista: "puntos", trozos: [{ texto: "a", negrita: false }, { texto: "b" }] }] }, { negrita: true, cursiva: true });
  assert.deepEqual(rico.parrafos[0].trozos, [{ texto: "a", negrita: false, cursiva: true }, { texto: "b", negrita: true, cursiva: true }]);
  assert.equal(rico.parrafos[0].lista, "puntos");
  // sin nada que poner, el mismo texto
  assert.equal(conFormatoDeTodo("x", {}), "x");
});

test("campos que no existen: se avisan, con el parecido", () => {
  const esquema = z.object({ pizarra: z.string(), piezas: z.array(Pieza) });
  const fuera = camposDeMas(esquema, {
    pizarra: "p",
    piezas: [
      { tipo: "texto", ref: "titulo", x: 0, y: 0, texto: "Hecho por Codex", negrita: true, alineacion: "centro" },
      { tipo: "forma", forma: "rombo", x: 0, y: 0, texto: { parrafos: [{ trozos: [{ texto: "x", bold: true }] }] }, colorDeFondo: "#fff" },
      { tipo: "nota", x: 0, y: 0, texto: "ok" },
    ],
    paginaId: "x",
  });
  assert.deepEqual(
    fuera.map((d) => [d.ruta, d.campo, d.parecido]),
    [
      ["piezas[0] («titulo»)", "alineacion", "alinear"],
      ["piezas[1].texto.parrafos[0].trozos[0]", "bold", "negrita"],
      ["piezas[1]", "colorDeFondo", undefined],
      ["(raíz)", "paginaId", undefined],
    ].map(([ruta, campo, parecido]) => [ruta, campo, parecido]),
  );
  // en una forma, «alineacion» se parece a «alinearTexto»
  assert.equal(campoParecido("alineacion", ["alinearTexto", "letra"]), "alinearTexto");
  assert.equal(campoParecido("tamaño", ["tamano", "letra"]), "tamano");
  assert.equal(campoParecido("zzz", ["tamano", "letra"]), undefined);
  assert.equal(campoParecido("paginaId", ["pagina", "pizarra"]), "pagina");
  assert.equal(campoParecido("colorDeFondo", ["colorTexto", "relleno"]), undefined);
  // con otro nombre: lo que mandó Codex a una nota, y el inglés
  assert.equal(campoParecido("ancho", ["lado", "color", "texto"]), "lado");
  assert.equal(campoParecido("width", ["ancho", "alto"]), "ancho");
  assert.equal(campoParecido("fontSize", ["tamano", "letra"]), "tamano");
  assert.equal(campoParecido("bold", ["negrita"]), "negrita");
  // todo bien: nada que avisar (tampoco la «esquinas» en palabras, ni un texto sin formato)
  assert.deepEqual(camposDeMas(esquema, { pizarra: "p", piezas: [{ tipo: "forma", forma: "rectangulo", x: 0, y: 0, esquinas: "redondeadas", texto: "a" }] }), []);
});

test("ancho para que una palabra no se parta (lo contrario de Excalidraw)", () => {
  // Excalidraw: rectángulo ancho − 10; óvalo round(ancho/2·√2) − 10; rombo round(ancho/2) − 10
  for (const palabra of [20, 45.3, 100]) {
    const r = anchoParaPalabra("rectangle", palabra);
    assert.ok(r - 10 >= palabra);
    const o = anchoParaPalabra("ellipse", palabra);
    assert.ok(Math.round((o / 2) * Math.SQRT2) - 10 >= palabra);
    const d = anchoParaPalabra("diamond", palabra);
    assert.ok(Math.round(d / 2) - 10 >= palabra);
    assert.ok(d < 2 * (palabra + 14));
  }
});


test("Plan 17: la flecha de vuelta rodea lo que hay en medio", () => {
  // una fila de 5 cajas de 280 × 100, de 360 en 360
  const cajas = [0, 360, 720, 1080, 1440].map((x) => ({ x, y: 0, ancho: 280, alto: 100 }));
  const [primera, , , , ultima] = cajas;
  const medio = cajas.slice(1, 4);
  // la recta de la última a la primera pisa las 3 del medio; entre vecinas, ninguna
  assert.equal(piezasEnMedio(ultima, primera, medio).length, 3);
  assert.equal(piezasEnMedio(cajas[0], cajas[1], cajas.slice(2)).length, 0);
  // un fondo que las contiene a todas no cuenta
  assert.equal(piezasEnMedio(ultima, primera, [{ x: -50, y: -50, ancho: 2000, alto: 300 }]).length, 0);
  // rodea por abajo, 40 por debajo de todas
  assert.deepEqual(rodeo(ultima, primera, medio), { lado: "down", carril: 140 });
  // una del medio que baja mucho: por arriba, que es más corto
  assert.deepEqual(rodeo(ultima, primera, [...medio, { x: 720, y: 0, ancho: 280, alto: 300 }]), { lado: "up", carril: -40 });
  // una que sobresale un poco por abajo y mucho por arriba: por abajo, pasándola
  assert.deepEqual(rodeo(ultima, primera, [{ x: 720, y: -400, ancho: 280, alto: 540 }]), { lado: "down", carril: 180 });
  // una rejilla de 3 filas: la vuelta de la del medio va ENTRE filas, sin tocar las de fuera
  const fila = (y) => [0, 360, 720].map((x) => ({ x, y, ancho: 280, alto: 100 }));
  const [f1, f2, f3] = [fila(0), fila(200), fila(400)];
  assert.deepEqual(rodeo(f2[2], f2[0], [f2[1], ...f1, ...f3]), { lado: "down", carril: 340 });
  // una pieza pegada debajo de una punta (su pata la pisaría): por el otro lado
  assert.equal(rodeo(ultima, primera, [...medio, { x: 1440, y: 110, ancho: 280, alto: 50 }]).lado, "up");
  // los fondos de una punta (un carril, un panel) no estorban
  const carril = { x: -20, y: -20, ancho: 700, alto: 140 };
  assert.deepEqual(sinFondos(primera, ultima, [carril, cajas[2]]), [cajas[2]]);
  // en columna: por un lado
  const col = [0, 200, 400].map((y) => ({ x: 0, y, ancho: 200, alto: 100 }));
  assert.equal(rodeo(col[2], col[0], [col[1]]).lado, "right");
  // el cruce: por dentro sí, rozando el borde no
  assert.equal(segmentoCruzaCaja([0, 50], [500, 50], { x: 100, y: 0, ancho: 100, alto: 100 }), true);
  assert.equal(segmentoCruzaCaja([0, 0], [500, 0], { x: 100, y: 0, ancho: 100, alto: 100 }), false);
  assert.equal(segmentoCruzaCaja([0, 50], [90, 50], { x: 100, y: 0, ancho: 100, alto: 100 }), false);
});

// ── Plan 18: el MCP usa toda la pizarra ──────────────────────────────────────

test("Plan 18: siluetas, foto, iconos, gráficos, tablas e imágenes valen", () => {
  for (const forma of ["pildora", "paralelogramo", "cilindro", "documento", "trapecio", "flechaProceso"]) {
    assert.equal(comprobarPieza({ tipo: "forma", forma, x: 0, y: 0, texto: "Datos" }).ok, true, forma);
  }
  assert.equal(comprobarPieza({ tipo: "forma", forma: "circulo", x: 0, y: 0, foto: "hueco" }).ok, true);
  assert.equal(comprobarPieza({ tipo: "forma", forma: "circulo", x: 0, y: 0, foto: { archivo: "C:/fotos/yo.jpg" } }).ok, true);
  assert.equal(comprobarPieza({ tipo: "forma", forma: "circulo", x: 0, y: 0, foto: "otra" }).ok, false);
  assert.equal(comprobarPieza({ tipo: "icono", icono: "casa", x: 0, y: 0, grosor: "grueso", relleno: "#fff3a3" }).ok, true);
  assert.equal(comprobarPieza({ tipo: "icono", icono: "casa", x: 0, y: 0, grosor: "gordo" }).ok, false);
  const grafico = { tipo: "grafico", grafico: "barrasTumbadas", x: 0, y: 0, datos: [{ etiqueta: "A", valor: 3 }] };
  assert.equal(comprobarPieza(grafico).ok, true);
  const muchos = comprobarPieza({ ...grafico, datos: Array.from({ length: 13 }, (_, i) => ({ etiqueta: `${i}`, valor: i })) });
  assert.equal(muchos.ok, false);
  assert.match(muchos.motivo, /como mucho 12 datos/);
  assert.equal(comprobarPieza({ tipo: "tabla", x: 0, y: 0, filas: [["A", "B"], ["1", { texto: "2", negrita: true, alinear: "derecha" }]] }).ok, true);
  assert.equal(comprobarPieza({ tipo: "tabla", x: 0, y: 0, filas: [] }).ok, false);
  assert.equal(comprobarPieza({ tipo: "imagen", x: 0, y: 0, url: "https://ejemplo.com/a.png" }).ok, true);
  assert.match(comprobarPieza({ tipo: "imagen", x: 0, y: 0 }).motivo, /falta «archivo» o «url»/);
  assert.equal(comprobarPieza({ tipo: "imagen", x: 0, y: 0, url: "ftp://ejemplo.com/a.png" }).ok, false);
  // un trozo con su tamaño
  assert.equal(comprobarPieza({ tipo: "texto", x: 0, y: 0, texto: { parrafos: [{ trozos: [{ texto: "49", tamano: 64 }] }] } }).ok, true);
});

test("Plan 18: sin avisos falsos de campos, y los cambios y órdenes nuevos", () => {
  // antes, un tipo desconocido caía en «forma» y avisaba de «filas» o «celdas»
  assert.deepEqual(camposDeMas(Pieza, { tipo: "tabla", x: 0, y: 0, filas: [["a"]] }), []);
  assert.deepEqual(
    camposDeMas(Pieza, { tipo: "grafico", grafico: "barras", x: 0, y: 0, datos: [{ etiqueta: "a", valor: 1 }], leyenda: true }).map((d) => d.campo),
    ["leyenda"],
  );
  assert.equal(Cambio.safeParse({ id: "a", filas: [["x"]], foto: "ninguna", icono: "cohete", datos: [{ etiqueta: "a", valor: 1 }] }).success, true);
  assert.equal(Orden.safeParse({ tipo: "tema", tema: "oceano" }).success, true);
  assert.equal(Orden.safeParse({ tipo: "tema", tema: "marron" }).success, false);
  const propio = { fondo: "#fff", tinta: "#111", colores: ["#f00", "#f80", "#e00", "#0a0", "#00f", "#80f"] };
  assert.equal(Orden.safeParse({ tipo: "tema", tema: propio }).success, true);
  assert.equal(Orden.safeParse({ tipo: "tema", tema: { ...propio, colores: ["#f00"] } }).success, false);
  const imagenes = { "C:/a.png": { datos: "iVBORw0KGgo=", tipo: "image/png", nombre: "a.png" }, "https://x/y.png": { error: "404" } };
  assert.equal(Orden.safeParse({ tipo: "anadir", piezas: [{}], imagenes }).success, true);
  assert.equal(Orden.safeParse({ tipo: "anadir", piezas: [{}], imagenes: { a: { datos: "x", tipo: "image/tiff", nombre: "a" } } }).success, false);
});

test("Plan 18: traducir gráficos y tablas a lo que guarda la Pizarra", () => {
  assert.equal(colorLargo("#AbC"), "#aabbcc");
  assert.equal(colorLargo("#1971C2"), "#1971c2");
  const g = graficoDeMcp({
    grafico: "barrasTumbadas",
    datos: [{ etiqueta: "Ene", valor: 3, otros: [5] }],
    series: [{ nombre: "Ventas", color: "#f00" }, { nombre: "Gastos" }],
    colores: ["#0f0"],
    valores: false,
    tamano: 20,
  });
  assert.equal(g.tipo, "barrasH");
  assert.deepEqual(g.colores, ["#00ff00"]);
  assert.deepEqual(g.series, [{ nombre: "Ventas", color: "#ff0000" }, { nombre: "Gastos" }]);
  assert.equal(g.valores, false);
  assert.equal(g.tam, 20);
  assert.deepEqual(g.datos[0].otros, [5]);
  assert.deepEqual(celdaDeMcp({ texto: "x", alinear: "derecha", relleno: "#eee" }), { texto: "x", relleno: "#eeeeee", alinear: "right" });
  const base = { cabecera: true, colorCabecera: "#1b1b1f", rayas: false, borde: "#ced4da" };
  // filas cortas se completan; anchos por defecto 120; alto de fila vacía = letra × 2,4
  const t = tablaDeMcp({ filas: [["A", "B", "C"], ["1"]] }, base);
  assert.deepEqual(t.tabla.celdas[1], [{ texto: "1" }, { texto: "" }, { texto: "" }]);
  assert.equal(t.ancho, 360);
  assert.equal(t.alto, 2 * 16 * 2.4);
  // con `ancho`, repartido; con `anchos` y `ancho`, en proporción
  assert.deepEqual(tablaDeMcp({ filas: [["A", "B"]], ancho: 500 }, base).tabla.columnas, [250, 250]);
  assert.deepEqual(tablaDeMcp({ filas: [["A", "B"]], anchos: [100, 300], ancho: 800 }, base).tabla.columnas, [200, 600]);
  assert.deepEqual(tablaDeMcp({ filas: [["A", "B", "C"]], anchos: [200], ancho: 600 }, base).tabla.columnas, [200, 200, 200]);
  assert.equal(tablaDeMcp({ filas: [["A"]], cabecera: false, borde: "#f00" }, base).tabla.estilo.borde, "#ff0000");
});

test("Plan 18: tamaño de una imagen y de un trozo de texto", () => {
  assert.deepEqual(cajaDeImagen({ ancho: 1440, alto: 960 }, {}), { ancho: 480, alto: 320 });
  assert.deepEqual(cajaDeImagen({ ancho: 200, alto: 100 }, {}), { ancho: 200, alto: 100 });
  assert.deepEqual(cajaDeImagen({ ancho: 200, alto: 100 }, { ancho: 400 }), { ancho: 400, alto: 200 });
  assert.deepEqual(cajaDeImagen({ ancho: 200, alto: 100 }, { alto: 50 }), { ancho: 100, alto: 50 });
  assert.deepEqual(cajaDeImagen({ ancho: 0, alto: 0 }, {}), { ancho: 300, alto: 150 });
  assert.equal(proporcionDeTamano(64, 24), 2.6667);
  assert.equal(proporcionDeTamano(24, 24), null);
  assert.equal(proporcionDeTamano(1, 400), 0.05);
});

test("Plan 18: reconocer una imagen por sus bytes", () => {
  const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13]);
  assert.equal(tipoDeImagen(png), "image/png");
  assert.equal(tipoDeImagen(new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0])), "image/jpeg");
  const webp = new TextEncoder().encode("RIFF\0\0\0\0WEBPVP8 ");
  assert.equal(tipoDeImagen(webp), "image/webp");
  assert.equal(tipoDeImagen(new TextEncoder().encode('<?xml version="1.0"?>\n<!-- hola -->\n<svg xmlns="http://www.w3.org/2000/svg"></svg>')), "image/svg+xml");
  assert.equal(tipoDeImagen(new TextEncoder().encode("<html><body>no</body></html>")), null);
  assert.equal(tipoDeImagen(new TextEncoder().encode('{"iconos":[]}')), null);
  assert.equal(firmaValida("image/png", png), true);
  assert.equal(firmaValida("image/png", new Uint8Array([1, 2, 3])), false);
});

test("Plan 18 (revisión): grosor en número o en palabra, sin GIF y errores de imagen largos", () => {
  assert.equal(Cambio.safeParse({ id: "flecha", grosor: 4 }).success, true);
  assert.equal(Cambio.safeParse({ id: "icono", grosor: "fino" }).success, true);
  assert.equal(Cambio.safeParse({ id: "icono", grosor: "gordo" }).success, false);
  assert.equal(Orden.safeParse({ tipo: "anadir", piezas: [{}], imagenes: { a: { datos: "x", tipo: "image/gif", nombre: "a" } } }).success, false);
  // un error largo (una dirección firmada) no tumba la orden entera
  assert.equal(Orden.safeParse({ tipo: "anadir", piezas: [{}], imagenes: { ["https://x/" + "a".repeat(1900)]: { error: "e".repeat(600) } } }).success, true);
});

// ── El turno del canal sin candado (2026-11-02: Tailscale, http) ─────────────
// Un navegador de mentira: un reloj que se avanza a mano y un BroadcastChannel
// que entrega cada mensaje a las DEMÁS pestañas al cabo de `retraso` ms.
function navegadorDeMentira({ retraso = 2 } = {}) {
  let ahora = 0;
  let siguiente = 0;
  const tareas = new Map();
  const reloj = {
    poner: (fn, ms) => {
      const id = ++siguiente;
      tareas.set(id, { cuando: ahora + ms, fn });
      return id;
    },
    quitar: (id) => tareas.delete(id),
    ahora: () => ahora,
  };
  const pestanas = [];
  let abiertos = 0;
  let maxAbiertos = 0;
  const avanzar = (ms) => {
    const fin = ahora + ms;
    for (;;) {
      let elegida = null;
      for (const [id, t] of tareas) if (t.cuando <= fin && (!elegida || t.cuando < elegida[1].cuando)) elegida = [id, t];
      if (!elegida) break;
      tareas.delete(elegida[0]);
      ahora = Math.max(ahora, elegida[1].cuando);
      elegida[1].fn();
    }
    ahora = fin;
  };
  const abrir = (nombre) => {
    const p = { nombre, abierto: false, viva: true, turno: null };
    p.turno = crearTurno({
      pestana: nombre,
      nacio: ahora,
      reloj,
      decir: (m) => {
        if (!p.viva) return; // colgada: ya no habla
        for (const otra of pestanas) if (otra !== p && otra.viva) reloj.poner(() => otra.viva && otra.turno.recibir(structuredClone(m)), retraso);
      },
      alTomar: () => {
        assert.equal(p.abierto, false, `${nombre} abre el canal dos veces`);
        p.abierto = true;
        abiertos += 1;
        maxAbiertos = Math.max(maxAbiertos, abiertos);
      },
      alSoltar: () => {
        assert.equal(p.abierto, true, `${nombre} cierra un canal que no tenía`);
        p.abierto = false;
        abiertos -= 1;
      },
    });
    pestanas.push(p);
    return p;
  };
  // una pestaña que se cuelga o se mata sin decir nada: deja de oír y de hablar
  const matar = (p) => {
    p.viva = false;
    if (p.abierto) {
      p.abierto = false;
      abiertos -= 1;
    }
  };
  const conCanal = () => pestanas.filter((p) => p.viva && p.abierto).map((p) => p.nombre);
  return { abrir, avanzar, matar, conCanal, maxAbiertos: () => maxAbiertos, ahora: () => ahora };
}

test("turno: 8 pestañas abiertas a la vez → UNA con canal, la más antigua, y nunca dos", () => {
  const n = navegadorDeMentira();
  for (let i = 0; i < 8; i++) n.abrir(`p${i}`); // nacen en el mismo milisegundo: decide el id
  n.avanzar(5000);
  assert.deepEqual(n.conCanal(), ["p0"]);
  assert.equal(n.maxAbiertos(), 1);
  // y sigue así, con sus latidos, durante 10 minutos
  n.avanzar(600_000);
  assert.deepEqual(n.conCanal(), ["p0"]);
  assert.equal(n.maxAbiertos(), 1);
});

test("turno: una pestaña nueva no le quita el canal a la que lo lleva", () => {
  const n = navegadorDeMentira();
  n.abrir("a");
  n.avanzar(3000);
  assert.deepEqual(n.conCanal(), ["a"]);
  n.avanzar(1000);
  for (let i = 0; i < 6; i++) {
    n.abrir(`z${i}`);
    n.avanzar(700);
  }
  n.avanzar(5000);
  assert.deepEqual(n.conCanal(), ["a"]);
  assert.equal(n.maxAbiertos(), 1);
});

test("turno: si la del canal se cierra, otra lo coge en menos de 1 s (la más antigua)", () => {
  const n = navegadorDeMentira();
  const a = n.abrir("a");
  n.avanzar(3000);
  n.abrir("b");
  n.avanzar(100);
  n.abrir("c");
  n.avanzar(100);
  n.abrir("d");
  n.avanzar(3000);
  a.turno.cerrar();
  a.viva = false;
  n.avanzar(1000);
  assert.deepEqual(n.conCanal(), ["b"]);
  assert.equal(n.maxAbiertos(), 1);
});

test("turno: si la del canal se cuelga sin avisar, otra lo coge (a los 150 s, no antes)", () => {
  const n = navegadorDeMentira();
  const a = n.abrir("a");
  n.avanzar(3000);
  n.abrir("b");
  n.abrir("c");
  n.avanzar(3000);
  n.matar(a);
  n.avanzar(60_000);
  assert.deepEqual(n.conCanal(), []);
  n.avanzar(130_000);
  assert.deepEqual(n.conCanal(), ["b"]);
  assert.equal(n.maxAbiertos(), 1);
});

test("turno: congelada lo suelta; al volver no lo quita; si eran dos, la joven se retira", () => {
  const n = navegadorDeMentira();
  const a = n.abrir("a");
  n.avanzar(3000);
  const b = n.abrir("b");
  n.avanzar(3000);
  a.turno.soltar(); // Chrome la congela
  n.avanzar(1000);
  assert.deepEqual(n.conCanal(), ["b"]);
  a.turno.volver(); // se descongela: es más antigua, pero b ya lo lleva y se lo dice
  n.avanzar(5000);
  assert.equal(n.conCanal().length, 1);
  assert.equal(n.maxAbiertos(), 1);
  // dos que lo llevan a la vez (no se oían): al oírse, la joven lo cierra
  const m = navegadorDeMentira({ retraso: 3000 });
  m.abrir("x");
  m.abrir("y");
  m.avanzar(2500); // aún no se han oído: las dos lo han abierto
  assert.deepEqual(m.conCanal(), ["x", "y"]);
  m.avanzar(5000);
  assert.deepEqual(m.conCanal(), ["x"]);
  void b;
});

test("turno: lo que no es del turno se ignora y los mensajes se reconocen", () => {
  assert.equal(esMensajeTurno({ tipo: "turno-llevo", pestana: "a", nacio: 1 }), true);
  assert.equal(esMensajeTurno({ tipo: "turno-suelto", pestana: "a" }), true);
  assert.equal(esMensajeTurno({ tipo: "turno-llevo", pestana: "a" }), false);
  assert.equal(esMensajeTurno({ tipo: "soy", pestana: "a", pizarra: "p", foco: 0 }), false);
  assert.equal(esMensajeTurno(null), false);
  const n = navegadorDeMentira();
  const a = n.abrir("a");
  a.turno.recibir({ tipo: "orden", destino: "a" });
  a.turno.recibir("hola");
  n.avanzar(3000);
  assert.deepEqual(n.conCanal(), ["a"]);
});

test("tabla: tamaño por casilla y formato POR PALABRA (2026-11-10, punto 5 B)", () => {
  // con `trozos`, el texto es el de los trozos; el tamaño de un trozo, en proporción al de su casilla
  const c = celdaDeMcp({ tamano: 20, trozos: [{ texto: "Total: " }, { texto: "49 €", negrita: true, color: "#f00", tamano: 40 }] }, 16);
  assert.equal(c.texto, "Total: 49 €");
  assert.equal(c.tam, 20);
  assert.deepEqual(c.rico, [{ text: "Total: " }, { text: "49 €", bold: true, color: "#ff0000", size: 2 }]);
  // sin tamaño de casilla, la proporción es sobre el de la tabla
  assert.equal(celdaDeMcp({ trozos: [{ texto: "a", tamano: 32 }] }, 16).rico[0].size, 2);
  const tabla = (filas) => Pieza.safeParse({ tipo: "tabla", x: 0, y: 0, filas });
  assert.ok(tabla([[{ trozos: [{ texto: "hola" }] }]]).success);
  assert.ok(tabla([[{ texto: "hola", trozos: [{ texto: "ho" }, { texto: "la", cursiva: true }] }]]).success);
  // ni texto ni trozos, o un texto que no es el de los trozos: no vale
  assert.ok(!tabla([[{ negrita: true }]]).success);
  assert.ok(!tabla([[{ texto: "otra", trozos: [{ texto: "hola" }] }]]).success);
  // la tabla entera: cada casilla con lo suyo
  const t = tablaDeMcp({ filas: [["A"], [{ trozos: [{ texto: "x", tamano: 24 }] }]], tamano: 12 }, { cabecera: true, colorCabecera: "#1b1b1f", rayas: false, borde: "#ced4da" });
  assert.deepEqual(t.tabla.celdas[1][0], { texto: "x", rico: [{ text: "x", size: 2 }] });
});
