// La comprobación VISUAL de la auditoría (Plan 16, parte 4): «que nada se vea roto al abrirlo».
//
// Se carga en una pestaña de una pizarra de PRUEBAS en `npm run dev` (necesita
// `window.__pizarra`), NUNCA en una de Alejandro:
//
//   node scripts/auditoria/servir.mjs                                  (en otra terminal)
//   // en la consola de la pestaña de pruebas (o con la herramienta del navegador):
//   const v = await import("http://127.0.0.1:3402/visual.mjs?" + Date.now());
//   await v.preparar();          // pone una cosa de cada tipo (si no están ya)
//   v.empezar();                 // corre en segundo plano (la herramienta corta a los 45 s)
//   window.__auditoriaVisual     // el informe, que se va llenando: { estado, hechos, fallos }
//
// Con la cosa elegida en el centro y pegada a cada borde y esquina, abre UNA POR UNA las
// listas, ventanitas y menús de la barra de encima (BarraForma y BarraPieza), y mide:
//   1. que cabe dentro de la pizarra (`.excalidraw`) y de la pantalla;
//   2. que la pizarra no se mueve (el contenedor no se desplaza, la vista no cambia);
//   3. que nada lo tapa (lo que hay encima de cada esquina y del centro es él mismo);
//   4. que lo de dentro no se sale (ancho de dentro = ancho de fuera);
//   5. que las hermanas miden lo mismo (el mismo control, el mismo ancho en todas las barras).
// Solo abre y cierra: no cambia nada de lo dibujado. Las esperas son con `MessageChannel`
// (en una pestaña oculta los relojes van a saltos). Ver CLAUDE.md, «La auditoría».

const PUNTOS_BORDE = 20; // a cuánto del borde se pone la cosa elegida

// ── Ayudas ───────────────────────────────────────────────────────────────────

const turno = () =>
  new Promise((r) => {
    const c = new MessageChannel();
    c.port1.onmessage = () => r();
    c.port2.postMessage(0);
  });
export async function esperar(n = 8) {
  for (let i = 0; i < n; i++) await turno();
}
/** Espera hasta que `cond()` sea verdad (o `ms`); devuelve lo que devolvió. */
export async function hasta(cond, ms = 3000) {
  const fin = performance.now() + ms;
  for (;;) {
    const v = cond();
    if (v) return v;
    if (performance.now() > fin) return null;
    await turno();
  }
}
const api = () => {
  if (!window.__pizarra) throw new Error("Sin window.__pizarra: ¿npm run dev y una pizarra abierta?");
  return window.__pizarra;
};
const H = () => window.__pizarraHerramientas;
const raiz = () => document.querySelector(".excalidraw");
const contenedor = () => document.querySelector(".excalidraw.excalidraw-container") ?? raiz();
const clase = (e) => (e ? `${e.tagName.toLowerCase()}.${String(e.className?.baseVal ?? e.className).trim().split(/\s+/).slice(0, 2).join(".")}` : "nada");
const redondo = (n) => Math.round(n);
const caja = (e) => {
  const r = e.getBoundingClientRect();
  return { x: redondo(r.x), y: redondo(r.y), ancho: redondo(r.width), alto: redondo(r.height) };
};
const escape = () =>
  document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", code: "Escape", bubbles: true, cancelable: true }));

// ── Lo que se mide ───────────────────────────────────────────────────────────

/** Dónde está todo lo que se podría «correr» (para ver si abrir algo lo mueve). */
function foto() {
  const c = contenedor();
  const s = api().getAppState();
  const barra = document.querySelector(".pizarra-barra");
  return {
    contenedor: [c.scrollLeft, c.scrollTop],
    pagina: [document.scrollingElement.scrollLeft, document.scrollingElement.scrollTop],
    vista: [s.scrollX, s.scrollY, s.zoom.value],
    barra: barra ? caja(barra) : null,
  };
}
function comparar(a, b) {
  const cambios = [];
  if (a.contenedor[0] !== b.contenedor[0] || a.contenedor[1] !== b.contenedor[1]) cambios.push(`la pizarra se corrió ${b.contenedor[0] - a.contenedor[0]}, ${b.contenedor[1] - a.contenedor[1]} px`);
  if (a.pagina[0] !== b.pagina[0] || a.pagina[1] !== b.pagina[1]) cambios.push(`la página se corrió ${b.pagina[0] - a.pagina[0]}, ${b.pagina[1] - a.pagina[1]} px`);
  if (a.vista.some((v, i) => Math.abs(v - b.vista[i]) > 0.01)) cambios.push("cambió la vista de la pizarra");
  if (a.barra && b.barra && (a.barra.x !== b.barra.x || a.barra.y !== b.barra.y)) cambios.push("se movió la barra de herramientas");
  return cambios;
}

// Palabras que solo pueden estar en inglés (sin traducir)
const INGLES = /\b(Delete|Copy|Paste|Duplicate|Remove|Close|Cancel|Font|Size|Fill|Stroke|Opacity|Undo|Redo|Align|Unlock|Edit|Background|Width|Height|Arrow|Shape|Library|Search|Export|Save|Reset|Clear|Select|Bold|Italic|Underline|Strikethrough|Left|Right|Center|Top|Bottom|None|Solid|Dashed|Dotted|Thin|Bold)\b/;

/**
 * Las cinco cosas de un elemento abierto. Devuelve la lista de fallos (vacía si está bien).
 * Lo de la franja de abajo (menú de página, lista de grupos) vive FUERA de `.excalidraw`: se
 * mide contra la pantalla (`enPantalla`).
 */
export function medir(el, antes, { enPantalla = false } = {}) {
  const fallos = [];
  const r = el.getBoundingClientRect();
  const c = enPantalla ? { left: 0, top: 0, right: innerWidth, bottom: innerHeight } : raiz().getBoundingClientRect();
  if (r.width === 0 || r.height === 0) return [{ tipo: "vacio", detalle: "mide 0" }];
  // 1. dentro de la pizarra y de la pantalla
  const fuera = {
    izquierda: Math.max(c.left, 0) - r.left,
    derecha: r.right - Math.min(c.right, innerWidth),
    arriba: Math.max(c.top, 0) - r.top,
    abajo: r.bottom - Math.min(c.bottom, innerHeight),
  };
  for (const [lado, px] of Object.entries(fuera)) if (px > 1) fallos.push({ tipo: "se-sale", detalle: `${redondo(px)} px por ${lado}` });
  // 2. que no mueve la pizarra
  if (antes) for (const cambio of comparar(antes, foto())) fallos.push({ tipo: "mueve", detalle: cambio });
  // 3. que nada lo tapa (solo en los puntos que están dentro de la pizarra)
  const puntos = [
    [r.left + 5, r.top + 5],
    [r.right - 5, r.top + 5],
    [r.left + 5, r.bottom - 5],
    [r.right - 5, r.bottom - 5],
    [(r.left + r.right) / 2, (r.top + r.bottom) / 2],
  ];
  for (const [x, y] of puntos) {
    if (x < c.left || x > c.right || y < c.top || y > c.bottom || x > innerWidth || y > innerHeight) continue;
    const encima = document.elementFromPoint(x, y);
    if (encima && !el.contains(encima) && !encima.contains(el)) {
      fallos.push({ tipo: "tapado", detalle: `por ${clase(encima)} en ${redondo(x)}, ${redondo(y)}` });
      break;
    }
  }
  // 4. lo de dentro no se sale a lo ancho
  const estilo = getComputedStyle(el);
  if (el.scrollWidth > el.clientWidth + 1 && estilo.overflowX !== "visible")
    fallos.push({ tipo: "desborda-dentro", detalle: `${el.clientWidth} de ancho con ${el.scrollWidth} dentro` });
  for (const hijo of el.querySelectorAll("button, input, [role=option], [role=menuitem]")) {
    const h = hijo.getBoundingClientRect();
    if (h.width > 0 && (h.right > r.right + 1 || h.left < r.left - 1)) {
      fallos.push({ tipo: "hijo-fuera", detalle: `${clase(hijo)} «${(hijo.getAttribute("aria-label") ?? hijo.textContent ?? "").trim().slice(0, 30)}» se sale ${redondo(Math.max(h.right - r.right, r.left - h.left))} px` });
      break;
    }
  }
  // sin traducir
  const texto = el.innerText ?? "";
  const ingles = texto.match(INGLES);
  if (ingles) fallos.push({ tipo: "ingles", detalle: `«${ingles[0]}»` });
  return fallos;
}

// ── Preparar: una cosa de cada tipo ──────────────────────────────────────────

const CASOS = {
  // (Plan 17: toda forma lleva `customData.pizarraTexto`; una pieza o una silueta, no cuentan)
  forma: (e, t) =>
    e.type === "rectangle" &&
    e.strokeColor !== "transparent" &&
    !e.customData?.pizarraSilueta &&
    !e.customData?.pizarraIcono &&
    !e.customData?.pizarraGrafico &&
    !e.customData?.pizarraTabla &&
    t.some((x) => x.containerId === e.id),
  "forma-dibujo": (e) => e.type === "line" && !!e.customData?.pizarraForma,
  elipse: (e, t) => e.type === "ellipse" && t.some((x) => x.containerId === e.id),
  rombo: (e) => e.type === "diamond",
  // Plan 17: ya no hay notas; su sitio, un pósit (un cuadrado sin borde)
  nota: (e) => e.type === "rectangle" && e.strokeColor === "transparent" && e.backgroundColor !== "transparent",
  texto: (e) => e.type === "text" && !e.containerId,
  "flecha-texto": (e, t) => e.type === "arrow" && t.some((x) => x.containerId === e.id),
  flecha: (e, t) => e.type === "arrow" && !t.some((x) => x.containerId === e.id),
  grupo: (e) => e.type === "frame",
  trazo: (e) => e.type === "freedraw",
  imagen: (e) => e.type === "image" && !e.customData,
  ficha: (e) => e.type === "image" && !!e.customData?.pizarraAdjunto,
  icono: (e) => !!e.customData?.pizarraIcono,
  grafico: (e) => !!e.customData?.pizarraGrafico,
  tabla: (e) => !!e.customData?.pizarraTabla,
};

/** Los ids de cada caso en la escena de ahora (y las mezclas). */
export function casos() {
  const els = api().getSceneElements();
  const textos = els.filter((e) => e.type === "text");
  const res = {};
  for (const [nombre, es] of Object.entries(CASOS)) {
    const e = els.find((x) => !x.locked && !x.frameId && es(x, textos));
    if (e) res[nombre] = [e.id];
  }
  if (res.forma && res.texto && res.flecha) res.mezcla = [res.forma[0], res.texto[0], res.flecha[0]];
  if (res.forma && res.nota) res["nota-forma"] = [res.forma[0], res.nota[0]];
  const tablas = els.filter((x) => !!x.customData?.pizarraTabla).map((x) => x.id);
  if (tablas.length > 1) res["dos-tablas"] = tablas.slice(0, 2);
  return res;
}

const uuid = () => crypto.randomUUID();

/** Un PNG de prueba (un cuadro de color) como dataURL. */
function pngDePrueba(color = "#4a90d9") {
  const c = document.createElement("canvas");
  c.width = 120;
  c.height = 80;
  const g = c.getContext("2d");
  g.fillStyle = color;
  g.fillRect(0, 0, 120, 80);
  return c.toDataURL("image/png");
}

/** Mueve la vista para que el centro de lo que se ve sea (x, y) de la pizarra, a zoom 1. */
function centrarEn(x, y) {
  const s = api().getAppState();
  api().updateScene({ appState: { zoom: { value: 1 }, scrollX: s.width / 2 - x, scrollY: s.height / 2 - y } });
}

async function pulsar(etiqueta, dentro = document) {
  const b = await hasta(() => dentro.querySelector(`button[aria-label="${etiqueta}"]`));
  if (!b) throw new Error(`No encuentro el botón «${etiqueta}»`);
  b.click();
  await esperar(10);
  return b;
}

/**
 * Pone, en la pizarra de PRUEBAS, lo que falte: formas, nota, texto, flechas, grupo, trazo,
 * imagen y ficha (a mano, con `convertToExcalidrawElements`) y tabla, gráfico e icono (con sus
 * botones de «Más elementos», como un usuario). Separadas, en una rejilla de 520 px.
 */
export async function preparar() {
  const a = api();
  const c = casos();
  const nuevos = [];
  const pizarra = location.pathname.split("/").pop();
  const celda = (i) => ({ x: (i % 5) * 520, y: Math.floor(i / 5) * 520 });
  let i = 0;
  const sitio = () => celda(i++);
  const base = { roughness: 0, strokeColor: "#1b1b1f", strokeWidth: 2 };
  if (!c.forma || !c.elipse || !c["flecha-texto"]) {
    const r = { id: uuid(), type: "rectangle", ...sitio(), width: 200, height: 100, ...base, label: { text: "Rectángulo con texto" } };
    const o = { id: uuid(), type: "ellipse", ...sitio(), width: 180, height: 110, ...base, label: { text: "Óvalo" } };
    nuevos.push(r, o);
    nuevos.push({ type: "arrow", x: r.x + 210, y: r.y + 50, width: 300, height: 0, ...base, start: { id: r.id }, end: { id: o.id }, label: { text: "flecha" } });
  } else i += 2;
  if (!c.rombo) nuevos.push({ type: "diamond", ...sitio(), width: 160, height: 110, ...base });
  else i++;
  if (!c.texto) nuevos.push({ type: "text", ...sitio(), text: "Texto suelto con varias palabras", fontSize: 24, fontFamily: 17, ...base });
  else i++;
  if (!c.flecha) {
    const p = sitio();
    nuevos.push({ type: "arrow", x: p.x, y: p.y + 60, width: 260, height: 0, ...base });
  } else i++;
  if (!c.nota) {
    const p = sitio();
    nuevos.push({
      type: "rectangle", ...p, width: 200, height: 200, backgroundColor: "#fff3a3", fillStyle: "solid",
      strokeColor: "transparent", strokeWidth: 1, roughness: 0, roundness: { type: 3, value: 6 },
      label: { text: "Una nota", strokeColor: "#1b1b1f", fontFamily: 17 },
    });
  } else i++;
  if (!c.grupo) {
    const p = sitio();
    const d1 = { id: uuid(), type: "rectangle", x: p.x + 24, y: p.y + 40, width: 120, height: 80, ...base };
    const d2 = { id: uuid(), type: "rectangle", x: p.x + 180, y: p.y + 40, width: 120, height: 80, ...base };
    nuevos.push(d1, d2, { type: "frame", children: [d1.id, d2.id], name: "Grupo de prueba" });
  } else i++;
  // el trazo: `convertToExcalidrawElements` no sabe hacerlos (sale sin id ni medidas y la
  // página entera se cae: medido en la auditoría 3). Se hace una línea y se pasa a trazo
  const trazos = [];
  if (!c.trazo) {
    const p = sitio();
    const puntos = Array.from({ length: 40 }, (_, k) => [k * 6, Math.round(Math.sin(k / 4) * 30)]);
    trazos.push({ type: "line", x: p.x, y: p.y + 60, points: puntos, ...base, strokeWidth: 1 });
  } else i++;
  const archivos = [];
  if (!c.imagen) {
    const p = sitio();
    const fileId = uuid().replace(/-/g, "");
    archivos.push({ id: fileId, dataURL: pngDePrueba(), mimeType: "image/png", created: Date.now() });
    nuevos.push({ type: "image", ...p, width: 240, height: 160, fileId, status: "saved" });
  } else i++;
  if (!c.ficha) {
    const p = sitio();
    nuevos.push({
      type: "image", ...p, width: 200, height: 186, fileId: uuid().replace(/-/g, ""), status: "saved",
      customData: { pizarraAdjunto: { v: 1, tipo: "documento", pizarra, archivo: `adjunto-${uuid()}.pdf`, nombre: "prueba.pdf", bytes: 1000, paginas: 3 } },
    });
  } else i++;
  if (nuevos.length || trazos.length) {
    if (archivos.length) a.addFiles(archivos);
    const hechos = nuevos.length ? H().convertToExcalidrawElements(nuevos, { regenerateIds: false }) : [];
    const aTrazo = H()
      .convertToExcalidrawElements(trazos, { regenerateIds: true })
      .map((l) => {
        const xs = l.points.map((q) => q[0]);
        const ys = l.points.map((q) => q[1]);
        const t = { ...l, type: "freedraw", pressures: [], simulatePressure: true, lastCommittedPoint: null };
        for (const k of ["startBinding", "endBinding", "startArrowhead", "endArrowhead", "polygon"]) delete t[k];
        return { ...t, width: Math.max(...xs) - Math.min(...xs), height: Math.max(...ys) - Math.min(...ys) };
      });
    a.pizarraReemplazarConHistorial([...a.getSceneElementsIncludingDeleted(), ...hechos, ...aTrazo]);
    await esperar(20);
  }
  // tabla, gráfico e icono: como un usuario, con «Más elementos», en un hueco
  const piezas = [
    ["tabla", "Tabla"],
    ["grafico", "Gráfico"],
  ];
  for (const [clave, fila] of piezas) {
    if (casos()[clave]) continue;
    const p = celda(10 + piezas.findIndex(([k]) => k === clave));
    centrarEn(p.x + 180, p.y + 120);
    await esperar(10);
    await pulsar("Más elementos");
    const boton = await hasta(() => [...document.querySelectorAll(".pizarra-mas .pizarra-adjuntar__fila")].find((b) => b.textContent.includes(fila)));
    boton?.click();
    await hasta(() => casos()[clave], 5000);
  }
  if (!casos().icono) {
    const p = celda(12);
    centrarEn(p.x + 24, p.y + 24);
    await esperar(10);
    await pulsar("Más elementos");
    const fila = await hasta(() => [...document.querySelectorAll(".pizarra-mas .pizarra-adjuntar__fila")].find((b) => b.textContent.includes("Iconos")));
    fila?.click();
    const icono = await hasta(() => document.querySelector('.pizarra-iconos__rejilla [role="option"], .pizarra-iconos__rejilla button'), 8000);
    icono?.click();
    await hasta(() => casos().icono, 5000);
    escape();
  }
  api().updateScene({ appState: { selectedElementIds: {}, activeTool: { ...api().getAppState().activeTool, type: "selection" } } });
  await esperar(10);
  return Object.keys(casos());
}

// ── Colocar la cosa elegida ──────────────────────────────────────────────────

const POSICIONES = ["centro", "arriba", "abajo", "izquierda", "derecha", "arriba-izquierda", "arriba-derecha", "abajo-izquierda", "abajo-derecha"];

function envolvente(ids) {
  const els = api().getSceneElements().filter((e) => ids.includes(e.id));
  const xs = [];
  const ys = [];
  for (const e of els) {
    if (e.points) {
      for (const [px, py] of e.points) {
        xs.push(e.x + px);
        ys.push(e.y + py);
      }
    } else {
      xs.push(e.x, e.x + e.width);
      ys.push(e.y, e.y + e.height);
    }
  }
  return { x: Math.min(...xs), y: Math.min(...ys), ancho: Math.max(...xs) - Math.min(...xs), alto: Math.max(...ys) - Math.min(...ys) };
}

/** Pone lo elegido en `posicion` de la pizarra que se ve (a zoom 1). */
function colocar(ids, posicion) {
  const s = api().getAppState();
  const b = envolvente(ids);
  const izquierdaLibre = 80; // la barra de herramientas (64) + 16
  let x = (s.width - b.ancho) / 2;
  let y = (s.height - b.alto) / 2;
  if (posicion.includes("arriba")) y = PUNTOS_BORDE;
  if (posicion.includes("abajo")) y = s.height - b.alto - PUNTOS_BORDE;
  if (posicion.includes("izquierda")) x = izquierdaLibre;
  if (posicion.includes("derecha")) x = s.width - b.ancho - PUNTOS_BORDE;
  api().updateScene({ appState: { zoom: { value: 1 }, scrollX: x - b.x, scrollY: y - b.y } });
}

// ── Recorrer ─────────────────────────────────────────────────────────────────

const informe = () => window.__auditoriaVisual;
function apuntar(donde, fallos) {
  for (const f of fallos) informe().fallos.push({ ...donde, ...f });
}

/** Lo abierto por el control `boton` de la barra, o null. */
function abiertoPor(boton, barra) {
  if (boton.getAttribute("aria-haspopup") === "listbox" || boton.classList.contains("pizarra-tamano__boton"))
    return boton.closest(".pizarra-tamano")?.querySelector(".pizarra-tamano__lista") ?? null;
  return barra.querySelector(".pizarra-barra-forma__ventanita");
}

async function recorrerBarra(caso, posicion) {
  const barra = await hasta(() => document.querySelector(".pizarra-barra-forma"), 2000);
  const donde = { caso, posicion };
  if (!barra) {
    apuntar(donde, [{ tipo: "sin-barra", detalle: "no sale la barra de encima" }]);
    return;
  }
  apuntar({ ...donde, control: "(la barra)" }, medir(barra, null));
  const etiquetas = [...barra.querySelectorAll("button[aria-expanded]")].map((b) => b.getAttribute("aria-label"));
  for (const etiqueta of etiquetas) {
    const actual = document.querySelector(".pizarra-barra-forma");
    const boton = actual && [...actual.querySelectorAll("button[aria-expanded]")].find((b) => b.getAttribute("aria-label") === etiqueta);
    if (!boton) continue;
    if (boton.getAttribute("aria-disabled") === "true" || boton.disabled) continue;
    const antes = foto();
    boton.click();
    const abierto = await hasta(() => boton.getAttribute("aria-expanded") === "true" && abiertoPor(boton, actual), 3000);
    const aqui = { ...donde, control: etiqueta };
    informe().hechos++;
    if (!abierto) {
      apuntar(aqui, [{ tipo: "no-abre", detalle: "el botón no abre nada en 3 s" }]);
      continue;
    }
    await esperar(6);
    apuntar(aqui, medir(abierto, antes));
    informe().anchos.push({ control: etiqueta, caso, ancho: redondo(abierto.getBoundingClientRect().width) });
    // una lista: la elegida, a la vista dentro de ella
    if (abierto.getAttribute("role") === "listbox") {
      const elegida = abierto.querySelector('[aria-selected="true"]');
      if (elegida) {
        const l = abierto.getBoundingClientRect();
        const e = elegida.getBoundingClientRect();
        if (e.top < l.top - 1 || e.bottom > l.bottom + 1) apuntar(aqui, [{ tipo: "elegida-oculta", detalle: "la opción elegida no se ve al abrir" }]);
      }
    }
    escape();
    const cerrado = await hasta(() => boton.getAttribute("aria-expanded") !== "true", 2000);
    if (!cerrado) {
      apuntar(aqui, [{ tipo: "no-cierra", detalle: "Escape no la cierra" }]);
      boton.click();
      await esperar(10);
    }
    const despues = foto();
    for (const cambio of comparar(antes, despues)) apuntar(aqui, [{ tipo: "mueve-al-cerrar", detalle: cambio }]);
  }
}

/** Corre todos los casos en todas las posiciones (en segundo plano). */
export async function correr({ solo, posiciones = POSICIONES } = {}) {
  const lista = casos();
  window.__auditoriaVisual = { estado: "corriendo", empezado: new Date().toISOString(), hechos: 0, fallos: [], anchos: [], casos: Object.keys(lista) };
  try {
    for (const [caso, ids] of Object.entries(lista)) {
      if (solo && !solo.includes(caso)) continue;
      for (const posicion of posiciones) {
        informe().ahora = `${caso} · ${posicion}`;
        api().updateScene({ appState: { selectedElementIds: {}, contextMenu: null } });
        await esperar(4);
        colocar(ids, posicion);
        await esperar(4);
        api().updateScene({ appState: { selectedElementIds: Object.fromEntries(ids.map((id) => [id, true])) } });
        await esperar(12);
        await recorrerBarra(caso, posicion);
      }
    }
    // las hermanas: un mismo control, el mismo ancho en todas las barras
    const porControl = {};
    for (const { control, ancho } of informe().anchos) (porControl[control] ??= new Set()).add(`${ancho}`);
    for (const [control, anchos] of Object.entries(porControl))
      if (anchos.size > 1) informe().fallos.push({ caso: "(varios)", posicion: "-", control, tipo: "hermanas-distintas", detalle: `anchos: ${[...anchos].join(", ")}` });
    informe().estado = "hecho";
  } catch (error) {
    informe().estado = "error";
    informe().error = String(error?.stack ?? error);
  } finally {
    api().updateScene({ appState: { selectedElementIds: {} } });
  }
  return informe();
}

/** Empieza sin esperar (la herramienta del navegador corta a los 45 s). */
export function empezar(opciones) {
  correr(opciones);
  return "empezado: mira window.__auditoriaVisual";
}

// ── Lo demás que se abre: paneles, ☰, clic derecho, página, Apuntes, grupos, letreros ──

const visible = (e) => !!e && e.getBoundingClientRect().width > 0 && getComputedStyle(e).display !== "none" && getComputedStyle(e).visibility !== "hidden";
const PANELES = [
  ["Dibujo", ".pizarra-estuche:not(.pizarra-laser)", 226],
  ["Formas", ".pizarra-formas.pizarra-formas--con-estilo, .pizarra-formas:not(.pizarra-flechas):not(.pizarra-unir__menu)", 226],
  ["Flecha", ".pizarra-formas.pizarra-flechas:not(.pizarra-borrador)", 226],
  ["Borrador", ".pizarra-borrador", 226],
  ["Adjuntar", ".pizarra-adjuntar:not(.pizarra-mas)", 226],
  ["Redes sociales", ".pizarra-redes", 226],
  ["Láser", ".pizarra-estuche.pizarra-laser", 226],
  ["Más elementos", ".pizarra-mas", 226],
];

/** Mide lo abierto y además que no se salga de `dentroDe` (la caja que lo recorta). */
function medirEn(el, antes, dentroDe) {
  const fallos = medir(el, antes);
  if (dentroDe) {
    const r = el.getBoundingClientRect();
    const d = dentroDe.getBoundingClientRect();
    const px = Math.max(d.left - r.left, r.right - d.right, d.top - r.top, r.bottom - d.bottom);
    if (px > 1) fallos.push({ tipo: "recortado", detalle: `${redondo(px)} px fuera de ${clase(dentroDe)}, que lo recorta` });
  }
  return fallos;
}

async function elegirHerramienta(nombre) {
  document.querySelector(`.pizarra-barra button[aria-label="${nombre}"]`)?.click();
  await esperar(10);
}

/** Los 8 paneles de la barra de herramientas (y el de iconos, dentro de «Más»). */
async function paneles() {
  for (const [boton, selector, ancho] of PANELES) {
    await elegirHerramienta("Selección");
    const antes = foto();
    await elegirHerramienta(boton);
    const panel = await hasta(() => [...document.querySelectorAll(selector)].find(visible), 2000);
    const donde = { caso: "panel", posicion: "-", control: boton };
    informe().hechos++;
    if (!panel) {
      apuntar(donde, [{ tipo: "no-abre", detalle: "el panel no sale" }]);
      continue;
    }
    await esperar(6);
    apuntar(donde, medir(panel, antes));
    const a = redondo(panel.getBoundingClientRect().width);
    if (Math.abs(a - ancho) > 1) apuntar(donde, [{ tipo: "hermanas-distintas", detalle: `mide ${a} de ancho (los paneles, ${ancho})` }]);
    if (boton === "Más elementos") {
      const fila = [...panel.querySelectorAll(".pizarra-adjuntar__fila")].find((b) => b.textContent.includes("Iconos"));
      fila?.click();
      const iconos = await hasta(() => document.querySelector(".pizarra-mas[data-vista='iconos']"), 3000);
      if (iconos) apuntar({ ...donde, control: "Iconos" }, medir(iconos, antes));
    }
  }
  await elegirHerramienta("Selección");
  escape();
  await esperar(6);
}

/** El ☰ de Excalidraw, y «Tema de colores» dentro. */
async function menuPrincipal() {
  const antes = foto();
  const disparador = document.querySelector('[data-testid="main-menu-trigger"], .main-menu-trigger');
  if (!disparador) return apuntar({ caso: "☰", posicion: "-", control: "☰" }, [{ tipo: "no-abre", detalle: "no encuentro el ☰" }]);
  disparador.click();
  const menu = await hasta(() => document.querySelector(".dropdown-menu"), 2000);
  informe().hechos++;
  if (!menu) return apuntar({ caso: "☰", posicion: "-", control: "☰" }, [{ tipo: "no-abre", detalle: "el ☰ no se abre" }]);
  await esperar(6);
  apuntar({ caso: "☰", posicion: "-", control: "menú" }, medir(menu, antes));
  const tema = [...menu.querySelectorAll("button, [role=menuitem]")].find((b) => b.textContent.includes("Tema de colores"));
  tema?.click();
  const panel = await hasta(() => document.querySelector(".pizarra-temas"), 2000);
  informe().hechos++;
  if (panel) {
    await esperar(6);
    apuntar({ caso: "☰", posicion: "-", control: "Tema de colores" }, medir(panel, antes));
    escape();
    await hasta(() => !document.querySelector(".pizarra-temas"), 2000);
    if (document.querySelector(".pizarra-temas")) apuntar({ caso: "☰", posicion: "-", control: "Tema de colores" }, [{ tipo: "no-cierra", detalle: "Escape no lo cierra" }]);
  } else apuntar({ caso: "☰", posicion: "-", control: "Tema de colores" }, [{ tipo: "no-abre", detalle: "no sale el panel" }]);
  escape();
  await esperar(6);
}

/** El clic derecho, en el centro y cerca de cada esquina de la pizarra. */
async function clicDerecho() {
  const lienzo = document.querySelector("canvas.interactive");
  const c = raiz().getBoundingClientRect();
  const sitios = {
    centro: [c.left + c.width / 2, c.top + c.height / 2],
    "abajo-derecha": [c.right - 12, c.bottom - 12],
    "arriba-derecha": [c.right - 12, c.top + 12],
    "abajo-izquierda": [c.left + 90, c.bottom - 12],
  };
  for (const [posicion, [x, y]] of Object.entries(sitios)) {
    api().updateScene({ appState: { selectedElementIds: {}, contextMenu: null } });
    await esperar(4);
    const antes = foto();
    lienzo.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 2 }));
    const menu = await hasta(() => document.querySelector(".context-menu"), 2000);
    informe().hechos++;
    if (!menu) {
      apuntar({ caso: "clic derecho", posicion, control: "menú" }, [{ tipo: "no-abre", detalle: "no sale el menú" }]);
      continue;
    }
    await esperar(6);
    apuntar({ caso: "clic derecho", posicion, control: "menú" }, medir(menu, antes));
    api().updateScene({ appState: { contextMenu: null } });
    await esperar(6);
  }
}

/** La franja de abajo: el «⋯» de la página, la lista de grupos y los Apuntes con sus listas. */
async function franja() {
  // el «⋯» de la página: con la fila de las páginas plegada no sale; se despliega y, al
  // acabar, se deja como estaba (es un ajuste de Alejandro: `pizarra-franja-paginas`)
  const claveFranja = "pizarra-franja-paginas";
  const franjaAntes = localStorage.getItem(claveFranja);
  const botonPaginas = [...document.querySelectorAll(".pizarra-franja button")].find((b) => b.textContent.trim() === "Páginas");
  let desplegada = false;
  if (!document.querySelector('button[aria-label^="Opciones de la página"]') && botonPaginas) {
    botonPaginas.click();
    desplegada = true;
    await hasta(() => document.querySelector('button[aria-label^="Opciones de la página"]'), 2000);
  }
  let antes = foto();
  const opciones = document.querySelector('button[aria-label^="Opciones de la página"]');
  if (opciones) {
    opciones.click();
    const menu = await hasta(() => document.querySelector(".pizarra-pagina-menu"), 2000);
    informe().hechos++;
    if (menu) {
      await esperar(6);
      apuntar({ caso: "franja", posicion: "-", control: "⋯ de la página" }, medir(menu, antes, { enPantalla: true }));
      escape();
      await hasta(() => !document.querySelector(".pizarra-pagina-menu"), 2000);
      if (document.querySelector(".pizarra-pagina-menu")) apuntar({ caso: "franja", posicion: "-", control: "⋯ de la página" }, [{ tipo: "no-cierra", detalle: "Escape no lo cierra" }]);
    } else apuntar({ caso: "franja", posicion: "-", control: "⋯ de la página" }, [{ tipo: "no-abre", detalle: "no sale" }]);
  }
  if (desplegada) {
    botonPaginas.click();
    await esperar(8);
    // si el botón no lo dejó igual, se devuelve a mano (solo esta clave, que tocó la prueba)
    if (localStorage.getItem(claveFranja) !== franjaAntes) {
      if (franjaAntes === null) localStorage.removeItem(claveFranja);
      else localStorage.setItem(claveFranja, franjaAntes);
    }
  }
  // la lista de grupos
  antes = foto();
  const grupos = document.querySelector('button[aria-label^="Grupos ("]');
  if (grupos) {
    grupos.click();
    const lista = await hasta(() => document.querySelector(".pizarra-grupos__lista"), 2000);
    informe().hechos++;
    if (lista) {
      await esperar(6);
      apuntar({ caso: "franja", posicion: "-", control: "Grupos" }, medir(lista, antes, { enPantalla: true }));
      escape();
      await hasta(() => !document.querySelector(".pizarra-grupos__lista"), 2000);
      if (document.querySelector(".pizarra-grupos__lista")) {
        apuntar({ caso: "franja", posicion: "-", control: "Grupos" }, [{ tipo: "no-cierra", detalle: "Escape no la cierra" }]);
        grupos.click();
        await esperar(6);
      }
    }
  }
  // los Apuntes y sus dos listas (Encabezado y Color del texto)
  // (el botón de Apuntes no tiene `aria-label`: se busca por su texto)
  const boton = [...document.querySelectorAll(".pizarra-pie__boton")].find((b) => b.textContent.includes("Apuntes"));
  if (!boton) return apuntar({ caso: "Apuntes", posicion: "-", control: "botón" }, [{ tipo: "no-abre", detalle: "no encuentro el botón" }]);
  const yaAbiertos = !!document.querySelector(".pizarra-apuntes");
  if (!yaAbiertos) boton.click();
  const panel = await hasta(() => [...document.querySelectorAll(".pizarra-apuntes")].find(visible), 3000);
  informe().hechos++;
  if (!panel) return apuntar({ caso: "Apuntes", posicion: "-", control: "panel" }, [{ tipo: "no-abre", detalle: "no sale" }]);
  await esperar(6);
  apuntar({ caso: "Apuntes", posicion: "-", control: "panel" }, medir(panel, foto()));
  for (const nombre of ["Encabezado", "Color del texto"]) {
    antes = foto();
    const b = panel.querySelector(`button[aria-label="${nombre}"]`);
    if (!b) continue;
    b.click();
    const lista = await hasta(() => panel.querySelector(".pizarra-apuntes__lista"), 2000);
    informe().hechos++;
    if (!lista) {
      apuntar({ caso: "Apuntes", posicion: "-", control: nombre }, [{ tipo: "no-abre", detalle: "no sale" }]);
      continue;
    }
    await esperar(6);
    apuntar({ caso: "Apuntes", posicion: "-", control: nombre }, medirEn(lista, antes, panel));
    escape();
    await esperar(8);
    if (panel.querySelector(".pizarra-apuntes__lista")) {
      apuntar({ caso: "Apuntes", posicion: "-", control: nombre }, [{ tipo: "no-cierra", detalle: "Escape no la cierra" }]);
      // clic fuera (en la pizarra)
      document.querySelector("canvas.interactive")?.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerId: 1, pointerType: "mouse" }));
      await esperar(8);
      if (panel.querySelector(".pizarra-apuntes__lista")) {
        apuntar({ caso: "Apuntes", posicion: "-", control: nombre }, [{ tipo: "no-cierra", detalle: "un clic fuera tampoco la cierra" }]);
        b.click();
        await esperar(8);
      }
    }
  }
  if (!yaAbiertos) {
    panel.querySelector('button[aria-label="Cerrar los apuntes"]')?.click();
    await esperar(8);
  }
}

/** Los letreros con el nombre (al pasar el ratón) de la barra de encima, pegada a cada borde. */
async function letreros() {
  const lienzo = document.querySelector("canvas.interactive");
  const ids = casos().forma;
  if (!ids) return;
  for (const posicion of ["izquierda", "derecha", "arriba"]) {
    api().updateScene({ appState: { selectedElementIds: {} } });
    await esperar(4);
    colocar(ids, posicion);
    api().updateScene({ appState: { selectedElementIds: { [ids[0]]: true } } });
    const barra = await hasta(() => document.querySelector(".pizarra-barra-forma"), 2000);
    if (!barra) continue;
    const botones = [...barra.querySelectorAll("button")].filter((b) => b.getAttribute("aria-label"));
    for (const b of [botones[0], botones[botones.length - 1]]) {
      if (!b) continue;
      lienzo.dispatchEvent(new PointerEvent("pointerout", { bubbles: true, relatedTarget: b, pointerType: "mouse", pointerId: 1 }));
      b.dispatchEvent(new PointerEvent("pointerover", { bubbles: true, relatedTarget: lienzo, pointerType: "mouse", pointerId: 1 }));
      const letrero = await hasta(() => document.querySelector(".pizarra-barra-forma__nombre"), 1500);
      informe().hechos++;
      if (letrero) apuntar({ caso: "letrero", posicion, control: b.getAttribute("aria-label") }, medir(letrero, null).filter((f) => f.tipo !== "tapado"));
      b.dispatchEvent(new PointerEvent("pointerout", { bubbles: true, relatedTarget: lienzo, pointerType: "mouse", pointerId: 1 }));
      lienzo.dispatchEvent(new PointerEvent("pointerover", { bubbles: true, relatedTarget: b, pointerType: "mouse", pointerId: 1 }));
      await esperar(4);
    }
  }
  api().updateScene({ appState: { selectedElementIds: {} } });
}

/** Lo que no es la barra de encima: paneles, ☰, clic derecho, franja, Apuntes y letreros. */
export async function correrResto() {
  window.__auditoriaVisual = { estado: "corriendo", empezado: new Date().toISOString(), hechos: 0, fallos: [], anchos: [], casos: [] };
  const pasos = { paneles, menuPrincipal, clicDerecho, franja, letreros };
  try {
    for (const [nombre, paso] of Object.entries(pasos)) {
      informe().ahora = nombre;
      try {
        await paso();
      } catch (error) {
        informe().fallos.push({ caso: nombre, posicion: "-", control: "(el comprobador)", tipo: "error-prueba", detalle: String(error?.message ?? error) });
      }
    }
    informe().estado = "hecho";
  } catch (error) {
    informe().estado = "error";
    informe().error = String(error?.stack ?? error);
  }
  return informe();
}

/** Un resumen: cada fallo distinto una vez, con en cuántos sitios sale. */
export function resumen() {
  const grupos = new Map();
  for (const f of informe().fallos) {
    const clave = `${f.caso} · ${f.control ?? "-"} · ${f.tipo}`;
    const g = grupos.get(clave) ?? { ...f, veces: 0, posiciones: new Set() };
    g.veces++;
    g.posiciones.add(f.posicion);
    grupos.set(clave, g);
  }
  return [...grupos.values()].map((g) => ({ ...g, posiciones: [...g.posiciones].join(" ") }));
}
