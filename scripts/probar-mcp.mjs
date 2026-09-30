// Pruebas del MCP de la Pizarra (Plan 14): el relevo de órdenes, las cuentas
// de las flechas y lo que vale como pieza. Sin navegador ni servidor:
//   node --experimental-strip-types --no-warnings --test scripts/probar-mcp.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { _reiniciar, conectar, desconectar, mandar, pestanasDe, responder } from "../lib/mcp/relevo.ts";
import { anchoParaPalabra, cajaDeGrupo, ladoHacia, piezasEnMedio, pisadas, puntoDeBorde, puntoDeCurva, rodeo, segmentoCruzaCaja, sinFondos } from "../lib/mcp/geometria.ts";
import { campoParecido, camposDeMas, comprobarPieza, conFormatoDeTodo, Orden, Pieza, textoPlano, z } from "../lib/mcp/esquemas.ts";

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

test("esquemas: piezas que valen, que no y las del Plan 13", () => {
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
  const malo = comprobarPieza({ tipo: "forma", forma: "trapecio", x: 0, y: 0 });
  assert.equal(malo.ok, false);
  assert.match(malo.motivo, /forma/);
  // AU-22 (auditoría 3): en la Pizarra existen; el MCP aún no sabe ponerlas, y lo dice
  const espera = comprobarPieza({ tipo: "tabla", x: 0, y: 0 });
  assert.equal(espera.ok, false);
  assert.match(espera.motivo, /el MCP todavía no sabe ponerlas/);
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
