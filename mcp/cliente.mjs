// Cómo habla el programa MCP con la Pizarra (Plan 14): SIEMPRE con su servidor
// (nunca con Supabase: Golden Rule #7), con la llave en la cabecera
// `x-pizarra-mcp` (nunca en la dirección).
//
// - Dónde está la Pizarra: `PIZARRA_URL` (por defecto http://localhost:3000).
// - La llave: `PIZARRA_MCP_LLAVE` del entorno o, si no, la de `.env.local` de la
//   Pizarra (la carpeta de encima de mcp/). Así no hay que copiarla a mano en la
//   configuración de Claude Code ni de Codex.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { abrirEnElNavegador } from "./abrir.mjs";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
export const URL_PIZARRA = (process.env.PIZARRA_URL ?? "http://localhost:3000").replace(/\/+$/, "");

const ES_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const esId = (valor) => typeof valor === "string" && ES_ID.test(valor);
export const direccionDe = (pizarra) => `${URL_PIZARRA}/p/${pizarra}`;

let llaveGuardada = null;
function llave() {
  if (llaveGuardada) return llaveGuardada;
  const delEntorno = process.env.PIZARRA_MCP_LLAVE?.trim();
  if (delEntorno) return (llaveGuardada = delEntorno);
  try {
    const texto = readFileSync(`${RAIZ}.env.local`, "utf8");
    const m = texto.match(/^PIZARRA_MCP_LLAVE=(.+)$/m);
    if (m) return (llaveGuardada = m[1].trim().replace(/^["']|["']$/g, ""));
  } catch {
    // sin .env.local
  }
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

/**
 * Manda una orden a una pizarra. Si no la tiene abierta nadie, la abre en el
 * navegador (el usuario ve cómo se construye) y la repite.
 */
export async function ordenar(pizarra, orden) {
  let r = await pedir("/api/mcp/orden", { method: "POST", cuerpo: { pizarra, orden } });
  if (r.estado === 409 && r.datos?.motivo === "sin-pestana") {
    await abrirYEsperar(pizarra);
    r = await pedir("/api/mcp/orden", { method: "POST", cuerpo: { pizarra, orden } });
  }
  if (r.estado === 200) return r.datos.resultado;
  if (r.estado === 404) throw new Error("Esa pizarra no existe o está en la papelera.");
  if (r.estado === 400) throw new Error(`La orden no vale: ${r.datos?.detalle ?? "revisa los datos"}`);
  if (r.estado === 504) throw new Error("La pestaña de la pizarra no contestó a tiempo (¿se colgó o se está recargando?). Repítelo.");
  if (r.estado === 409) throw new Error("La pizarra no está abierta en ninguna pestaña.");
  const motivo = r.datos?.detalle ?? r.datos?.motivo ?? `error ${r.estado}`;
  throw new Error(motivo === "pestana-cerrada" ? "La pestaña de la pizarra se cerró a mitad. Repítelo." : motivo);
}
