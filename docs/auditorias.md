# 🔍 Auditorías — qué terreno se ha pisado ya

> **Léelo antes de proponer una auditoría nueva.** Dice por dónde empezar sin repetir
> terreno. Al terminar una auditoría, se le añade su ficha aquí.
>
> Para qué sirve: sin este archivo, cada auditoría vuelve a revisar lo mismo (lo fácil y lo
> visible) y nunca se llega a lo que nadie ha mirado nunca.

## Ficha de una auditoría (plantilla)

```markdown
## <N>. <Zona> — <YYYY-MM-DD>

**Método:** cómo se revisó (lectura, medición, gate, camino real ejecutado).
**Alcance:** qué ficheros/zonas entraron.
**FUERA:** qué se dejó explícitamente sin mirar, y por qué. ← lo más importante de la ficha
**Hallazgos:** qué salió, con su medición.
**Arreglado:** qué se corrigió (con enlace a la fila de `auto-blindaje.md` si la hay).
**Pendiente de decisión:** lo que se encontró pero no se tocó, y qué hay que decidir.
```

---

## 1. Las páginas (guardado, espejo, deshacer por página) — 2026-09-28

**Método:** revisión adversaria por un agente aparte, solo LEYENDO el código, buscando pérdidas
de datos y dibujos en la página equivocada; cada hallazgo, comprobado después en el código y,
los que se arreglaron, reproducido y medido en pizarras de pruebas (SQL + pestañas del 3200).
**Alcance:** `lib/pizarras.ts` («Páginas»), `lib/paginas.ts`, las rutas `paginas`,
`components/paginas/*`, los oyentes del cambio de página, y en vendor `pizarraCambiarPagina` y
`history.ts`.
**FUERA:** el resto del guardado de antes (`guardarPizarra`, solo para pestañas viejas), el
panel, los adjuntos por dentro y todo lo que no son las páginas. Las pruebas con ratón y teclado
de VERDAD con la pestaña a la vista (se hicieron con la pestaña oculta).
**Hallazgos:** 1 grave, 4 medios, 11 menores y 3 dudosos. Sin ningún camino de «dibujo en la
página equivocada» (la foto, `tomarPagina` y el cambio de escena van sin `await` en medio).
**Arreglado:** A1 el espejo podía poner lo del código viejo ENCIMA de otra página viva (fila en
`auto-blindaje.md`); M1 una respuesta perdida tras guardar daba un falso conflicto y la copia se
descartaba (fila); M2 una página borrada en otra pestaña seguía «Guardado» sin guardar (ahora
«Página borrada» y hay que elegir: «Recuperarla» o «Dejarla borrada»); M3 un conflicto en una
página paraba TODAS (ahora solo esa); M4 la miniatura de la página a la vista se rehacía con
cada guardado; B1 listas de respuestas viejas (número por petición); B2 ir a una página que se
está eliminando; B3 copias de otras páginas que no se subían hasta dibujar; B4 Escape guardaba
el título; B5 `cerrar()` dejaba la cola esperando; B7 el candado de otra pestaña no llegaba a
«soltar archivos»; B9 duplicar o pegar una página no cargada no hacía nada; B10 eliminar sin
conexión perdía lo último. B13 (menús bajo la franja) medido y descartado: el menú se recoloca
dentro del lienzo.
**Pendiente de decisión:** B6 (las copias del navegador son por pizarra y página, no por
pestaña: recargar una pestaña puede subir lo de otra y dar un 409 falso; ya pasaba antes de las
páginas), B8 (crear sin id desde el navegador: solo importa si algún día se reintenta solo),
B11 (el GET de las páginas escribe —el espejo— sin mirar el origen; sin login no hay nada que
proteger), B12 y B14 (improbables o de diseño).

## 2. Coherencia de barras, paneles y piezas — 2026-09-29

**Método:** 5 revisores aparte, en paralelo, solo LEYENDO el código (sin navegador), cada uno
con una zona: tamaño y letra; colores; barras y menús; comportamiento que no se ve (Escape,
Enter, doble clic, Supr, deshacer, varias elegidas, bloqueado); aspecto de paneles y ventanitas
(anchos, títulos, interruptores, casillas, botones). Los hallazgos principales, comprobados
después en el código a mano. La pidió Alejandro al ver que el «Tamaño» de la tabla era distinto
del de los textos: «busco coherencia».
**Alcance:** components/formas/*, piezas/*, tabla/*, graficos/*, iconos/*, EstucheDibujo, los
paneles de cada herramienta, temas/*, notas/*, grupos/*, flechas/*, adjuntar/, publicaciones/,
app/globals.css y los .css de cada carpeta, y lo necesario de vendor.
**FUERA:** el panel «Mis pizarras», las páginas y su franja, los Apuntes (solo de pasada), el
móvil medido en pantalla y todo lo que se mide con el ratón de verdad: nada se comprobó en el
navegador. Tampoco el texto con formato por dentro.
**Hallazgos:** 54 en bruto; 47 distintos al quitar repetidos (el «Tamaño» de la tabla lo
encontraron 4 revisores). Grave de verdad (fallo, no solo aspecto): el doble clic en una tabla,
un gráfico o un icono no mira lo que tiene encima (`piezaEn` en components/piezas/CapaPiezas.tsx
salta lo que no es pieza). El resto, de coherencia: el «Tamaño» y la «Letra» (listas del
sistema, la de la tabla distinta, el gráfico sin tamaño), el tema que no llega a notas, grupos,
resaltados y lápices, el «⋯» con dos nombres para lo mismo, tres interruptores, cinco casillas,
cuatro botones de confirmar, Escape de cinco maneras, varias tablas elegidas sin barra.
**Arreglado (2026-09-29, Plan 15, subido a `main`):** las 47. Las 4 de gusto, con la opción A de
Alejandro (la palanca del estuche, «Eliminar» en rojo, «Automático» con la «A» a medias, lo que
no se puede APAGADO con su motivo). El resto, unificado a lo que ya había, con piezas comunes en
`components/comunes/` (Interruptor, ListaDesplegable/ListaLetra, Formato, menuMas, escape) y las
clases comunes del final de `globals.css`; el fallo del doble clic (`piezaEn` → `fichaEnPunto`,
fila en `auto-blindaje.md`). Pruebas CO-1…CO-12 en `CLAUDE.md`.
**Segunda vuelta (revisor aparte, solo leyendo, el mismo día):** encontró 21 que quedaban (4 de
funcionamiento: Escape con una lista abierta en la tabla, Escape con el foco en una barra
deslizante, el nombre de una serie que dejaba el siguiente dato sin guardar, el tamaño escrito a
mano de «A mi gusto» que no se recordaba). Arregladas las 21: lo que se escondía, apagado con su
motivo (puntas, «Texto en la flecha», «Cambiar forma», menús de la tabla, «Quitar»/«Añadir» de
los datos, «Añadir a la pizarra»); la regla de Escape en las casillas de Iconos y Redes; el
estuche con la barra y casilla comunes; el grosor de la tabla en directo; el nombre al pasar con
la etiqueta común (tabla, Flecha, Adjuntar, estuche); colores de la tabla que se leen en oscuro;
un solo gris de ayuda; «Tipo» de la flecha como menú; Letra y Tamaño cierran la ventanita abierta;
las rayas de una tabla nueva, del tema; «Resaltado» con «Otro color…» y «Ya usados». Y con su
motivo ESCRITO en el código, a propósito: «Automático» no se marca en los textos (es una orden,
no un estado), salir de la casilla del enlace no lo pone (quedaría roto) y el «Borde» de las
formas nuevas sin estilo ni esquinas (salen continuas y rectas, como en Miro).
**FUERA / sin medir:** el doble toque con el dedo en una pieza (hecho en el código; un toque
fabricado no llega a Excalidraw ni en la prueba de control).
