---
name: decision-giro
description: Girar con imán como Canva (2026-09-28) — se pega al quedar recto, de lado o en diagonal, con los grados junto al ratón y una cruz azul; qué eligió Alejandro sobre maqueta y qué decidí yo
metadata:
  type: project
---

**Girar con imán, como Canva** (2026-09-28, hecho, probado por él —«funciona perfecto»— y
SUBIDO a petición suya). Lo pidió él con una captura de una publicación torcida: «si lo muevo y le cambio el
ángulo no sé cómo volver a ponerlo recto». Los atajos (Mayúsculas = saltos de 15°) «están bien
pero prefiero poder hacerlo también de manera manual porque es imposible saberte de memoria
todos los atajos».

Lo que eligió él sobre maqueta:
- **1 C**: mientras gira, los grados junto al ratón y, al quedar recto, la línea azul (las dos
  cosas). Descartadas A (solo los grados) y B (solo la línea).
- **2: NO** al botón «Enderezar» de un clic (se le había recomendado; dijo «no, no quiero botón
  para dejarlo recto en 1 click»).
- **3 B**: se pega también en diagonal (cada 45°), no solo recto, de lado y boca abajo (A,
  que era la recomendada).

Mías, dichas antes de hacerlo: se pega a menos de **5°**; vale para todo lo que se gira
(formas, textos, notas, imágenes, publicaciones). Y al girar VARIAS cosas: si todas tenían el
mismo ángulo se pega lo que se ve; si no, lo girado (vuelven a como estaban). Esta última no se
le dijo: si pregunta, es por eso.

**Why:** que quede qué decidió él (y que el botón lo rechazó) para no volver a proponérselo.
**How to apply:** el imán vive en vendor `element/pizarraGiro.ts` (`npm run probar:giro`) y lo
que se pinta en `pizarraPintarGiro` (renderSnaps.ts); pruebas GI-5…GI-9 de `CLAUDE.md`. Si
algún día pide más posiciones o menos imán, es `PIZARRA_GIRO_PASO` / `PIZARRA_GIRO_IMAN`.
