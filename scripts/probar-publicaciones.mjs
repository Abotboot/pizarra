// Pruebas de lib/publicaciones.ts (Plan 11: publicaciones de las redes). Se
// lanzan con `npm run probar:publicaciones`:
//   node --experimental-strip-types --test scripts/probar-publicaciones.mjs
// Sin red: lo que se prueba es reconocer enlaces, lo que lleva una ficha y lo
// que el servidor calcula antes de pedir nada.

import assert from "node:assert/strict";
import { test } from "node:test";
import {
  datosPublicacion,
  enlaceDe,
  esEnlaceCorto,
  leerInstagram,
  medidasImagen,
  portadaPermitida,
  queEs,
  reconocerEnlace,
  reproductorDe,
  tokenX,
} from "../lib/publicaciones.ts";

const r = (t) => reconocerEnlace(t);

test("Instagram: post, reel, reels y tv, con o sin usuario, con o sin https", () => {
  assert.deepEqual(r("https://www.instagram.com/p/DcwGTPZFp4V/"), {
    ok: true,
    red: "instagram",
    id: "DcwGTPZFp4V",
    tipo: "publicacion",
    usuario: "",
    enlace: "https://www.instagram.com/p/DcwGTPZFp4V/",
  });
  assert.equal(r("https://instagram.com/reel/DW1jOC8DRmO/?igsh=abc").tipo, "video");
  assert.equal(r("https://www.instagram.com/reels/DW1jOC8DRmO").id, "DW1jOC8DRmO");
  assert.equal(r("https://www.instagram.com/tv/DW1jOC8DRmO/").tipo, "video");
  const conUsuario = r("https://www.instagram.com/nordhelo/reel/DW1jOC8DRmO/");
  assert.equal(conUsuario.usuario, "nordhelo");
  assert.equal(conUsuario.enlace, "https://www.instagram.com/reel/DW1jOC8DRmO/");
  assert.equal(r("www.instagram.com/p/DcwGTPZFp4V/").ok, true);
  assert.equal(r("  https://www.instagram.com/p/DcwGTPZFp4V/  ").ok, true);
});

test("TikTok: vídeo, fotos y enlaces cortos del móvil", () => {
  const v = r("https://www.tiktok.com/@khaby.lame/video/7678009073421405471?is_from_webapp=1");
  assert.equal(v.red, "tiktok");
  assert.equal(v.id, "7678009073421405471");
  assert.equal(v.tipo, "video");
  assert.equal(v.usuario, "khaby.lame");
  assert.equal(r("https://www.tiktok.com/@tiktok/photo/7666214645006421278").tipo, "carrusel");
  assert.equal(r("https://www.tiktok.com/@/video/7678009073421405471").usuario, "");
  for (const corto of ["https://vm.tiktok.com/ZMabc123/", "https://vt.tiktok.com/ZSxyz/", "https://www.tiktok.com/t/ZT8abc/"]) {
    assert.equal(esEnlaceCorto(corto), true, corto);
    assert.equal(r(corto).corto, true, corto);
  }
  assert.equal(esEnlaceCorto("https://www.tiktok.com/@a/video/7678009073421405471"), false);
});

test("YouTube: watch, shorts, live, youtu.be y embed; el id tiene 11", () => {
  assert.equal(r("https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=10s").id, "dQw4w9WgXcQ");
  assert.equal(r("https://youtu.be/dQw4w9WgXcQ?si=xyz").id, "dQw4w9WgXcQ");
  assert.equal(r("https://m.youtube.com/watch?v=dQw4w9WgXcQ").ok, true);
  const s = r("https://www.youtube.com/shorts/z6vcb6sBFl8");
  assert.equal(s.tipo, "short");
  assert.equal(s.enlace, "https://www.youtube.com/shorts/z6vcb6sBFl8");
  assert.equal(r("https://www.youtube.com/live/dQw4w9WgXcQ").ok, true);
  assert.equal(r("https://www.youtube.com/watch?v=corto").ok, false);
});

test("X y Twitter: /usuario/status/id", () => {
  const x = r("https://x.com/NASA/status/2039534080585314704?s=20");
  assert.deepEqual(x, {
    ok: true,
    red: "x",
    id: "2039534080585314704",
    tipo: "tuit",
    usuario: "NASA",
    enlace: "https://x.com/NASA/status/2039534080585314704",
  });
  assert.equal(r("https://twitter.com/jack/status/20").id, "20");
  assert.equal(r("https://mobile.twitter.com/jack/status/20").ok, true);
  assert.equal(r("https://x.com/i/status/20").usuario, "");
});

test("lo que no vale, con su motivo", () => {
  const motivo = (t) => r(t).motivo;
  assert.equal(motivo(""), "vacio");
  assert.equal(motivo("   "), "vacio");
  assert.equal(motivo("hola"), "no-enlace");
  assert.equal(motivo("https://www.google.com/search?q=gatos"), "no-enlace");
  assert.equal(motivo("https://www.facebook.com/nike/videos/123"), "otra-red");
  assert.equal(motivo("https://www.linkedin.com/posts/alguien-123"), "otra-red");
  assert.equal(motivo("https://es.pinterest.com/pin/123/"), "otra-red");
  assert.equal(motivo("https://www.threads.net/@nasa/post/abc"), "otra-red");
  // perfiles y canales: no son publicaciones
  assert.equal(motivo("https://www.instagram.com/nasa/"), "perfil");
  assert.equal(motivo("https://www.tiktok.com/@khaby.lame"), "perfil");
  assert.equal(motivo("https://www.youtube.com/@NASA"), "perfil");
  assert.equal(motivo("https://x.com/NASA"), "perfil");
  // dos enlaces a la vez, no
  assert.equal(motivo("https://youtu.be/dQw4w9WgXcQ https://youtu.be/dQw4w9WgXcQ"), "no-enlace");
  assert.equal(motivo("javascript:alert(1)"), "no-enlace");
});

test("qué se dice al reconocer", () => {
  assert.equal(queEs("instagram", "video"), "Reel de Instagram");
  assert.equal(queEs("instagram", "carrusel"), "Carrusel de Instagram");
  assert.equal(queEs("tiktok", "carrusel"), "Carrusel de TikTok");
  assert.equal(queEs("youtube", "short"), "Short de YouTube");
  assert.equal(queEs("x", "tuit"), "Tuit de X");
});

const BUENA = { v: 1, red: "instagram", id: "DW1jOC8DRmO", tipo: "video", usuario: "nordhelo", ruta: "reel", base: [340, 560], play: [0.5, 0.4, 0.07] };

test("datosPublicacion: lo bueno pasa y lo raro no", () => {
  assert.deepEqual(datosPublicacion({ pizarraPublicacion: BUENA }), BUENA);
  const sin = (cambio) => datosPublicacion({ pizarraPublicacion: { ...BUENA, ...cambio } });
  assert.equal(sin({ v: 2 }), null);
  assert.equal(sin({ red: "facebook" }), null);
  assert.equal(sin({ id: "../../x" }), null);
  assert.equal(sin({ red: "x" }), null); // el id no tiene la forma de un tuit (solo cifras)
  assert.equal(sin({ red: "tiktok" }), null);
  assert.equal(sin({ tipo: "otro" }), null);
  assert.equal(sin({ usuario: "<script>" }), null);
  assert.equal(sin({ ruta: "stories" }), null);
  assert.equal(sin({ base: [10, 560] }), null);
  assert.equal(sin({ base: [340] }), null);
  assert.equal(sin({ play: [0.5, 2, 0.1] }), null);
  assert.equal(datosPublicacion(null), null);
  assert.equal(datosPublicacion({}), null);
  // sin usuario ni ruta, vale
  const minima = { ...BUENA };
  delete minima.usuario;
  delete minima.ruta;
  assert.deepEqual(datosPublicacion({ pizarraPublicacion: minima }), minima);
});

test("el reproductor sale SOLO de la red y el id", () => {
  assert.equal(reproductorDe({ red: "youtube", id: "dQw4w9WgXcQ" }), "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1&rel=0&playsinline=1");
  assert.equal(
    reproductorDe({ red: "youtube", id: "dQw4w9WgXcQ" }, "http://localhost:3000"),
    "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1&rel=0&playsinline=1&enablejsapi=1&origin=http%3A%2F%2Flocalhost%3A3000",
  );
  assert.equal(reproductorDe({ red: "tiktok", id: "7678009073421405471" }), "https://www.tiktok.com/player/v1/7678009073421405471?autoplay=1&rel=0");
  assert.equal(reproductorDe({ red: "instagram", id: "DW1jOC8DRmO" }), "https://www.instagram.com/p/DW1jOC8DRmO/embed/");
  assert.equal(reproductorDe({ red: "x", id: "20" }), "https://platform.twitter.com/embed/Tweet.html?id=20&dnt=true&lang=es");
  assert.equal(enlaceDe({ red: "x", id: "20", tipo: "tuit" }), "https://x.com/i/status/20");
  assert.equal(enlaceDe({ red: "tiktok", id: "7666214645006421278", tipo: "carrusel", usuario: "tiktok" }), "https://www.tiktok.com/@tiktok/photo/7666214645006421278");
  assert.equal(enlaceDe({ red: "instagram", id: "DW1jOC8DRmO", tipo: "video", ruta: "reel" }), "https://www.instagram.com/reel/DW1jOC8DRmO/");
});

test("el token de X: el medido con el servidor de X (tuit 20)", () => {
  assert.equal(tokenX("20"), "6dq1a2xwd93");
});

test("portadas: solo https y de los dominios de imágenes de las 4 redes", () => {
  for (const bien of [
    "https://i.ytimg.com/vi/dQw4w9WgXcQ/oar2.jpg",
    "https://p16-common-sign.tiktokcdn-eu.com/tos/abc~tplv.image?x-expires=1",
    "https://p19-sign.tiktokcdn.com/obj/abc.jpeg",
    "https://scontent-mad1-1.cdninstagram.com/v/t51/abc.jpg?oe=6AC043FA",
    "https://scontent.fmad1-1.fna.fbcdn.net/v/abc.jpg",
    "https://pbs.twimg.com/media/HCLYeDlXUAMTYv2.jpg",
  ]) {
    assert.equal(portadaPermitida(bien), true, bien);
  }
  for (const mal of [
    "http://i.ytimg.com/vi/x/oar2.jpg",
    "https://i.ytimg.com:8443/vi/x/oar2.jpg",
    "https://localhost/imagen.jpg",
    "https://169.254.169.254/latest/meta-data",
    "https://evil.com/?x=pbs.twimg.com",
    "https://pbs.twimg.com.evil.com/a.jpg",
    "https://cdninstagram.com.evil.net/a.jpg",
    "file:///etc/passwd",
    "no es una dirección",
  ]) {
    assert.equal(portadaPermitida(mal), false, mal);
  }
});

test("leerInstagram: la página de inserción (contextJSON)", () => {
  const datos = {
    gql_data: {
      shortcode_media: {
        __typename: "GraphVideo",
        is_video: true,
        display_url: "https://scontent.cdninstagram.com/a.jpg",
        dimensions: { width: 640, height: 1138 },
        owner: { username: "nordhelo" },
        edge_liked_by: { count: 15191311 },
        edge_media_to_comment: { count: 34228 },
        edge_media_to_caption: { edges: [{ node: { text: "The final touch" } }] },
      },
    },
  };
  // Instagram lo manda como un texto con el JSON dentro
  const html = `<script>window.x = {"contextJSON":${JSON.stringify(JSON.stringify(datos))}};</script>`;
  assert.deepEqual(leerInstagram(html), {
    tipo: "video",
    usuario: "nordhelo",
    avatar: null,
    portada: "https://scontent.cdninstagram.com/a.jpg",
    ancho: 640,
    alto: 1138,
    meGusta: 15191311,
    comentarios: 34228,
    piezas: 0,
    texto: "The final touch",
  });
  const carrusel = structuredClone(datos);
  carrusel.gql_data.shortcode_media.edge_sidecar_to_children = { edges: [{}, {}, {}] };
  carrusel.gql_data.shortcode_media.is_video = false;
  const html2 = `{"contextJSON":${JSON.stringify(JSON.stringify(carrusel))}}`;
  assert.equal(leerInstagram(html2).tipo, "carrusel");
  assert.equal(leerInstagram(html2).piezas, 3);
  assert.equal(leerInstagram("<html>Inicia sesión</html>"), null);
});

test("medidasImagen: PNG, GIF, JPEG y WebP por sus bytes", () => {
  const png = new Uint8Array(32);
  png.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  png.set([0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52, 0, 0, 0x07, 0x80, 0, 0, 0x04, 0x38], 8);
  assert.deepEqual(medidasImagen(png), { ancho: 1920, alto: 1080 });
  const gif = new Uint8Array([0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 0x40, 0x01, 0xf0, 0x00, 0, 0]);
  assert.deepEqual(medidasImagen(gif), { ancho: 320, alto: 240 });
  // JPEG: SOI, un APP0 de 16 bytes y el SOF0 con alto 1920 y ancho 1080
  const jpeg = new Uint8Array([
    0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, ...new Array(14).fill(0),
    0xff, 0xc0, 0x00, 0x11, 0x08, 0x07, 0x80, 0x04, 0x38, 0x03, 0, 0, 0, 0,
  ]);
  assert.deepEqual(medidasImagen(jpeg), { ancho: 1080, alto: 1920 });
  // WebP con VP8X: 720 × 1280
  const webp = new Uint8Array(32);
  webp.set([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50, 0x56, 0x50, 0x38, 0x58]);
  webp.set([(720 - 1) & 0xff, ((720 - 1) >> 8) & 0xff, 0, (1280 - 1) & 0xff, ((1280 - 1) >> 8) & 0xff, 0], 24);
  assert.deepEqual(medidasImagen(webp), { ancho: 720, alto: 1280 });
  assert.equal(medidasImagen(new Uint8Array([1, 2, 3])), null);
});

test("Loom (2026-10-01): enlaces, reproductor, ficha y portada", () => {
  const ID = "184bd186134943d5b58a72fd29242ddf";
  const r = reconocerEnlace(`https://www.loom.com/share/${ID}`);
  assert.equal(r.ok, true);
  assert.equal(r.red, "loom");
  assert.equal(r.id, ID);
  assert.equal(r.enlace, `https://www.loom.com/share/${ID}`);
  // con ?sid, sin www, sin https, /embed/ y con el título delante
  assert.equal(reconocerEnlace(`https://www.loom.com/share/${ID}?sid=abc-123`).id, ID);
  assert.equal(reconocerEnlace(`loom.com/share/${ID}`).id, ID);
  assert.equal(reconocerEnlace(`https://www.loom.com/embed/${ID}`).id, ID);
  assert.equal(reconocerEnlace(`https://www.loom.com/share/Mi-video-de-prueba-${ID}`).id, ID);
  // lo que no es un vídeo: perfil; y un id que no tiene su forma, tampoco
  assert.equal(reconocerEnlace("https://www.loom.com/looms/videos").motivo, "perfil");
  assert.equal(reconocerEnlace("https://www.loom.com/share/NO-ES-UN-ID").motivo, "perfil");
  assert.equal(reconocerEnlace("https://www.loom.com/share/184BD186134943D5B58A72FD29242DDF").motivo, "perfil");
  assert.equal(queEs("loom", "video"), "Vídeo de Loom");
  // el reproductor y «Abrir en Loom», hechos solo con el id
  assert.equal(reproductorDe({ red: "loom", id: ID }), `https://www.loom.com/embed/${ID}?autoplay=1&hideEmbedTopBar=true`);
  assert.equal(enlaceDe({ red: "loom", id: ID, tipo: "video" }), `https://www.loom.com/share/${ID}`);
  // la ficha
  const ficha = { v: 1, red: "loom", id: ID, tipo: "video", base: [320, 240], play: [0.5, 0.5, 0.1] };
  assert.deepEqual(datosPublicacion({ pizarraPublicacion: ficha }), ficha);
  assert.equal(datosPublicacion({ pizarraPublicacion: { ...ficha, id: "../evil" } }), null);
  // su portada, sí; otra web, no
  assert.equal(portadaPermitida(`https://cdn.loom.com/sessions/thumbnails/${ID}-1651007803196.jpg`), true);
  assert.equal(portadaPermitida("https://cdn.loom.com.malo.example/x.jpg"), false);
  assert.equal(portadaPermitida("http://cdn.loom.com/x.jpg"), false);
});
