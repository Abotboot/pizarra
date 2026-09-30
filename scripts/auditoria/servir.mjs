// Sirve esta carpeta (las comprobaciones de la auditoría, Plan 16) en http://127.0.0.1:3402,
// con CORS, para cargarlas desde una pestaña de la Pizarra en `npm run dev`:
//
//   node scripts/auditoria/servir.mjs
//   // y en la consola de una pestaña de una pizarra de PRUEBAS:
//   (await import("http://127.0.0.1:3402/visual.mjs?" + Date.now())).empezar()
//
// No es parte de la Pizarra: la app no importa nada de aquí. Solo sirve `.mjs` y `.json` de
// ESTA carpeta, y solo en 127.0.0.1.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";

const CARPETA = fileURLToPath(new URL(".", import.meta.url));
const PUERTO = Number(process.env.PUERTO ?? 3402);
const TIPOS = { ".mjs": "text/javascript; charset=utf-8", ".json": "application/json; charset=utf-8" };

createServer(async (peticion, respuesta) => {
  const camino = decodeURIComponent(new URL(peticion.url ?? "/", "http://x").pathname);
  const archivo = join(CARPETA, normalize(camino).replace(/^[/\\]+/, ""));
  const tipo = TIPOS[extname(archivo)];
  if (!archivo.startsWith(CARPETA.endsWith(sep) ? CARPETA : CARPETA + sep) || !tipo) {
    respuesta.writeHead(404).end();
    return;
  }
  try {
    const cuerpo = await readFile(archivo);
    respuesta.writeHead(200, { "content-type": tipo, "access-control-allow-origin": "*", "cache-control": "no-store" });
    respuesta.end(cuerpo);
  } catch {
    respuesta.writeHead(404).end();
  }
}).listen(PUERTO, "127.0.0.1", () => console.log(`auditoría: http://127.0.0.1:${PUERTO}/`));
