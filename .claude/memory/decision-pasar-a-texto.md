---
name: decision-pasar-a-texto
description: «Pasar a texto» (letra a mano → texto) usa Gemini 3.1 Flash-Lite con la clave de ViralFeed de forma TEMPORAL; decisión de Alejandro del 2026-09-27
metadata:
  type: project
---

**IA de «Pasar a texto»: Gemini 3.1 Flash-Lite** (`gemini-3.1-flash-lite`, cambiable con
`GEMINI_MODEL` en `.env.local`). Elegida por Alejandro el 2026-09-27 («me parece bien que
implementes este modelo») sobre mi recomendación; es el mismo que ViralFeed eligió midiendo
4 modelos con audio.

**Clave: la de ViralFeed, de momento** («de momento quiero que utilices y hagas las pruebas
con la misma clave que tiene ViralFeed… luego te pasaré una clave específica para la
pizarra»). Copiada a `.env.local` de la Pizarra como `GEMINI_API_KEY` (tipo AI Studio,
`AIza…`, termina en `jEtc`). Comprobado en aistudio.google.com/apikey: proyecto ViralFeed,
**Nivel 1 · Pospago** (de pago: Google no usa lo que se le manda).

**Coste medido (2026-09-27):** 0,00034 $ por lectura (~1.250 tokens de entrada, casi todo
la imagen; 0,34 $ cada mil). Mi estimación previa (0,13 $/mil) era baja: se le dijo.

**Why:** no quería parar a crear una clave ahora; separar costes llega cuando cree la suya.

**How to apply:**
- Lo que gaste la Pizarra sale en la factura del proyecto de Google de ViralFeed hasta el
  cambio.
- Cuando Alejandro tenga la clave propia: NO pegarla en el chat. Abrirle `.env.local`,
  que la pegue en la línea `GEMINI_API_KEY=`, reiniciar el servidor por el puerto (sin
  reiniciar, `next dev` sigue con la vieja aunque diga «Reload env»: medido) y
  comprobar una lectura. La Pizarra no lee nada del `.env` de ViralFeed: cambiar la
  línea basta.
- Clave nueva de tipo AI Studio → cabecera `x-goog-api-key` a `generativelanguage`. Si
  fuera de Vertex (`AQ.`), también por cabecera, nunca `?key=` en la dirección.

Ver [[project_status]].
