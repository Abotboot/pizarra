# Project Status

**Última actualización:** 2026-09-30 (PLAN 20 HECHO, SIN commit: estilos, apartado «Plantillas» con las plantillas solo para ver y «Nueva pizarra» con plantilla; migración 0005 aplicada. Antes: PLAN 19 hecho sin commit; PLAN 18 HECHO y SUBIDO a `main` (falta que lo pruebe él): el MCP usa toda la pizarra; con él, los nombres de grupo que se encogen con el zoom, sin avisos de ayuda, la raya de huecos iguales y el «+» que copia el giro. Antes, ese día: el Plan 17, probado por él y SUBIDO; y la auditoría 3, en `main` en b9af64a)

## Dónde estamos

**HECHO el 2026-10-06, probado desde aquí, SIN commit: PLAN 24** ([[decision-plan-24]]): (1) lo que se crea con
un clic sale SIEMPRE del tamaño de zoom 100 % («B», medido en su Miro y su Canva); (2) el clic que no hacía
nada = `cursorButton` «down» tras el botón derecho, reproducido y arreglado en vendor, más tolerancia en la
franja y el chivato `components/chivato/` (solo `npm run dev`); (3) imán para poner recta una flecha o línea
(5°, cada 45°, sin botón «Enderezar»). Hay que RECARGAR las pestañas abiertas. Pendiente: que lo pruebe él con
su ratón, su dedo y su tablet.

**HECHO el 2026-09-30, probado desde aquí, SIN commit: PLAN 20, plantillas (tanda 2)**
([[decision-mcp-tableros]]). UN concepto, **«Estilo»** en el ☰ (sustituye a «Tema de colores»: los
8 temas, Nico con letras Archivo y los «Tuyos», en `wb_estilos`: migración 0005 APLICADA con su
«ok», AI Studio idéntico antes y después). Aplicar un estilo cambia colores y letras en todas las
páginas, por PIEZA (un Ctrl+Z no lo desordena), sin cambiar el tamaño de nada; lo nuevo (a mano y
del MCP) sale con sus letras. Editor 3 A. En el panel, **«Plantillas»** con tarjetas IGUALES a las
de «Tus pizarras» (lo pidió él: «tiene que ser coherente»); un clic ABRE la plantilla como una
pizarra **solo para ver** (él: «los clientes solamente las van a poder ver»; «Usar esta plantilla»
crea una pizarra suya con la copia); **«Nueva pizarra»** pregunta en blanco o plantilla + estilo.
MCP `pizarra_estilo`. Un revisor aparte encontró 14 fallos: arreglados y medidos (P20-11). Falta
que lo pruebe él y el commit (Plan 19 y 20 juntos) cuando lo pida.

**HECHO el 2026-09-30, probado desde aquí, SIN commit: PLAN 19, plantillas (tanda 1)**
([[decision-mcp-tableros]]). Las 5 de Nico (cerebro, fases, serpiente, duelo, cadena) como
plantillas de la Pizarra: la IA da el CONTENIDO (`pizarra_plantilla`, `plantillas_ver`) y el motor
puro `lib/plantillas/` coloca cada pieza MEDIDA en la pestaña (`components/mcp/medir.ts`), en un
paso de deshacer; estilos «nico» (su guía; etiquetas rectas y remate en rectángulo, elegidos 1 A y
2 A) y «pizarra»; 14 bloques sueltos (`tipo: "bloque"`); repaso. 3 letras nuevas (Archivo, Archivo
Black, Courier Prime, números 36-38) y el margen de dentro de un rectángulo (vendor
`pizarraMargenDe`). Probado: tabla P19- de `CLAUDE.md` (0 avisos en las 5, recargar igual, un
Ctrl+Z por plantilla, Codex de verdad a la primera). Falta la tanda 2 (barra lateral
«Plantillas», estilos del cliente, «Duplicar»).

**HECHO el 2026-09-30, probado desde aquí y SUBIDO a `main` (falta que lo pruebe él): PLAN 18, el MCP
usa toda la pizarra** ([[decision-mcp-tableros]]). Lo que pidió meter: gráficos, iconos y tablas;
las 6 siluetas; el hueco para foto (y foto) dentro de una forma; una palabra de otro tamaño
(`tamano` en un trozo); imágenes de un archivo del ordenador o de una dirección web; y el tema de
colores (`pizarra_tema`). Herramienta nueva `iconos_buscar`. Las imágenes las lee el PROGRAMA del
MCP (mcp/imagenes.mjs; hasta 7 MB por tanda) y la pestaña las reduce con la función nueva de vendor
`pizarraPrepararImagen`. Probado (tabla MCP-15…MCP-21 de `CLAUDE.md`): una tanda de 25 piezas de
todos los tipos en un paso de deshacer, cambios, tema en 2 páginas, errores con su aviso, 0
peticiones fuera. Un fallo encontrado al probar y arreglado: la negrita sin cargar al medir una
tabla (fila corta y «…»). Un revisor aparte encontró 7 fallos más: arreglados y medidos (MCP-22); uno de ANTES, sin tocar: un GIF soltado a mano podría no subirse nunca (se dejó una tarea aparte; el MCP ya no acepta GIF). Fuera, para más adelante: vídeos, audios, documentos, redes, plegar
grupos, bloquear y «Apuntes»; las plantillas, en otro plan.

**HECHO el 2026-09-30, probado desde aquí y SUBIDO a `main` (pedido por él: «que todo se empequeñezca
de manera simétrica, igual que en Miro y Canva»):** el nombre de cada grupo y su «N cosas» se
encogen y crecen con el zoom (antes medían 14 px en pantalla y al alejar se pisaban; vendor
`renderFrameNames` con `scale`), sin etiqueta encima de un grupo plegado; y FUERA todos los
avisos de ayuda de Excalidraw («Para mover el lienzo…», CSS en globals.css). Medido: GR-4 y CP-5
de `CLAUDE.md`. Él tiene que recargar su pestaña (F5) para verlo.

**HECHO el 2026-09-30, probado por él y SUBIDO a `main`: PLAN 17**, los 4 cambios que
pidió anotar ([[cambios-pendientes]]): (1) el «+» (clic) y Ctrl + flecha crean la forma SIN flecha
y en el primer hueco libre; (2) fuera el botón «Notas»: TODA forma con texto encoge la letra sin
mínimo, «Auto» = 20 % del lado corto o un tope en «Tamaño» (`customData.pizarraTexto`), Tab, «Colores
de nota» en «Relleno»; las notas y formas de antes se convierten al abrir sin cambiar de aspecto;
(3) borrador «A trozos» dentro de «Borrador» (panel A); (4) en el MCP, una flecha que pisaría otras
piezas las rodea en codo, enganchada y con texto. Probado desde aquí (tabla P17- de `CLAUDE.md`) y
un revisor aparte encontró 9 fallos: 8 arreglados y medidos; el 9.º a medias a propósito (una forma
de antes con una palabra más larga que su caja ya no la parte: la letra baja). Desviaciones del plan
aprobado, ya contadas: Tab deja 100 px entre formas (el hueco del «+»), no 16; en un diagrama
Mermaid las cajas SÍ crecen (misma letra en todo); el MCP espera a la letra Inter antes de medir.
Al probarlo vio que una palabra larguísima sin espacios (tecla mantenida) se queda en UNA fila y encoge hasta ser una raya: es la regla de no partir palabras sin mínimo. Se le ofreció volver al mínimo de las notas (partir la palabra al llegar a ~5 px): SIN contestar, no se ha hecho.


**HECHO el 2026-09-29/30 y en `main` (b9af64a): AUDITORÍA 3 (Plan 16).** Los **60 fallos arreglados** de raíz, cada uno con su prueba (tabla AU- de
`CLAUDE.md`) y probados desde aquí en pizarras de pruebas (en `auditoria.localhost:3000`, que no
comparte ajustes con los suyos). Sus decisiones, aplicadas: AU-41 **B** (el aviso al dibujar y, al
recargar, «¿con cuál te quedas?», también en los Apuntes), AU-36 **A** (enlace de otra web =
texto con su enlace), AU-8 **A**: **la Pizarra vive ahora en `http://pizarra.localhost:3000`**
(`localhost:3000` lleva solo ahí; `npm run dev` escucha solo en 127.0.0.1; sus 13 ajustes del
navegador PASADOS a la dirección nueva el 2026-09-29; `.mcp.json`, `mcp/cliente.mjs` y
`~/.codex/config.toml` apuntan a la nueva). **Al probar salieron 5 fallos NUEVOS, arreglados**
(filas en `docs/auto-blindaje.md`): salir con «Atrás» enseguida podía mandar la página vacía (lo
metió el arreglo de AU-40; pasó en una de pruebas, no en las suyas), guardar en paralelo con la
papelera, la pregunta con una copia igual, «La mía» ilegible y la barra de encima fuera de la
pizarra en pantallas bajas. El comprobador visual: 855 aperturas en 1709 × 1229 y 909 en
1366 × 657, 1280 × 609, 1024 × 700 y 768 × 954, 0 cortes (antes 185); lo único que sigue
saliendo es el retraso de la pestaña oculta en «Tamaño» (no es fallo) y, leve y sin arreglar, la
barra de una pieza en la esquina de arriba a la derecha medio tapada por «Biblioteca» en
1280 × 609. Tipos, lint y las 22 `probar:*` en verde (nueva: `probar:auditoria`). Pizarras de
pruebas borradas el 2026-09-30 (SQL: 0 filas, 0 archivos). Cuaderno: `docs/auditoria-3-hallazgos.md`; ficha 3: `docs/auditorias.md`.
Página para él: https://claude.ai/artifact/3mpAC1zPPpHAfQqmy5ByNG.
**Lo que tiene que saber:** que RECARGUE su pestaña (va en la dirección nueva y con el código
nuevo) y que los ajustes de su navegador ya están pasados. Techo: el dedo de verdad en el móvil,
que un vídeo suene y Safari/Firefox no se prueban desde aquí.

**HECHO el 2026-09-29 y SUBIDO a `main` en 4f96d6c (sin probar por él): COHERENCIA (Plan 15,
[[decision-coherencia]]).** Las 47 incoherencias de la auditoría (ficha 2 de
`docs/auditorias.md`), en 6 fases: piezas comunes (`components/comunes/`), tamaño y letra
(también tabla y gráfico, y la letra del progreso), colores (todas las paletas siguen el tema,
«Automático», un solo resaltado), barras y menús («⋯» y clic derecho con los mismos nombres,
rayas, atajos, varias tablas), aspecto (paneles de 226 con título, cerrar y volver iguales) y
comportamiento (el doble clic respeta lo de encima, renombrar un grupo = un paso, Enter abre la
carpeta, la estrella sin texto encima). Excalidraw recompilado dos veces y el 3000 reiniciado con
él. Pruebas CO-1…CO-12 en `CLAUDE.md`. Un revisor aparte encontró 21 que quedaban (4 de
funcionamiento): arregladas y comprobadas. 20 de node, tipos, lint y `next build` sin errores;
pizarra de pruebas borrada (0 filas, 0 archivos). **Pendiente de él:** probarlo (se le dijo que recargue). Sin
medir desde aquí: el doble toque con el dedo.

**HECHO el 2026-09-29 y SUBIDO (sin probar por él): SIN EL PANEL DE EXCALIDRAW**
([[decision-sin-panel-excalidraw]]). El panel viejo (Trazo, Fondo…) ya no sale en el ordenador;
barrita A para las mezclas, barras del trazo, la imagen y la ficha, y la del texto de una flecha.
Todo por fuera (sin recompilar Excalidraw). Probado en una pizarra de pruebas (SP-1…SP-8), las
20 de node, lint, tipos y `next build`; la pizarra de pruebas, borrada (0 filas, 0 archivos).

**HECHO el 2026-09-29 y SUBIDO (sin probar por él): el PLAN 13, piezas para tableros
profesionales** ([[decision-piezas-nuevas]]). En 3 fases: el «+» con «Más elementos»; 6 formas de
silueta; «Alinear y repartir»; foto dentro de una forma; tamaño por palabra; iconos Phosphor; 6
gráficos; «Tema de colores» en todas las páginas; tabla con «Modo datos». Vendor recompilado y el
3000 reiniciado con él. Todas las pruebas pasadas: 20 de node (142), tipos, lint, build y el
navegador (tablas del Plan 13 en `CLAUDE.md`, y T-11: el texto de antes, idéntico píxel a píxel).
Pizarras de pruebas borradas (0 filas y 0 archivos, mirado con SQL). **Pendiente de él:**
probarlo, y la limpieza de lo de prueba que quedó en su diseño de Canva y en su
tablero de Miro (de antes del plan; se le ofreció y no contestó). **A la vez**, otra sesión monta
el MCP (Plan 14) en el worktree `mcp` y el puerto 3200: al juntar, su catálogo de piezas recibe
las de este plan. Aviso: durante la T-11 la pestaña de Alejandro enseñó «Build Error» y se la
recargó (su dibujo, intacto: `docs/auto-blindaje.md`).

**HECHO el 2026-09-28, probado por él («me gusta, está bien hecho») y SUBIDO: UNA SOLA BARRA
(Plan 12, [[decision-barra]]).** La de Excalidraw ya no se ve (CSS); la nuestra, centrada a la
izquierda como Miro, compacta o deslizando en portátiles pequeños, y en el móvil abajo
deslizando, con hojas que se pliegan y la fila del menú arriba («←» y el punto del guardado).
De paso: en el móvil, «← Mis pizarras» estaba TAPADO por la fila de Excalidraw desde siempre
(`docs/auto-blindaje.md`). Antes, el mismo día, los iconos de la barra a 24 (opción C). Vendor
(`pizarraMargenes`) recompilado y el 3000 reiniciado. Pruebas BH-1…BH-10 en `CLAUDE.md`.
Lo que no se ha podido medir desde aquí: un dedo de verdad y el corte de 573 px con botones
de 36 (su pantalla da 40). En las pruebas se gastó UNA lectura de Gemini (0,00034 $: su estuche
tiene «Pasar a texto» encendido); se le dijo y quedó anotado en `CLAUDE.md` cómo evitarlo.

**HECHO el 2026-09-28, probado por él («funciona perfecto») y SUBIDO: las rayas azules de alinear, SIEMPRE encendidas** (orden
suya: «siempre tienen que estar encendidas»). No las veía y creyó que no se habían guardado: el
código estaba (desde `4344d94`) y funcionaba, pero SU pestaña las tenía apagadas (Alt+S, el clic
derecho o la cuadrícula las apagaban sin querer). Se le encendieron en su pestaña y en vendor ya
no se pueden apagar (GU-5, `docs/auto-blindaje.md`). Recompilado y el 3000 reiniciado.

**HECHO el 2026-09-28, probado por él («funciona perfecto») y SUBIDO: girar con imán, como Canva**
([[decision-giro]]; pruebas GI-5…GI-9 de `CLAUDE.md`). Al girar algo se pega a menos de 5° de
recto, de lado, boca abajo o en diagonal (3 B), con los grados junto al ratón y, pegado, una
cruz azul (1 C); sin botón «Enderezar» (lo rechazó). Todo en vendor (`pizarraGiro.ts`,
`resizeElements.ts`, `renderSnaps.ts`), Excalidraw recompilado y el 3000 reiniciado con él.
Ese mismo día, antes: probado entero el juntado de las dos sesiones
(minimapa, «Encajar todo», formas rectas, gestos como Miro y redes sociales), todo bien, y se le
dijo que ya podía borrar la otra sesión (0 cambios sin guardar ni subir).

**HECHO el 2026-09-28 y SUBIDO (`2499d23`, juntado con el minimapa): «Redes sociales» (Plan 11)**
— pegar el enlace de una publicación de Instagram, TikTok, X o YouTube y verla y reproducirla en
la pizarra ([[decision-redes]], [[referencia-incrustar-redes]]; pruebas RS-1…RS-12 de
`CLAUDE.md`). Botón propio bajo «Adjuntar» (icono A), panel A, ficha B «como en su red»,
reproductor oficial encima a tamaño real y sin parpadeo, marco y «Mover» para moverla con él
abierto (A), pegar con Ctrl+V y con el clic derecho → «Pegar». Gratis y sin Apify. **Él lo
probó: «el vídeo suena y no está mal»**; los arreglos que pidió después (parpadeo, pegar con el
clic derecho, calidad, moverla con el marco) están probados desde aquí y subidos a petición suya.

**HECHO el 2026-09-28, probado por él («funciona bien») y SUBIDO: los gestos como Miro y Canva.** El
izquierdo en un hueco hace el recuadro de selección; la mano es el derecho, la rueda pulsada
y Control + izquierdo (con la flecha, pinches donde pinches). Pruebas I-1…I-11 rehechas en
`CLAUDE.md`. Para AI Studio le di un prompt para que lo haga su sesión. Al probarlo dijo «no
funciona»: su pestaña del 3200 era de antes del cambio; al recargar, sí. Decirle que recargue.

**HECHO el 2026-09-28 y SUBIDO (`e49b8a6`): las formas nuevas salen
iguales con clic o arrastrando** — esquinas rectas y línea limpia (pedido suyo, con su captura).
No era la Pizarra sino el dibujo guardado de Excalidraw (`docs/auto-blindaje.md`, FO-14).
Descartado por él: una opción «Esquinas» en el panel de Formas (no hace falta: se redondea
después con «Borde» → «Esquinas», solo cuadrado, rectángulo y rombo).

**HECHO el 2026-09-28 y SUBIDO (`e49b8a6`, con su memoria en `174cf2a`): el minimapa y
«Encajar todo»**, traídos de AI Studio ([[decision-minimapa]]; pruebas MM-1…MM-12 de
`CLAUDE.md`). Excalidraw recompilado en el worktree (`pizarraMargenes`, `pizarraEncajarTodo`).
**PENDIENTE que decida:** arreglar que una pestaña vieja suba su dibujo al recargarse el código
en `npm run dev` (reproducido; `docs/auto-blindaje.md`). ⚠️ Al probar esto se cerró por error su
pestaña del 3200 con «Sin título» (se volvió a abrir en el grupo) y, tras el primer cambio de
código, esa pestaña guardó su página 2 (594c4667, ahora vacía, versión 4): preguntado si tenía
algo.

**HECHO el 2026-09-28, probado por él («lo he probado y me parece bien») y SUBIDO
(`baea2d3`, con `d121437`): las PÁGINAS como Canva** (ver [[decision-paginas]]; plan aprobado, pruebas
PG-1…PG-24 de `CLAUDE.md` pasadas; revisión del código en `docs/auditorias.md`, ficha 1).
Migración 0004 aplicada (AI Studio idéntico antes y después). Excalidraw recompilado en el
worktree (`pizarraCambiarPagina` y el deshacer por página). **Al juntar:** «Apuntes» y
«Grupos» pasaron a la fila 2 de la franja (prop `pie` de `FranjaPaginas`; `FilaPie` ya no
existe), los apuntes siguen llegando al abrir (`obtenerNombrePizarra` trae `notas`), y con una
página BLOQUEADA (modo vista) los apuntes siguen a mano (antes se escondían en solo lectura).
Juntado y vuelto a probar el 2026-09-28: PG (lo básico: cambiar, un deshacer, recargar) y AP-1…AP-8 (con las medidas nuevas en `CLAUDE.md`). Subido cuando él lo probó; el 3000 se paró por el puerto ANTES de poner la carpeta principal al día (`git pull --ff-only`, `npm install`) y se volvió a arrancar: abre su «Sin título» con sus 2 páginas.
⚠️ La pestaña de Alejandro en el 3200 tiene abierta su pizarra «Sin título» (35c9efc5, versión
1051): al volver a ella, se abrirá ya con páginas (su página 1, por el espejo).

**HECHO el 2026-09-28 y SUBIDO con las páginas (`76c72bd`): el botón «Texto»** (plan en `~/.claude/plans/jiggly-tinkering-stroustrup.md`,
aprobado; elegido sobre maqueta 1 A, 2 A, 3 B, ver [[decision-texto]]). Una barra encima de
los textos sueltos (la de las Formas, también escribiendo) y un texto nuevo del mismo tamaño en
pantalla con cualquier zoom (setter nuevo en vendor). Pruebas TX-1…TX-12 pasadas con clics de
verdad y la pestaña a la vista.

**HECHO el 2026-09-28 y SUBIDO (`68f64e1`): los «Apuntes» (Plan 10)** — las notas de la
pizarra como las «Notas» de Canva ([[decision-apuntes]]; pruebas AP-1…AP-8 de `CLAUDE.md`).
Botón abajo (icono A; desde las páginas, en la fila 2 de la franja), panel a la izquierda de
360 px con barra de formato fija arriba (A), tareas que se tachan, 5.000 caracteres, guardados
aparte en `wb_pizarras.notas` (migración 0003 aplicada con su permiso, AI Studio idéntico).
Encontrados y arreglados al probar: al recargar justo al escribir, la página nueva leía los
apuntes de antes (copia en el navegador 5 min); y la primera vez que se abrían, un panel de
herramientas ya abierto se quedaba debajo (ahora se apartan cuando el panel de apuntes YA está
puesto). **Él los probó: «me gustan».**

**HECHO el 2026-09-28 y SUBIDO (`73cc0fd`): los interruptores «Relleno» y «Borde» del panel de «Formas»**
(pruebas FO-9…FO-13 de `CLAUDE.md`). Idea suya: en Canva las formas salen rellenas y aquí
vacías; quería elegir. Encendidos, las formas NUEVAS salen con ese relleno (color y opacidad) y
ese borde (color y grosor); apagados, como antes. Sobre la maqueta eligió **1 A** (los dibujitos
del panel siguen negros; antes había dicho que no), **2 A** (sin el atajo «Usar este estilo
para las nuevas») y **3 B** (sobre un relleno oscuro, la letra sale blanca). Dijo que la opacidad
del relleno sí. Mías, dichas en el resumen que aprobó: los colores y controles de la barra de
encima de la forma; se recuerda al recargar; panel de 226 px como el estuche; el «+» sigue
copiando su forma; notas y formas perfectas, igual. Para lo ya puesto, «Copiar/Pegar estilos»
del clic derecho (ya existía; lo que él describió). **Él lo probó: «se ve bien».** ⚠️ Al juntar con la sesión del TEXTO: esto toca `startTextEditing` en vendor App.tsx (el color del texto que nace) y exporta piezas de `BarraForma.tsx`; si esa sesión tocó lo mismo, se junta a mano y el `dist/` se recompila.

**HECHO el 2026-09-28 y SUBIDO (`abf290b`): el zoom como Canva y AI Studio** (pruebas ZO- de `CLAUDE.md`,
detalle en `vendor/excalidraw/PIZARRA.md`). Lo pidió él: alejarse mucho más, como en Canva y
AI Studio, «tanto al alejar como al acercar», y «que la carga y todo sea rápida y que no vaya
con lag». Medido antes de proponerlo: los dos van del 1 % al 500 % y su rueda MULTIPLICA el
zoom (Canva: su barra de zoom es logarítmica; AI Studio: React Flow, `2^(-deltaY × 0,002)`); la
Pizarra iba del 10 % al 3000 % restando 0,1 por giro. Hecho: los mismos topes y la misma cuenta
de la rueda (también el modo «Zoom» del menú); botones y Ctrl +/− un 25 %; «ajustar a la
pantalla» ya baja del 10 %. Y para que no vaya a tirones con miles de cosas a la vista: lo
diminuto (≤ 8 px) en sencillo, calibrado para que se vea igual; rehacer los dibujos por turnos
de 12 ms (antes, al parar la rueda, hasta 680 ms congelada con 2.150 cosas); los puntitos, una
fila por zoom; y la vista guarda el zoom con 4 cifras. **Él lo probó: «funciona, me gusta».** ⚠️ Lo que NO cambia y se le dijo: a 1 % la letra no se lee (en Canva tampoco); y lo que
se crea con un clic (notas, formas, fichas) sale del mismo tamaño EN PANTALLA con cualquier
zoom, así que al 1 % una nota mide 20.000 de pizarra. *(Ya NO es así desde el 2026-10-06, Plan 24:
lo nuevo sale del tamaño de zoom 100 % con cualquier zoom: ver `decision-plan-24.md`.)*

**Plan 8 HECHO y subido (4344d94, 2026-09-28): el botón «Grupo»** (como la «Sección» de Canva;
plan en `~/.claude/plans/peaceful-puzzling-leaf.md`, aprobado). Es el Marco de Excalidraw con
fondo de color, nombre «Ideas · 3 cosas» con lápiz, «Agrupar» encima de lo elegido y Ctrl+G,
9 colores, crece solo, se pliega, borrar borra lo de dentro y lista de grupos junto al zoom
([[decision-grupo]]). Pruebas GR-1…GR-15 pasadas con la pestaña oculta y gestos fabricados,
más I-1/2/3/8, CA-1, P-12, node, tipos, lint y build. **Él lo probó: «me gusta».** Sin probar desde aquí: T-11 (textos de antes idénticos: no se tocó
nada del texto) y A-7 con una ficha dentro de un grupo plegado (el filtro está, no se midió).
**HECHO el 2026-09-28 (Plan 9, subido en 4344d94; pruebas CP- de CLAUDE.md; ver [[decision-grupo]]): el grupo PLEGADO como carpeta.** Lo pedido: el plegado no le gustaba (una
barrita vacía con el nombre flotando encima al alejar). Quiere que plegado se vea como el
**icono de la carpeta con «+»** (el del botón «Grupo»). Sobre la propuesta visual (A-D)
**eligió la D: una carpeta GRANDE con el nombre y «N cosas» dentro**, con el color del grupo, y
que **se pueda estirar desde las esquinas** (hoy un plegado no se estira: se bloqueó porque
encoger el marco saca a los hijos). Como quedó: estirar la carpeta no toca lo de dentro;
al desplegar vuelve a su tamaño de antes; la carpeta recuerda su propio tamaño al volver a
plegar. Un clic la despliega. **Se implementa cuando él lo diga.**

**HECHO el 2026-09-28 (subido en 4344d94; pruebas PU- de CLAUDE.md): fondo de PUNTITOS como el de Canva**. Él avisó de que al acercar y alejar unos puntos salían distintos: arreglado (hoja pintada por zoom, todos 2 × 2). Lo pedido era (captura suya: puntos grises
pequeños en rejilla sobre blanco). Según él, el lienzo de AI Studio
(`Desktop/Developer/Proyectos/ai-studio`) ya lo tiene: mirar ese código antes. Solo anotado:
**se implementa cuando él lo diga.**

**HECHO el 2026-09-28 (subido en 4344d94; pruebas GU- de CLAUDE.md): guías de alineación como Miro**. Lo pedido era (capturas suyas: rayas azules
discontinuas). Al MOVER una forma (y al estirarla), raya azul cuando su borde izquierdo,
derecho, de arriba, de abajo o su centro coincide con el de otra; rayitas con topes cuando los
huecos entre formas son IGUALES; solo mientras se mueve; y un pequeño imán hacia la otra forma
(NO a una cuadrícula: la idea de pegarse a los puntitos la DESCARTÓ él). Excalidraw ya trae el
«ajustar a objetos» (Alt+S, rayas rojas, apagado): aceptó que, si basta, se encienda y se deje
como el de Miro. AI Studio (`Desktop/Developer/Proyectos/ai-studio`) también lo tiene: mirar su
código antes. **Se implementa cuando él lo diga.**

**Plan 7 HECHO y subido (7daae45, 2026-09-28): unir formas como Miro y Canva**
(plan en `~/.claude/plans/peaceful-puzzling-leaf.md`, aprobado por él). 4 «+» en las 12
formas (clic = otra igual unida y escribiendo; arrastrar = unir con otra; soltar en un hueco
= menú con «La misma forma ↵» y las 12), silueta gris y letrero al pasar, asa de girar
DEBAJO (como Canva), las 8 formas de dibujo admiten flechas por su contorno («Engancharlas
ya», lo eligió él) y el texto de una flecha se coge y se desliza. Pruebas EN/MA/UN/GI/ET de
CLAUDE.md, casi todas medidas; las «(sin medir)» están marcadas allí. Arreglados de paso
dos fallos (ver `docs/auto-blindaje.md`): «Cambiar forma» dejaba flotando la punta de las
flechas en codo, y Ctrl+clic en un enlace del texto de una flecha movida no abría nada.
**Él lo probó el 2026-09-28: «está bien hecho». Subido (`7daae45`) y juntado con las notas adhesivas de la otra sesión (`cb76f57`, con el cuadrado).**

**EN CURSO (2026-09-27): la barra de herramientas NUEVA** (subida en `1b39a56`). Debajo de la de
Excalidraw, para compararlas (`components/BarraHerramientas.tsx`). De arriba abajo: Bloquear
· Selección · Dibujo · Formas · Flecha · Línea · Notas · Texto · Borrador · Adjuntar, sin
números y con el nombre al pasar el ratón. Pruebas N-1…N-7 pasadas. Alejandro la va
definiendo **botón a botón**: Bloquear y Selección, «como están» (hecho); **Dibujo, con su
estuche (hecho, pruebas E-1…E-11)**. Después: Formas y Flecha (hechas y subidas), Adjuntar
(hecho y subido, [[decision-adjuntar]]), el Borrador se queda como está (lo dijo él) y **Notas,
hecho y subido el 2026-09-28, juntado con el Plan 7** ([[decision-notas]]). Queda
Texto. Cuando esté a su gusto, dirá que se quite la de Excalidraw.

**Plan 5 HECHO y subido a GitHub (`1b39a56`, 2026-09-27); Alejandro lo probó con su ratón:
«funciona bien»** (plan en `~/.claude/plans/tender-swinging-wigderson.md`): bolígrafo como el Dibujar
de antes, **formas perfectas** (interruptor en el estuche, encendido de fábrica), **subrayado
inteligente** y el estuche que se esconde mientras pintas. Pruebas F-1…F-9, S-1…S-4 y E-11
pasadas, y las de siempre.

**Fase 2, «Pasar a texto», HECHA y subida (`1b39a56`, 2026-09-27); probada por él y antes, para
medir, con letra simulada.** IA: **Gemini 3.1 Flash-Lite** (la eligió él), con la
**clave de ViralFeed de forma temporal** ([[decision-pasar-a-texto]]). Pruebas X-1…X-13
pasadas. Medido: 20 de 20 palabras bien leídas (con las fuentes a mano de la Pizarra),
**0,00034 $ por lectura** (0,34 $ cada mil: más que los 0,13 $ que estimé antes de medir,
porque la imagen son ~1.200 tokens), Gemini tarda ~1,4 s. Se gastaron las **50 lecturas**
que autorizaba el plan (0,017 $), una más de las previstas porque la herramienta cortó un
lote a los 45 s. Las claves de Claude/Anthropic no hicieron falta. Y AI Studio NO usa Gemini 3.1
Flash-Lite para nada (comprobado en su código el 2026-09-27): transcribe audio con Whisper
(`whisper-large-v3-turbo` en Groq, `whisper-1` de OpenAI de respaldo), que solo escucha y no
lee letra escrita; de Gemini usa 2.5 Flash para analizar vídeos y los de imagen (Nano Banana).

**Plan 4 HECHO, commiteado y subido (2026-09-27):** texto como en Miro (`6bc7b86`), y todo
Excalidraw en español sin sus enlaces en el menú (`0155236`). Copia propia de Excalidraw
0.18.1 en `vendor/excalidraw/` (el original, en `18fcdb0`). **Pendiente de que Alejandro lo
pruebe con su ratón y su ojo** (se le dio una lista de 10 pasos).

**Plan 1 HECHO (2026-09-26): las pizarras se guardan solas en Supabase**, dentro del
proyecto de AI Studio y separables (Golden Rule #7, `docs/separar-de-ai-studio.md`).

**Plan 2 HECHO y commiteado (`8f8a805`, 2026-09-26), pendiente de que Alejandro lo
vea:** `localhost:3000` abre «Mis pizarras» (Inicio, Favoritos, Carpetas, Papelera,
buscador, tarjetas con miniatura o lista) y cada pizarra tiene «← Mis pizarras». Pruebas
P-1…P-12, M-1…M-3 (móvil y páginas de error) y G-1…G-6 pasadas. Dijo: «hazlo como lo tenías
planeado y una vez implementado te diré si cambiar algo» → **esperar su revisión del diseño
antes de tocar nada más.** Después pidió «arregla cualquier fallo que veas» (2026-09-26): se
arreglaron el falso «Cambiada en otra pestaña» al recargar rápido, el panel y la pizarra en
el móvil, y las páginas de error en inglés (ver `docs/auto-blindaje.md`).

**En la base de datos solo hay UNA pizarra, la de Alejandro** (`35c9efc5…`, «Sin título»,
3 archivos; medido el 2026-09-27). Las de prueba se borran al acabar cada plan. ⚠️ Las de
prueba también se llaman «Sin título»: al borrar, identificar SIEMPRE por el id.

## Decidido

| Qué | Decisión | Cuándo |
|---|---|---|
| Ruta del proyecto | `Desktop/Developer/Proyectos/Pizarra` | 2026-09-06 |
| Reglas universales | **No se duplican.** Se heredan de `Proyectos/CLAUDE.md` | 2026-09-06 |
| Estructura de `.md` | Copiar el MECANISMO de AI Studio, no su contenido | 2026-09-06 |
| **Stack** | **Next.js + Supabase** (confirmado, ya no es «probablemente») | 2026-09-06 |
| **Base del lienzo** | **Excalidraw** (MIT). Ver [[base-excalidraw]] | 2026-09-06 |
| Registro de usuarios | No, todavía no | 2026-09-06 |
| Pagos y cobros | Fuera de alcance | 2026-09-06 |
| Persistencia | ~~Ninguna~~ → **Supabase, dentro del proyecto de AI Studio**, para no pagar más; separable cuando salga al público (antes de abrir el registro) | 2026-09-26 |
| AI Studio intacto | Condición suya: «no dañar nada». Foto antes/después al aplicar la migración: idéntico (29 tablas y sus filas, 14 disparadores, funciones y reglas con la misma huella) | 2026-09-26 |
| Dos planes, no uno | Primero el guardado (este), luego la interfaz. Lo propuso él: validar el guardado antes de construir encima | 2026-09-26 |
| Repo | `github.com/alejoo93/pizarra`, **privado**, uno propio (no dentro de `reglas-universales`) | 2026-09-07 |
| **Gestos como el Canvas de AI Studio** | Arrastrar en vacío mueve el tablero; Mayúsculas + arrastrar = recuadro. Lo pidió porque ir a pinchar la mano le hacía perder tiempo | 2026-09-26 |
| **Excalidraw CONGELADO** | **0.18.1 exacta, sin actualizar nunca.** Alejandro lleva el programa por su cuenta y va a hacerle muchos cambios. Sabe que tampoco llegarán arreglos ni novedades de Excalidraw. Es la Golden Rule #6 | 2026-09-26 |
| **Botón derecho + arrastrar** | Mueve el tablero, pinches donde pinches y con cualquier herramienta (como Miro). No sustituye al izquierdo: conviven. Se lo recomendé para cuando dibujas o el tablero está lleno | 2026-09-26 |
| **La rueda, a elegir** | En el menú de las tres rayas: «Desplazar» (por defecto, lo de siempre) o «Zoom» (como Miro). Se programó aquí porque, con Excalidraw congelado, ya no llegaría de ellos | 2026-09-26 |
| **Colores: BLANCO Y NEGRO** | Dicho por él: «los colores principales sean el blanco y el negro… sencillo y claro». Se aplicó también a la interfaz de Excalidraw (su violeta → negro/grises) por coherencia; lo dibujado no se toca. La estrella de favorita es negra rellena, no amarilla | 2026-09-26 |
| Diseño del panel | No quiso decidir sin verlo: «hazlo como lo tenías planeado». Se aplicaron mis recomendaciones: botón «← Mis pizarras» a la vista, tarjetas + lista (tarjetas por defecto), buscador en la barra, estrella siempre visible, papelera con «Eliminar para siempre» y «Vaciar». **Todo revisable cuando lo vea** | 2026-09-26 |
| Sin plantillas, sin botón de IA, sin MCP | En el panel. La IA/MCP es otra fase | 2026-09-26 |
| **Opción elegida del panel de colores con aro negro** (maqueta, opción B) | Pedido por él: en Rellenar, Grosor, Estilos y Bordes no se veía cuál estaba puesta (el gris de «elegida» del blanco y negro era casi igual al de las demás). Descartadas: A, apagar las no elegidas (su idea; parecen desactivadas), y C, rellenar de negro (pesado). También a negro: la barrita de Opacidad y el recuadro de la figura seleccionada (dijo «sí») | 2026-09-26 |
| **Sin la MANO en la barra** (como Miro: solo la flecha) | Pedido por él. Solo en la barra del ORDENADOR, con CSS en `globals.css`: con ratón sobra. En el MÓVIL se queda (allí no hay ratón y un dedo sin mano hace recuadro; dos dedos sí mueven, lo hace Excalidraw). La tecla H sigue funcionando | 2026-09-26 |
| **Texto como en Miro (Plan 4)** | Pedido por él, «de una, en one shot». Eligió en maqueta: **todas las fuentes, A–Z** (las 24 gratis de Miro + Inter y Montserrat, agrupadas) y los **botones en el panel de la izquierda (opción A)**, no en una barra flotante. Tamaños: los 12 de Miro (sacados de su código) + casilla de 1 a 999; por defecto sigue 20. Por palabra: negrita, cursiva, subrayado, tachado, color, resaltado, enlace; por caja: fuente, tamaño, alineación (como Miro); por párrafo: listas de un nivel | 2026-09-27 |
| **Sin los enlaces de Excalidraw en el menú y todo en español** | Aceptó mi recomendación: fuera el apartado «Excalidraw links» (GitHub, redes y Discord de Excalidraw: llevaban fuera de la Pizarra; el aviso de la licencia MIT sigue en `vendor/excalidraw/LICENSE`). Y traducidos los 106 textos de Excalidraw que salían en inglés (91 que faltaban + 15 vacíos), en `es-ES.json`. Commiteado y subido (`0155236`) | 2026-09-27 |
| **Barra de herramientas nueva, DEBAJO de la de Excalidraw** | Pedida por él: «otra barra paralela para ir comparando»; le va diciendo qué botón y cómo, «mezclar lo mejor de Miro y lo mejor de Canva», y al final se quita la de arriba. Iconos elegidos por él: los de Excalidraw para Bloquear, Dibujo, Flecha, Línea y Borrador; la idea de Canva para Selección, Formas, Notas y Texto; la de AI Studio para Adjuntar. Sin números, nombre exacto al pasar el ratón. Si no cabe, me dio permiso para subir la de Excalidraw y llevar el zoom al centro (en su pantalla cabe: no se usó) | 2026-09-27 |
| **Iconos REDIBUJADOS, no copiados** | Se lo advertí (los de Canva son de Canva; el de Adjuntar, AI Studio lo sacó de svgrepo.com) y pidió redibujarlos «similares, no iguales» para no tener problemas legales. Hechos a mano en `components/iconosBarra.tsx` | 2026-09-27 |
| **Barra nueva en NEGRO, sin colores** | Vio dos maquetas: los iconos redibujados (A a color, B todo en negro) y un color propio por botón (arcoíris de coral a fucsia: A icono de color, B fondo de color, C color al usarlo). Se quedó con la **B todo en negro** de la primera. Sigue valiendo el blanco y negro | 2026-09-27 |
| **Estuche de Dibujo** | Pidió que funcionara «igual que Canva» sin copiarlo. Se midió Canva (ver [[referencia-canva]]) y le propuse 5 mejoras; eligió verlo en maqueta interactiva en el chat antes que directamente en la Pizarra (más barata de cambiar). «Me encanta», aprobado tal cual: Muestra, 3 lápices con nombre, 6 colores por lápiz + «+» + usados, 4 grosores + barra y casilla, Opacidad (no «Transparencia»: la de Canva confunde). Subrayador que no ensucia la letra, Escape a Selección, un clic deja punto. Preguntó si añadir más lápices: le recomendé que no | 2026-09-27 |
| **Bolígrafo como el Dibujar de antes** | Dijo: «no me gustan las puntas afiladas… me gusta más como antes». Sin `taper`: las mismas opciones que el lápiz original | 2026-09-27 |
| **Formas perfectas (Plan 5)** | Idea que le propuse y aprobó en plan. Eligió en maqueta la **opción B**: interruptores debajo de los lápices, y el gesto «**acabas sin soltar y quieto medio segundo** → vista previa → al soltar se queda» (moverse cancela; soltar enseguida no cambia nada). Formas: recta, flecha (de uno o dos trazos, enganchada a las cajas), rectángulo, círculo/elipse, rombo, triángulo, tic, cruz, estrella y corazón — **sin el zigzag de borrar** (lo quitó él). Ctrl+Z devuelve el garabato. Mías: formas limpias con el estilo del trazo; flechas de grosor ≤ 8 | 2026-09-27 |
| **Subrayado inteligente** | Preguntó si el subrayador podía «subrayar de forma perfecta»; eligió la **D**: sobre un texto escrito, al soltar (sin quedarse quieto), se resaltan las palabras tocadas con el resaltado propio del texto; sin texto debajo y quieto, la raya se endereza | 2026-09-27 |
| **El estuche se esconde mientras pintas** | A PRUEBA. No lo terminó de ver claro: «impleméntalo y luego, si no me gusta, lo quitamos». Si lo pide, se quita (`data-pintando` en `EstucheDibujo.tsx` y su regla en `globals.css`) | 2026-09-27 |
| **«Pasar a texto»** | Para bolígrafo y rotulador (no subrayador), apagado de fábrica. IA: Gemini 3.1 Flash-Lite (la eligió él). Ver «Dónde estamos» | 2026-09-27 |
| **Cómo sale el texto de «Pasar a texto»** | Pidió poder elegir letra y tamaño, y también que «se escriba tal cual». Vio 3 maquetas (A listas, B botones, C con muestra) y eligió la **A**; luego, de dos formas de meter «tal cual», eligió **«primero eliges cómo sale»**: dos botones, «Como lo escribo» (de fábrica: la altura de lo escrito y Excalifont, la letra a mano de la Pizarra; su trazo exacto no se puede copiar, se le explicó) y «A mi gusto» (aparecen Letra y Tamaño, las listas del panel). Todo solo con el interruptor encendido. Y «Saldría: hola» debajo, que le gustó de la C. Hecho y probado sin gastar lecturas | 2026-09-27 |
| **Copia propia de Excalidraw** (`vendor/excalidraw/`) | Necesaria para el formato por palabra: cambia cómo se guarda, mide, dibuja y escribe el texto. Descartado un «embebido» HTML encima del lienzo: no iría dentro de formas ni flechas ni en las miniaturas. Editor: TipTap (miré tres: TipTap, Lexical, a mano). El `dist/` va al repo. **Actualizar Excalidraw desde npm lo borraría todo** | 2026-09-27 |
| **Cuadrado el primero, sin «Redondeado»** | Orden suya: «añádelo el primero, antes del rectángulo y borra el redondeado». Mías, dichas al hacerlo: un clic = 120 × 120; «Cambiar forma» a cuadrado iguala los lados (el más largo) y de cuadrado a rectángulo da 160:100 con el mismo ancho (ir y volver, mismo tamaño); las esquinas redondeadas siguen en «Borde» → Esquinas y cambiar de forma no las quita | 2026-09-28 |
| **Unir formas como Miro y Canva (Plan 7)** | Pidió hacerlo «mucho mejor que Miro y Canva, y sobre todo mucho más intuitivo». Aprobó el plan sobre maqueta: 4 «+» y asa de girar abajo (Canva), vista previa en gris con letrero al pasar, clic = nueva y arrastrar = unir, menú al soltar en un hueco («La misma forma ↵» + las 12, como el de Miro que él enseñó en captura), texto de la flecha deslizable. En una pregunta eligió **«Engancharlas ya»**: las 8 de dibujo admiten flechas en este mismo plan. Decisiones mías, dichas en el plan: la flecha que une es en codo; la copia exacta con «La misma forma» y las demás del tamaño de un clic con los colores del origen; el texto gana al punto del medio de la flecha | 2026-09-27 |
| **«Apuntes» (Plan 10)** | Idea suya (las «Notas» de Canva). Generales ahora y por página después; botón abajo con icono A; con formato y barra fija arriba (A); 5.000 caracteres; migración 0003 aplicada. Ver [[decision-apuntes]] | 2026-09-28 |
| **Puntero láser** | Idea suya. Botón propio bajo Selección (1 A), icono B dado la vuelta, panel de la maqueta (color, grosor con barra, duración o «mientras»), sin punto al pasar, atajo mantener L. El «modo foco», PENDIENTE sin hacer | 2026-09-28 |
| **Interruptores «Relleno» y «Borde» (formas nuevas)** | Idea suya, sobre maqueta: «1 A, 2 A, 3 B» (dibujitos del panel negros, sin atajo «Usar este estilo…», letra blanca sobre relleno oscuro) y con opacidad. Solo las formas NUEVAS de la herramienta; lo ya puesto, con la barra o «Pegar estilos» | 2026-09-28 |
| **Zoom como Canva y AI Studio** | Orden suya: «aplica el zoom que tiene Canva y AI Studio tanto al alejar como al acercar», rápido y sin lag. Del 1 % al 500 % y la rueda multiplica (la cuenta de AI Studio). Mías, dichas al entregarlo: botones un 25 % (en AI Studio son de 1 punto, pedido allí; aquí serían 499 clics); lo diminuto en sencillo y el redibujo por turnos; descartado reaprovechar el dibujo de un zoom mayor (texto algo borroso) | 2026-09-28 |
| **Barra de herramientas a la IZQUIERDA, en vertical, como Miro** | Pedido por él. HECHO (plan 3). Eligió en maqueta la **opción A**: barra arriba a la izquierda bajo el menú y el panel de colores pegado a su derecha (descartadas: barra centrada con el panel a la derecha, porque la Biblioteca sin fijar lo tapa; y centrada con el panel al lado, porque no quedan alineados). Solo CSS en `globals.css`. En pantallas de menos de 620 px de alto sigue en horizontal; entre 620 y 719, botones de 32 px. El zoom y deshacer siguen abajo a la izquierda (en Miro no: posible siguiente paso) | 2026-09-26 |

## Verificado midiendo (no «se ve bien»)

| Qué | Medición | 2026-09-06 |
|---|---|---|
| Peticiones a dominios externos | `performance.getEntriesByType('resource')` | **0** |
| De dónde salen las fuentes | Rutas reales de los `.woff2` | `/fonts/Excalifont/…`, `/fonts/ComicShanns/…`, `/fonts/Cascadia/…` — todas de `localhost` |
| Lienzo a pantalla completa | `getBoundingClientRect()` vs `innerWidth/Height` | 1524×1139 contra 1524×1139 — exacto |
| Tema | `matchMedia` vs clase `theme--dark` | Coinciden |
| Idioma | Textos de la barra | Español |
| `npm run build` | Salida real | Sin errores |
| Consola | Filtrada por error/warn/failed | Solo el aviso normal de React DevTools |

## Pendiente / abierto

- **Puntero LÁSER: HECHO el 2026-09-28 y SUBIDO (`3c6171c`)** (pruebas LA-1…LA-5 de `CLAUDE.md`).
  Confirmado por él sobre lista y maqueta: botón PROPIO en la barra nueva, **debajo de
  Selección (1 A)**, con el icono **B (puntero con rayo) dado la vuelta** para que apunte como
  Selección (lo pidió él; las primeras propuestas de icono no le gustaron: «no son para nada
  bonitos», se hicieron siete nuevas con el trazo de la barra); mantener pulsado y mover deja
  una estela que se borra sola (no se guarda ni se deshace); panel como el estuche con color
  (6 + «Otro color…»), grosor (4 botones + barra y casilla) y cuánto dura la estela (0,5 a 5 s,
  o «mientras mantengas pulsado»); se recuerda en el navegador (`pizarra-laser`); SIN punto al
  pasar sin pulsar (lo descartó); atajo: mantener la L y pulsar el ratón (un toque de L sigue
  poniendo la Línea, al soltar). Mías, dichas al entregar: el cursor del láser es su icono.
  **Él lo probó: «está genial, me gusta».** ⚠️ Al juntar con la sesión del TEXTO: toca
  `BarraHerramientas.tsx`, `Pizarra.tsx` y `Colores.tsx`; el `dist/` se recompila.
- **PENDIENTE, sin hacer: el «modo foco» del láser** (2026-09-28, «anótalo como pendiente, pero
  ahora mismo no quiero que lo apliques»): oscurecer toda la pizarra menos un círculo alrededor
  del ratón, como una linterna, para presentar. No se toca hasta que lo pida.
- **Botón «Formas»: PLAN 6 HECHO y subido a GitHub (`de947eb`, 2026-09-27), junto al candado y el grosor en directo**
  (`~/.claude/plans/cheerful-discovering-cook.md`). Eligió «1 B, 2 A» (cuadrícula de 12 +
  barra encima de la forma), **los 4 extras de Miro** (clic = tamaño normal, escribir al
  momento, «+» de los lados, líneas limpias) y **texto dentro solo en las 4 nativas** (A).
  Pruebas FO/BF/MA de CLAUDE.md pasadas; tipos, lint, build y las dos de node en verde.
  Cambios respecto al plan, a contarle: los «+» son 3 (derecha, abajo, izquierda; arriba
  están el asa de girar y la barra) y la barra va 40 px encima de la forma (no 12) para
  no tapar el asa. Falta: que lo pruebe él, y el commit si lo pide.
  **Retoques tras probarlo (2026-09-27, aprobados sobre maqueta y HECHOS, sin commit):**
  borde con estilos que se distinguen, grosor exacto (barra + casilla, 1 a 20) y esquinas
  dibujadas como en Excalidraw; títulos claros («Color de dentro», «Color del borde»,
  «Color del texto», «Ya usados en esta pizarra»); botón «Otro color…» en vez del «+»;
  nombre de cada color al pasar el ratón («Rojo claro»); opacidad del relleno con casilla;
  tamaño con lista PROPIA hacia abajo y doble clic para escribirlo (1 a 999). Lo de los
  colores también en el estuche (pieza compartida). Arreglado de paso: «Sin relleno» no
  quitaba el relleno. Pruebas BF-3, BF-4, BF-9, BF-10 pasadas.
  **Tras probarlo otra vez (2026-09-27), eligió sobre maqueta «1 B, 2 A, 3 A, 4 A» y está
  HECHO, sin commit:** (1 B) el grosor y la opacidad del relleno se ven en directo al
  arrastrar y al soltar son UN paso de deshacer; (2 A) un clic elige lo bloqueado (forma,
  texto, dibujo, flecha, imagen) y encima sale solo el candado; ni el teclado, ni el doble
  clic, ni arrastrar lo cambian (arrastrar encima mueve el tablero). Antes solo se podía con
  el clic derecho, y un doble clic encima creaba un texto vacío; (3 A) Flecha y Línea cada
  una con su botón — **CAMBIADO después (ver «Flecha como Formas»): la Línea va DENTRO de
  «Flecha»**; (4 A) las pestañas de pruebas de Claude se cierran al acabar, avisándole.
  Pruebas BF-11 y CA-1…CA-6 pasadas, más I-1…I-4, D-4, tipos, lint, build y las de node.
  **Al probarlo él, se estiraba y «se movía» bloqueada** (ver `docs/auto-blindaje.md`):
  los LADOS estiraban (Excalidraw solo escondía las esquinas) y arrastrar encima movía el
  tablero entero, que parecía mover la figura. Arreglado el mismo día: **1 sí, 2 B** (eligió
  que arrastrar encima de algo bloqueado no haga nada; con el botón derecho el tablero sí
  se mueve). Pruebas CA-4, CA-7, CA-8, I-1…I-8, D-1…D-4, R-1 y R-3 con arrastres de
  verdad. Subido en `de947eb`. **Él lo probó: el grosor en directo, «perfecto»; con el
  candado «no puedo hacer nada» (que es lo que tiene que pasar).**
- **Botón «Flecha» como Formas: HECHO y subido (`5b28760`, 2026-09-27); él lo probó: «bastante intuitivo».** Eligió sobre
  maqueta «1 B, 2 C, 3 A, 4 A»: panel con los tipos; un clic pone una flecha de tamaño
  normal (adiós al zigzag punto a punto, que se quedaba pegado al ratón hasta Esc); barra
  encima completa como Miro (tipo, puntas, dar la vuelta, color, estilo y grosor, texto,
  candado, «⋯»); 5 puntas. Y luego **«Línea» dentro del panel de Flecha y sin su botón**
  (opción A, recomendada: una flecha sin puntas se engancha y admite texto; la pega, que se
  engancha a una caja si acabas pegado a ella). Pruebas FL-1…FL-8 y las de Formas que
  tocan, con clics y arrastres de verdad.
- **Dos sesiones A LA VEZ, y él lo quiere así** (2026-09-28: «me gustaría que trabajéis ambos
  a la vez, porque así voy más rápido»). Cómo no pisarse, comprobado ese día: la otra sesión
  («PIZARRA (texto)», con el TEXTO) está en el worktree de abajo, con su servidor en el 3200;
  esta, en la carpeta principal y el 3000. Dónde está cada una se ve con `list_sessions` (su
  `cwd`), y se le avisa con `SendMessage` de qué archivos se tocan. Recompilar Excalidraw aquí
  no le afecta (su `node_modules` y su `dist/` son suyos). Al juntar, el `dist/` chocará: se
  recompila después.
- **Hay un WORKTREE en paralelo** (2026-09-27): otra sesión de Claude en
  `.claude/worktrees/adjuntar-button-changes-54d33d/` (rama
  `claude/adjuntar-button-changes-54d33d`, solo en local), con su servidor en el 3200. Ahí
  se hicieron «Adjuntar» y las notas adhesivas. Git ya lo ignora (`.git/info/exclude`);
  lint y `tsc` también (`.claude` en `eslint.config.mjs` y `tsconfig.json`: sin eso salían
  8.713 avisos suyos). **Cómo se ha trabajado (2026-09-28):** esa sesión trae `main`, junta
  lo suyo y sube a `main` ella misma; esta, luego, trae `origin/main` y junta. Si las dos
  tocan `vendor/`, el `dist/` de Excalidraw NO se junta a mano: se recompila después de
  juntar (con el servidor parado). El 2026-09-28 las dos carpetas quedaron en el mismo
  commit de `main` (el de esta memoria, justo después de `cb76f57`) y GitHub solo tiene
  `main`.
- **Recompilar Excalidraw con la página abierta sube un dibujo viejo** (ver
  `docs/auto-blindaje.md`, 2026-09-27). **Decidido (2026-09-27): ni seguro en el guardado
  ni cerrojo en el comando.** Sus palabras: «estamos en modo pruebas» y le da igual que se
  borre algo ahora; solo pasa mientras Claude programa. Basta la regla: parar el servidor
  ANTES de recompilar. No volver a preguntarle por su pizarra (35c9efc5…) por esto.
  Pidió inspirarse en Miro (medido: [[referencia-miro]]) y que sea intuitivo y sencillo. Vio
  una maqueta en el chat (no hay archivo): **1 · al pulsar Formas**, A lista con nombres o
  **B cuadrícula de 12 dibujos** (recomendada); **2 · al pulsar una forma puesta**, **A barra
  encima de la forma como Miro** (recomendada: Cambiar forma, Relleno, Borde | letra, tamaño,
  negrita, alinear, color | bloquear, «⋯») o B el panel de la izquierda ordenado. Extras de
  Miro propuestos, sin elegir: un clic = forma de tamaño normal, escribir dentro nada más
  ponerla, los «+» de los lados (Excalidraw ya lo tiene: `FlowChartCreator`, Ctrl+flechas),
  formas limpias por defecto. ⚠️ Techo: en Excalidraw solo rectángulo, redondeado, círculo y
  rombo admiten texto dentro; triángulo, estrella… son líneas cerradas (como en
  `formasPerfectas/construir.ts`): texto dentro = tocar vendor/. No se toca hasta que elija.

- **El estuche de Dibujo NO cabe en un portátil: esperando que Alejandro elija A, B o C.**
  Con «Pasar a texto» encendido y «A mi gusto», el estuche mide ~830 px de alto; en un
  portátil hay ~590 px entre arriba y el zoom. Quitar la barra de Excalidraw NO lo arregla (se
  lo planteó él): es el alto del propio estuche. Vio tres maquetas en el chat (no hay archivo):
  **A · una columna, más apretada** (mismo ancho, 226 px: los 3 lápices en una fila de
  iconos, Letra y Tamaño lado a lado, grosor con sus 4 botones y la casilla en una fila, sin
  barra deslizante; la ayuda de los interruptores, tras un ⓘ al pasar el ratón), **B · dos
  columnas** (440 px de ancho: lápices, color, grosor y opacidad a la izquierda; interruptores
  y opciones del texto a la derecha) y **C · dos pestañas** («Lápiz» y «Opciones»). Le
  recomendé la **A**. No ha elegido: es una propuesta, no una decisión. No se toca hasta que
  elija y lo ordene.
- **«Pasar a texto» ya lo probó él** («el tema del texto funciona bien»). «Como lo escribo»
  / «A mi gusto» se hizo el 2026-09-27 mientras estaba fuera; como dijo «hazlo tú», lo probé
  yo de principio a fin con 2 lecturas reales (0,0007 $): Caveat 48 y Excalifont a la
  altura de lo escrito. Falta que lo vea él. Y cuando cree la **clave propia de la Pizarra**: abrirle `.env.local`,
  que la pegue él, reiniciar por el puerto y comprobar una lectura. El resto del Plan 5 ya
  lo probó él («funciona bien»). Si con el uso algo no se convierte bien, se retocan
  umbrales en `reconocer.ts`, con su caso añadido antes a `probar-formas.mjs`.
- **Antes de publicar la Pizarra**, la ruta de «Pasar a texto» necesita saber QUIÉN llama
  (login y límites por persona): hoy solo mira que venga de la propia Pizarra y limita a
  20 lecturas por minuto por pizarra y 60 en total.
- **Sin medir del Plan 5:** el subrayado sobre el texto de una FLECHA (sí en caja, suelto,
  girado y en dos líneas) y la miniatura con el resaltado (el SVG sí lo lleva).
- **Que Alejandro pruebe el texto con formato** y diga si cambia algo (colores del
  resaltado, tamaños, grupos de fuentes). Luego, el commit y el push si los pide.
- **Fuera de la Pizarra se pierde el formato** (en excalidraw.com el texto se ve sin él) y
  **las listas son de un solo nivel**: límites aceptados en el plan.
- **En `npm run dev`, exportar a SVG saca un aviso rojo** («Failed to use workers for
  subsetting»): Turbopack no encuentra el archivo del «worker» de Excalidraw y lo hace sin él.
  Pasa igual con el Excalidraw original; el SVG sale bien.

- **Revisión del diseño por Alejandro** (ver «Dónde estamos»). La versión móvil del panel
  (barra lateral plegable con tres rayas, tarjetas en una columna) la decidí yo al arreglar
  que no cabía: también entra en su revisión.

- **Personalización.** Hechos: gestos del izquierdo y del derecho, y el ajuste de la rueda.
  El resto sale de lo que Alejandro vaya diciendo al probarla.
- **Probar con su ratón el botón derecho.** Desde aquí solo se pudo simular: la herramienta
  del navegador no sabe arrastrar con ese botón.
- **Trackpad en modo «Zoom»:** deslizar dos dedos hace zoom en vez de mover. Miro lo detecta
  solo; aquí no, de momento.
- **AI Studio ya sabe que `wb_*` y `wb-archivos` son de la Pizarra**: Alejandro pegó el
  aviso en su sesión de AI Studio el 2026-09-26. Si AI Studio cambia su clave de servidor, la
  Pizarra deja de guardar hasta copiarla otra vez.
- Login, compartir, tiempo real, IA/MCP, despliegue, landing page. Cada una es su propia
  fase. El login va DESPUÉS de separar de AI Studio.
- **Límites conocidos del guardado:** la copia del navegador no lleva imágenes (una imagen
  soltada justo antes de cerrar de golpe puede perderse); con la misma pizarra en dos
  pestañas, la segunda avisa y no pisa, pero no mezcla.
- **El nicho.** Sigue sin decidir a quién se le vende. Sin eso, el producto es «Excalidraw con
  un botón de IA», y eso ya lo tiene Excalidraw+.
