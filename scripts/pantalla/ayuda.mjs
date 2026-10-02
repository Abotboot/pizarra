// Lo común de las pruebas con la Pizarra real y la Supabase de mentira
// (scripts/pantalla/, Plan 23): hablar con las dos y encontrar Playwright.
//
// Playwright no es una dependencia del proyecto: se busca en PLAYWRIGHT_DIR (la
// carpeta node_modules donde esté), en las rutas de siempre de este entorno y,
// si no, en el propio proyecto. Chromium: PLAYWRIGHT_BROWSERS_PATH.
import http from "node:http";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";

function playwright() {
  const sitios = [process.env.PLAYWRIGHT_DIR, "/opt/node-tools/node_modules", undefined];
  for (const sitio of sitios) {
    try {
      return (sitio ? createRequire(`${sitio}/`) : createRequire(import.meta.url))("playwright");
    } catch {
      // se prueba el siguiente
    }
  }
  throw new Error("No encuentro Playwright: pon PLAYWRIGHT_DIR=<carpeta node_modules que lo tenga>");
}
export const { chromium } = playwright();

export const HOST = "pizarra.localhost:3000";
export const LLAVE = process.env.PIZARRA_MCP_LLAVE ?? "llave-de-prueba-llave-de-prueba-123456";
/** Dónde van las capturas de pantalla (CAPTURAS=<carpeta>) */
export const S = process.env.CAPTURAS ?? tmpdir();

/** Una petición a la Pizarra (por defecto) o a la Supabase de mentira (`puerto: 54321`), con el `Host` de la Pizarra. */
export function pedir(metodo, ruta, { cuerpo, cabeceras = {}, puerto = 3000, host = HOST } = {}) {
  return new Promise((listo, fallo) => {
    const texto = cuerpo === undefined ? undefined : JSON.stringify(cuerpo);
    const req = http.request(
      { host: "127.0.0.1", port: puerto, path: ruta, method: metodo, headers: { host, ...(texto ? { "content-type": "application/json", "content-length": Buffer.byteLength(texto) } : {}), ...cabeceras } },
      (res) => {
        const trozos = [];
        res.on("data", (t) => trozos.push(t));
        res.on("end", () => {
          const s = Buffer.concat(trozos).toString("utf8");
          let datos = s;
          try {
            datos = JSON.parse(s);
          } catch {
            // no era JSON
          }
          listo({ estado: res.statusCode, datos, cabeceras: res.headers });
        });
      },
    );
    req.on("error", fallo);
    if (texto) req.write(texto);
    req.end();
  });
}
export const admin = (ruta, cuerpo = {}) => pedir("POST", ruta, { cuerpo, puerto: 54321, host: "127.0.0.1" }).then((r) => r.datos);
export const mcp = (metodo, id, query = "", cuerpo) => pedir(metodo, `/api/mcp/contexto/${id}${query}`, { cuerpo, cabeceras: { "x-pizarra-mcp": LLAVE } });
export const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
