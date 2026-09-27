// Pruebas de lib/adjuntos.ts (qué se puede adjuntar y cómo se llama en el
// almacén). Se lanzan con `npm run probar:adjuntos`:
//   node --experimental-strip-types --test scripts/probar-adjuntos.mjs
// (Node 22.17: el .ts se carga sin compilar; por eso adjuntos.ts no importa
// nada.)

import assert from "node:assert/strict";
import { test } from "node:test";
import {
  aceptarPara,
  datosAdjunto,
  direccionAdjunto,
  duracionTexto,
  esArchivoAdjunto,
  extension,
  formatoDe,
  formatosDe,
  LIMITE_BYTES,
  nombreArchivo,
  paginasTexto,
  TROZO_BYTES,
} from "../lib/adjuntos.ts";

const UUID = "0f8fad5b-d9cb-469f-a165-70867728950e";
const PIZARRA = "35c9efc5-1111-4222-8333-944445555666";

test("el tipo lo decide la extensión, sin importar mayúsculas", () => {
  assert.deepEqual(
    ["a.mp4", "B.MOV", "c.WebM", "voz.m4a", "x.flac", "brief.PDF", "notas.md", "carta.docx"].map(
      (n) => formatoDe(n)?.tipo,
    ),
    ["video", "video", "video", "audio", "audio", "documento", "documento", "documento"],
  );
  // Un tipo fijo por extensión (Windows dice audio/x-m4a; el servidor no se fía).
  assert.equal(formatoDe("voz.m4a")?.mime, "audio/mp4");
  assert.equal(formatoDe("notas.md")?.mime, "text/markdown");
  assert.equal(formatoDe("clip.mov")?.mime, "video/quicktime");
});

test("lo que no se admite", () => {
  for (const n of [
    "video.avi",
    "video.mpeg",
    "foto.png", // las imágenes van por Excalidraw
    "escena.excalidraw",
    "comprimido.zip",
    "sin-extension",
    ".mp4",
    "punto-final.",
    "doc.doc", // el Word antiguo, fuera (como en AI Studio)
    "truco.constructor",
    "truco.__proto__",
  ]) {
    assert.equal(formatoDe(n), null, n);
  }
  assert.equal(extension("a.tar.gz"), "gz");
});

test("el nombre en el almacén y su comprobación", () => {
  const nombre = nombreArchivo(UUID.toUpperCase(), "mp4");
  assert.equal(nombre, `adjunto-${UUID}.mp4`);
  assert.ok(esArchivoAdjunto(nombre));
  for (const malo of [
    `adjunto-${UUID}.avi`,
    `adjunto-${UUID}.mp4.exe`,
    `../adjunto-${UUID}.mp4`,
    `${PIZARRA}/adjunto-${UUID}.mp4`,
    `adjunto-${UUID}`,
    `ficha-${UUID}.mp4`,
    `ADJUNTO-${UUID}.mp4`,
    `adjunto-${UUID}.MP4`,
    "_miniatura.png",
  ]) {
    assert.equal(esArchivoAdjunto(malo), false, malo);
  }
});

test("límites", () => {
  assert.equal(LIMITE_BYTES, 524288000); // lo mismo que el espacio uploads de AI Studio
  assert.equal(TROZO_BYTES, 6291456); // lo que pide Supabase
});

test("textos de la ficha", () => {
  assert.equal(duracionTexto(32.4), "0:32");
  assert.equal(duracionTexto(725), "12:05");
  assert.equal(duracionTexto(3729), "1:02:09");
  assert.equal(duracionTexto(Infinity), "");
  assert.equal(duracionTexto(undefined), "");
  assert.equal(paginasTexto(1), "1 página");
  assert.equal(paginasTexto(12), "12 páginas");
  assert.equal(formatosDe("video"), "MP4, MOV, WebM");
  assert.equal(formatosDe("documento"), "PDF, Word, TXT, MD");
  assert.ok(aceptarPara("audio").split(",").includes(".m4a"));
  assert.ok(!aceptarPara("audio").includes(".mp4"));
});

test("customData de una ficha", () => {
  const bueno = {
    pizarraAdjunto: {
      v: 1,
      tipo: "video",
      pizarra: PIZARRA,
      archivo: `adjunto-${UUID}.mp4`,
      nombre: "anuncio.mp4",
      bytes: 1234,
      duracion: 32,
      play: [0.5, 0.4, 0.07],
      medio: [0, 0, 1, 0.85],
    },
    otraCosa: true,
  };
  assert.equal(datosAdjunto(bueno)?.nombre, "anuncio.mp4");
  assert.equal(direccionAdjunto(datosAdjunto(bueno)), `/api/pizarras/${PIZARRA}/adjuntos/adjunto-${UUID}.mp4`);
  const cambiar = (cambios) => ({ pizarraAdjunto: { ...bueno.pizarraAdjunto, ...cambios } });
  assert.equal(datosAdjunto(null), null);
  assert.equal(datosAdjunto({}), null);
  assert.equal(datosAdjunto(cambiar({ v: 2 })), null);
  assert.equal(datosAdjunto(cambiar({ tipo: "imagen" })), null);
  assert.equal(datosAdjunto(cambiar({ archivo: "../../otra/cosa.mp4" })), null);
  assert.equal(datosAdjunto(cambiar({ pizarra: "no-es-un-id" })), null);
  assert.equal(datosAdjunto(cambiar({ play: [0.5, 2, 0.1] })), null);
  assert.equal(datosAdjunto(cambiar({ medio: [0, 0, 1] })), null);
});
