import "server-only";
import { request as peticionHttps } from "node:https";
import {
  esIdPublicacion,
  leerInstagram,
  medidasImagen,
  portadaPermitida,
  reconocerEnlace,
  tokenX,
  type Publicacion,
  type TipoFicha,
} from "./publicaciones";

export type { Publicacion };

/**
 * Las REDES SOCIALES (Plan 11): la ÚNICA pieza de la Pizarra que habla con
 * Instagram, TikTok, X, YouTube y Loom. Recibe un enlace y devuelve lo que hace falta
 * para dibujar la ficha: qué es, de quién, cuántos «me gusta» y la PORTADA ya
 * descargada (las de TikTok e Instagram caducan en días: la ficha la guarda).
 *
 * Todo gratis y sin sesión, por las vías medidas el 2026-09-28
 * (.claude/memory/referencia-incrustar-redes.md). Ni Apify ni nada de pago.
 *
 * Seguridad: las direcciones se construyen con el id (nunca con lo que mande el
 * navegador); el enlace corto de TikTok solo se sigue dentro de tiktok.com; y
 * las imágenes solo se bajan de los dominios de imágenes de las 4 redes
 * (`portadaPermitida`), por https, con tope de tamaño y de tiempo. Así nadie
 * puede usar el servidor para pedir otra cosa.
 */

export type CodigoRedes = "no-disponible" | "caido" | "no-enlace" | "otra-red" | "perfil";

export class ErrorRedes extends Error {
  constructor(
    readonly codigo: CodigoRedes,
    mensaje: string,
  ) {
    super(mensaje);
    this.name = "ErrorRedes";
  }
}


const ESPERA_MS = 8_000;
const MAX_PORTADA = 5 * 1024 * 1024;
const MAX_AVATAR = 300 * 1024;
const MAX_PAGINA = 3 * 1024 * 1024;
const NAVEGADOR =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36";

async function pedir(direccion: string, cabeceras: Record<string, string> = {}): Promise<Response> {
  try {
    return await fetch(direccion, {
      headers: { "user-agent": NAVEGADOR, "accept-language": "es-ES,es;q=0.9", ...cabeceras },
      redirect: "manual",
      cache: "no-store",
      signal: AbortSignal.timeout(ESPERA_MS),
    });
  } catch {
    throw new ErrorRedes("caido", `sin respuesta de ${new URL(direccion).hostname}`);
  }
}

/** El texto de una respuesta, con tope (una página no puede llenar la memoria). */
async function texto(r: Response, tope: number): Promise<string> {
  const bytes = await leerConTope(r, tope);
  return new TextDecoder().decode(bytes);
}

async function leerConTope(r: Response, tope: number): Promise<Uint8Array> {
  const anunciado = Number(r.headers.get("content-length"));
  if (anunciado > tope) {
    void r.body?.cancel().catch(() => {});
    throw new ErrorRedes("caido", "respuesta demasiado grande");
  }
  if (!r.body) return new Uint8Array();
  const lector = r.body.getReader();
  const trozos: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await lector.read();
    if (done) break;
    total += value.byteLength;
    if (total > tope) {
      void lector.cancel().catch(() => {});
      throw new ErrorRedes("caido", "respuesta demasiado grande");
    }
    trozos.push(value);
  }
  const todo = new Uint8Array(total);
  let i = 0;
  for (const t of trozos) {
    todo.set(t, i);
    i += t.byteLength;
  }
  return todo;
}

/**
 * Una página pedida con el módulo `https` de Node y no con `fetch`: `fetch`
 * cambia por su cuenta `sec-fetch-mode` a `cors` (lo dice su norma), e
 * Instagram entonces contesta con su página de iniciar sesión (medido el
 * 2026-09-28: con `fetch`, 640 KB sin datos; con `https`, 274 KB con el post).
 */
function paginaHttps(direccion: string, cabeceras: Record<string, string>): Promise<{ status: number; texto: string }> {
  return new Promise((resolver, rechazar) => {
    const peticion = peticionHttps(
      direccion,
      { headers: { "user-agent": NAVEGADOR, "accept-language": "es-ES,es;q=0.9", ...cabeceras }, timeout: ESPERA_MS },
      (r) => {
        const trozos: Buffer[] = [];
        let total = 0;
        r.on("data", (t: Buffer) => {
          total += t.byteLength;
          if (total > MAX_PAGINA) {
            r.destroy();
            rechazar(new ErrorRedes("caido", "respuesta demasiado grande"));
            return;
          }
          trozos.push(t);
        });
        r.on("end", () => resolver({ status: r.statusCode ?? 0, texto: Buffer.concat(trozos).toString("utf8") }));
        r.on("error", () => rechazar(new ErrorRedes("caido", `sin respuesta de ${new URL(direccion).hostname}`)));
      },
    );
    peticion.on("timeout", () => peticion.destroy(new Error("tiempo")));
    peticion.on("error", () => rechazar(new ErrorRedes("caido", `sin respuesta de ${new URL(direccion).hostname}`)));
    peticion.end();
  });
}

async function json<T>(r: Response): Promise<T> {
  try {
    return JSON.parse(await texto(r, MAX_PAGINA)) as T;
  } catch (e) {
    if (e instanceof ErrorRedes) throw e;
    throw new ErrorRedes("caido", "respuesta que no se entiende");
  }
}

/**
 * Baja una imagen (portada o foto de perfil) de un dominio permitido, siguiendo
 * como mucho 3 redirecciones y comprobando cada una. `null` si no se puede:
 * la ficha sale igual, con la tarjeta de su red.
 */
async function imagen(direccion: string | null | undefined, tope: number): Promise<{ url: string; ancho: number; alto: number } | null> {
  let actual = direccion ?? "";
  for (let salto = 0; salto < 4; salto++) {
    if (!portadaPermitida(actual)) return null;
    let r: Response;
    try {
      r = await pedir(actual, { accept: "image/avif,image/webp,image/*;q=0.8" });
    } catch {
      return null;
    }
    if (r.status >= 300 && r.status < 400) {
      const destino = r.headers.get("location");
      void r.body?.cancel().catch(() => {});
      if (!destino) return null;
      actual = new URL(destino, actual).toString();
      continue;
    }
    const tipo = (r.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
    if (!r.ok || !/^image\/(jpeg|png|webp|gif)$/.test(tipo)) {
      void r.body?.cancel().catch(() => {});
      return null;
    }
    try {
      const bytes = await leerConTope(r, tope);
      const medidas = medidasImagen(bytes);
      if (!medidas || !medidas.ancho || !medidas.alto) return null;
      return { url: `data:${tipo};base64,${Buffer.from(bytes).toString("base64")}`, ...medidas };
    } catch {
      return null;
    }
  }
  return null;
}

/** Un enlace corto de TikTok, seguido hasta su vídeo (solo dentro de tiktok.com). */
async function expandirCorto(enlace: string): Promise<string> {
  let actual = enlace;
  for (let salto = 0; salto < 4; salto++) {
    const r = await pedir(actual);
    void r.body?.cancel().catch(() => {});
    const destino = r.headers.get("location");
    if (!destino || r.status < 300 || r.status >= 400) break;
    const siguiente = new URL(destino, actual);
    const host = siguiente.hostname.toLowerCase();
    if (siguiente.protocol !== "https:" || !(host === "tiktok.com" || host.endsWith(".tiktok.com"))) break;
    actual = `${siguiente.origin}${siguiente.pathname}`;
    const r2 = reconocerEnlace(actual);
    if (r2.ok && !("corto" in r2)) return actual;
  }
  // TikTok manda a su portada los códigos que no existen (medido por AI Studio)
  throw new ErrorRedes("no-disponible", "el enlace corto no lleva a ninguna publicación");
}

// ── Cada red ────────────────────────────────────────────────────────────────

async function youtube(id: string, short: boolean): Promise<Publicacion> {
  const r = await pedir(
    `https://www.youtube.com/oembed?url=${encodeURIComponent(`https://www.youtube.com/watch?v=${id}`)}&format=json`,
  );
  if (r.status === 400 || r.status === 401 || r.status === 403 || r.status === 404) {
    void r.body?.cancel().catch(() => {});
    throw new ErrorRedes("no-disponible", `oEmbed de YouTube: ${r.status}`);
  }
  if (!r.ok) throw new ErrorRedes("caido", `oEmbed de YouTube: ${r.status}`);
  const d = await json<{ title?: unknown; author_name?: unknown }>(r);
  // `oar2` trae la forma de verdad (apaisado o Short); `frame0` sale negro (medido)
  const portada = (await imagen(`https://i.ytimg.com/vi/${id}/oar2.jpg`, MAX_PORTADA)) ??
    (await imagen(`https://i.ytimg.com/vi/${id}/hqdefault.jpg`, MAX_PORTADA));
  const canal = typeof d.author_name === "string" ? d.author_name.slice(0, 80) : "";
  return {
    red: "youtube",
    id,
    tipo: "video",
    usuario: "",
    nombre: canal,
    texto: typeof d.title === "string" ? d.title.slice(0, 300) : "",
    meGusta: null,
    comentarios: null,
    piezas: 0,
    // la de `hqdefault` es 4:3 con bandas: la forma, la del tipo de enlace
    ancho: portada && !portada.url.includes("hqdefault") ? portada.ancho : short ? 9 : 16,
    alto: portada && !portada.url.includes("hqdefault") ? portada.alto : short ? 16 : 9,
    portada: portada?.url ?? null,
    avatar: null,
  };
}

/**
 * Loom (2026-10-01): su oEmbed, público y sin clave (medido: título, duración,
 * tamaño y portada; 404 si no existe o es privado). La portada que da es un GIF
 * animado (371 KB medidos); la misma dirección en `.jpg` es la foto fija (58 KB).
 */
async function loom(id: string): Promise<Publicacion> {
  const r = await pedir(
    `https://www.loom.com/v1/oembed?url=${encodeURIComponent(`https://www.loom.com/share/${id}`)}`,
    { accept: "application/json" },
  );
  if (r.status === 400 || r.status === 401 || r.status === 403 || r.status === 404) {
    void r.body?.cancel().catch(() => {});
    throw new ErrorRedes("no-disponible", `oEmbed de Loom: ${r.status}`);
  }
  if (!r.ok) throw new ErrorRedes("caido", `oEmbed de Loom: ${r.status}`);
  const d = await json<{ title?: unknown; thumbnail_url?: unknown; width?: unknown; height?: unknown }>(r);
  const gif = typeof d.thumbnail_url === "string" ? d.thumbnail_url : "";
  const portada = (gif.endsWith(".gif") ? await imagen(gif.replace(/\.gif$/, ".jpg"), MAX_PORTADA) : null) ??
    (await imagen(gif, MAX_PORTADA));
  const numero = (n: unknown) => (typeof n === "number" && Number.isFinite(n) && n > 0 ? n : null);
  return {
    red: "loom",
    id,
    tipo: "video",
    usuario: "",
    nombre: "",
    texto: typeof d.title === "string" ? d.title.slice(0, 300) : "",
    meGusta: null,
    comentarios: null,
    piezas: 0,
    ancho: portada?.ancho ?? numero(d.width) ?? 16,
    alto: portada?.alto ?? numero(d.height) ?? 9,
    portada: portada?.url ?? null,
    avatar: null,
  };
}

/** Lo que va entre comillas en una página (con `&` y compañía). */
function cadena(literal: string): string {
  try {
    return JSON.parse(literal) as string;
  } catch {
    return "";
  }
}

async function tiktok(id: string, usuario: string, tipo: TipoFicha): Promise<Publicacion> {
  const base: Publicacion = {
    red: "tiktok",
    id,
    tipo,
    usuario,
    nombre: usuario,
    texto: "",
    meGusta: null,
    comentarios: null,
    piezas: 0,
    ancho: 9,
    alto: 16,
    portada: null,
    avatar: null,
  };
  const oembed = await pedir(
    `https://www.tiktok.com/oembed?url=${encodeURIComponent(`https://www.tiktok.com/@${usuario}/${tipo === "carrusel" ? "photo" : "video"}/${id}`)}`,
  );
  let portada: string | null = null;
  if (oembed.ok) {
    const d = await json<{ title?: unknown; author_unique_id?: unknown; author_name?: unknown; thumbnail_url?: unknown }>(
      oembed,
    );
    if (typeof d.title === "string") base.texto = d.title.slice(0, 300);
    if (typeof d.author_unique_id === "string" && /^[A-Za-z0-9_.]{1,40}$/.test(d.author_unique_id)) {
      base.usuario = d.author_unique_id;
    }
    base.nombre = typeof d.author_name === "string" ? d.author_name.slice(0, 80) : base.usuario;
    portada = typeof d.thumbnail_url === "string" ? d.thumbnail_url : null;
  } else {
    void oembed.body?.cancel().catch(() => {});
  }
  // Los carruseles de fotos (el oEmbed da 400, medido) y lo que falte: la página
  // de inserción, pedida como la pide su reproductor
  if (!portada || tipo === "carrusel") {
    const r = await pedir(`https://www.tiktok.com/embed/v2/${id}`, { "sec-fetch-dest": "iframe", "sec-fetch-mode": "navigate" });
    if (r.status === 404) throw new ErrorRedes("no-disponible", "TikTok: 404");
    if (r.ok) {
      const html = await texto(r, MAX_PAGINA);
      const fotos = [...html.matchAll(/"urlList":\[("(?:[^"\\]|\\.)*")/g)]
        .map((m) => cadena(m[1]))
        .filter((u) => /photomode/.test(u));
      if (fotos.length) {
        base.tipo = "carrusel";
        base.piezas = new Set(fotos).size;
        portada = portada ?? fotos[0];
      }
      if (!base.texto) base.texto = cadena(/"desc":("(?:[^"\\]|\\.)*")/.exec(html)?.[1] ?? '""').slice(0, 300);
      const likes = /"diggCount":(\d+)/.exec(html);
      if (likes) base.meGusta = Number(likes[1]);
    } else {
      void r.body?.cancel().catch(() => {});
    }
  }
  if (!portada && !oembed.ok) {
    if (oembed.status === 400 || oembed.status === 404) throw new ErrorRedes("no-disponible", `oEmbed de TikTok: ${oembed.status}`);
    throw new ErrorRedes("caido", `oEmbed de TikTok: ${oembed.status}`);
  }
  const img = await imagen(portada, MAX_PORTADA);
  if (img) {
    base.portada = img.url;
    base.ancho = img.ancho;
    base.alto = img.alto;
  }
  return base;
}

async function instagram(id: string, usuario: string, video: boolean, origen: string): Promise<Publicacion> {
  // Pedida como la pide su reproductor en otra web: sin esas cabeceras, Instagram
  // contesta con su página de iniciar sesión (medido el 2026-09-28)
  const r = await paginaHttps(`https://www.instagram.com/p/${id}/embed/captioned/`, {
    accept: "text/html",
    "sec-fetch-dest": "iframe",
    "sec-fetch-mode": "navigate",
    "sec-fetch-site": "cross-site",
    referer: `${origen}/`,
  });
  if (r.status === 404) throw new ErrorRedes("no-disponible", "Instagram: 404");
  if (r.status < 200 || r.status >= 300) throw new ErrorRedes("caido", `Instagram: ${r.status}`);
  const d = leerInstagram(r.texto);
  const base: Publicacion = {
    red: "instagram",
    id,
    tipo: video ? "video" : "foto",
    usuario,
    nombre: usuario,
    ruta: video ? "reel" : "p",
    texto: "",
    meGusta: null,
    comentarios: null,
    piezas: 0,
    ancho: video ? 9 : 4,
    alto: video ? 16 : 5,
    portada: null,
    avatar: null,
  };
  if (!d) {
    // Borrada, privada o que no existe: Instagram pone su aviso (`EmbedBrokenMedia`,
    // medido con un código inventado el 2026-09-28)
    if (r.texto.includes("EmbedBrokenMedia")) throw new ErrorRedes("no-disponible", "Instagram: no disponible");
    // Sin sus datos (Instagram lo cambió o frena): la tarjeta con el logo, y el
    // reproductor funciona igual
    return base;
  }
  const [portada, avatar] = await Promise.all([imagen(d.portada, MAX_PORTADA), imagen(d.avatar, MAX_AVATAR)]);
  return {
    ...base,
    tipo: d.tipo,
    usuario: d.usuario || usuario,
    nombre: d.usuario || usuario,
    ruta: d.tipo === "video" ? "reel" : "p",
    texto: d.texto,
    meGusta: d.meGusta,
    comentarios: d.comentarios,
    piezas: d.piezas,
    ancho: d.ancho ?? portada?.ancho ?? base.ancho,
    alto: d.alto ?? portada?.alto ?? base.alto,
    portada: portada?.url ?? null,
    avatar: avatar?.url ?? null,
  };
}

type Tuit = {
  __typename?: string;
  text?: string;
  created_at?: string;
  display_text_range?: [number, number];
  favorite_count?: number;
  conversation_count?: number;
  user?: { screen_name?: string; name?: string; profile_image_url_https?: string };
  entities?: { urls?: { url?: string; display_url?: string }[] };
  photos?: unknown[];
  mediaDetails?: { type?: string; media_url_https?: string; original_info?: { width?: number; height?: number } }[];
};

async function x(id: string): Promise<Publicacion> {
  const r = await pedir(`https://cdn.syndication.twimg.com/tweet-result?id=${id}&lang=es&token=${tokenX(id)}`);
  if (r.status === 404) throw new ErrorRedes("no-disponible", "X: 404");
  if (!r.ok) {
    void r.body?.cancel().catch(() => {});
    throw new ErrorRedes("caido", `X: ${r.status}`);
  }
  const d = await json<Tuit>(r);
  if (d.__typename && d.__typename !== "Tweet") throw new ErrorRedes("no-disponible", `X: ${d.__typename}`);
  const medios = d.mediaDetails ?? [];
  const primero = medios[0];
  const hayVideo = medios.some((m) => m.type === "video" || m.type === "animated_gif");
  const fotos = medios.filter((m) => m.type === "photo").length;
  const usuario = typeof d.user?.screen_name === "string" && /^[A-Za-z0-9_]{1,40}$/.test(d.user.screen_name) ? d.user.screen_name : "";
  // Sin el enlace de la foto del final (X lo quita al enseñarlo)
  const [desde, hasta] = Array.isArray(d.display_text_range) ? d.display_text_range : [0, d.text?.length ?? 0];
  let escrito = typeof d.text === "string" ? [...d.text].slice(desde, hasta).join("") : "";
  // Los enlaces, como los enseña X (`go.nasa.gov/…`), no el acortado (`t.co/…`)
  for (const u of d.entities?.urls ?? []) {
    if (typeof u.url === "string" && typeof u.display_url === "string") escrito = escrito.split(u.url).join(u.display_url);
  }
  const [portada, avatar] = await Promise.all([
    imagen(primero?.media_url_https, MAX_PORTADA),
    imagen(d.user?.profile_image_url_https?.replace("_normal.", "_bigger."), MAX_AVATAR),
  ]);
  return {
    red: "x",
    id,
    tipo: hayVideo ? "video" : fotos > 1 ? "carrusel" : fotos === 1 ? "foto" : "tuit",
    usuario,
    nombre: typeof d.user?.name === "string" ? d.user.name.slice(0, 80) : usuario,
    texto: escrito.slice(0, 600),
    meGusta: typeof d.favorite_count === "number" ? d.favorite_count : null,
    comentarios: typeof d.conversation_count === "number" ? d.conversation_count : null,
    piezas: fotos > 1 ? fotos : 0,
    ...(typeof d.created_at === "string" && !Number.isNaN(Date.parse(d.created_at)) ? { fecha: d.created_at } : {}),
    ancho: primero?.original_info?.width ?? portada?.ancho ?? null,
    alto: primero?.original_info?.height ?? portada?.alto ?? null,
    portada: portada?.url ?? null,
    avatar: avatar?.url ?? null,
  };
}

/**
 * Busca la publicación de un enlace. `origen`: la dirección de la Pizarra (la
 * pide Instagram como «de dónde viene»). Lanza `ErrorRedes`.
 */
export async function buscarPublicacion(enlace: string, origen: string): Promise<Publicacion> {
  let reconocido = reconocerEnlace(enlace);
  if (reconocido.ok && "corto" in reconocido) reconocido = reconocerEnlace(await expandirCorto(reconocido.enlace));
  if (!reconocido.ok) throw new ErrorRedes(reconocido.motivo === "vacio" ? "no-enlace" : reconocido.motivo, "enlace");
  if ("corto" in reconocido) throw new ErrorRedes("no-disponible", "enlace corto sin salida");
  const { red, id, tipo, usuario } = reconocido;
  if (!esIdPublicacion(red, id)) throw new ErrorRedes("no-enlace", "id");
  switch (red) {
    case "youtube":
      return youtube(id, tipo === "short");
    case "tiktok":
      return tiktok(id, usuario, tipo === "carrusel" ? "carrusel" : "video");
    case "instagram":
      return instagram(id, usuario, tipo === "video", origen);
    case "x":
      return x(id);
    case "loom":
      return loom(id);
  }
}
