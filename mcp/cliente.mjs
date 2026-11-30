// Cómo habla el programa MCP con la Pizarra (Plan 14): SIEMPRE con su servidor
// (nunca con Supabase: Golden Rule #7), con la llave en la cabecera
// `x-pizarra-mcp` (nunca en la dirección).
//
// - Dónde está la Pizarra: `PIZARRA_URL` del entorno; si no, `PIZARRA_URL` o, en su defecto,
//   `PIZARRA_ENLACE` (el enlace con candado) del `.env.local` de la Pizarra; si no,
//   http://pizarra.localhost:3000 (su dirección propia desde el 2026-09-29, AU-8). Así
//   `.mcp.json` no lleva la dirección de nadie (2026-11-30, open source).
// - La llave: `PIZARRA_MCP_LLAVE` del entorno o, si no, la de `.env.local` de la
//   Pizarra (la carpeta de encima de mcp/). Así no hay que copiarla a mano en la
//   configuración de Claude Code ni de Codex.
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { abrirEnElNavegador } from "./abrir.mjs";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));

/** Una variable del `.env.local` de la Pizarra (`null` si no está o no hay archivo). */
function deEnvLocal(nombre) {
  try {
    const texto = readFileSync(`${RAIZ}.env.local`, "utf8");
    const m = texto.match(new RegExp(`^${nombre}=(.+)$`, "m"));
    const valor = m?.[1].trim().replace(/^["']|["']$/g, "");
    return valor || null;
  } catch {
    return null; // sin .env.local
  }
}

export const URL_PIZARRA = (
  process.env.PIZARRA_URL?.trim() ||
  deEnvLocal("PIZARRA_URL") ||
  deEnvLocal("PIZARRA_ENLACE") ||
  "http://pizarra.localhost:3000"
).replace(/\/+$/, "");

const ES_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const esId = (valor) => typeof valor === "string" && ES_ID.test(valor);
export const direccionDe = (pizarra) => `${URL_PIZARRA}/p/${pizarra}`;

let llaveGuardada = null;
function llave() {
  if (llaveGuardada) return llaveGuardada;
  const valor = process.env.PIZARRA_MCP_LLAVE?.trim() || deEnvLocal("PIZARRA_MCP_LLAVE");
  if (valor) return (llaveGuardada = valor);
  throw new Error("Falta la llave del MCP (PIZARRA_MCP_LLAVE en el .env.local de la Pizarra).");
}

/** Una petición al servidor de la Pizarra. Devuelve `{ estado, datos }`. */
export async function pedir(ruta, { method = "GET", cuerpo } = {}) {
  let r;
  try {
    r = await fetch(`${URL_PIZARRA}${ruta}`, {
      method,
      headers: { "x-pizarra-mcp": llave(), ...(cuerpo ? { "content-type": "application/json" } : {}) },
      body: cuerpo ? JSON.stringify(cuerpo) : undefined,
    });
  } catch {
    throw new Error(`La Pizarra no responde en ${URL_PIZARRA}: ¿está arrancada (npm run dev)?`);
  }
  let datos = null;
  try {
    datos = await r.json();
  } catch {
    // sin cuerpo JSON
  }
  if (r.status === 401) throw new Error("La Pizarra no acepta la llave del MCP (¿PIZARRA_MCP_LLAVE distinta en el servidor?).");
  if (r.status === 503) throw new Error("La Pizarra no tiene llave del MCP puesta (PIZARRA_MCP_LLAVE en su .env.local, y reiniciarla).");
  return { estado: r.status, datos };
}

const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

/** Abre la pizarra en el navegador y espera (hasta 45 s) a que su pestaña se conecte. */
export async function abrirYEsperar(pizarra) {
  abrirEnElNavegador(direccionDe(pizarra));
  const fin = Date.now() + 45_000;
  while (Date.now() < fin) {
    await esperar(1000);
    const r = await pedir("/api/mcp/orden", { method: "POST", cuerpo: { pizarra, orden: { tipo: "estado" } } });
    if (r.estado === 200) return r.datos.resultado;
    if (r.estado === 404) throw new Error("Esa pizarra no existe o está en la papelera.");
  }
  throw new Error(`He abierto ${direccionDe(pizarra)} pero no se ha conectado en 45 s: ábrela a mano en el navegador y repítelo.`);
}

/** Las órdenes que se pueden repetir sin peligro si se pierde la respuesta. */
// (el tema también: ponerlo otra vez, si ya estaba, no cambia nada)
const REPETIBLES = new Set(["estado", "leer", "ver", "encajar", "cambiar", "borrar", "anadir", "mermaid", "tema", "plantilla", "estilo"]);

/** Espera (hasta 30 s) a que la pestaña de la pizarra vuelva a estar (se recargó). */
async function esperarPestana(pizarra) {
  const fin = Date.now() + 30_000;
  while (Date.now() < fin) {
    await esperar(1000);
    const r = await pedir("/api/mcp/orden", { method: "POST", cuerpo: { pizarra, orden: { tipo: "estado" } } });
    if (r.estado === 200) return true;
    if (r.estado === 404) return false;
  }
  return false;
}

/**
 * Manda una orden a una pizarra. Si no la tiene abierta nadie, la abre en el
 * navegador (el usuario ve cómo se construye) y la repite.
 *
 * AU-45 (auditoría 3): si la pestaña se recarga o se cierra justo al contestar
 * (o no contesta a tiempo), la orden pudo HACERSE igual. Antes se le decía a la
 * IA «Repítelo» y, al repetirla, las piezas salían dos veces. Ahora «añadir» y
 * Mermaid llevan un id de tanda (la pestaña no pone dos veces la misma) y se
 * repiten SOLAS una vez, cuando la pestaña vuelve; cambiar y borrar se pueden
 * repetir sin peligro (dicen cómo tiene que quedar, no cuánto mover).
 */
export async function ordenar(pizarra, orden) {
  if ((orden.tipo === "anadir" || orden.tipo === "mermaid" || orden.tipo === "plantilla") && !orden.tanda) orden = { ...orden, tanda: randomUUID() };
  let r = await pedir("/api/mcp/orden", { method: "POST", cuerpo: { pizarra, orden } });
  if (r.estado === 409 && r.datos?.motivo === "sin-pestana") {
    await abrirYEsperar(pizarra);
    r = await pedir("/api/mcp/orden", { method: "POST", cuerpo: { pizarra, orden } });
  }
  const perdida = r.estado === 504 || (r.estado === 502 && r.datos?.motivo === "pestana-cerrada");
  if (perdida && REPETIBLES.has(orden.tipo) && (await esperarPestana(pizarra))) {
    r = await pedir("/api/mcp/orden", { method: "POST", cuerpo: { pizarra, orden } });
  }
  if (r.estado === 200) return r.datos.resultado;
  if (r.estado === 404) throw new Error("Esa pizarra no existe o está en la papelera.");
  if (r.estado === 400) throw new Error(`La orden no vale: ${r.datos?.detalle ?? "revisa los datos"}`);
  if (r.estado === 413) throw new Error("La tanda pesa demasiado (las imágenes, como mucho 7 MB por tanda): pártela en varias.");
  const puedeQueSi = "Puede que SÍ se hiciera: mira con `pizarra_leer` antes de repetirlo.";
  if (r.estado === 504) throw new Error(`La pestaña de la pizarra no contestó a tiempo (¿se colgó o se está recargando?). ${puedeQueSi}`);
  if (r.estado === 409) throw new Error("La pizarra no está abierta en ninguna pestaña.");
  const motivo = r.datos?.detalle ?? r.datos?.motivo ?? `error ${r.estado}`;
  throw new Error(motivo === "pestana-cerrada" ? `La pestaña de la pizarra se cerró a mitad. ${puedeQueSi}` : motivo);
}
