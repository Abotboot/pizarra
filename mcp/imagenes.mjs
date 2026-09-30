// Las IMÁGENES que pide la IA (Plan 18): un archivo del ordenador del usuario o
// una dirección web. Las lee ESTE programa (en el ordenador del usuario), no el
// servidor de la Pizarra ni el navegador: así el servidor no abre ninguna ruta
// para pedir direcciones de fuera y el navegador sigue sin hablar con nadie más
// que con la Pizarra. Viajan en la orden (`imagenes`, en base64) con su ruta o
// su dirección como clave; la pestaña las reduce y las guarda como las que se
// sueltan (vendor `pizarraPrepararImagen`).
import { readFile, stat } from "node:fs/promises";
import { basename, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { claveDeImagen } from "../lib/mcp/esquemas.ts";
import { tipoDeImagen } from "../lib/imagenes.ts";

/**
 * Como mucho, 7 MB de imágenes por orden: en base64 son 9,4 MB, y la orden
 * entera tiene que pasar por debajo de los 10 MB que deja pasar el servidor
 * (`TOPE_ORDEN_MCP`, lib/cuerpo.ts). La pestaña las reduce después a 1440 px.
 */
export const MAX_IMAGENES = 7 * 1024 * 1024;
const ESPERA_MS = 15_000;
const MAX_SALTOS = 3;

const megas = (n) => `${(n / 1024 / 1024).toFixed(1).replace(".", ",")} MB`;

/** Una ruta a su camino: `file://…`, la de Git Bash (`/c/Users/…`) en Windows, o tal cual. */
function caminoDe(ruta) {
  if (/^file:\/\//i.test(ruta)) return fileURLToPath(ruta);
  const bash = process.platform === "win32" && ruta.match(/^\/([a-z])\/(.*)$/i);
  if (bash) return `${bash[1].toUpperCase()}:\\${bash[2].replace(/\//g, "\\")}`;
  return resolve(ruta);
}

async function leerArchivo(ruta, queda) {
  const camino = caminoDe(ruta);
  let info;
  try {
    info = await stat(camino);
  } catch {
    throw new Error(`no encuentro el archivo «${ruta}»`);
  }
  if (!info.isFile()) throw new Error(`«${ruta}» no es un archivo`);
  if (info.size > queda) throw new Error(`pesa ${megas(info.size)}; como mucho ${megas(MAX_IMAGENES)} de imágenes por tanda`);
  return { bytes: new Uint8Array(await readFile(camino)), nombre: basename(camino) };
}

/** Una dirección web: redirecciones a mano (y solo a http/https), con tiempo y tope de tamaño leyendo por trozos. */
async function leerDireccion(direccion, queda) {
  let actual = direccion;
  for (let salto = 0; salto <= MAX_SALTOS; salto++) {
    const url = new URL(actual);
    if (url.protocol !== "http:" && url.protocol !== "https:") throw new Error("solo direcciones http:// o https://");
    let r;
    try {
      r = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(ESPERA_MS), headers: { accept: "image/*" } });
    } catch (error) {
      throw new Error(error?.name === "TimeoutError" ? "la dirección no contesta (15 s)" : "no se pudo llegar a esa dirección");
    }
    if (r.status >= 300 && r.status < 400) {
      const destino = r.headers.get("location");
      if (!destino) throw new Error(`la dirección redirige (${r.status}) sin decir adónde`);
      actual = new URL(destino, url).href;
      continue;
    }
    if (!r.ok) throw new Error(`la dirección contesta ${r.status}`);
    const largo = Number(r.headers.get("content-length"));
    if (largo > queda) throw new Error(`pesa ${megas(largo)}; como mucho ${megas(MAX_IMAGENES)} de imágenes por tanda`);
    const trozos = [];
    let total = 0;
    const lector = r.body.getReader();
    for (;;) {
      const { done, value } = await lector.read();
      if (done) break;
      total += value.byteLength;
      if (total > queda) {
        await lector.cancel().catch(() => {});
        throw new Error(`pasa de ${megas(MAX_IMAGENES)} de imágenes por tanda`);
      }
      trozos.push(value);
    }
    const bytes = new Uint8Array(total);
    let desde = 0;
    for (const t of trozos) {
      bytes.set(t, desde);
      desde += t.byteLength;
    }
    let nombre = basename(url.pathname);
    try {
      nombre = decodeURIComponent(nombre);
    } catch {
      // un «%» mal escrito: el nombre tal cual
    }
    return { bytes, nombre: nombre || "imagen" };
  }
  throw new Error("la dirección redirige demasiadas veces");
}

/**
 * Las fuentes de imagen de unas piezas, unos cambios o el contenido de una
 * plantilla (lo que la pestaña buscará por su clave). Plan 19: también las de
 * DENTRO (las capturas y el avatar de una plantilla o de un bloque).
 */
export function fuentesDe(lista) {
  const fuentes = [];
  const mirar = (x, hondo) => {
    if (!x || typeof x !== "object" || hondo > 8) return;
    if (Array.isArray(x)) {
      for (const y of x) mirar(y, hondo + 1);
      return;
    }
    if (x.tipo === "imagen") fuentes.push(x);
    if (x.foto && typeof x.foto === "object") fuentes.push(x.foto);
    for (const [k, y] of Object.entries(x)) if (k !== "foto" && y && typeof y === "object") mirar(y, hondo + 1);
  };
  mirar(lista, 0);
  // solo claves que caben (una de más de 2.000 letras, esa pieza ya no vale: su aviso lo da la pestaña)
  return fuentes.filter((f) => typeof (f.archivo ?? f.url) === "string" && (f.archivo ?? f.url).length <= 2000);
}

/**
 * Lee las imágenes de esas fuentes. Devuelve `{ clave: { datos, tipo, nombre } }`
 * o, la que no se pudo, `{ clave: { error } }` (la pestaña lo avisa y pone lo demás).
 */
export async function leerImagenes(fuentes) {
  const imagenes = {};
  let usado = 0;
  for (const f of fuentes) {
    const clave = claveDeImagen(f);
    if (!clave || imagenes[clave]) continue;
    try {
      const { bytes, nombre } = f.archivo ? await leerArchivo(f.archivo, MAX_IMAGENES - usado) : await leerDireccion(f.url, MAX_IMAGENES - usado);
      const tipo = tipoDeImagen(bytes);
      if (tipo === "image/gif") throw new Error("los GIF no se pueden poner desde aquí (conviértelo a png o webp)");
      if (!tipo) throw new Error("no es una imagen (png, jpg, webp o svg)");
      usado += bytes.byteLength;
      imagenes[clave] = { datos: Buffer.from(bytes).toString("base64"), tipo, nombre: nombre.slice(0, 200) };
    } catch (error) {
      // corto: una dirección firmada puede medir cientos de letras
      const corta = clave.length > 80 ? `${clave.slice(0, 77)}…` : clave;
      imagenes[clave] = { error: `«${corta}»: ${error instanceof Error ? error.message : String(error)}`.slice(0, 500) };
    }
  }
  return imagenes;
}
