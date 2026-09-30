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

## 3. Auditoría completa: buscar fallos en todo (Plan 16) — 2026-09-29

**Método:** tres a la vez en cada una de las 8 partes (perder el trabajo, deshacer, cada botón,
lo que se ve roto al abrirlo, velocidad, MCP e IA, seguridad y privacidad, pantallas):
1) revisores aparte que solo LEEN el código y buscan fallos a propósito (87 sospechas, S-1…S-87);
2) pruebas de VERDAD en 3 pizarras de pruebas del 3000 (pestaña oculta, gestos fabricados, la
base de datos mirada con SQL, `curl` a cada ruta, el MCP con el cliente oficial del SDK y una
petición de Codex, producción en el 3300 con 2.000 cosas para la velocidad); 3) un comprobador
visual nuevo y repetible, `scripts/auditoria/visual.mjs` (abre cada lista, ventanita, menú, panel
y letrero de cada barra en 9 posiciones y mide si cabe, si mueve la pizarra, si algo lo tapa, si
mide como sus hermanas y si lo de dentro se sale: 909 aperturas), también en `<iframe>` de 8
tamaños y la zona rara de 800 × 560. Cada fallo, CONFIRMADO con una medida antes de apuntarlo;
una causa, una entrada. Durante la pasada no se tocó código de la Pizarra. El cuaderno con todo
(medida, causa con archivo y línea, arreglo propuesto): `docs/auditoria-3-hallazgos.md`.
**Alcance:** toda la Pizarra: el guardado por páginas, la copia del navegador, la papelera, las
barras de encima de cada cosa, los paneles, el ☰, el clic derecho, la franja y su menú, los
Apuntes, el minimapa, la tabla, el gráfico, los iconos, los temas, las fichas, las redes, el MCP
(las 11 herramientas y Mermaid) y cada ruta del servidor.
**FUERA:** el dedo de verdad en el móvil, la letra a mano de verdad y que un vídeo SUENE (no se
puede desde aquí); Safari y Firefox (Alejandro usa Comet); la versión publicada (no existe); lo
ya decidido no unificar (`decision-coherencia.md`). Sin confirmar por no poder desde aquí: S-67
(re-medir al llegar una letra), S-78 (el canal del MCP que no se reconecta tras un error) y S-80
(«Adjuntar → Imagen», necesita la ventana de Windows). 24 sospechas leves quedaron sin probar
(lista en el cuaderno).
**Hallazgos:** **60 confirmados: 12 graves, 40 medios, 8 leves.** Los graves: la Pizarra se abre
a toda la wifi (AU-4); un carácter raro deja de guardar para siempre (AU-12); una imagen pegada
justo antes de cerrar se pierde (AU-13); con «Cambiar forma» abierta, Ctrl+A convierte textos,
notas y flechas en óvalos (AU-14); «⋯ → Eliminar» escribiendo deja un texto huérfano (AU-15);
las flechas del MCP se enganchan a la pieza equivocada (AU-16) y mover un grupo con el MCP deja
lo de dentro atrás (AU-17); el menú de una columna tras Ctrl+Z rompe la tabla (AU-24); los
Apuntes vuelven viejos tras «Atrás» o tras pasar por tamaño móvil y pisan lo bueno (AU-27,
AU-28); la pizarra grande se congela segundos con algo elegido (AU-31); con 6 pestañas deja de
guardar sin avisar (AU-56). Dos regresiones del mismo día (AU-18, AU-19, del arreglo del MCP de
be58d2e). Descartadas con medida: S-3 tal como estaba, S-12, S-57, S-59, S-76, S-84 y dos cuelgues
del comprobador (acumulaba memoria; se aisló en `auditoria.localhost`).
**Arreglado (2026-09-29/30, con su «sí»):** los 60, cada uno de raíz y con su prueba (tabla AU-
de `CLAUDE.md`). Sus decisiones: AU-8 A (`pizarra.localhost:3000`, sus ajustes del navegador
pasados, la dirección vieja lleva a la nueva, Claude y Codex apuntan ahí), AU-36 A (un enlace de
otra web se pega como texto con su enlace) y AU-41 B (el aviso al dibujar y, al recargar, «¿con
cuál te quedas?»; también en los Apuntes). AU-4, con `next dev -H 127.0.0.1` (el cortafuegos de
Windows no se tocó). **Al probar los arreglos salieron 5 fallos NUEVOS, todos arreglados y en
`docs/auto-blindaje.md`:** salir con «Atrás» enseguida podía mandar la página VACÍA (lo introdujo
el arreglo de AU-40; pasó en una pizarra de pruebas); guardar a la vez que se miraba la papelera
escribía en ella (arreglo de velocidad de AU-32); la pregunta salía con una copia igual a lo del
servidor; el botón «La mía» se leía negro sobre negro; y la barra de encima se salía de la
pizarra con algo alto en una pantalla baja (la sospecha de la barra sin tope, confirmada en
1366 × 657). **Lección de los arreglos:** los fallos nuevos salieron de arreglos que MANDAN o
ESCRIBEN algo en un momento distinto (al salir, en paralelo): se prueban con los casos de borde
de ese momento (salir enseguida, la papelera), no solo con el caso feliz.
**Lección para la próxima:** lo que más encontró fue PROBAR DE VERDAD cada sospecha: de 87
sospechas leídas, unas 45 se confirmaron y 7 eran falsas. Y los fallos graves estaban en los
cruces (dos pestañas, el MCP con el usuario a la vez, deshacer tras un menú abierto, un aviso que
pisa a otro), no en cada pieza sola.
