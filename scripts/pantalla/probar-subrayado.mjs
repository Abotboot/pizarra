// El SUBRAYADOR (Plan 23) en la Pizarra REAL, con Chromium y el ratón de verdad, contra la
// Supabase de mentira (ver supabase-de-mentira.mjs). `node scripts/pantalla/probar-subrayado.mjs`
// Mide píxeles del lienzo: hasta dónde llega el color del resaltado y hasta dónde llega la
// letra, con varios zoom y varias densidades de pantalla (DPR), en textos, tablas, gráficos
// y nombres de grupo. ⚠️ Chromium de Linux: tu Windows puede dibujar las letras distinto.
import { chromium, admin, dormir, S } from "./ayuda.mjs";
import assert from "node:assert/strict";

const resultados = [];
const prueba = async (nombre, f) => {
  try {
    const extra = await f();
    resultados.push(["OK", nombre + (extra ? `  → ${extra}` : "")]);
  } catch (e) {
    resultados.push(["FALLA", `${nombre}\n      ${String(e.message).split("\n").slice(0, 6).join("\n      ")}`]);
  }
};

// los textos EXACTOS de la pizarra del usuario (leídos en solo lectura de su base de datos)
const TEXTO_ROI =
  "Incluso si tu plan es hacer anuncios, el ponente recomienda hacer primero UGC: así aprendes qué funciona, gastas mejor tu dinero y consigues un mejor retorno (ROI).";
const TEXTO_5 = "2. Mide qué funciona (engagement de más del 5 %)";
const TEXTO_HOY = "Qué es el UGC en la práctica (y por qué funciona hoy)";

const nav = await chromium.launch();

/** Abre una pizarra nueva en un contexto con ese DPR y devuelve la página. */
async function abrir(dpr = 1, ancho = 1700, alto = 900) {
  await admin("/__admin/reset");
  const p = await admin("/__admin/sembrar", { pizarra: { nombre: "Subrayado" }, paginas: [{ orden: 1, titulo: "Uno" }] });
  const ctx = await nav.newContext({ viewport: { width: ancho, height: alto }, deviceScaleFactor: dpr });
  const pag = await ctx.newPage();
  const errores = [];
  pag.on("pageerror", (e) => errores.push("pageerror: " + e.message));
  pag.on("console", (m) => {
    // «Failed to use workers for subsetting»: al exportar un SVG, Excalidraw intenta un trabajador
    // de letras que este entorno no deja cargar y sigue por el camino normal (no es del subrayado)
    if (m.type() === "error" && !/Failed to load resource|favicon|Failed to use workers for subsetting/.test(m.text())) errores.push("console: " + m.text().slice(0, 300));
  });
  await pag.goto(`http://pizarra.localhost:3000/p/${p.id}`, { waitUntil: "load" });
  await pag.waitForSelector(".excalidraw", { timeout: 90000 });
  await dormir(2500);
  pag.errores = errores;
  pag.pizarraId = p.id;
  // calentar las letras: un texto medido ANTES de que cargue su letra queda más estrecho que
  // como se dibuja (solo pasa al meter textos desde fuera, como hace esta prueba)
  await pag.evaluate(async () => {
    const api = window.__pizarra;
    const els = window.__pizarraHerramientas.convertToExcalidrawElements(
      [17, 18, 5].map((f, i) => ({ type: "text", x: 0, y: i * 40, text: "calentando Hola", fontSize: 18, fontFamily: f })),
    );
    api.updateScene({ elements: els });
    await document.fonts.ready;
    await new Promise((r) => setTimeout(r, 1500));
    api.updateScene({ elements: [] });
  });
  return pag;
}

/** Mete elementos (esqueletos de Excalidraw) en la escena. */
const poner = (pag, esqueletos, { zoom = 1, scrollX = 0, scrollY = 0 } = {}) =>
  pag.evaluate(
    async ({ esqueletos, zoom, scrollX, scrollY }) => {
      const api = window.__pizarra;
      const els = window.__pizarraHerramientas.convertToExcalidrawElements(esqueletos);
      api.updateScene({ elements: els, appState: { zoom: { value: zoom }, scrollX, scrollY } });
      await document.fonts.ready;
      await new Promise((r) => setTimeout(r, 1200));
      // las medidas DESPUÉS de cargar la letra (al convertir, puede faltar y medir otra)
      return api.getSceneElements().map((e) => ({ id: e.id, type: e.type, x: e.x, y: e.y, width: e.width, height: e.height }));
    },
    { esqueletos, zoom, scrollX, scrollY },
  );

/** Escoge el subrayador en el estuche (y deja el estuche abierto como lo deja el usuario). */
async function subrayador(pag) {
  await pag.locator('button[aria-label="Dibujo"]').click();
  await dormir(300);
  await pag.locator('.pizarra-estuche__lapiz').nth(2).click();
  await dormir(300);
}

/** De coordenadas de la pizarra a las de la ventana. */
const aPantalla = (pag, x, y) =>
  pag.evaluate(
    ([x, y]) => {
      const s = window.__pizarra.getAppState();
      return [(x + s.scrollX) * s.zoom.value + s.offsetLeft, (y + s.scrollY) * s.zoom.value + s.offsetTop];
    },
    [x, y],
  );

/** Una raya con el ratón de verdad, de (x1, y1) a (x2, y2), en coordenadas de la pizarra. */
async function raya(pag, x1, y1, x2, y2) {
  const [ax, ay] = await aPantalla(pag, x1, y1);
  const [bx, by] = await aPantalla(pag, x2, y2);
  await pag.mouse.move(ax, ay);
  await pag.mouse.down();
  const pasos = 24;
  for (let i = 1; i <= pasos; i++) await pag.mouse.move(ax + ((bx - ax) * i) / pasos, ay + ((by - ay) * i) / pasos);
  await pag.mouse.up();
  await dormir(900); // Excalidraw cierra el trazo y el gancho lo convierte en resaltado
}

const elemento = (pag, id) => pag.evaluate((id) => {
  const e = window.__pizarra.getSceneElements().find((x) => x.id === id);
  return e ? JSON.parse(JSON.stringify(e)) : null;
}, id);
const cuantos = (pag) => pag.evaluate(() => window.__pizarra.getSceneElements().length);

/**
 * Hasta dónde llega a la derecha el color del resaltado y hasta dónde la letra (px de la
 * PANTALLA), en la franja de un elemento. `color`: "#rrggbb". Mide el lienzo estático.
 */
const medirBorde = (pag, caja, color, extra = 40, opacidad = 1) =>
  pag.evaluate(
    ([caja, color, extra, opacidad]) => {
      const c = document.querySelector("canvas.static");
      const ratio = c.width / c.clientWidth;
      const s = window.__pizarra.getAppState();
      const px = (v) => v * ratio;
      const x0 = Math.max(0, Math.floor(px((caja.x + s.scrollX) * s.zoom.value + s.offsetLeft)) - 4);
      const y0 = Math.max(0, Math.floor(px((caja.y + s.scrollY) * s.zoom.value + s.offsetTop)));
      const w = Math.min(c.width - x0, Math.ceil(px(caja.width * s.zoom.value)) + px(extra));
      const h = Math.max(2, Math.ceil(px(caja.height * s.zoom.value)));
      const datos = c.getContext("2d").getImageData(x0, y0, w, h).data;
      // con opacidad (las etiquetas de un gráfico, al 80 %), el color se mezcla con el blanco del fondo
      const mezcla = (v) => Math.round(255 - (255 - v) * opacidad);
      const R = mezcla(parseInt(color.slice(1, 3), 16)), G = mezcla(parseInt(color.slice(3, 5), 16)), B = mezcla(parseInt(color.slice(5, 7), 16));
      let derRes = -1, derLetra = -1, izqRes = 1e9;
      for (let x = 0; x < w; x++) {
        for (let y = 0; y < h; y++) {
          const i = (y * w + x) * 4;
          const r = datos[i], g = datos[i + 1], b = datos[i + 2];
          if (Math.abs(r - R) + Math.abs(g - G) + Math.abs(b - B) < 14) {
            derRes = Math.max(derRes, x);
            izqRes = Math.min(izqRes, x);
          } else if (r + g + b < 330) {
            derLetra = Math.max(derLetra, x);
          }
        }
      }
      return { derRes: (derRes + x0) / ratio, derLetra: (derLetra + x0) / ratio, izqRes: izqRes === 1e9 ? null : (izqRes + x0) / ratio, ratio };
    },
    [caja, color, extra, opacidad],
  );

const rgbDe = (color) => color; // los resaltados se guardan ya como #rrggbb

// ════════════════════════════════════════════════════════════════════
// 1. El texto: hasta el final, con todos los zoom y todos los DPR
// ════════════════════════════════════════════════════════════════════
for (const dpr of (process.env.SOLO_TEXTO_LARGO === "0" ? [] : [1, 1.25, 1.5, 2])) {
  const pag = await abrir(dpr);
  await subrayador(pag);
  for (const zoom of [0.5, 1, 1.37, 2]) {
    await prueba(`texto largo (captura 3): DPR ${dpr}, zoom ${zoom}: el resaltado llega hasta «).» incluido y acaba justo donde acaba la letra`, async () => {
      // el texto, sin resaltar, con el zoom de esta vuelta y su final a la vista
      const [previo] = await poner(pag, [{ type: "text", x: 100, y: 120, text: TEXTO_ROI, fontSize: 18, fontFamily: 17 }]);
      const cola = previo.x + previo.width; // el final del texto
      await poner(pag, [{ type: "text", x: 100, y: 120, text: TEXTO_ROI, fontSize: 18, fontFamily: 17 }], {
        zoom,
        scrollX: -(cola - 700 / zoom),
        scrollY: 0,
      });
      const [t2] = await pag.evaluate(() => window.__pizarra.getSceneElements().map((e) => ({ id: e.id, x: e.x, y: e.y, width: e.width, height: e.height })));
      await raya(pag, t2.x + t2.width - 160, t2.y + t2.height / 2, t2.x + t2.width + 12, t2.y + t2.height / 2);
      const e = await elemento(pag, t2.id);
      const runs = e.richText?.paragraphs?.[0]?.runs ?? [];
      assert.ok(runs.some((r) => r.highlight), `sin resaltado: ${JSON.stringify(runs).slice(0, 200)}`);
      const total = runs.map((r) => r.text).join("");
      assert.equal(total, TEXTO_ROI);
      const ultima = runs[runs.length - 1];
      assert.ok(ultima.highlight && ultima.text.endsWith(")."), `el último trozo no llega al «).»: ${JSON.stringify(runs.slice(-2))}`);
      const color = ultima.highlight;
      const m = await medirBorde(pag, { x: t2.x, y: t2.y, width: t2.width, height: t2.height }, rgbDe(color));
      const delta = m.derRes - m.derLetra;
      assert.ok(delta >= -1.2 && delta <= 3.5, `el color acaba ${delta.toFixed(2)} px respecto a la letra (derRes ${m.derRes.toFixed(1)}, derLetra ${m.derLetra.toFixed(1)})`);
      return `Δ = ${delta.toFixed(2)} px (color ${color})`;
    });
  }
  if (dpr === 1) await pag.screenshot({ path: `${S}/sub-01-texto-roi-dpr1.png` });
  await pag.context().close();
}


// ════════════════════════════════════════════════════════════════════
// 2. El texto: exacto, letra a letra, también con «Formas perfectas» apagado
// ════════════════════════════════════════════════════════════════════
{
  const pag = await abrir(1);
  await subrayador(pag);
  // la medida de cada letra, con la misma letra que se dibuja
  const prefijo = (texto, n) =>
    pag.evaluate(
      ([texto, n]) => {
        const c = document.createElement("canvas").getContext("2d");
        c.font = "18px Inter";
        return c.measureText(texto.slice(0, n)).width;
      },
      [texto, n],
    );
  const colocar = async (texto) => {
    const [t] = await poner(pag, [{ type: "text", x: 420, y: 200, text: texto, fontSize: 18, fontFamily: 17 }], { zoom: 1, scrollX: 0, scrollY: 0 });
    return t;
  };
  const resaltadoDe = async (id) => {
    const e = await elemento(pag, id);
    const runs = e.richText?.paragraphs?.[0]?.runs ?? [];
    let desde = null, hasta = null, pos = 0;
    for (const r of runs) {
      if (r.highlight) {
        desde ??= pos;
        hasta = pos + r.text.length;
      }
      pos += r.text.length;
    }
    return { desde, hasta, runs };
  };

  await prueba("las 3 capturas del usuario: «hoy)», «5 %)» y «(ROI).» se resaltan ENTEROS, con los signos del final", async () => {
    const salida = [];
    for (const texto of [TEXTO_HOY, TEXTO_5]) {
      const t = await colocar(texto);
      await raya(pag, t.x - 6, t.y + t.height / 2, t.x + t.width + 10, t.y + t.height / 2);
      const r = await resaltadoDe((await pag.evaluate(() => window.__pizarra.getSceneElements()[0].id)));
      assert.deepEqual([r.desde, r.hasta], [0, texto.length], `«${texto.slice(-8)}» → ${r.desde}..${r.hasta} de ${texto.length}`);
      salida.push(`«…${texto.slice(-6)}» ${r.desde}-${r.hasta}`);
    }
    return salida.join(" · ");
  });

  await prueba("un trazo de media palabra termina a media palabra; nunca a media letra", async () => {
    const texto = "Subrayar la palabra Optimización completa";
    const ini = texto.indexOf("Optimización");
    const salida = [];
    for (const j of [3, 6, 9]) {
      // el trazo acaba al 30 % de la letra j (no entra) y al 70 % (entra)
      for (const [frac, esperado] of [[0.3, ini + j], [0.7, ini + j + 1]]) {
        const t2 = await colocar(texto);
        const aIni = await prefijo(texto, ini);
        const aJ = await prefijo(texto, ini + j);
        const aJ1 = await prefijo(texto, ini + j + 1);
        const fin = t2.x + aJ + (aJ1 - aJ) * frac;
        await raya(pag, t2.x + aIni - 3, t2.y + t2.height / 2, fin, t2.y + t2.height / 2);
        const r = await resaltadoDe(await pag.evaluate(() => window.__pizarra.getSceneElements()[0].id));
        assert.equal(r.hasta, esperado, `letra ${j} al ${frac * 100}%: hasta ${r.hasta}, esperaba ${esperado}`);
        assert.equal(r.desde, ini, `empieza en ${r.desde}, esperaba ${ini}`);
        salida.push(`${j}@${frac * 100}%→${r.hasta - ini}`);
      }
    }
    return salida.join(" ");
  });

  await prueba("con «Formas perfectas» APAGADO el subrayador resalta igual", async () => {
    // el interruptor, en el estuche
    await pag.locator(".pizarra-estuche").getByText("Formas perfectas", { exact: false }).first().click();
    await dormir(300);
    const guardado = await pag.evaluate(() => JSON.parse(localStorage.getItem("pizarra-lapices") ?? "{}"));
    assert.equal(guardado.formas, false, `pizarra-lapices.formas = ${guardado.formas}`);
    const t = await colocar("Apagado y aun así resalta (ROI).");
    await raya(pag, t.x - 4, t.y + t.height / 2, t.x + t.width + 6, t.y + t.height / 2);
    const r = await resaltadoDe(await pag.evaluate(() => window.__pizarra.getSceneElements()[0].id));
    assert.deepEqual([r.desde, r.hasta], [0, "Apagado y aun así resalta (ROI).".length]);
    const n = await cuantos(pag);
    assert.equal(n, 1, `quedaron ${n} elementos (el trazo no debería)`);
    // y se vuelve a encender
    await pag.locator(".pizarra-estuche").getByText("Formas perfectas", { exact: false }).first().click();
  });

  await prueba("un solo Ctrl+Z quita el resaltado y devuelve el trazo; otro Ctrl+Z, el trazo", async () => {
    const t = await colocar("Deshacer este subrayado.");
    await raya(pag, t.x - 4, t.y + t.height / 2, t.x + t.width + 6, t.y + t.height / 2);
    const id = await pag.evaluate(() => window.__pizarra.getSceneElements()[0].id);
    assert.ok((await resaltadoDe(id)).desde !== null);
    await pag.locator("canvas.interactive").focus().catch(() => {});
    await pag.keyboard.press("Control+z");
    await dormir(500);
    const e = await elemento(pag, id);
    const hay = (e.richText?.paragraphs?.[0]?.runs ?? []).some((r) => r.highlight);
    const trazos = await pag.evaluate(() => window.__pizarra.getSceneElements().filter((x) => x.type === "freedraw").length);
    assert.equal(hay, false, "el resaltado seguía tras Ctrl+Z");
    assert.equal(trazos, 1, `trazos tras el primer Ctrl+Z: ${trazos}`);
    return "1 Ctrl+Z → texto sin resaltar + trazo";
  });

  await prueba("negrita (como en la captura 2): el resaltado de un texto en negrita llega hasta «%)» y acaba justo donde acaba la letra", async () => {
    const t = await colocar(TEXTO_5);
    await raya(pag, t.x - 4, t.y + t.height / 2, t.x + t.width + 6, t.y + t.height / 2);
    const id = await pag.evaluate(() => window.__pizarra.getSceneElements()[0].id);
    // la misma frase, ahora en negrita (como estaba en la pizarra del usuario)
    await pag.evaluate((id) => {
      const api = window.__pizarra;
      api.updateScene({
        elements: api.getSceneElements().map((e) =>
          e.id === id
            ? { ...e, version: e.version + 1, versionNonce: e.versionNonce + 1, richText: { paragraphs: e.richText.paragraphs.map((p) => ({ ...p, runs: p.runs.map((r) => ({ ...r, bold: true })) })) } }
            : e,
        ),
      });
    }, id);
    await dormir(1200);
    const e = await elemento(pag, id);
    const runs = e.richText.paragraphs[0].runs;
    assert.equal(runs.map((r) => r.text).join(""), TEXTO_5);
    assert.ok(runs[runs.length - 1].highlight && runs[runs.length - 1].text.endsWith("%)"), JSON.stringify(runs.slice(-2)));
    const m = await medirBorde(pag, { x: e.x, y: e.y, width: e.width + 60, height: e.height }, runs[runs.length - 1].highlight, 0);
    const delta = m.derRes - m.derLetra;
    assert.ok(delta >= -1.2 && delta <= 3.5, `el color acaba ${delta.toFixed(2)} px respecto a la letra`);
    return `Δ = ${delta.toFixed(2)} px`;
  });

  await pag.screenshot({ path: `${S}/sub-02-texto.png` });
  assert.deepEqual(pag.errores, [], pag.errores.join("\n"));
  await pag.context().close();
}


// ════════════════════════════════════════════════════════════════════
// 3. Las tablas, los gráficos y los nombres de grupo
// ════════════════════════════════════════════════════════════════════
{
  const pag = await abrir(1);
  await subrayador(pag);
  const piezas = (id) => pag.evaluate((id) => { const e = window.__pizarra.getSceneElements().find((x) => x.id === id); return e ? JSON.parse(JSON.stringify(e)) : null; }, id);
  const primero = (tipo) => pag.evaluate((tipo) => { const e = window.__pizarra.getSceneElements().find((x) => x.type === tipo); return e ? JSON.parse(JSON.stringify(e)) : null; }, tipo);
  const TABLA = {
    columnas: [1, 1, 1],
    filas: [1, 1],
    celdas: [
      [{ texto: "Métrica" }, { texto: "Valor" }, { texto: "Nota" }],
      [{ texto: "engagement" }, { texto: "más del 5 %)" }, { texto: "Muy bueno (ROI)." }],
    ],
    estilo: {},
    tam: 16,
  };
  const rect = (x, y, ancho, alto, customData) => ({ type: "rectangle", x, y, width: ancho, height: alto, strokeColor: "#1b1b1f", backgroundColor: "#ffffff", roughness: 0, customData });

  await prueba("TABLA: una raya por una casilla resalta TODO su texto, con «%)» y sin pasarse; el color acaba donde acaba la letra", async () => {
    const [t] = await poner(pag, [rect(420, 200, 480, 120, { pizarraTabla: TABLA })]);
    assert.ok(t, "no se creó la tabla");
    // la casilla (fila 2, columna 2): x de 160 a 320, y de 60 a 120 de la tabla; su texto, a la izquierda
    const y = 200 + 90;
    await raya(pag, 420 + 160 + 2, y, 420 + 320 - 2, y);
    const e = await piezas(t.id);
    const celda = e.customData.pizarraTabla.celdas[1][1];
    assert.deepEqual(celda.resaltados?.map((r) => [r.desde, r.hasta]), [[0, "más del 5 %)".length]], `resaltados: ${JSON.stringify(celda.resaltados)}`);
    assert.equal(celda.resaltadoTexto, "más del 5 %)");
    assert.equal(e.customData.pizarraTabla.celdas[1][2].resaltados, undefined, "se coló en la casilla de al lado");
    assert.equal(e.customData.pizarraTabla.celdas[1][0].resaltados, undefined);
    assert.equal(await cuantos(pag), 1, "el trazo no se fue");
    const m = await medirBorde(pag, { x: 420 + 160, y: y - 12, width: 160, height: 24 }, celda.resaltados[0].color, 0);
    const delta = m.derRes - m.derLetra;
    await pag.screenshot({ path: `${S}/sub-03-tabla.png`, clip: { x: 380, y: 160, width: 600, height: 200 } });
    assert.ok(delta >= -1.2 && delta <= 3.5, `el color acaba ${delta.toFixed(2)} px respecto a la letra`);
    return `Δ = ${delta.toFixed(2)} px · resaltados ${JSON.stringify(celda.resaltados)}`;
  });

  await prueba("TABLA: media casilla (hasta media palabra), y una raya por varias casillas de la fila", async () => {
    const [t] = await poner(pag, [rect(420, 200, 480, 120, { pizarraTabla: TABLA })]);
    const y = 200 + 90;
    // «Muy bueno (ROI).»: una raya desde el principio de su texto hasta ~ la mitad
    await raya(pag, 420 + 320 + 2, y, 420 + 320 + 60, y);
    let e = await piezas(t.id);
    const c = e.customData.pizarraTabla.celdas[1][2];
    assert.ok(c.resaltados?.length === 1, JSON.stringify(c));
    assert.equal(c.resaltados[0].desde, 0);
    assert.ok(c.resaltados[0].hasta > 2 && c.resaltados[0].hasta < "Muy bueno (ROI).".length, `hasta ${c.resaltados[0].hasta}`);
    // ahora de un lado a otro de las tres casillas de la fila 2
    await poner(pag, [rect(420, 200, 480, 120, { pizarraTabla: TABLA })]);
    await raya(pag, 420 + 4, y, 420 + 480 - 4, y);
    e = await piezas((await primero("rectangle")).id);
    const fila = e.customData.pizarraTabla.celdas[1];
    assert.deepEqual(fila.map((x) => x.resaltados?.[0]?.hasta), ["engagement".length, "más del 5 %)".length, "Muy bueno (ROI).".length]);
    return `media: 0..${c.resaltados[0].hasta} de 16 · fila entera: ${fila.map((x) => x.resaltados?.[0]?.hasta).join(", ")}`;
  });

  await prueba("TABLA: Ctrl+Z quita el resaltado; el SVG exportado lo lleva", async () => {
    const [t] = await poner(pag, [rect(420, 200, 480, 120, { pizarraTabla: TABLA })]);
    const y = 200 + 90;
    await raya(pag, 420 + 160 + 2, y, 420 + 320 - 2, y);
    const color = (await piezas(t.id)).customData.pizarraTabla.celdas[1][1].resaltados[0].color;
    const svg = await pag.evaluate(async () => {
      const s = await window.__pizarraHerramientas.exportToSvg({ elements: window.__pizarra.getSceneElements(), appState: { exportBackground: true }, files: null });
      return s.outerHTML;
    });
    assert.ok(svg.toLowerCase().includes(color.toLowerCase()), "el SVG no lleva el color del resaltado");
    await pag.keyboard.press("Control+z");
    await dormir(500);
    const tras = await piezas(t.id);
    assert.equal(tras.customData.pizarraTabla.celdas[1][1].resaltados, undefined, "Ctrl+Z no quitó el resaltado");
    return "SVG con el color; Ctrl+Z lo quita";
  });

  const GRAFICO = {
    tipo: "barras",
    datos: [{ etiqueta: "Enero", valor: 12 }, { etiqueta: "Febrero (ROI).", valor: 19 }, { etiqueta: "Marzo", valor: 15 }],
    colores: ["#1971c2"],
    valores: true,
  };
  await prueba("GRÁFICO: una raya por las etiquetas de abajo las resalta enteras (con «).»); también un título de leyenda", async () => {
    const [g] = await poner(pag, [rect(420, 200, 480, 260, { pizarraGrafico: GRAFICO })]);
    assert.ok(g);
    const tam = 15.6; // 260 × 0,06
    const y = 200 + 260 - tam * 0.9;
    await raya(pag, 420 + 30, y, 420 + 480 - 4, y);
    const e = await piezas(g.id);
    const r = e.customData.pizarraGrafico.resaltados;
    assert.ok(r, "sin resaltados");
    const claves = Object.keys(r).sort();
    assert.deepEqual(claves, ["etiqueta:0", "etiqueta:1", "etiqueta:2"], JSON.stringify(r));
    assert.deepEqual(r["etiqueta:1"].tramos.map((t) => [t.desde, t.hasta]), [[0, "Febrero (ROI).".length]]);
    // las etiquetas de abajo se dibujan al 80 % de opacidad, y el resaltado con ellas
    const m = await medirBorde(pag, { x: 420, y: y - 8, width: 480, height: 16 }, r["etiqueta:2"].tramos[0].color, 0, 0.8);
    const delta = m.derRes - m.derLetra;
    await pag.screenshot({ path: `${S}/sub-04-grafico.png`, clip: { x: 380, y: 160, width: 600, height: 340 } });
    assert.ok(delta >= -1.2 && delta <= 3.5, `el color acaba ${delta.toFixed(2)} px respecto a la letra`);
    return `claves ${claves.join(", ")} · Δ = ${delta.toFixed(2)} px`;
  });

  await prueba("GRÁFICO: «Quitar resaltado» desde su ⋯ lo quita (UN paso de deshacer)", async () => {
    const e0 = await primero("rectangle");
    // con una herramienta de dibujo puesta no sale la barra de encima: Selección
    await pag.evaluate(() => window.__pizarra.setActiveTool({ type: "selection" }));
    await pag.evaluate((id) => window.__pizarra.updateScene({ appState: { selectedElementIds: { [id]: true } } }), e0.id);
    await dormir(600);
    await pag.locator('button[aria-label="Más"]').first().click();
    await dormir(300);
    await pag.locator('.pizarra-barra-forma__menu button:has-text("Quitar resaltado")').click();
    await dormir(600);
    const e = await piezas(e0.id);
    assert.equal(e.customData.pizarraGrafico.resaltados, undefined, "seguía con resaltados");
    await pag.keyboard.press("Control+z");
    await dormir(500);
    const vuelto = await piezas(e0.id);
    assert.ok(vuelto.customData.pizarraGrafico.resaltados, "Ctrl+Z no lo devolvió");
    return "quitado y devuelto con 1 Ctrl+Z";
  });

  const grupo = async (nombre) => {
    // vuelve el lápiz (la prueba anterior dejó la Selección puesta)
    await pag.evaluate(() => window.__pizarra.setActiveTool({ type: "freedraw" }));
    await poner(pag, [
      { type: "rectangle", id: "hijo", x: 440, y: 320, width: 200, height: 100, strokeColor: "#1b1b1f", backgroundColor: "#c6dcff", roughness: 0 },
      { type: "frame", x: 420, y: 300, width: 500, height: 200, name: nombre, children: ["hijo"] },
    ]);
    return pag.evaluate(() => {
      const f = window.__pizarra.getSceneElements().find((x) => x.type === "frame");
      return f ? JSON.parse(JSON.stringify(f)) : null;
    });
  };
  const nombreEnPantalla = () => pag.evaluate(() => {
    const r = document.querySelector(".pizarra-grupo-nombre__texto")?.getBoundingClientRect();
    return r ? { x: r.left, y: r.top, w: r.width, h: r.height } : null;
  });
  const rayaPantalla = async (x1, y, x2) => {
    await pag.mouse.move(x1, y);
    await pag.mouse.down();
    for (let i = 1; i <= 20; i++) await pag.mouse.move(x1 + ((x2 - x1) * i) / 20, y);
    await pag.mouse.up();
    await dormir(900);
  };

  await prueba("GRUPO desplegado: una raya por su nombre (empezando en el lienzo) lo resalta entero, en el DOM", async () => {
    const f = await grupo("Ideas (ROI).");
    assert.ok(f, "no se creó el grupo");
    await dormir(500);
    const n = await nombreEnPantalla();
    assert.ok(n, "el nombre no está en pantalla");
    await rayaPantalla(n.x - 8, n.y + n.h / 2, n.x + n.w + 4);
    const e = await piezas(f.id);
    const r = e.customData?.pizarraGrupo?.resaltado;
    assert.ok(r, `sin resaltado: ${JSON.stringify(e.customData)}`);
    assert.deepEqual(r.tramos.map((t) => [t.desde, t.hasta]), [[0, "Ideas (ROI).".length]]);
    await dormir(400);
    const dom = await pag.evaluate(() => [...document.querySelectorAll(".pizarra-grupo-nombre__texto span[style*='position: relative']")].map((s) => s.textContent));
    assert.deepEqual(dom, ["Ideas (ROI)."], `trozos resaltados en el DOM: ${JSON.stringify(dom)}`);
    assert.equal(await cuantos(pag), 2, "el trazo no se fue");
    await pag.screenshot({ path: `${S}/sub-05-grupo.png`, clip: { x: 380, y: 250, width: 600, height: 280 } });
    return `tramos ${JSON.stringify(r.tramos)}`;
  });

  await prueba("GRUPO desplegado: el trazo que EMPIEZA encima del nombre también lo resalta (media palabra: «Ideas»)", async () => {
    const f = await grupo("Ideas (ROI).");
    await dormir(500);
    const n = await nombreEnPantalla();
    await rayaPantalla(n.x + 1, n.y + n.h / 2, n.x + 36);
    const e = await piezas(f.id);
    const r = e.customData?.pizarraGrupo?.resaltado;
    assert.ok(r, `sin resaltado: ${JSON.stringify(e.customData)}`);
    assert.equal(r.tramos[0].desde, 0);
    assert.ok(r.tramos[0].hasta >= 2 && r.tramos[0].hasta <= 6, `hasta ${r.tramos[0].hasta}`);
    return `0..${r.tramos[0].hasta}`;
  });

  await prueba("GRUPO plegado (carpeta): la raya por su nombre lo resalta y el color llega a la última letra", async () => {
    const f = await grupo("Ideas (ROI).");
    await pag.evaluate((id) => window.__pizarra.pizarraPlegarGrupo(id, true), f.id);
    await dormir(700);
    const e0 = await piezas(f.id);
    // la carpeta: el nombre a 22/180 del ancho, base a 66/120 del alto; letra de 16/120 del alto
    const k = e0.width / 180;
    const h = e0.height / 120;
    const base = e0.y + 66 * h;
    // lo que mide su nombre con la letra de la carpeta (la misma que se dibuja)
    const ancho = await pag.evaluate(([letra]) => {
      const c = document.createElement("canvas").getContext("2d");
      c.font = `500 ${letra}px Assistant, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif`;
      return c.measureText("Ideas (ROI).").width;
    }, [16 * h]);
    const x1 = e0.x + 22 * k - 6, x2 = e0.x + 22 * k + ancho + 8;
    await raya(pag, x1, base - 5 * h, x2, base - 5 * h);
    const e = await piezas(f.id);
    const r = e.customData?.pizarraGrupo?.resaltado;
    assert.ok(r, `sin resaltado: ${JSON.stringify(e.customData)}`);
    assert.deepEqual(r.tramos.map((t) => [t.desde, t.hasta]), [[0, "Ideas (ROI).".length]]);
    const m = await medirBorde(pag, { x: e0.x, y: base - 16 * h, width: e0.width, height: 22 * h }, r.tramos[0].color, 0);
    await pag.screenshot({ path: `${S}/sub-06-carpeta.png`, clip: { x: 380, y: 250, width: 600, height: 280 } });
    assert.ok(m.izqRes !== null, "no se ve el color en la carpeta");
    // el color llega justo a donde llega el nombre (la «letra» de la medida de arriba incluye el «+» de la carpeta)
    const esperado = e0.x + 22 * k + ancho;
    assert.ok(Math.abs(m.derRes - esperado) <= 2, `el color acaba en ${m.derRes.toFixed(1)} y el nombre en ${esperado.toFixed(1)}`);
    return `color de ${m.izqRes.toFixed(1)} a ${m.derRes.toFixed(1)} px; el nombre acaba en ${esperado.toFixed(1)}`;
  });

  await prueba("GRUPO: «Quitar resaltado» desde su ⋯; el SVG del grupo plegado y del desplegado lleva el color", async () => {
    const f = await primero("frame");
    const color = (await piezas(f.id)).customData.pizarraGrupo.resaltado.tramos[0].color;
    const svgPlegado = await pag.evaluate(async () => (await window.__pizarraHerramientas.exportToSvg({ elements: window.__pizarra.getSceneElements(), appState: { exportBackground: true }, files: null })).outerHTML);
    assert.ok(svgPlegado.toLowerCase().includes(`fill="${color.toLowerCase()}"`), "la carpeta exportada no lleva el color");
    await pag.evaluate((id) => window.__pizarra.pizarraPlegarGrupo(id, false), f.id);
    await dormir(600);
    const svgAbierto = await pag.evaluate(async () => (await window.__pizarraHerramientas.exportToSvg({ elements: window.__pizarra.getSceneElements(), appState: { exportBackground: true }, files: null })).outerHTML);
    assert.ok(svgAbierto.toLowerCase().includes(color.toLowerCase()), "el nombre exportado no lleva el color");
    await pag.evaluate(() => window.__pizarra.setActiveTool({ type: "selection" }));
    await pag.evaluate((id) => window.__pizarra.updateScene({ appState: { selectedElementIds: { [id]: true } } }), f.id);
    await dormir(600);
    await pag.locator('button[aria-label="Más"]').first().click();
    await dormir(300);
    await pag.locator('.pizarra-barra-forma__menu button:has-text("Quitar resaltado")').click();
    await dormir(600);
    const e = await piezas(f.id);
    assert.equal(e.customData?.pizarraGrupo?.resaltado, undefined, "seguía resaltado");
    return "SVG con el color (plegado y desplegado); quitado desde el ⋯";
  });

  assert.deepEqual(pag.errores, [], pag.errores.join("\n"));
  await pag.context().close();
}

await nav.close();
const mal = resultados.filter(([e]) => e === "FALLA").length;
console.log(resultados.map(([e, n]) => `${e === "OK" ? "✔" : "✘"} ${n}`).join("\n"));
console.log(`\n${resultados.length - mal} bien, ${mal} mal`);
process.exit(mal ? 1 : 0);
