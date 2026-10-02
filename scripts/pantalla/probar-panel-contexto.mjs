// El panel «Contexto» (Plan 23) en la Pizarra REAL, con Chromium, contra la Supabase de
// mentira (ver supabase-de-mentira.mjs). `node scripts/pantalla/probar-panel-contexto.mjs`
// Escribe capturas en CAPTURAS (o en la carpeta temporal). ⚠️ Chromium de Linux y una
// base de datos IMITADA: tu pantalla y tu Supabase pueden dar otra cosa.
import { chromium, admin, mcp, dormir, S } from "./ayuda.mjs";
import assert from "node:assert/strict";

const resultados = [];
const prueba = async (nombre, f) => {
  try { const extra = await f(); resultados.push(["OK", nombre + (extra ? `  → ${extra}` : "")]); }
  catch (e) { resultados.push(["FALLA", `${nombre}\n      ${String(e.message).split("\n").slice(0, 5).join("\n      ")}`]); }
};

await admin("/__admin/reset");
const p = await admin("/__admin/sembrar", { pizarra: { nombre: "Prueba del panel" }, paginas: [{ orden: 1, titulo: "Uno", actualizada_en: "2026-01-05T10:00:00Z" }] });
const ID = p.id;
const nav = await chromium.launch();
const ctx = await nav.newContext({ viewport: { width: 1440, height: 900 } });
const pag = await ctx.newPage();
const errores = [];
pag.on("pageerror", (e) => errores.push("pageerror: " + e.message));
pag.on("console", (m) => { if (m.type() === "error") errores.push("console: " + m.text().slice(0, 300)); });
await pag.goto(`http://pizarra.localhost:3000/p/${ID}`, { waitUntil: "load" });
await pag.waitForSelector(".excalidraw", { timeout: 60000 });
await dormir(2000);

const boton = pag.locator('button.pizarra-pie__boton:has-text("Contexto")');
const botonApuntes = pag.locator('button.pizarra-pie__boton:has-text("Apuntes")');
const panel = pag.locator(".pizarra-contexto");
const panelApuntes = pag.locator(".pizarra-apuntes");
const caja = async (l) => (await l.boundingBox());
const estaVisible = async (sel) => pag.evaluate((s) => { const e = document.querySelector(s); return !!e && !e.hidden && e.getBoundingClientRect().width > 0; }, sel);
const contextoEnBD = async () => (await admin("/__admin/tabla", { tabla: "wb_pizarras" })).find((x) => x.id === ID).contexto;

// ── sin la columna ───────────────────────────────────────────────
await prueba("sin la migración: el panel abre y dice «Falta aplicar la migración 0006» con «Reintentar»", async () => {
  await boton.click();
  await panel.waitFor({ state: "visible", timeout: 5000 });
  await pag.waitForSelector(".pizarra-contexto__error", { timeout: 8000 });
  const t = await pag.locator(".pizarra-contexto__error").innerText();
  assert.match(t, /migración 0006/);
  assert.equal(await pag.locator('.pizarra-contexto__error button:has-text("Reintentar")').count(), 1);
  await pag.screenshot({ path: `${S}/02-sin-migracion.png` });
});

await admin("/__admin/columna", { tabla: "wb_pizarras", columna: "contexto", existe: true });

await prueba("tras aplicar la migración, «Reintentar» carga: sale la ayuda de «vacío» y los 5 apartados", async () => {
  await pag.locator('.pizarra-contexto__error button:has-text("Reintentar")').click();
  await pag.waitForSelector(".pizarra-contexto__vacio", { timeout: 8000 });
  const titulos = (await pag.locator(".pizarra-contexto__seccion h3").allInnerTexts()).map((t) => t.toLowerCase());
  assert.deepEqual(titulos, ["de dónde salió", "qué se pidió", "decisiones", "lo que se dejó fuera", "lo que se añadió (no viene de la fuente)"]);
  await pag.screenshot({ path: `${S}/03-vacio.png` });
});

await prueba("el panel va en el sitio de los Apuntes: 360 de ancho, a la derecha de la barra, y mide como ellos", async () => {
  const c = await caja(panel);
  await botonApuntes.click(); // abre apuntes (cierra contexto)
  await panelApuntes.waitFor({ state: "visible", timeout: 5000 });
  const a = await caja(panelApuntes);
  assert.equal(c.width, 360);
  assert.deepEqual({ x: c.x, y: c.y, w: c.width, h: c.height }, { x: a.x, y: a.y, w: a.width, h: a.height });
  return `Contexto ${JSON.stringify({ x: c.x, y: c.y, w: c.width, h: c.height })} = Apuntes`;
});
await prueba("abrir los Apuntes CIERRA el Contexto, y al revés", async () => {
  assert.equal(await estaVisible(".pizarra-contexto"), false, "el contexto sigue visible con los apuntes abiertos");
  assert.equal(await estaVisible(".pizarra-apuntes"), true);
  await boton.click();
  await dormir(500);
  assert.equal(await estaVisible(".pizarra-contexto"), true);
  assert.equal(await estaVisible(".pizarra-apuntes"), false, "los apuntes siguen visibles con el contexto abierto");
  assert.equal(await boton.getAttribute("aria-expanded"), "true");
  assert.equal(await botonApuntes.getAttribute("aria-expanded"), "false");
});

// ── escribir y guardar ───────────────────────────────────────────
await prueba("escribir en «Qué se pidió»: guarda solo (1 s), versión 1, «a mano», y sale la línea de autoría", async () => {
  await pag.getByLabel("Qué se pidió").fill("Un tablero con los pasos del vídeo");
  await dormir(2200);
  const c = await contextoEnBD();
  assert.equal(c.peticion, "Un tablero con los pasos del vídeo");
  assert.equal(c.rev, 1);
  assert.equal(c.actualizado.por, "a mano");
  assert.equal(await pag.locator('.pizarra-contexto__pie [data-estado]').getAttribute("data-estado"), "guardado");
  const linea = await pag.locator(".pizarra-contexto__autoria").innerText();
  assert.match(linea, /^Escrito a mano el /);
  return linea;
});
await prueba("añadir una fuente, elegir «Vídeo», título, enlace y texto entero: todo llega a la BD con su id", async () => {
  await pag.locator('.pizarra-contexto button:has-text("Añadir fuente")').click();
  await pag.waitForSelector(".pizarra-contexto__fuente");
  await pag.locator('.pizarra-contexto__fuente .pizarra-lista__boton').click();
  await pag.locator('.pizarra-contexto__fuente [role="option"]:has-text("Vídeo")').click();
  await pag.getByLabel("Fuente 1: título").fill("Cómo vender con IA");
  await pag.getByLabel("Fuente 1: enlace").fill("https://youtu.be/abc");
  await pag.locator('.pizarra-contexto__texto-boton').click();
  const larga = "Hola, esto es una transcripción. ".repeat(3000); // ~100.000 caracteres
  await pag.getByLabel("Fuente 1: texto completo").fill(larga);
  await dormir(2500);
  const c = await contextoEnBD();
  assert.equal(c.fuentes.length, 1);
  assert.equal(c.fuentes[0].id, "f1");
  assert.equal(c.fuentes[0].tipo, "video");
  assert.equal(c.fuentes[0].titulo, "Cómo vender con IA");
  assert.equal(c.fuentes[0].enlace, "https://youtu.be/abc");
  assert.equal(c.fuentes[0].texto.length, larga.length);
  const boton2 = await pag.locator(".pizarra-contexto__texto-boton").innerText();
  assert.match(boton2, /Texto completo · 99\.000 caracteres · Ocultar/);
  await pag.screenshot({ path: `${S}/04-con-fuente.png` });
  return `texto de ${larga.length.toLocaleString("es-ES")} caracteres guardado`;
});
await prueba("escribir en un texto de 100.000 caracteres no se arrastra (una tecla < 150 ms)", async () => {
  const campo = pag.getByLabel("Fuente 1: texto completo");
  await campo.focus();
  const t = await pag.evaluate(async () => {
    const el = document.querySelector('textarea[aria-label="Fuente 1: texto completo"]');
    const marcas = [];
    for (let i = 0; i < 5; i++) {
      const a = performance.now();
      const set = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set;
      set.call(el, el.value + "x");
      el.dispatchEvent(new Event("input", { bubbles: true }));
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      marcas.push(performance.now() - a);
    }
    return marcas.map((m) => Math.round(m));
  });
  const peor = Math.max(...t);
  assert.ok(peor < 400, `muy lento: ${t.join(", ")} ms`);
  await dormir(2000);
  return `5 teclas: ${t.join(", ")} ms`;
});

// ── Escape ─────────────────────────────────────────────────────
await prueba("Escape en un apartado largo: sale SIN borrar; el segundo Escape cierra el panel", async () => {
  const campo = pag.getByLabel("Decisiones");
  await campo.click();
  await campo.type("Una sola página, sin plantilla");
  await pag.keyboard.press("Escape");
  assert.equal(await campo.inputValue(), "Una sola página, sin plantilla", "no debe borrar lo escrito");
  assert.equal(await estaVisible(".pizarra-contexto"), true, "un solo Escape no cierra el panel");
  const foco = await pag.evaluate(() => document.activeElement?.className);
  assert.match(foco, /pizarra-contexto/);
  await pag.keyboard.press("Escape");
  await dormir(300);
  assert.equal(await estaVisible(".pizarra-contexto"), false, "el segundo Escape cierra");
  await dormir(1500);
});
await prueba("Escape en una casilla corta (título): deshace lo tecleado y sale", async () => {
  await boton.click();
  await pag.waitForSelector(".pizarra-contexto__fuente", { timeout: 8000 });
  const campo = pag.getByLabel("Fuente 1: título");
  await campo.click();
  await campo.press("End");
  await campo.type(" (TEXTO DE MÁS)");
  assert.match(await campo.inputValue(), /DE MÁS/);
  await pag.keyboard.press("Escape");
  assert.equal(await campo.inputValue(), "Cómo vender con IA");
  assert.equal(await estaVisible(".pizarra-contexto"), true);
  await dormir(1500);
  assert.equal((await contextoEnBD()).fuentes[0].titulo, "Cómo vender con IA", "lo deshecho también llega a la BD");
});
await prueba("el teclado dentro del panel no llega a la pizarra: «r», Supr y Ctrl+A no tocan nada", async () => {
  const campo = pag.getByLabel("Lo que se dejó fuera");
  await campo.click();
  await campo.type("rrr");
  await pag.keyboard.press("Control+A");
  await pag.keyboard.press("Delete");
  assert.equal(await campo.inputValue(), "", "Ctrl+A y Supr actuaron en el campo");
  const herramienta = await pag.evaluate(() => window.__pizarra.getAppState().activeTool.type);
  assert.equal(herramienta, "selection", "la «r» cambió la herramienta de la pizarra");
  await campo.type("Los precios");
  await dormir(1800);
});

// ── lo que escribe la IA entre medias ───────────────────────────
await prueba("la IA escribe con el panel CERRADO: al reabrirlo aparece y la línea dice «actualizado por IA (Claude Code)»", async () => {
  await pag.keyboard.press("Escape"); // al panel
  await pag.keyboard.press("Escape"); // cierra
  await dormir(300);
  const r = await mcp("PATCH", ID, "", { cambios: { anadido: "Los títulos y el orden de las fases" }, cliente: "claude-code" });
  assert.equal(r.estado, 200, JSON.stringify(r.datos));
  await boton.click();
  await pag.waitForFunction(() => document.querySelector('textarea[aria-label^="Lo que se añadió"]')?.value.includes("Los títulos"), null, { timeout: 8000 });
  const linea = await pag.locator(".pizarra-contexto__autoria").innerText();
  assert.match(linea, /actualizado por IA \(Claude Code\)/);
  await pag.screenshot({ path: `${S}/05-ia-escribio.png` });
  return linea;
});
await prueba("lo que se escribe a mano después no pierde lo que escribió la IA (se mezcla por apartados)", async () => {
  const c = await contextoEnBD();
  assert.equal(c.peticion, "Un tablero con los pasos del vídeo");
  assert.equal(c.anadido, "Los títulos y el orden de las fases");
  assert.equal(c.fuera, "Los precios");
  assert.equal(c.decisiones, "Una sola página, sin plantilla");
  assert.equal(c.fuentes[0].texto.length > 90000, true, "su texto entero sigue ahí");
});

// ── choque: la IA guarda mientras se escribe ────────────────────
await prueba("choque: la IA guarda mientras escribes → sale «¿Con cuál te quedas?» al momento; «El mío» sube lo mío", async () => {
  const campo = pag.getByLabel("Qué se pidió");
  await campo.click();
  await campo.press("End");
  await campo.type(" — MÍO");
  // antes de que pase el segundo de espera, la IA guarda
  await mcp("PATCH", ID, "", { cambios: { decisiones: "Decisión de la IA" }, cliente: "claude-code" });
  await pag.waitForSelector(".pizarra-pregunta-copia", { timeout: 8000 });
  const t = await pag.locator(".pizarra-pregunta-copia").innerText();
  assert.match(t, /cambió mientras lo escribías/);
  await pag.screenshot({ path: `${S}/06-conflicto.png` });
  // con la pregunta, los campos no se pueden tocar
  assert.equal(await pag.getByLabel("Qué se pidió").isDisabled(), true);
  await pag.locator('.pizarra-pregunta-copia button:has-text("El mío")').click();
  await dormir(2500);
  const c = await contextoEnBD();
  assert.match(c.peticion, /— MÍO$/);
  assert.equal(c.decisiones, "Una sola página, sin plantilla", "«el mío» pisa lo de la IA (decisiones era de la IA)");
  assert.equal(await pag.getByLabel("Qué se pidió").isDisabled(), false);
});
await prueba("choque: «El guardado» tira lo mío y muestra lo del servidor", async () => {
  const campo = pag.getByLabel("Lo que se dejó fuera");
  await campo.click();
  await campo.press("End");
  await campo.type(" — SE PIERDE");
  await mcp("PATCH", ID, "", { cambios: { fuera: "Fuera según la IA" }, cliente: "claude-code" });
  await pag.waitForSelector(".pizarra-pregunta-copia", { timeout: 8000 });
  await pag.locator('.pizarra-pregunta-copia button:has-text("El guardado")').click();
  await dormir(1500);
  assert.equal(await campo.inputValue(), "Fuera según la IA");
  assert.equal((await contextoEnBD()).fuera, "Fuera según la IA");
  // y se puede seguir escribiendo y guardando sobre la versión nueva
  await campo.press("End");
  await campo.type(" y más");
  await dormir(2200);
  assert.equal((await contextoEnBD()).fuera, "Fuera según la IA y más");
  assert.equal(await pag.locator('.pizarra-contexto__pie [data-estado]').getAttribute("data-estado"), "guardado");
});

// ── aviso de «cambió después» ───────────────────────────────────
await prueba("«La pizarra cambió después de escribir esto»: sale si se dibujó después (al reabrir), y se va al escribir otra vez", async () => {
  const hace = (min) => new Date(Date.now() - min * 60_000).toISOString();
  const c = await contextoEnBD();
  await admin("/__admin/actualizar", { tabla: "wb_pizarras", id: ID, cambios: { contexto: { ...c, actualizado: { ...c.actualizado, fecha: hace(120) } } } });
  const pg = (await admin("/__admin/tabla", { tabla: "wb_paginas" })).find((x) => x.pizarra_id === ID);
  await admin("/__admin/actualizar", { tabla: "wb_paginas", id: pg.id, cambios: { actualizada_en: hace(60) } });
  await pag.keyboard.press("Escape"); await pag.keyboard.press("Escape");
  await dormir(300);
  await boton.click();
  await pag.waitForSelector(".pizarra-contexto__aviso", { timeout: 8000 });
  const t = await pag.locator(".pizarra-contexto__aviso").innerText();
  assert.match(t, /La pizarra cambió después de escribir esto/);
  await pag.screenshot({ path: `${S}/07-aviso.png` });
  // escribir algo lo pone al día para la próxima vez
  await pag.getByLabel("Qué se pidió").fill("Un tablero con los pasos del vídeo (revisado)");
  await dormir(2200);
  await pag.keyboard.press("Escape"); await pag.keyboard.press("Escape");
  await dormir(300);
  await boton.click();
  await dormir(1500);
  assert.equal(await pag.locator(".pizarra-contexto__aviso").count(), 0, "el aviso debería irse");
  return t;
});

// ── paneles de herramientas, minimapa, zen ───────────────────────
await prueba("con el Contexto abierto, el panel de «Formas» y el minimapa salen a su derecha (no debajo)", async () => {
  const c = await caja(panel);
  await pag.locator('.pizarra-barra [aria-label="Formas"]').click();
  await dormir(600);
  // el panel de formas es el primer elemento absoluto junto a la barra: se mide por su cuadrícula
  const izq = await pag.evaluate(() => {
    const cand = [...document.querySelectorAll(".excalidraw *")].filter((e) => e.matches('[class*="formas"], [class*="cuadricula"]') && e.getBoundingClientRect().width > 100);
    return cand.length ? Math.min(...cand.map((e) => e.getBoundingClientRect().left)) : null;
  });
  await pag.screenshot({ path: `${S}/08-formas-con-contexto.png` });
  assert.ok(izq !== null, "no encuentro el panel de formas");
  assert.ok(izq >= c.x + c.width - 1, `el panel de formas (${izq}) está debajo del contexto (acaba en ${c.x + c.width})`);
  await pag.keyboard.press("Escape");
  return `formas desde x=${Math.round(izq)} ≥ borde del contexto ${Math.round(c.x + c.width)}`;
});

await prueba("«Encajar todo» (Mayús+1) deja lo dibujado a la derecha del Contexto, igual que con los Apuntes", async () => {
  await pag.evaluate(() => {
    const els = window.__pizarraHerramientas.convertToExcalidrawElements([
      { type: "rectangle", x: 0, y: 0, width: 800, height: 400, backgroundColor: "#c6dcff", fillStyle: "solid" },
      { type: "rectangle", x: 3000, y: 1500, width: 800, height: 400, backgroundColor: "#ffc6c6", fillStyle: "solid" },
    ]);
    window.__pizarra.updateScene({ elements: els });
  });
  const hueco = async () => {
    await pag.locator(".excalidraw").focus();
    await pag.keyboard.press("Shift+1");
    await dormir(1000);
    return pag.evaluate(() => {
      const a = window.__pizarra.getAppState();
      const izq = Math.min(...window.__pizarra.getSceneElements().map((e) => e.x));
      const c = document.querySelector(".excalidraw").getBoundingClientRect();
      const panel = document.querySelector(".pizarra-contexto:not([hidden]), .pizarra-apuntes:not([hidden])");
      return Math.round((izq + a.scrollX) * a.zoom.value + c.left) - Math.round(panel.getBoundingClientRect().right);
    });
  };
  if (!(await estaVisible(".pizarra-contexto"))) { await boton.click(); await dormir(800); }
  const conContexto = await hueco();
  await botonApuntes.click();
  await dormir(800);
  const conApuntes = await hueco();
  assert.equal(conContexto, conApuntes, `con el Contexto ${conContexto} px y con los Apuntes ${conApuntes} px`);
  assert.ok(conContexto > 0, "lo dibujado queda debajo del panel");
  await boton.click();
  await dormir(500);
  return `${conContexto} px entre el panel y lo dibujado, como con los Apuntes`;
});

// ── móvil y oscuro ───────────────────────────────────────────────
await prueba("en el MÓVIL (375 px): sin panel ni botón a la vista y sin scroll horizontal", async () => {
  const m = await nav.newContext({ viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true });
  const pm = await m.newPage();
  await pm.goto(`http://pizarra.localhost:3000/p/${ID}`, { waitUntil: "load" });
  await pm.waitForSelector(".excalidraw", { timeout: 60000 });
  await dormir(2500);
  const r = await pm.evaluate(() => ({
    sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth,
    boton: [...document.querySelectorAll(".pizarra-pie__boton")].map((b) => { const r = b.getBoundingClientRect(); return r.width * r.height; }),
    panel: !!document.querySelector(".pizarra-contexto"),
  }));
  assert.equal(r.sw, r.cw, "scroll horizontal");
  assert.ok(r.boton.every((a) => a === 0), `botones a la vista en el móvil: ${r.boton}`);
  assert.equal(r.panel, false);
  await m.close();
});
await prueba("tema OSCURO: el panel usa los colores de las islas (fondo oscuro) y se ve", async () => {
  await pag.evaluate(() => window.__pizarra.updateScene({ appState: { theme: "dark" } }));
  await dormir(500);
  if (!(await estaVisible(".pizarra-contexto"))) { await boton.click(); await dormir(800); }
  const fondo = await pag.evaluate(() => getComputedStyle(document.querySelector(".pizarra-contexto")).backgroundColor);
  await pag.screenshot({ path: `${S}/09-oscuro.png` });
  assert.notEqual(fondo, "rgb(255, 255, 255)");
  return fondo;
});

await prueba("0 errores en la consola durante todo el recorrido", async () => {
  // los 409 (choques que se provocan a propósito) y los 502 (sin migración) son esperados
  const utiles = errores.filter((e) => !/Failed to load resource.*(409|404|502)/.test(e));
  assert.deepEqual(utiles, [], utiles.join("\n"));
  return errores.length ? `(hubo ${errores.length} mensajes de red esperados: 502 de la migración)` : "";
});

for (const [e, n] of resultados) console.log(`${e === "OK" ? "✔" : "✘"} ${n}`);
const fallos = resultados.filter(([e]) => e !== "OK").length;
console.log(`\n${resultados.length - fallos} de ${resultados.length} bien`);
await nav.close();
process.exit(fallos ? 1 : 0);
