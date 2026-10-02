// Una Supabase de MENTIRA (solo PostgREST, en memoria) para probar la Pizarra REAL
// sin la base de datos del usuario (Plan 23).
//
//   node scripts/pantalla/supabase-de-mentira.mjs            (escucha en 127.0.0.1:54321)
//   SUPABASE_URL=http://127.0.0.1:54321 SUPABASE_SERVICE_ROLE_KEY=x \
//     PIZARRA_MCP_LLAVE=llave-de-prueba-llave-de-prueba-123456 \
//     npx next dev -H 127.0.0.1 -p 3000                      (la Pizarra, con las variables en la orden: sin tocar .env.local)
//
// Con eso se prueban las rutas y el panel de verdad (`probar-rutas-contexto.mjs`,
// `probar-panel-contexto.mjs`). ⚠️ Es una IMITACIÓN: prueba la lógica de la
// Pizarra, no el comportamiento de la Supabase de verdad. Cubre lo que usa lib/pizarras.ts: eq, neq, is,
// not.is, in, order, limit, select (con sus columnas), single / maybeSingle,
// insert, update y delete, y las columnas que existen o no (para probar una
// migración sin aplicar). Apunta cada petición en un registro (/__admin/log): así se
// comprueba QUÉ columnas pide cada ruta (la privacidad del Contexto, regla de oro #9).
import http from "node:http";
import { randomUUID } from "node:crypto";

const PUERTO = Number(process.env.PUERTO ?? 54321);
const VACIO = { type: "excalidraw", version: 2, elements: [], appState: {} };

const COLUMNAS_BASE = {
  wb_pizarras: ["id", "nombre", "carpeta_id", "favorita", "documento", "vista", "version", "creada_en", "actualizada_en", "borrada_en", "notas", "pagina_espejo", "version_espejo", "version_pagina_espejo"],
  wb_paginas: ["id", "pizarra_id", "orden", "titulo", "bloqueada", "documento", "vista", "version", "creada_en", "actualizada_en", "borrada_en"],
  wb_carpetas: ["id", "nombre", "creada_en", "actualizada_en", "borrada_en"],
  wb_estilos: ["id", "nombre", "datos", "creada_en", "actualizada_en"],
};
const TIEMPOS = new Set(["creada_en", "actualizada_en", "borrada_en"]);

let tablas, columnas, registro;
function reiniciar() {
  tablas = { wb_pizarras: [], wb_paginas: [], wb_carpetas: [], wb_estilos: [] };
  columnas = Object.fromEntries(Object.entries(COLUMNAS_BASE).map(([t, c]) => [t, new Set(c)]));
  registro = [];
}
reiniciar();

const marca = (v) => {
  if (v === null || v === undefined) return null;
  const t = Date.parse(v);
  return Number.isNaN(t) ? v : new Date(t).toISOString().replace("Z", "000+00:00");
};
const ahora = () => marca(new Date().toISOString());

function defectos(tabla) {
  const base = { id: randomUUID() };
  if (tabla === "wb_pizarras") {
    return { ...base, nombre: "Sin título", carpeta_id: null, favorita: false, documento: VACIO, vista: null, version: 0, creada_en: ahora(), actualizada_en: ahora(), borrada_en: null, notas: null, pagina_espejo: null, version_espejo: null, version_pagina_espejo: null };
  }
  if (tabla === "wb_paginas") {
    return { ...base, orden: 1, titulo: "", bloqueada: false, documento: VACIO, vista: null, version: 0, creada_en: ahora(), actualizada_en: ahora(), borrada_en: null };
  }
  return { ...base, creada_en: ahora(), actualizada_en: ahora(), borrada_en: null };
}

const error = (res, estado, code, message) => {
  res.writeHead(estado, { "content-type": "application/json" });
  res.end(JSON.stringify({ code, details: null, hint: null, message }));
};

const valorDe = (fila, clave) => {
  if (clave.includes("->>")) {
    const [col, ruta] = clave.split("->>");
    return fila[col]?.[ruta];
  }
  return fila[clave];
};
const columnaDe = (clave) => clave.split("->>")[0].split("->")[0];

function filtro(clave, expresion) {
  const punto = expresion.indexOf(".");
  let op = expresion.slice(0, punto);
  let resto = expresion.slice(punto + 1);
  let niega = false;
  if (op === "not") {
    niega = true;
    const p2 = resto.indexOf(".");
    op = resto.slice(0, p2);
    resto = resto.slice(p2 + 1);
  }
  const prueba = (fila) => {
    const v = valorDe(fila, clave);
    switch (op) {
      case "eq":
        return v !== undefined && v !== null && String(v) === resto;
      case "neq":
        return String(v) !== resto;
      case "is":
        return resto === "null" ? v === null || v === undefined : String(v) === resto;
      case "in":
        return resto.replace(/^\(|\)$/g, "").split(",").includes(String(v));
      case "gt":
        return v > resto;
      case "gte":
        return v >= resto;
      case "lt":
        return v < resto;
      case "lte":
        return v <= resto;
      default:
        throw new Error(`operador no soportado: ${op}`);
    }
  };
  return (fila) => (niega ? !prueba(fila) : prueba(fila));
}

function leerCuerpo(req) {
  return new Promise((listo) => {
    const trozos = [];
    req.on("data", (t) => trozos.push(t));
    req.on("end", () => listo(Buffer.concat(trozos).toString("utf8")));
  });
}

const servidor = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://127.0.0.1:${PUERTO}`);
  const cuerpoTexto = await leerCuerpo(req);

  // ── administración ────────────────────────────────────────────
  if (url.pathname.startsWith("/__admin/")) {
    const json = (v) => {
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify(v));
    };
    const datos = cuerpoTexto ? JSON.parse(cuerpoTexto) : {};
    switch (url.pathname) {
      case "/__admin/reset":
        reiniciar();
        return json({ ok: true });
      case "/__admin/log":
        return json(registro);
      case "/__admin/limpiar-log":
        registro = [];
        return json({ ok: true });
      case "/__admin/columna": // { tabla, columna, existe }
        if (datos.existe) columnas[datos.tabla].add(datos.columna);
        else columnas[datos.tabla].delete(datos.columna);
        return json({ ok: true });
      case "/__admin/sembrar": {
        // { pizarra: {...}, paginas: [{...}] }
        const p = { ...defectos("wb_pizarras"), ...datos.pizarra };
        tablas.wb_pizarras.push(p);
        for (const pg of datos.paginas ?? []) {
          tablas.wb_paginas.push({ ...defectos("wb_paginas"), pizarra_id: p.id, ...pg, actualizada_en: marca(pg.actualizada_en ?? ahora()) });
        }
        return json(p);
      }
      case "/__admin/tabla":
        return json(tablas[datos.tabla]);
      case "/__admin/actualizar": {
        // { tabla, id, cambios }
        const f = tablas[datos.tabla].find((x) => x.id === datos.id);
        Object.assign(f, datos.cambios);
        return json(f);
      }
    }
    return error(res, 404, "ADMIN", "no existe");
  }

  // ── almacén de archivos: lo justo para que la miniatura y las imágenes no den 500 ──
  if (url.pathname.startsWith("/storage/v1/")) {
    registro.push({ metodo: req.method, tabla: "storage", select: null, filtros: [url.pathname], cuerpo: null });
    res.writeHead(url.pathname.includes("/object/list/") || req.method === "DELETE" ? 200 : req.method === "GET" ? 404 : 200, { "content-type": "application/json" });
    return res.end(url.pathname.includes("/object/list/") || req.method === "DELETE" ? "[]" : req.method === "GET" ? '{"statusCode":"404","error":"not_found","message":"Object not found"}' : '{"Id":"x","Key":"x"}');
  }

  // ── PostgREST ─────────────────────────────────────────────────
  const m = url.pathname.match(/^\/rest\/v1\/(wb_[a-z_]+)$/);
  if (!m) return error(res, 404, "PGRST125", `Ruta no soportada: ${url.pathname}`);
  const tabla = m[1];
  if (!tablas[tabla]) return error(res, 404, "42P01", `relation "public.${tabla}" does not exist`);
  const cols = columnas[tabla];
  const seleccion = url.searchParams.get("select");
  registro.push({ metodo: req.method, tabla, select: seleccion, filtros: [...url.searchParams.entries()].filter(([k]) => !["select", "order", "limit"].includes(k)).map(([k, v]) => `${k}=${v}`), cuerpo: cuerpoTexto ? Object.keys(JSON.parse(cuerpoTexto)) : null });

  // las columnas que se piden o se filtran tienen que existir
  const pedidas = (seleccion && seleccion !== "*" ? seleccion.split(",") : []).map((c) => c.trim());
  const filtros = [];
  for (const [k, v] of url.searchParams.entries()) {
    if (["select", "order", "limit", "offset", "on_conflict", "columns"].includes(k)) continue;
    if (!cols.has(columnaDe(k))) return error(res, 400, "42703", `column ${tabla}.${columnaDe(k)} does not exist`);
    filtros.push(filtro(k, v));
  }
  for (const c of pedidas) {
    if (!cols.has(c.split("(")[0])) return error(res, 400, "42703", `column ${tabla}.${c} does not exist`);
  }

  const prefer = req.headers.prefer ?? "";
  const quiereFilas = prefer.includes("return=representation");
  const acepta = req.headers.accept ?? "";
  const sinGuardado = (fila) => {
    const salida = {};
    const lista = pedidas.length ? pedidas : [...cols];
    for (const c of lista) salida[c] = fila[c] ?? null;
    return salida;
  };
  const responder = (filas, estado = 200) => {
    const proyectadas = filas.map(sinGuardado);
    if (acepta.includes("pgrst.object")) {
      if (proyectadas.length !== 1) return error(res, 406, "PGRST116", "JSON object requested, multiple (or no) rows returned");
      res.writeHead(estado, { "content-type": "application/json" });
      return res.end(JSON.stringify(proyectadas[0]));
    }
    res.writeHead(estado, { "content-type": "application/json" });
    res.end(JSON.stringify(proyectadas));
  };

  if (req.method === "GET") {
    let filas = tablas[tabla].filter((f) => filtros.every((p) => p(f)));
    const orden = url.searchParams.get("order");
    if (orden) {
      for (const parte of orden.split(",").reverse()) {
        const [col, dir = "asc"] = parte.split(".");
        filas = [...filas].sort((a, b) => (a[col] > b[col] ? 1 : a[col] < b[col] ? -1 : 0) * (dir === "desc" ? -1 : 1));
      }
    }
    const limite = url.searchParams.get("limit");
    if (limite) filas = filas.slice(0, Number(limite));
    return responder(filas);
  }

  const datos = cuerpoTexto ? JSON.parse(cuerpoTexto) : {};
  const normalizar = (fila) => {
    for (const k of Object.keys(fila)) {
      if (!cols.has(k)) return k;
      if (TIEMPOS.has(k)) fila[k] = marca(fila[k]);
    }
    return null;
  };

  if (req.method === "POST") {
    const entradas = Array.isArray(datos) ? datos : [datos];
    const nuevas = [];
    for (const e of entradas) {
      const mala = normalizar(e);
      if (mala) return error(res, 400, "PGRST204", `Could not find the '${mala}' column of '${tabla}' in the schema cache`);
      const fila = { ...defectos(tabla), ...e };
      if (tablas[tabla].some((x) => x.id === fila.id)) return error(res, 409, "23505", "duplicate key value violates unique constraint");
      nuevas.push(fila);
    }
    tablas[tabla].push(...nuevas);
    if (quiereFilas) return responder(nuevas, 201);
    res.writeHead(201);
    return res.end();
  }

  if (req.method === "PATCH") {
    const mala = normalizar(datos);
    if (mala) return error(res, 400, "PGRST204", `Could not find the '${mala}' column of '${tabla}' in the schema cache`);
    const filas = tablas[tabla].filter((f) => filtros.every((p) => p(f)));
    for (const f of filas) Object.assign(f, datos);
    if (quiereFilas) return responder(filas);
    res.writeHead(204);
    return res.end();
  }

  if (req.method === "DELETE") {
    const quitar = new Set(tablas[tabla].filter((f) => filtros.every((p) => p(f))));
    tablas[tabla] = tablas[tabla].filter((f) => !quitar.has(f));
    if (quiereFilas) return responder([...quitar]);
    res.writeHead(204);
    return res.end();
  }
  error(res, 405, "PGRST", "método no soportado");
});

servidor.listen(PUERTO, "127.0.0.1", () => console.log(`[fake-supabase] en http://127.0.0.1:${PUERTO}`));
