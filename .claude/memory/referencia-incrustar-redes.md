---
name: referencia-incrustar-redes
description: Incrustar publicaciones de YouTube, TikTok, Instagram y X en la Pizarra — reproductores oficiales, portadas gratis SIN sesión y sus trampas, medido el 2026-09-28
metadata:
  type: reference
---

Investigación pedida por Alejandro (2026-09-28) para un botón que pegue el enlace de una
PUBLICACIÓN (vídeo, carrusel, foto; no perfiles) y la muestre en la pizarra. Eligió empezar por
**Instagram, TikTok, X y YouTube**; Facebook, LinkedIn, Pinterest y Threads, después. Medido
desde este ordenador con `curl` (como lo haría el servidor de la Pizarra) y con `<iframe>` en una
página de `localhost:3000`. Aún SIN maqueta ni plan.

| Red | Reproductor oficial (se deja incrustar) | Portada gratis sin sesión | ¿Caduca? |
|---|---|---|---|
| YouTube | `youtube-nocookie.com/embed/<id>` | `i.ytimg.com/vi/<id>/oar2.jpg`: forma REAL (1920×1080; Short 1080×1920). ⚠️ `frame0` (lo que usa AI Studio) salió NEGRO (brillo 0) en un vídeo normal | No |
| TikTok vídeo | `tiktok.com/player/v1/<id>` (y `embed/v2/<id>`) | `tiktok.com/oembed?url=…` → `thumbnail_url` 720×1280 | Sí (`x-expires`, días) |
| TikTok fotos (carrusel) | `player/v1/<id>` lo enseña con sus puntitos | oEmbed da **400**; la página `embed/v2/<id>` trae `urlList` con cada foto | Sí |
| Instagram (post, reel, carrusel) | `instagram.com/p/<code>/embed/captioned/` | La misma página: `contextJSON` → `gql_data.shortcode_media` (`display_url`, `dimensions`, `__typename`, piezas del carrusel). ⚠️ SOLO pidiéndola como un iframe (`Sec-Fetch-Dest: iframe`, `Sec-Fetch-Mode: navigate`, `Sec-Fetch-Site: cross-site`): sin esas cabeceras da una página de inicio de sesión sin datos y `X-Frame-Options: DENY` | Sí (`oe=`, ~4 días) |
| X | `platform.twitter.com/embed/Tweet.html?id=<id>` | `cdn.syndication.twimg.com/tweet-result?id=<id>&token=<t>` con `t = ((id/1e15)·π).toString(36)` sin ceros ni punto: `mediaDetails` (portada del vídeo, fotos, medidas) | No (`pbs.twimg.com`) |

**Elegido por él (2026-09-28, sobre maqueta):** botón PROPIO en la barra nueva, «similar a como
lo tiene Poppy» (no una fila de «Adjuntar»), y ficha **B «como en su red»** (YouTube y TikTok,
solo el vídeo; Instagram y X, como su tarjeta con usuario y «me gusta»: al darle al play no
cambia de aspecto). Después, **icono A** (4 logos) y **panel A** (junto a la barra). Hecho: ver
[[decision-redes]].

**Poppy, medido en su pestaña (sin añadir nada):** al PASAR el ratón por su botón (2 × 2 logos)
sale una tarjeta «Social Media Content» con la tecla S, la lista de redes, 6 logos y «Discover
Content»; al hacer CLIC, una ventana en el centro de 425 × 545 (radio 16, Inter 18/600, campo de
40 px, botón «Add to Board» de 48 px) con el consejo de pegar con Ctrl+V. «Add to Board» se
enciende con CUALQUIER texto (probado con «hola»): no comprueba el enlace. Escape la cierra.

Lo que se sabe de la ficha: como las de «Adjuntar» (imagen de Excalidraw con la portada GUARDADA
en `wb-archivos`, porque las de TikTok e Instagram caducan) y el reproductor encima al pulsar ▶
(«portada hasta el play», como Poppy y el nodo Social de AI Studio). Enlaces cortos de TikTok
(`vm.tiktok.com`): se siguen en el servidor, un salto 302 (medido por AI Studio,
`lib/media/enlace-corto.ts`). Reconocer enlaces: `lib/media/enlace-post.ts` de AI Studio (PURO).

**Hecho desde aquí (2026-09-28):** ver [[decision-redes]] y las pruebas RS- de CLAUDE.md. Y una
trampa medida: Instagram, pedido con `fetch` de Node, da su página de login (`fetch` cambia
`sec-fetch-mode` a `cors`); con el módulo `https`, el post.
**Sin comprobar:** reproducir al pulsar ▶ (la pestaña de pruebas estaba OCULTA y Chrome no carga
vídeo ahí; los clics no sacaron a ninguna web). **El techo:** el truco de Instagram y el de X no
son oficiales (si cambian, sale una tarjeta con el logo y el reproductor sigue); Instagram puede
frenar (429) si se pegan muchos seguidos; al pulsar ▶ se conecta a la red social.
