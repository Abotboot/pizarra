---
name: decision-redes
description: «Redes sociales» (Plan 11, 2026-09-28) — pegar el enlace de una publicación de Instagram, TikTok, X o YouTube y verla en la pizarra; qué eligió Alejandro sobre maqueta, qué decidí yo y lo que no hace
metadata:
  type: project
---

**«Redes sociales» = el botón social de Poppy en la Pizarra** (Plan 11, aprobado el 2026-09-28;
hecho y probado desde aquí el mismo día, SIN commit hasta que él lo pida). Lo pidió él: «poder
reproducir dentro de la pizarra los vídeos o posts» y hacerlos «más grandes o más pequeños».
**No** transcribir ni analizar (lo dijo expresamente: «No quiero transcribir ni hacer lo que hace
Poppy»). Lo que le interesa son las **publicaciones** (vídeos, carruseles…), no perfiles.

Lo que eligió él:
- **Redes:** Instagram, TikTok, X y YouTube («quiero que se reconozcan los links de…»).
  Facebook, LinkedIn, Pinterest y Threads, después: preguntó si sería mucho trabajo y se le
  dijo que no (lo gordo se hace una vez); NO están pedidas todavía.
- **Nada de Apify** («no va a ser necesario Appify para nada, ¿verdad?»): todo gratis y sin
  sesión (medido, ver [[referencia-incrustar-redes]]). Pidió además un mensaje para que AI Studio
  intente dejar Apify (se le dio; es trabajo de esa sesión).
- **Botón propio «similar a como lo tiene Poppy»** (no una fila de «Adjuntar»), **icono A**
  (4 logos en 2 × 2) y **panel A** junto a la barra (no la ventana en el centro de Poppy).
- **Ficha B «como en su red»**: YouTube y TikTok, solo el vídeo; Instagram y X, su tarjeta.

Mías, dichas antes de hacerlo (puede pararlas): botón debajo de «Adjuntar» con el nombre
«Redes sociales»; el botón «Añadir» solo se enciende con un enlace que sirve (el de Poppy se
enciende con «hola»: medido); Ctrl+V de un enlace también crea la ficha; sin portada, tarjeta con
el logo; una sola cosa sonando a la vez; en el móvil, sin botón pero se reproducen; «Abrir en … ↗»
y × encima del reproductor.

**Tras probarlo él (2026-09-28): «el vídeo suena y no está mal»**, y pidió tres arreglos (los
explicó él, se le devolvieron en breve y dijo «hazlo»): (1) un parpadeo blanco o negro al darle
al ▶ → la ficha se queda con «cargando» hasta que la red avisa y el cambio es de golpe; (2)
pegar también con el clic derecho → «Pegar» (Ctrl+V ya iba); (3) baja calidad al agrandar →
reproductor a tamaño real. Preguntó si la calidad ocupa más en la base de datos: no, el vídeo
nunca se guarda (solo la portada).
Después: con el reproductor abierto no se podía mover. Quería «haga clic donde haga clic» y en
todas las redes por igual («una solución para todas»): desde el centro no se puede (los clics
del reproductor no los ve la pizarra; se le explicó). Eligió sobre maqueta la **A: un marco negro
alrededor y el botón «Mover» arriba**; descartada la B («cristal»: un clic de más para usar los
botones del reproductor).

**Why:** que quede qué decidió él y qué fue mío, para no volver a preguntárselo.
**How to apply:** una red nueva = su forma de enlace en `lib/publicaciones.ts` (y su prueba), lo
que se le pide en `lib/redes.ts` (medirlo con `curl` antes) y su dibujo en
`components/publicaciones/ficha.ts`. Lo que NO hace, dicho: al darle al ▶ el navegador se conecta
a la red; en Instagram y X el vídeo necesita otro clic dentro; con el ratón encima del
reproductor, la rueda es suya; las vías de Instagram y X no son oficiales (si cambian, tarjeta
con el logo).
