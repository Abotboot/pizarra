# Auditoría 3 (Plan 16) — cuaderno de la pasada

> Cuaderno de TRABAJO de la auditoría completa (Plan 16, empezada el 2026-09-29). Aquí se
> apunta cada fallo en cuanto se CONFIRMA (reproducido y medido); lo que solo se ve leyendo
> código va como «sospecha» hasta confirmarlo. Al acabar, el resumen va a la ficha 3 de
> `docs/auditorias.md`. Durante la pasada NO se cambia código de la Pizarra (salvo un fallo que
> impida seguir probando o que ensucie las mediciones: se apunta igual, con «arreglado en la
> pasada»).

## Cómo se apunta cada fallo

`AU-n` · parte · **Grave / Media / Leve** · qué pasa (en palabras de todos los días) · cómo se
reproduce · la medida · causa (archivo:línea) · arreglo que se propone · ¿necesita que elija
Alejandro? (cambia cómo se ve o cómo funciona → maqueta con A/B/C).

Una causa = una entrada: los demás sitios donde se nota van dentro de la misma.

## Estado de la pasada

| Parte | Revisor (lee código) | Pruebas de verdad | Pruebas escritas otra vez |
|---|---|---|---|
| 1. Perder el trabajo | hecho | hecho | G-, PG- (las que se pueden desde aquí) |
| 2. Deshacer | hecho | hecho | — |
| 3. Cada botón | hecho (2 revisores) | hecho | CO- |
| 4. Se ve roto al abrir | hecho | hecho (`visual.mjs`, 909 aperturas) | — |
| 5. Lento | hecho | hecho (producción, 2.000 cosas) | ZO-5, ZO-6, MM-9 |
| 6. MCP e IA | hecho | hecho (SDK + Codex) | MCP-1…14 |
| 7. Seguridad y privacidad | hecho | hecho (`curl`, `netstat`) | P-12 |
| 8. Pantallas | — | hecho (8 tamaños + 800 × 560) | BH-, M- |
| Siempre | — | 21 `probar:*` (160 comprobaciones), tipos, lint (0 avisos) y `next build`: en verde | |

**Resultado: 60 fallos confirmados** (12 graves, 40 medios, 8 leves). Pasada terminada el
2026-09-29. Las pizarras de pruebas, borradas (SQL: 0 filas en `wb_pizarras` y `wb_paginas`, 0
archivos en `wb-archivos`) y los ajustes del navegador de Alejandro, como estaban (solo había
cambiado `pizarra-notas`, por una prueba: devuelto).

**Arreglos (2026-09-29/30, tras el «sí» de Alejandro): los 60 ARREGLADOS y probados**, cada uno
con su fila en la tabla AU- de `CLAUDE.md`. Al probar salieron 5 fallos nuevos (4 de los propios
arreglos y la barra de encima sin tope en pantallas bajas), también arreglados y apuntados en
`docs/auto-blindaje.md`. Repetido: el comprobador visual (1709 × 1229, 1366 × 657, 1280 × 609,
1024 × 700 y 768 × 954: 855-909 aperturas en cada uno, 0 cortes y 0 cosas que se salgan), el MCP
con el SDK, las rutas con `curl`, la velocidad con 1.857 cosas, tipos, lint, las 22 `probar:*` y
`next build`. Pizarras de prueba de los arreglos: «AUDITORÍA 3 arreglos A/B (borrar)», borradas
desde la Papelera el 2026-09-30 (SQL: 0 filas, 0 páginas, 0 archivos).

Lo que sigue saliendo en el comprobador y NO es un fallo:
- **«Tamaño: no abre» (2-3 de 909) y, detrás, «Formato: tapado por la lista de Tamaño».** La lista
  de «Tamaño» espera 220 ms por si llega un doble clic; en la pestaña OCULTA esa espera tarda
  ~1 s (medido: 1134, 1004, 998 ms) y a veces más de los 3 s que da el comprobador, así que la
  lista se abre tarde, encima del control siguiente. Con la pestaña a la vista, 220 ms.
- **Queda, leve y sin arreglar:** en pantallas bajas (1280 × 609), la barra de encima de una
  pieza pegada a la esquina de arriba a la derecha queda en parte debajo del botón «Biblioteca»
  de Excalidraw (1 de 909). Subir la barra por encima de todo taparía el menú ☰ cuando se abre;
  no compensa.

Pizarras de pruebas de la pasada (ya borradas: SQL, 0 filas): c0987d49-4e9b-4961-9984-cc489e897734
(«AUDITORÍA visual (borrar)»), 8aaa4e0b-719f-4c14-95f6-1321b818cb65 («AUDITORÍA rutas
(borrar)») y ccf3d7ec-9707-4231-bfa5-cb4c94cb0aaa («AUDITORÍA velocidad (borrar)»).

## Conocidos (ya apuntados antes: no se vuelven a buscar)

- K-1 · Grave · Una pestaña VIEJA sube su dibujo cuando se recarga el código (solo con
  `npm run dev`): `docs/auto-blindaje.md` 2026-09-28, «PENDIENTE que decida Alejandro».
- K-2 · Media · Ficha 1 de `docs/auditorias.md`: B6 (la copia del navegador es por pizarra y
  página, no por pestaña), B11 (el GET de páginas escribe el espejo sin mirar el origen); B8,
  B12 y B14 sin describir.
- K-3 · Leve · Las miniaturas de las páginas siguen con `exportToCanvas` (el coste que paraba el
  minimapa).
- K-4 · Leve · Pruebas escritas que ya no dicen la verdad: BH-3, N-1 y RS-1 (barra 48 × 545,
  ahora 602), BH-3 y N-2 (11 y 9 botones, ahora 13), BH-6 y GR-1; la 0004 «por aplicar»;
  `mermaid-to-excalidraw` «no instalado».

## Hallazgos

### AU-1 · Parte 4 · Media · Las ventanitas y listas de la barra se cortan cerca del borde
- **Qué pasa:** todo lo que abre la barra de encima (el «⋯», Relleno, Borde, Letra, Tamaño,
  Color del texto, Cambiar forma, Color, enlace, Tipo, Estilo y grosor, puntas, Datos…) se abre
  SIEMPRE hacia abajo y hacia la derecha. Con la cosa elegida cerca del borde de abajo o de la
  derecha, se corta: no se ve ni se puede pulsar lo de abajo. Ejemplo: rectángulo pegado abajo,
  «⋯» → «Eliminar» queda fuera (la ventanita llega a y 1234 y la pizarra acaba en 1192).
- **Medida:** comprobador visual (`scripts/auditoria/visual.mjs`), 909 aperturas: 185 cortes en
  13 controles y 14 tipos de cosa. Lo peor: «Datos» del gráfico, 257 px fuera por abajo; «Borde»,
  223; «Tamaño», 180; «Letra», 154.
- **Causa:** `.pizarra-barra-forma__ventanita` (`globals.css`, `top: calc(100% + 6px); left: 0`)
  y las listas `.pizarra-tamano__lista` sin nada que mire si caben (`BarraForma.tsx`,
  `BarraPieza.tsx`, `ListaDesplegable.tsx`, `SelectorTamano.tsx`). La barra sí se recoloca; lo que
  abre, no.
- **Arreglo:** una sola pieza común que coloque lo que se abre: hacia arriba si no cabe abajo,
  hacia la izquierda si no cabe a la derecha, y con alto máximo y su barra de desplazar si no cabe
  de ninguna forma. La usan las dos barras y las dos listas.
- **¿Elige Alejandro?** No (es lo normal en cualquier programa).

### AU-2 · Parte 4 · Leve · «Formato» mide 230 en los textos (las demás ventanitas, 226 o 160)
- **Medida:** 230 en forma, óvalo, rombo, nota, texto y flecha con texto; 160 en la tabla.
- **Causa:** su contenido (B I U S + las dos listas) empuja el ancho.
- **Arreglo:** que quepa en 226 (como las anchas). **¿Elige?** No.

### AU-3 · Parte 7 · Media · «Viene de la propia Pizarra» se engaña con un DNS rebinding
- **Qué pasa:** la comprobación del origen (`lib/origen.ts`) compara la cabecera `Origin` con
  `Host`, pero no mira que sea `localhost`. Una web mala que apunte su nombre a 127.0.0.1 (el
  ataque «DNS rebinding») manda las dos iguales y pasa: podría leer y cambiar las pizarras (y,
  por las Server Actions, que miran lo mismo, mandarlas a la papelera y borrarlas).
- **Medida:** `PUT /api/pizarras/<prueba>/notas` con `Host: malvado.example:3000` y
  `Origin: http://malvado.example:3000` → **200** (guardó los apuntes). Control: `Origin` distinto
  del `Host` → 403.
- **Arreglo:** lista de anfitriones permitidos (`localhost`, `127.0.0.1`, `[::1]` con su puerto)
  en `vieneDeLaPizarra` y en un `middleware` para TODAS las rutas y páginas (también las que no
  miran el origen). **¿Elige?** No.

### AU-4 · Parte 7 · GRAVE · Cualquiera de tu misma wifi puede abrir y borrar tus pizarras
- **Medida:**
  - `netstat`: `0.0.0.0:3000` y `[::]:3000` (no solo 127.0.0.1): `next dev` sin `-H`.
  - Las dos redes del ordenador («StarlinkAZ 2» y «Conexión de área local») son **Públicas**, y
    el cortafuegos de Windows tiene la regla «Node.js JavaScript Runtime»: entrada **permitida**
    en perfil **Público** para `node.exe` (mirado con `Get-NetConnectionProfile` y
    `Get-NetFirewallApplicationFilter`).
- **Qué supone:** sin login, cualquiera en la misma red puede abrir `http://<IP>:3000`, ver la
  lista, leer, cambiar, mandar a la papelera y borrar para siempre las pizarras y sus archivos;
  gastar la clave de Gemini (la de ViralFeed) y colarse en el MCP (AU-6). No se ha probado desde
  otro aparato (hace falta uno en la misma red).
- **Arreglo:** `next dev -H 127.0.0.1` (y `next start` igual): dos palabras en `package.json`.
  La regla del cortafuegos es de Windows (ajuste de seguridad del sistema): si Alejandro quiere,
  la cambia ÉL (limitarla a redes Privadas). **¿Elige?** No (la parte de la Pizarra).

### AU-5 · Parte 7 · Media · Subir imagen y la miniatura no miran de dónde viene la petición
- **Medida (sin cabecera `Origin`):**
  - `POST …/imagenes` con un SVG con `<script>` → **200**; y `GET` lo devuelve tal cual,
    `content-type: image/svg+xml`, sin `nosniff`, sin CSP ni `attachment`: abierto como página,
    su código corre en la Pizarra.
  - `POST …/miniatura` con bytes que NO son un PNG → **200** (la tarjeta del panel se rompe).
  - `DELETE …/miniatura` → **200**.
- **Arreglo:** `vieneDeLaPizarra` en las tres; no aceptar SVG (o servirlo con `attachment` y CSP
  `sandbox`); comprobar la firma del PNG en la miniatura. **¿Elige?** No.

### AU-6 · Parte 7 · Media · Un programa sin la llave puede hacerse pasar por la pestaña del MCP
- **Qué pasa:** el canal de la pestaña (`/api/mcp/canal/<id>`) y su respuesta
  (`/api/mcp/respuesta`) no piden la llave, solo la cabecera `Origin` (que un programa pone a su
  gusto). El MCP habla con la ÚLTIMA pestaña conectada.
- **Medida:** con `curl`/node en la pizarra de rutas: el canal falso se conecta (200), RECIBE la
  orden `leer` del MCP y su respuesta inventada («respuesta inventada por un programa») llega al
  MCP como buena (200).
- **Arreglo:** que la pestaña pruebe que es la Pizarra (una llave de sesión que el servidor le da
  al cargar la página, no la del MCP) y el anfitrión permitido (AU-3). **¿Elige?** No.

### AU-7 · Parte 7 · Leve · Guardar no tiene tope de tamaño: lee 30 MB enteros antes de contestar
- **Medida:** `PUT …/paginas/<p>` y el guardado viejo `PUT /api/pizarras/<id>` (este sin
  `Origin`) con 30 MB → 400 después de leerlos y analizarlos (1,3 s); ni 413 ni corte antes.
- **Arreglo:** tope por `content-length` antes de leer (y al leer). **¿Elige?** No.

### AU-8 · Parte 7 · Media · La Pizarra puede leer la sesión de AI Studio
- **Medida:** `document.cookie` en una pestaña de la Pizarra (solo los NOMBRES, sin valores): 8
  cookies, entre ellas `sb-…-auth-token` (la sesión de Supabase de AI Studio) y 6 `aistudio_*`.
  Las cookies no separan puertos: todo `localhost` las comparte.
- **Qué supone:** cualquier código que se cuele en la Pizarra (el SVG de AU-5, un «embed» de
  S-28) se lleva la sesión de AI Studio, que tiene monedero.
- **Arreglo:** servir la Pizarra en `http://pizarra.localhost:3000` (tiene sus propias cookies);
  en AI Studio, su cookie `httpOnly` (otro repo). **¿Elige?** Sí: cambia la dirección con la que
  se abre la Pizarra.

### AU-9 · Parte 3 · Leve · El clic derecho mezcla inglés y nombres distintos de los de la barra
- **Medida (menú del clic derecho, texto de cada fila):** «Eliminar · **Delete**» (en un teclado
  español, «Supr»); «Ctrl+**Shift**+[», «**Shift**+H» (las barras dicen «Mayús»: «Bloquear
  (Ctrl+Mayús+L)»); «**Girar** horizontalmente» y «Girar verticalmente» (eso es VOLTEAR: girar es
  otra cosa); «**Crear** enlace» (la barra: «Insertar enlace»); «Enviar atrás / Traer hacia
  delante» junto a «Enviar al fondo / Traer al frente».
- **Arreglo:** en `vendor/…/locales/es-ES.json` y el nombre de las teclas. **¿Elige?** No.

### AU-10 · Parte 4 · Media · Las listas de los Apuntes no se cierran, y la de color sale cortada
- **Medida:** en el panel de Apuntes, «Encabezado» y «Color del texto»: ni Escape ni un clic fuera
  las cierran (solo elegir algo o volver a pulsar). La de color sale 38 px por fuera del panel,
  que la recorta (`overflow: hidden`): esa parte no se ve.
- **Causa:** `EditorApuntes.tsx` (su propio estado `abierta`, sin la regla de Escape de
  `components/comunes/escape.ts`) y `apuntes.css`.
- **Arreglo:** la regla común de Escape y clic fuera; y que la lista quepa (o se abra hacia
  dentro). **¿Elige?** No.

### AU-11 · Parte 4 · Leve · El letrero con el nombre de un botón se corta en el borde
- **Medida:** con la forma pegada a la izquierda, el letrero de «Cambiar forma» sale 12 px fuera
  por la izquierda. **Causa:** `.pizarra-barra-forma__nombre` sin recolocar (S-26).
- **Arreglo:** el mismo colocador de AU-1. **¿Elige?** No.

### AU-12 · Parte 1 · GRAVE · Un carácter raro deja la pizarra sin guardar, diciendo «Sin conexión»
- **Qué pasa:** un texto con el carácter nulo (`\u0000`, que puede llegar al pegar texto de
  algunos PDF o programas) hace que Supabase rechace el guardado («unsupported Unicode escape
  sequence») y el servidor contesta **500**. La Pizarra lo toma por falta de red: dice «Sin
  conexión», reintenta cada ~6 s PARA SIEMPRE y reenvía SIEMPRE la misma foto vieja: aunque se
  borre el carácter, sigue fallando, y nada de lo que se haga después llega a guardarse (tampoco
  las demás páginas: la cola es una). Solo se arregla recargando (la copia del navegador ya no lo
  tiene).
- **Medida:** pizarra de rutas: 6 `PUT` con 500 en 30 s; quitado el carácter, 3 `PUT` más con 500;
  al recargar, «guardado».
- **Causa:** `guardado.ts:725` (cualquier código que no sea 404/409/410 lanza, y se trata como
  red, `:687-699`), `:612` (reenvía la misma foto) y `lib/pizarras.ts` (no limpia `\u0000`).
- **Arreglo:** limpiar `\u0000` al guardar (servidor) y al pegar (vendor); distinguir «error del
  servidor» de «sin red» (aviso de verdad, sin bloquear las demás páginas, y la foto NUEVA en el
  siguiente intento). **¿Elige?** No.

### AU-13 · Parte 1 · GRAVE · Una imagen pegada justo antes de cerrar o recargar se pierde para siempre
- **Medida:** pizarra de rutas: imagen de 300 × 200 puesta y recarga a los 200 ms. Tras recargar,
  la imagen SIGUE en el dibujo (el último envío al cerrar la guardó) pero su archivo NO está en el
  servidor (`GET …/imagenes/<id>` → 404) ni en el navegador: rota para siempre.
- **Causa:** la copia del navegador y el envío al cerrar llevan el dibujo pero no la imagen, que
  solo sube dentro del guardado normal (`guardado.ts:490-518`, `:622-631`).
- **Arreglo:** guardar las imágenes pendientes en el navegador (IndexedDB) con la copia, subirlas
  al volver, y avisar al cerrar mientras quede alguna. **¿Elige?** No.

### AU-14 · Parte 3 · GRAVE · Con «Cambiar forma» abierta, Ctrl+A y «Círculo» convierten TODO en óvalos
- **Medida:** rectángulo elegido → «Cambiar forma» abierta → Ctrl+A (4 cosas) → la ventanita
  sigue abierta → «Círculo»: el rectángulo, el TEXTO, la NOTA y la FLECHA pasan a `ellipse`.
- **Causa:** la ventanita solo se cierra si cambia la primera cosa elegida; `cambiarForma` no mira
  el tipo de lo que convierte (`BarraForma.tsx:488-505`, `pizarraSustituirForma`).
- **Arreglo:** cerrar la ventanita en cuanto cambia lo elegido; convertir solo formas.
  **¿Elige?** No.

### AU-15 · Parte 3 · GRAVE · «⋯ → Eliminar» mientras se escribe deja el texto vivo y huérfano
- **Medida:** escribiendo en un rectángulo «hola» → «⋯» → «Eliminar»: se borran los dos; al salir
  de escribir, el texto VUELVE vivo, con `containerId` apuntando al rectángulo borrado.
- **Causa:** el editor sigue abierto con la foto vieja del texto y la vuelve a meter
  (`BarraForma.tsx:1306-1332`, vendor `syncActionResult`).
- **Arreglo:** terminar de escribir antes de ejecutar una acción de la barra (o no ofrecer
  «Eliminar» escribiendo), y que Excalidraw suelte el texto si su elemento está borrado.
  **¿Elige?** No.

### AU-16 · Parte 6 · GRAVE · Las flechas del MCP se enganchan a la pieza equivocada
- **Medida:** `piezas_anadir` con A (rectángulo en y 0, alto 80), B (en y 104: el hueco de 24 que
  recomienda `guia.md`) y una flecha de A a B → `pizarra_leer`: la flecha sale `desde: B` y SIN
  `hasta`. La guía lleva a la IA justo a este caso.
- **Causa:** la flecha se engancha a lo que hay más arriba cerca de cada punta, no a la pieza
  pedida (`construir.ts:506` → vendor `pizarraFormas.ts:40-51`).
- **Arreglo:** enganchar a la pieza ya resuelta (sin buscar qué hay debajo del punto).
  **¿Elige?** No.

### AU-17 · Parte 6 · GRAVE · Mover un grupo con el MCP deja atrás lo de dentro (y deja de verse)
- **Medida:** grupo con un rectángulo; `piezas_cambiar` x +800 al grupo: el grupo va a 4776 y el
  rectángulo se queda en 4000, todavía «dentro» del grupo (el grupo lo recorta: no se ve).
- **Causa:** `ejecutar.ts:448-454` mueve solo el marco.
- **Arreglo:** mover con el grupo todo lo que tiene dentro (y sus textos). **¿Elige?** No.

### AU-18 · Parte 6 · Media · REGRESIÓN DE HOY: cambiar el texto de una flecha la corre de lado
- **Medida:** flecha vertical con texto «Sí» en x 4000; `piezas_cambiar` texto «Nooo» → x 3974
  (26 px), los puntos sin mover: deja de tocar lo que unía.
- **Causa:** el arreglo de hoy de «palabras sin partir» (`cajaSinPartir`) se aplica en
  `rehacerTextoDentro` también a las flechas, como si fueran una caja.
- **Arreglo:** en flechas, solo el texto (sin ensanchar). **¿Elige?** No.

### AU-19 · Parte 6 · Media · REGRESIÓN DE HOY: poner negrita con el MCP borra el tamaño por palabra
- **Medida:** texto «49 horas» con «49» al 1,833× → `piezas_cambiar negrita: true` → los trozos
  quedan `[{49, bold}, { horas, bold}]`: el «49» vuelve al tamaño normal.
- **Causa:** `textoRicoDe` (hoy) no copia `size`.
- **Arreglo:** poner la marca sobre el `richText` que ya tiene, sin pasar por `TextoRico`.
  **¿Elige?** No.

### AU-20 · Parte 6 · Media · Mover una forma de dibujo con el MCP la deja en otro sitio
- **Medida:** triángulo pedido en x 4100 → queda en 4030; hexágono pedido en 4500 → 4340.
- **Causa:** la `x` se mide desde el primer punto, no desde la esquina que da `pizarra_leer`
  (`ejecutar.ts:448-454`).
- **Arreglo:** mover por la esquina de su caja. **¿Elige?** No.

### AU-21 · Parte 6 · Media · Un Mermaid que no es de flujo (una tarta) se «dibuja» como una imagen rota
- **Medida:** `diagrama_mermaid` con `pie` → responde «1 pieza», sin avisos; es una imagen cuyo
  archivo no existe (404 en el servidor, no está en la pestaña).
- **Causa:** `ejecutar.ts:667-668` se queda con `elements` y tira los `files`.
- **Arreglo:** pasar los archivos, o rechazar esos tipos con un aviso. **¿Elige?** No.

### AU-22 · Parte 6 · Media · Una pieza «tabla» tumba la tanda entera del MCP con un mensaje técnico
- **Medida:** tanda con un rectángulo y una «tabla» → error «Datos que no valen: piezas.1.tipo:
  Invalid discriminator value…» y NO se pone nada; el amable «todavía no disponible» nunca llega.
  Y `guia.md` dice que tabla, gráfico e iconos no existen (existen desde el Plan 13).
- **Arreglo:** validar las piezas una a una (la mala, con su aviso; las demás, puestas).
  **¿Elige?** No.

### AU-23 · Parte 6 · Media · El MCP escribe en una pizarra buscada por un trozo de su nombre
- **Medida:** `piezas_anadir` con `pizarra: "rutas (borrar)"` escribió en «AUDITORÍA rutas
  (borrar)». Con un nombre parecido, la IA podría escribir en una pizarra de Alejandro.
- **Arreglo:** solo el id o el nombre EXACTO; si no, la lista de candidatas. **¿Elige?** No.

### AU-24 · Parte 3 · GRAVE · El menú ⋮⋮ de una columna sigue abierto tras Ctrl+Z y rompe la tabla
- **Medida:** tabla 3 × 3 → ⋮⋮ de la columna 3 → «Añadir columna a la derecha» (4 columnas, 480)
  → ⋮⋮ de la columna 4 abierto → Ctrl+Z (vuelve a 3 columnas, 360) → el menú SIGUE abierto →
  «Eliminar columna» → la tabla queda con `width: null` (NaN) y alto 137,6: rota.
- **Causa:** el menú guarda su número de columna al abrirse y no se cierra cuando la tabla cambia;
  `cambios.ts` no comprueba que la columna exista (`CapaTabla.tsx:155`, `cambios.ts:142-235`).
- **Arreglo:** cerrar el menú si cambian las filas o columnas, y que insertar y quitar no hagan
  nada con un número fuera de rango. **¿Elige?** No.

### AU-25 · Parte 3 · Media · «Insertar enlace» no enseña el enlace que ya hay, y «Poner» vacío lo borra
- **Medida:** texto «mi web» con «web» enlazada a miro.com → «Insertar enlace»: la casilla sale
  VACÍA; «Poner» → el texto queda sin ningún enlace (`richText: null`).
- **Arreglo:** la casilla con el enlace de ahora; vacío = no cambiar (quitar, solo con «Quitar»).
  **¿Elige?** No.

### AU-26 · Parte 3 · Media · Tras usar una barra de grosor, Escape y los atajos no llegan a la pizarra
- **Medida:** Dibujo → el foco en su barra de Grosor (como al arrastrarla) → Escape: el estuche
  SIGUE abierto y la herramienta sigue en Dibujo (debería volver a Selección, prueba E-7); las
  flechas del teclado mueven el grosor.
- **Causa:** la barra (`input type=range`) se queda el foco; no lo devuelve a la pizarra al soltar.
- **Arreglo:** devolver el foco a la pizarra al soltar la barra o confirmar la casilla (en las
  barras de grosor, opacidad y duración: `BarraForma`, estuche, láser). **¿Elige?** No.

### AU-27 · Parte 1 · GRAVE · Al volver con «Atrás», los Apuntes salen viejos y la primera tecla pisa los buenos
- **Medida:** pizarra de rutas abierta DESDE el panel (navegación interna); Apuntes = «uno (escrito
  en la auditoría)», guardado (comprobado en `wb_pizarras.notas`). «← Mis pizarras» → Atrás del
  navegador → los Apuntes enseñan el texto VIEJO («escrito desde otra web»). Una letra («x») →
  en la base de datos queda «escrito desde otra webx»: lo bueno, perdido.
- **Causa:** los Apuntes llegan con la página del servidor (`app/p/[id]/page.tsx:23-26`), que Next
  reutiliza al ir atrás; tras guardar no queda copia en el navegador; y el servidor no tiene
  versión (gana el último).
- **Arreglo:** pedir los Apuntes desde el navegador al abrir, sin caché; y guardarlos con versión
  (409 si otra pestaña guardó antes). **¿Elige?** No.

### AU-28 · Parte 1 · GRAVE · Los Apuntes vuelven al texto de al abrir tras pasar por tamaño móvil
- **Medida:** en un marco de 1400 px: Apuntes = «texto nuevo antes del móvil» (guardado) → el
  marco a 600 (la pizarra pasa a móvil) → otra vez a 1400 → los Apuntes enseñan el texto de
  cuando se abrió la pizarra («escrito desde otra webx»). La siguiente tecla pisaría lo bueno
  (como AU-27). Pasa al estrechar la ventana o abrir las DevTools abajo.
- **Causa:** en el móvil el editor se desmonta; al volver se crea con lo de al abrir
  (`Apuntes.tsx:59-65`, `inicial = partida.general`).
- **Arreglo:** crear el editor con lo último guardado (o dejarlo montado y escondido).
  Mismo arreglo de fondo que AU-27. **¿Elige?** No.

### AU-29 · Parte 1 · Media · Tras «En la papelera», restaurar la pizarra no hace que vuelva a guardar
- **Medida:** con la pizarra abierta, mandada a la papelera por fuera (como otra pestaña) →
  dibujar → «En la papelera». Restaurada → dibujar otro rectángulo → 12 s después sigue «En la
  papelera» y la versión en la base de datos no se mueve (24): lo dibujado no se guarda (ni se
  copia en el navegador). El aviso dice «Restáurala… para seguir».
- **Causa:** `guardado.ts:303`, `:491`, `:714`: el estado «papelera» es para siempre.
- **Arreglo:** mirar cada rato si ya la han restaurado y seguir; mientras, escribir la copia.
  **¿Elige?** No.

### AU-30 · Parte 3 · Media · Lo que se pone desde un panel encima de un grupo no entra en él
- **Medida:** grupo de 600 × 500 en el centro de la vista → panel Notas → una nota: sale en
  (755, 496), 200 × 200, entera DENTRO del marco (555-1155 × 346-846), pero con `frameId: null`:
  al mover el grupo se queda atrás, no cuenta y no se esconde al plegarlo. El código es el mismo
  para fichas, publicaciones, iconos, tablas y gráficos (`crearNota.ts`, `adjuntar/insertar.ts`,
  `publicaciones/insertar.ts`, `piezas/insertar.ts`); las formas SÍ entran (`HerramientaForma`).
- **Arreglo:** una función común «qué grupo contiene esta caja», usada al crear cada pieza.
  **¿Elige?** No.

### AU-31 · Parte 5 · GRAVE · Con algo elegido, la pizarra se congela segundos en una pizarra grande
- **Medida (versión de PRODUCCIÓN, `next start`, pizarra de pruebas con ~2.000 cosas: 600 cajas
  con texto, 300 óvalos, 200 flechas, 150 textos con formato, 60 notas, tablas y gráficos;
  el parón = el hueco más largo sin poder hacer nada):**

  | Qué | Peor parón |
  |---|---|
  | Mover una caja (nada elegido) | 177 ms |
  | Mover la vista (nada elegido) | 281 ms |
  | **Mover la vista con UNA forma elegida** | **4.478 ms** |
  | **Mover la forma elegida** | **1.533 ms** (y otro de 1.027) |

  En desarrollo, lo mismo: 2.970 ms. Medido con la pestaña oculta (sin pintar): a la vista es
  peor, porque además pinta.
- **Causa probable (a confirmar con el perfilador al arreglar):** con algo elegido se monta la
  barra de encima, y en cada cambio recorre TODA la pizarra: «Ya usados» (`coloresUsados`: cada
  texto, casilla y dato) y `leerInfo` (S-14, S-68).
- **Arreglo:** calcular «Ya usados» solo al abrir la ventanita de colores (y con caché por
  versión), y `leerInfo` sin recorrer lo que no está elegido. **¿Elige?** No.

### AU-32 · Parte 5 · Media · Una pizarra grande: 3,6 s por guardado y 1,2 MB escritos en cada cambio
- **Medida (producción, ~2.000 cosas):** cada `PUT` de la página, 1,15 MB y **3.587 ms**; en
  desarrollo, 3,0-5,0 s. Y la copia del navegador: **1,17 MB** escritos en `localStorage` en
  cada cambio (como mucho cada 300 ms), 3,4-4,3 ms solo el `setItem` (más serializar antes).
- **Causa:** el servidor hace ~7 viajes a Supabase uno detrás de otro y escribe la página 1 dos
  veces (el espejo); la copia serializa la página entera con sangría (S-15, S-66).
- **Arreglo:** guardar la página 1 una vez (espejo en la misma operación), menos viajes; la copia
  sin sangría y solo de lo que cambió (o IndexedDB). **¿Elige?** No.

### AU-33 · Parte 3 · Media · Volver al tema «Pizarra» no devuelve los colores, y funde colores distintos
- **Medida:** 4 notas (azul `#9fc9ff`, rosa `#ffc7e8`, verde `#b5e8a5`, turquesa `#a9ede3`) →
  «Océano» → «Pizarra»: azul → `#5b8def` (azul FUERTE), rosa → `#ffc6c6` (rojo claro), verde y
  turquesa → las DOS `#adf0c7` (fundidas). Ninguna vuelve a su color. Contradice TM-1 («los
  colores EXACTOS de antes»). Solo Ctrl+Z lo arregla (y solo en la página que se ve).
- **Causa:** los colores de notas, grupos, resaltados y gráficos solo saben ir de «Pizarra» a
  otro tema, no volver; y varios caen en el mismo «papel» (`temas/recolorear.ts:63-160`,
  `aplicar.ts:62-114`).
- **Arreglo:** guardar en cada cosa su color de origen y volver a él; repartir sin repetidos.
  **¿Elige?** No.

### AU-34 · Parte 3 · Media · El tema de colores cambia también una página BLOQUEADA
- **Medida:** página bloqueada (sin barra, `viewModeEnabled`) → ☰ → «Tema de colores» (sigue
  ahí) → «Océano»: la nota pasa de `#7fb3b8` a `#5bb3e8`. En una página bloqueada no hay Ctrl+Z:
  solo el aviso de 8 s lo quita.
- **Causa:** `usePaginas.ts:757-794` y `temas/aplicar.ts` no miran el bloqueo.
- **Arreglo:** saltarse las páginas bloqueadas (y decirlo en el aviso). **¿Elige?** No.

### AU-35 · Parte 8 · Media · En un portátil, los paneles de Formas, Dibujo e Iconos se cortan por abajo
- **Medida (1366 × 657):** el panel de Formas (con «Relleno» y «Borde» encendidos, como los
  tiene Alejandro) sale **288 px** fuera por abajo; Dibujo, 77; Iconos, 69: lo de abajo no se
  ve ni se alcanza. En su pantalla grande caben.
- **En los otros tamaños** (comprobador visual, cada uno en un `<iframe>`):

  | Tamaño | Formas | Dibujo | Iconos |
  |---|---|---|---|
  | 1366 × 657 | 288 | 77 | 69 |
  | 1280 × 609 | 336 | 125 | 69 |
  | 1024 × 700 | 245 | 34 | 69 |
  | 768 × 954 | cabe | cabe | 66 |

  (px que quedan fuera por abajo. En el móvil son hojas con barra de desplazar: caben.)
- **Causa:** en el ordenador los paneles no tienen alto máximo ni barra de desplazar
  (`panelesIzquierda.ts` solo la pone en el móvil) (S-26).
- **Arreglo:** alto máximo = lo que queda de pizarra, con su barra de desplazar dentro.
  **¿Elige?** No.

### AU-36 · Parte 7 · Media · Pegar un enlace de Vimeo (u otros) conecta con esa web SIN pulsar ▶
- **Medida:** Ctrl+V de `https://vimeo.com/76979871` sobre la pizarra → un `embeddable` de
  Excalidraw con un `<iframe src="https://player.vimeo.com/…">` cargado AL MOMENTO,
  `referrerpolicy="no-referrer-when-downgrade"` (manda la dirección de la pizarra, con su id).
  Rompe la regla de «0 peticiones fuera hasta pulsar ▶». Según el revisor de seguridad, los de X
  y Reddit se hacen con `srcdoc` + `allow-same-origin` + `allow-scripts` (el código de esa web
  corre como si fuera la Pizarra): sin probar, para no cargar esas webs.
- **Causa:** `Pizarra.tsx` no pasa `validateEmbeddable`; la captura de Ctrl+V solo mira las 4
  redes.
- **Arreglo:** `validateEmbeddable={() => false}` (o tratar esos enlaces como texto / ficha
  propia). **¿Elige?** Sí: ¿esos enlaces se pegan como texto o como una ficha con ▶?

### AU-37 · Parte 3 · Media · Pegar el estilo sobre una nota la deja transparente, con borde y en punta
- **Medida:** copiar el estilo de un rectángulo rojo de 4 → nota amarilla → Ctrl+Alt+V: la nota
  queda con fondo `transparent` (ya no se ve como nota), borde `#e03131` de 4 y sin esquinas
  redondeadas. (En el «⋯» de una nota no sale «Pegar estilo»: por el atajo y el clic derecho, sí.)
- **Causa:** vendor `actions/actionStyles.ts:90-106` pega todo, también en una nota.
- **Arreglo:** en una nota, pegar solo lo de su texto (ni borde, ni grosor, ni esquinas, ni un
  relleno que no sea de sus 12). **¿Elige?** No.

### AU-38 · Parte 3 · Media · Con varias cosas distintas, la barra enseña el valor de una (y «Auto» en textos)
- **Medida:** dos textos elegidos, uno Inter 20 y otro Excalifont 36: «Letra» dice «Excalifont»
  (debería «—») y «Tamaño» dice «Auto» (en los textos no hay «Auto»). Elegir el valor que enseña
  no cambia la otra (S-45).
- **Arreglo:** «—» cuando son distintos (como ya hace la mezcla), sin «Auto» fuera de notas y
  gráficos. **¿Elige?** No.

### AU-39 · Parte 3 · Leve · En una forma SIN texto, los botones de texto están activos y no hacen nada
- **Medida:** rectángulo vacío elegido: «Color del texto» activo (sin `aria-disabled`); según el
  revisor, lo mismo Formato, Alinear y enlace, y Letra/Tamaño solo cambian lo siguiente sin que el
  botón lo enseñe (S-44; el «no hace nada», por leer el código).
- **Arreglo:** apagarlos con su motivo («escribe algo dentro primero»). **¿Elige?** No.

### AU-40 · Parte 1 · Leve · Salir con «Atrás» deja lo último sin subir hasta que vuelves a abrir la pizarra
- **Medida:** dibujar y, 200 ms después, «Atrás» del navegador (navegación interna, sin recargar):
  el guardado estaba «pendiente» y la base de datos se quedó en la versión 36 SIN el rectángulo;
  la miniatura del panel, vieja. Al volver a abrir esa pizarra EN ESTE navegador, la copia lo
  rescató y subió (versión 37, 4 s después). En otro ordenador, o si la copia no llegó a
  escribirse (se escribe cada 300 ms), se pierde. Con «← Mis pizarras», sí se guarda (P-10).
- **Causa:** al desmontar, `guardado.cerrar()` cancela el temporizador sin mandar lo pendiente
  (`usePaginas.ts:365` → `guardado.ts:520-528`); solo «← Mis pizarras» llama a `salir()`.
- **Arreglo:** al desmontar con algo pendiente, mandar el último envío (`keepalive`, como al
  cerrar la pestaña). **¿Elige?** No.

### AU-41 · Parte 1 · Media · Tras «Cambiada en otra pestaña», recargar tira lo que hiciste en esa pestaña
- **Medida:** otra pestaña guarda la página (simulado subiendo su versión en la BD); en esta se
  dibuja un rectángulo → «Cambiada en otra pestaña» y la copia del navegador SÍ lo tenía. Se
  recarga (lo que pide el aviso) → el rectángulo no está, la copia se borró, y en la BD tampoco.
  Se pierde sin avisar ni dejar elegir.
- **Causa:** al abrir, una copia con versión más vieja que la del servidor se descarta
  (`guardado.ts:282-288`, `:306-309`).
- **Arreglo, a elegir:** A) guardar lo de esta pestaña como página «Recuperada» al final (como
  ya se hace con el código viejo, PG-8); B) al recargar, preguntar «¿Quedarte con lo de la otra
  pestaña o con lo tuyo?»; C) como hoy, pero que el aviso lo diga («si recargas, se pierde lo
  hecho aquí»). **¿Elige?** Sí (maqueta).

### AU-42 · Parte 3 · Media · Ctrl+K abre DOS cuadros de enlace, uno encima de la barra
- **Medida:** rectángulo sin texto elegido, Ctrl+K → a la vez la ventanita «Enlace» de nuestra
  barra (604, 514, 226 × 110) y el cuadro de Excalidraw «Escribe o pega aquí el enlace» (665, 471,
  380 × 43), que TAPA la barra (captura). `showHyperlinkPopup: "editor"`. Con texto dentro, el
  revisor dice que pasa lo mismo (S-43, misma causa).
- **Causa:** el atajo Ctrl+K lo atienden los dos: la barra (`BarraForma.tsx`) y la acción
  `hyperlink` de Excalidraw, que no se ha quitado.
- **Además:** el cuadro de Excalidraw se QUEDA abierto (`showHyperlinkPopup` sigue en «editor») y
  salta a lo siguiente que se elige: elegida una tabla después, el cuadro vacío salió encima de
  ella (captura).
- **Arreglo:** que Ctrl+K solo abra la nuestra (parar el atajo de Excalidraw cuando sale nuestra
  barra, como ya se hizo con su panel). **¿Elige?** No.

### AU-43 · Parte 3 · Media · Con una tabla elegida, un clic en la nota que tiene ENCIMA elige una casilla
- **Medida:** nota amarilla puesta encima de una tabla (la nota, por delante). Tabla elegida →
  clic en el centro de la nota → sigue elegida la TABLA y sale una casilla marcada
  (`pizarra-capa-tabla__elegida`); la nota no se elige. Hay que soltar la tabla antes.
- **Causa:** `CapaTabla.tsx` coge el clic por la caja de la tabla sin mirar qué hay encima (lo
  mismo que se arregló en el Plan 15 para el doble clic, con `fichaEnPunto`).
- **Arreglo:** mirar qué hay encima (`fichaEnPunto` o el `getElementAtPosition` de Excalidraw)
  antes de elegir casillas. **¿Elige?** No.

### AU-44 · Parte 2 · Media · Soltar una imagen no tiene su paso de deshacer: Ctrl+Z borra lo de ANTES
- **Medida:** rectángulo puesto, luego una imagen PNG soltada en la pizarra. Ctrl+Z → se va el
  RECTÁNGULO y la imagen se queda; otro Ctrl+Z → la imagen sigue. (Pestaña oculta; el revisor lo
  vio en el código: la imagen se mete sin apuntar su paso, S-81. Pegar con Ctrl+V va por el mismo
  camino.)
- **Causa:** la imagen soltada entra sin `captureUpdate` y su paso queda «pendiente»
  (vendor `App.tsx`, `insertImages` / `initializeImage`).
- **Arreglo:** apuntar la imagen como su propio paso al meterla (y el tamaño real, dentro de ese
  mismo paso: S-80). **¿Elige?** No.

### AU-45 · Parte 6 · Media · Si la pestaña se recarga justo al contestar, el MCP dice «Repítelo» aunque YA lo hizo
- **Medida:** orden «añadir» (un rectángulo «AU-recarga»); la pestaña lo pone, lo GUARDA (BD:
  versión 43, 20:16:15) y se recarga antes de contestar. El servidor responde 502
  `pestana-cerrada` a los 2,9 s y el MCP le dice a la IA «La pestaña se cerró a mitad.
  Repítelo.» → si lo repite, sale DOS veces. Igual con el 504 de tiempo agotado (S-71, leído).
- **Causa:** la orden no lleva un id que la pestaña recuerde; el relevo da la orden por perdida
  sin saber si se hizo (`lib/mcp/relevo.ts`, `mcp/cliente.mjs:86-89`).
- **Arreglo:** cada tanda con su id guardado en las piezas (o en la página); al repetir, la
  pestaña ve que ya está y contesta lo de la primera vez. Y el mensaje: «puede que se hiciera:
  mira con `pizarra_leer` antes de repetir». **¿Elige?** No.

### AU-46 · Parte 1 · Media · Otro aviso de la franja borra el de «Recuperarla» y ya no hay forma de salvar la página
- **Medida:** página 2 borrada en «otra pestaña» (SQL), en esta se dibuja → «Esta página se borró
  en otra pestaña · Recuperarla · Dejarla borrada» (bien). Se aplica un tema → el aviso pasa a
  «Tema «Bosque» aplicado · Deshacer»; a los 8 s se va y NO vuelve el de antes: 0 botones
  «Recuperarla», el punto dice «Página borrada» y no hace nada al pulsarlo. Lo dibujado en esa
  página se pierde al salir. Lo mismo con «Página eliminada · Deshacer» (S-10, leído).
- **Causa:** la franja tiene UN solo aviso y el nuevo pisa al anterior (`FranjaPaginas.tsx`).
- **Arreglo:** que un aviso que pide decidir no lo pise otro (cola, o el de decidir fijo encima),
  y que el punto «Página borrada» vuelva a abrirlo. **¿Elige?** No.

### AU-47 · Parte 8 · Media · En 800 × 560 (una tablet tumbada, un portátil muy bajo), «Apuntes» y «Minimapa» no hacen nada
- **Medida:** en un `<iframe>` de 800 × 560 la pizarra se pone en modo MÓVIL (barra abajo,
  576 × 48) pero la franja de las páginas en modo ORDENADOR (110 de alto, dos filas, con
  «Apuntes», «Minimapa» y «Grupos»). Pulsar «Apuntes» → el botón queda marcado
  (`aria-pressed=true`) y NO sale el panel; «Minimapa» → guarda «sí» y no sale el mapa.
- **Causa:** la franja decide por el ancho con su propio CSS (≤ 720 px) y la pizarra por la
  clase `excalidraw--mobile` (que Excalidraw pone también en pantallas bajas); los paneles
  miran lo segundo (S-27).
- **Arreglo:** que la franja mire lo mismo que la pizarra (la clase `excalidraw--mobile`), como
  ya hace la barra. **¿Elige?** No.

### AU-48 · Parte 8 · Media · Móvil tumbado o pequeño: la hoja queda debajo de «Biblioteca» y el menú de mantener pulsado se sale
- **Medida:** 844 × 390: la hoja de Formas (8, 76, 828 × 195) queda DEBAJO de los botones
  «Biblioteca» (804, 81) y la mano, que la tapan por la derecha (captura; lo mismo en los 9
  paneles). El menú de clic derecho / mantener pulsado se sale 375 px por abajo; en 375 × 667,
  98 px (en 375 × 812 cabe).
- **Causa:** la hoja se pone desde arriba sin dejar el hueco de esos dos botones
  (`panelesIzquierda.ts`, `limiteArriba`); el menú de Excalidraw no se recoloca ni se desplaza
  en pantallas bajas.
- **Arreglo:** que la hoja empiece debajo de esos botones (o por encima de ellos, con z-index), y
  que el menú se pueda desplazar dentro (alto máximo = la pantalla). **¿Elige?** No.

### AU-49 · Parte 2 · Media · Tras «Deshacer» en el aviso del tema, Ctrl+Z vuelve a poner el tema
- **Medida:** nota `#a893bf` → tema «Océano» → `#8a93e6` → «Deshacer» del aviso → `#a893bf`
  (bien) → Ctrl+Z → `#8a93e6` otra vez: el tema vuelve, y solo en la página que se ve.
- **Causa:** el «Deshacer» del aviso se apunta como un cambio NUEVO en el historial de la página
  (`usePaginas.deshacerTodas`), en vez de quitar el paso del tema (S-85).
- **Arreglo:** que el «Deshacer» del aviso quite también su paso del historial (o que no apunte
  paso en la página que se ve, donde basta con el Ctrl+Z). **¿Elige?** No.

### AU-50 · Parte 6 · Leve · El MCP no avisa si una pieza nueva pisa algo que YA estaba en la página
- **Medida:** «añadir» un rectángulo encima de la tabla que ya había (20100, 20150 sobre la tabla
  de 20075, 20136, 360 × 120) → 200 y `avisos: []`. Entre piezas nuevas de la misma tanda sí
  avisa. (Lo de la forma ensanchada sin aviso ya está bien: «el texto no cabía y la forma creció
  a 198 × 60»; y la movió de x 22000 a 21941 sin decirlo.)
- **Causa:** la comprobación de pisadas solo mira la tanda (`components/mcp/ejecutar.ts`) (S-77).
- **Arreglo:** mirar también lo que ya hay en la página (ignorando lo que está dentro de un
  grupo o una forma a propósito), y decir cuánto se movió. **¿Elige?** No.

### AU-51 · Parte 3 · Media · Con algo bloqueado y algo libre elegidos, la barra cambia también lo bloqueado
- **Medida:** un rectángulo BLOQUEADO y otro libre elegidos a la vez (con Mayúsculas + clic se
  llega, porque un clic en lo bloqueado lo elige): sale la barra ENTERA (Cambiar forma, Relleno,
  Borde, Letra…, 12 botones) y «Relleno → Rojo claro» pinta los DOS (`#f2cfc6` en el bloqueado).
  Con solo lo bloqueado, sale solo el candado (CA-1), como debe.
- **Causa:** `leerInfo` (`BarraForma.tsx`) solo pone «solo candado» si TODO lo elegido está
  bloqueado; las acciones se aplican a todo lo elegido (S-39).
- **Arreglo:** que las acciones de la barra se salten lo bloqueado (y el botón lo diga: «2
  elegidas, 1 bloqueada»), o que con una mezcla salga solo el candado. **¿Elige?** No (la
  primera: lo libre se cambia, lo bloqueado no).

### AU-52 · Parte 6 · Media · El MCP BORRA lo bloqueado (cambiarlo no le deja)
- **Medida:** rectángulo bloqueado. `piezas_cambiar` → `cambiadas: 0` y el aviso «está bloqueada:
  no se cambia» (bien). `piezas_borrar` del mismo → `borradas: 1`, sin aviso, y desaparece.
- **Causa:** `borrar` no mira `locked` (`components/mcp/ejecutar.ts`) (S-19).
- **Arreglo:** que `borrar` se salte lo bloqueado con el mismo aviso que `cambiar`.
  **¿Elige?** No.

### AU-53 · Parte 6 · Media · Cuando el MCP LEE otra página, te cambia a ella
- **Medida:** Alejandro en la página 1; el MCP hace `pizarra_leer` de la página 2 → la pestaña
  pasa a la página 2 (`?pagina=9586…`). Lo mismo con `ver` y `encajar` de otra página, y cada
  escritura en otra página (S-18, S-79).
- **Causa:** para leer una página, la pestaña va a ella con `irA` (`ejecutar.ts`).
- **Arreglo:** leer, ver y escribir en otra página sin moverle la vista (desde su dibujo guardado
  y su foto, como ya hace el tema con las demás páginas), y solo cambiar si el MCP lo pide
  (`pizarra_abrir`/`pagina_crear`). **¿Elige?** No.

### AU-54 · Parte 2 · Media · «Otro color…»: cada movimiento del selector es un paso de deshacer
- **Medida:** «Relleno → Otro color…», 5 movimientos del selector (`input`) y soltar
  (`change`): hacen falta 5 Ctrl+Z para volver (`#bb4444` → `#cc3333` → `#dd2222` → `#ee1111` →
  `#ff0000` → sin relleno). Arrastrando por el selector de verdad salen docenas. Lo mismo en
  Borde, Color del texto y el estuche (misma pieza, `Colores.tsx`) (S-46, S-82).
- **Causa:** cada `input` del selector llama a la acción con su paso; no se usa `provisional`
  (el de las barras de grosor y opacidad, BF-11).
- **Arreglo:** mientras se mueve, en directo sin paso (`provisional`); al soltar (`change`), UN
  paso. **¿Elige?** No.

### AU-55 · Parte 3 · Media · Una tabla que crece dentro de un grupo queda CORTADA
- **Medida:** tabla 3 × 3 (360 × 120) agrupada (grupo 408 × 168) → 3 clics en el «+» de abajo →
  6 filas, 240 de alto; el grupo sigue en 168 y la tabla sobresale 96 px: las 3 filas nuevas no
  se ven (el grupo recorta lo de dentro; captura). Según el revisor, igual un gráfico «Progreso»
  que crece y el editor de la tabla al cerrar (S-55).
- **Causa:** los cambios de las piezas (`piezas/insertar.ts` `cambiarPiezas`, `tabla/cambios.ts`)
  no llaman a `pizarraCrecerGrupos`, que sí usan mover y soltar.
- **Arreglo:** llamar a `pizarraCrecerGrupos` en el mismo paso de deshacer cada vez que una pieza
  cambia de tamaño. **¿Elige?** No.

### AU-56 · Parte 1 · GRAVE · Con 6 pestañas de la Pizarra abiertas, deja de guardar sin avisar
- **Medida:** 6 pizarras abiertas a la vez (6 marcos en `auditoria.localhost`, su propio sitio).
  En la 1.ª se dibuja → «Guardando…» a los 60 s y 0 envíos terminados; la 6.ª, igual desde que
  abrió. NUNCA pasa a «Sin conexión». Se cierran dos → la 1.ª guarda en 3 s.
- **Causa:** cada pestaña deja abierta una conexión fija con el servidor para el MCP (el canal,
  `CanalMcp.tsx:35`, SSE) y el navegador solo abre 6 por servidor (HTTP/1.1): con 6 pestañas no
  queda ninguna para guardar. Y los envíos del guardado no tienen tiempo máximo (S-2).
- **Arreglo:** que el canal del MCP se abra solo en UNA pestaña (la última a la vista, avisándose
  entre ellas con `BroadcastChannel`) o solo cuando el MCP la pide; y un tiempo máximo (p. ej.
  20 s) en cada envío del guardado, que pase a «Sin conexión» y reintente. **¿Elige?** No.

### AU-57 · Parte 1 · Media · Sin conexión y con el almacén del navegador lleno, el aviso dice «a salvo» y no lo está
- **Medida:** almacén del navegador lleno (en `auditoria.localhost`, no en el de Alejandro) y el
  guardado sin red → el punto dice «Sin conexión» y, al pasar el ratón, «Tus cambios están a
  salvo en este navegador y se reintenta solo». La copia NO existe (0 claves
  `pizarra:copia:…`): si se cierra o se recarga antes de volver la red, se pierde. Además, las
  copias de pizarras borradas para siempre no se limpian nunca (en el navegador de Alejandro
  queda `pizarra:copia:3ad89fce…`) (S-8).
- **Causa:** `guardado.ts:112-118` se traga el error de `localStorage.setItem`;
  `IndicadorGuardado.tsx:16-19` da por hecho que la copia está.
- **Arreglo:** si la copia falla, decirlo («No se pudo guardar ni aquí: no cierres la pestaña») y
  limpiar las copias viejas (de pizarras que ya no existen o de hace más de X días) antes de
  rendirse. **¿Elige?** No.

### AU-58 · Parte 1 · Media · Lo escrito en la tabla con el editor abierto se pierde al recargar o cerrar
- **Medida:** Enter en una tabla → editor abierto; se escribe en 3 casillas («AU-casilla-uno,
  dos, tres»). Mientras, el punto dice «Guardado» y en el dibujo NO está. Se recarga → las 3
  casillas vacías. Pierde TODO lo escrito desde que se abrió el editor, no solo la última
  casilla. Según el revisor, los datos del gráfico igual hasta salir de cada casilla (S-4).
- **Causa:** el editor solo pasa lo escrito al dibujo al cerrarse (`EditorTabla.tsx:127-179`);
  el guardado no sabe que hay algo pendiente.
- **Arreglo:** pasar cada casilla al dibujo al salir de ella (Tab, Enter, flechas, clic), sin paso
  de deshacer propio, y el cierre con UN paso como hoy; al cerrar la pestaña con el editor
  abierto, cerrarlo antes del último envío. **¿Elige?** No.

### AU-59 · Parte 3 · Leve · «Una foto» con dos formas elegidas borra la foto que ya tenía una
- **Medida:** forma A con foto (`fileId` puesto) y forma B sin nada; las dos elegidas →
  «Relleno → Una foto» → A queda `{hueco: true}` SIN su `fileId` (la foto se va) y B, hueco. Se
  recupera con Ctrl+Z (S-49).
- **Causa:** `FilasFoto.tsx` pone `{hueco: true}` a todas, sin mirar si ya tenían foto.
- **Arreglo:** a las que ya tienen foto, dejarla. **¿Elige?** No.

### AU-60 · Parte 1 · Media · Una ficha (vídeo, audio, PDF) copiada a otra pizarra se rompe al borrar la original
- **Medida:** ficha «au-ficha.txt» subida a la pizarra A (su archivo: 200, 64 bytes); copiada a la
  pizarra B como hace Ctrl+C / Ctrl+V (la copia guarda `pizarra: A`); A eliminada para siempre
  desde la Papelera → el archivo de la copia en B da **404**: la ficha se sigue viendo pero no se
  abre ni se reproduce. (Copiar la PÁGINA entera a otra pizarra sí copia el archivo, PG-10.)
- **Causa:** pegar una ficha no copia su archivo: la copia apunta al de la original
  (`lib/adjuntos.ts:176`, `direccionAdjunto`), y borrar para siempre borra la carpeta de A
  (`lib/pizarras.ts`) (S-30).
- **Arreglo, a elegir:** A) al pegar en OTRA pizarra, copiar el archivo a la suya (como ya hace
  «copiar página»); B) al borrar para siempre, no borrar los archivos que usa otra pizarra.
  La A es la de raíz. **¿Elige?** No (la A).

### No son fallos (medidos y descartados)
- S-12 (el MCP con flechas en codo, varios pasos de deshacer): UN Ctrl+Z quitó la tanda entera
  (3 formas y 2 flechas en codo).
- S-59 (Escape en Redes cierra el panel con texto): el primer Escape borra lo escrito y el panel
  SIGUE abierto, como debe.
- Los 8 paneles de la barra de herramientas (Dibujo, Formas, Flecha, Notas, Adjuntar, Redes,
  Láser, Más) y el de Iconos: 226 de ancho (Iconos, 300), dentro de la pizarra, sin tapar ni
  mover nada. El ☰ y «Tema de colores», el clic derecho en 4 sitios y la lista de grupos: bien.
- El menú «⋯» de la página «6 px por abajo»: el comprobador lo medía contra la pizarra y vive en
  la franja (fuera de ella). Corregido en el comprobador.
- Un «Tamaño» que no se abrió en 3 s (tabla, a la derecha): repetido, se abre. Era la pestaña
  oculta (el reloj de 220 ms va a saltos).
- Un trazo fabricado con `convertToExcalidrawElements` (sin id ni medidas) dejó el zoom en «NaN»
  y tumbó la página: es la prueba, no la Pizarra (esa función no hace trazos). Al recargar, la
  pizarra se abre bien y se arregla sola. El comprobador ya lo fabrica bien.
- S-84 (cambiar el relleno mientras se escribe parte el deshacer): «hola» + Relleno amarillo +
  « mundo» → Ctrl+Z quita « mundo», otro quita «hola» y el color juntos, otro la forma. Dos pasos
  al cortar la escritura con un botón es razonable (Miro hace lo mismo); no resucita nada.
- Dos cuelgues de MI pestaña de medir (100 % de CPU, 2,7-4 GB) tras 3-4 cargas seguidas de la
  pizarra en `<iframe>` dentro de la misma página: con cada tamaño en una página limpia, los 8
  tamaños cargan en 1,3 s y se miden sin colgarse. Es el comprobador (acumula memoria), no la
  Pizarra. El primero arrastró las 5 pestañas de ejemplo de Miro (3400), que compartían proceso:
  se cerró ese proceso. Desde entonces, las pruebas de tamaños van en `auditoria.localhost`
  (otro sitio → su propio proceso, y sin tocar el `localStorage` de Alejandro).
- En 375 × 812 y 375 × 667 las hojas miden 359 (no 226) y en el móvil no salen «Grupos» ni
  «Apuntes»: es lo pedido (BH-8, AP-8).
- S-57 (barras horizontales con 3 series que desaparecen): a 240 × 110 y a 150 × 60, con nombres
  largos, se dibujan (diminutas pero enteras) y 0 errores en la consola.
- S-76 (pegar un enlace de YouTube en una casilla de la tabla crea una ficha): con el foco en una
  casilla (`plaintext-only`), 0 fichas y el pegado sigue en la casilla.
- S-3 tal como estaba escrita («Atrás» PIERDE lo último): no se pierde si se vuelve a abrir en el
  mismo navegador (la copia lo sube). Queda lo que sí pasa, en AU-40.

## Sospechas (sin confirmar)

De la lectura de la planificación (un ayudante, solo leyendo). Cada una se confirma o se
descarta con una prueba de verdad:

- S-1 (parte 1) · Un error del servidor que no es de red (400, 403, 413, 415, 500) deja el
  guardado en «Sin conexión» para siempre y bloquea TODAS las páginas: `guardado.ts:725`,
  `:595`, `:601`, `:612`. Posible disparador: un texto con el carácter `\u0000` (Postgres lo
  rechaza en JSON).
- S-2 (parte 1) · Con 6 o más pestañas de la Pizarra abiertas, el guardado se cuelga en todas:
  cada pestaña tiene una conexión abierta del MCP (`CanalMcp.tsx:35`) y Chrome deja 6 por
  servidor en HTTP/1.1; los `fetch` del guardado no tienen tiempo máximo.
- S-3 (parte 1) · Salir con el botón «Atrás» del navegador no guarda el último segundo: solo
  «← Mis pizarras» llama a `salir()`; al desmontar, `guardado.cerrar()` cancela el temporizador
  sin guardar (`usePaginas.ts:365` → `guardado.ts:520-528`).
- S-4 (parte 1) · Lo que se está escribiendo en una casilla de la tabla se pierde al recargar o
  cerrar: solo llega al dibujo al cerrar el editor (`EditorTabla.tsx:127-179`). Igual los datos
  del gráfico (al salir de cada casilla).
- S-5 (parte 1) · Tras un «Cambiada en otra pestaña» (409), lo hecho en esa pestaña se tira al
  recargar, que es justo lo que el aviso manda hacer (`guardado.ts:306-309`, `:282-288`).
- S-6 (parte 1) · Apuntes: dos pestañas se pisan (gana la última); la copia del navegador solo
  se escribe al cerrar; caduca a los 5 min; cualquier error que no sea 404 se reintenta cada 5 s
  para siempre (`guardarApuntes.ts`).
- S-7 (parte 1) · Una imagen metida sin conexión (o justo antes de cerrar) vuelve rota: la copia
  del navegador no guarda imágenes.
- S-8 (parte 1) · Con el almacén del navegador lleno, la copia falla en silencio y el aviso sigue
  diciendo «a salvo en este navegador» (`guardado.ts:112-118`, `IndicadorGuardado.tsx:16-19`).
  Las copias de pizarras borradas para siempre no se limpian nunca (visto: queda
  `pizarra:copia:3ad89fce…` en el navegador de Alejandro).
- S-9 (parte 1) · Tema en todas las páginas: una página que no se pudo pedir se salta en
  silencio, y el aviso dice «aplicado»; recolorea páginas y cosas BLOQUEADAS.
- S-10 (parte 1) · Un segundo aviso de la franja («Página eliminada», «Tema aplicado») tapa el de
  «Página borrada · Recuperarla» y ese se pierde sin botón.
- S-11 (parte 1) · El último envío al cerrar cuenta 60 KB en CARACTERES, no en bytes: con tildes
  o emojis se pasa del límite del navegador (64 KB) y no sale.
- S-12 (parte 2) · El MCP con flechas en codo NO es un solo paso de deshacer (1 + N pasos); un
  Ctrl+Z a medias deja flechas sin poner (`ejecutar.ts:385-405`, `:557-571`), y la herramienta
  promete «un solo paso».
- S-13 (parte 2) · Aplicar un tema tira el deshacer guardado de las OTRAS páginas.
- S-14 (parte 5) · «Ya usados» recorre todo (cada texto, casilla y dato) en CADA cambio con una
  forma elegida: al escribir dentro de una forma, una vuelta entera por tecla
  (`Colores.tsx:67-104`). Y `leerInfo` con todo elegido es n² por cambio.
- S-15 (parte 5) · Cada guardado de la página 1 son ~7 viajes a Supabase uno detrás de otro, y
  la página 1 se escribe dos veces.
- S-16 (parte 6) · Una pieza «icono/gráfico/tabla/foto» en una tanda del MCP tumba la tanda
  ENTERA como «Datos que no valen» (el programa MCP valida antes con la lista estricta); el
  mensaje amable solo sale llamando a `/orden` directamente. Y `guia.md` dice que no existen.
- S-17 (parte 6) · Si Alejandro cambia de página mientras el MCP espera, las piezas caen en la
  página nueva (`ejecutar.ts:775-778`).
- S-18 (parte 6) · El MCP mueve la vista de Alejandro (`leer`, `ver` y cada escritura cambian la
  página que se ve).
- S-19 (parte 6) · `piezas_borrar` borra lo BLOQUEADO (`cambiar` no lo toca).
- S-20 (parte 6) · El nombre de una pizarra se busca «a medias»: con una sola coincidencia
  parcial, el MCP escribe en esa (`herramientas.mjs:17`).
- S-21 (parte 7) · Rutas sin mirar el origen: el guardado viejo (`PUT /api/pizarras/[id]`), subir
  imagen, miniatura (POST y DELETE). Rutas sin tope de tamaño: guardar página, crear página, el
  guardado viejo, `mcp/orden`. Otras leen el cuerpo entero ANTES de mirar el tamaño.
- S-22 (parte 7) · El servidor escucha en TODAS las redes (`next dev` sin `-H`): cualquiera de la
  misma wifi puede usar la Pizarra (sin login) y ver la lista de pizarras.
- S-23 (parte 7) · El canal del MCP no pide la llave: un programa que finja ser una pestaña
  (Origin falso) recibe las órdenes del MCP y contesta lo que quiera.
- S-24 (parte 7) · Subir imagen acepta SVG y se sirve tal cual (posible código dentro); sin
  cabeceras de seguridad (ninguna CSP, cualquier web puede enmarcar la Pizarra).
- S-25 (parte 7) · Los límites por minuto se saltan con ids inventados (Pasar a texto no mira si
  la pizarra existe); sus listas en memoria no olvidan nunca.
- S-26 (parte 4) · De la lista de lo que se abre: las ventanitas nunca se dan la vuelta ni se
  recolocan; la barra de debajo sin tope abajo; listas siempre hacia abajo; letreros sin
  recolocar; menús de la tabla sin recolocar y por debajo de otras cosas; listas de los Apuntes
  recortadas y sin cerrar con Escape ni clic fuera; mandos del reproductor arriba sin tope;
  paneles más altos que la pizarra; menú de página con el móvil en horizontal; aviso de la franja
  más ancho que el móvil (y FUERA de `.excalidraw`: puede ensanchar la página); tres `focus()`
  sin `preventScroll` (enlace `BarraForma.tsx:2016/2025`, paleta `PaletasGrafico.tsx:81`,
  Apuntes).
- S-27 (parte 8) · Zona rara (730-999 de ancho y 500-610 de alto): la pizarra en modo móvil y la
  franja en modo ordenador; Apuntes y minimapa no hacen nada. En el móvil, doble toque en un
  gráfico guarda «abrir Datos», que se abre luego en el ordenador (`CapaPiezas`, `EditorTabla`
  sin mirar si es móvil).
- S-28 (parte 6) · Excalidraw hace «embed» al pegar un enlace de su lista (no está puesto
  `validateEmbeddable`): la web de fuera se carga en cuanto se ve, sin ▶ (privacidad).

Del revisor de la parte 1 (añadidas; las que repiten S-1…S-11 no se copian otra vez):

- S-29 · Una imagen recién pegada (o pegada sin conexión) se pierde al cerrar o recargar antes de
  subirla, y el último envío al cerrar guarda un dibujo que apunta a una imagen que no existe
  (`guardado.ts:490-518`, `:571-579`, `:622-631`).
- S-30 · Una ficha (vídeo, audio, PDF) copiada con Ctrl+C / Ctrl+V a otra pizarra sigue apuntando
  al archivo de la original: al borrar la original para siempre, se rompe (`lib/adjuntos.ts:176`,
  `lib/pizarras.ts:364-387`).
- S-31 · Los Apuntes salen VIEJOS al volver con «Atrás» (Next reutiliza la página) y escribir
  pisa los nuevos (`app/p/[id]/page.tsx:23-26`, `Apuntes.tsx:59-61`).
- S-32 · Apuntes escritos sin conexión se pierden si se reabre más de 5 min después (la copia
  caduca aunque nunca llegara al servidor, `guardarApuntes.ts:26`).
- S-33 · Tras «En la papelera», la pestaña ya no guarda aunque se restaure la pizarra
  (`guardado.ts:303`, `:491`, `:714`).
- S-34 · Un adjunto cuya subida falla y se cierra la pestaña: la ficha queda guardada apuntando a
  nada, sin aviso al cerrar en «error» (`subidas.ts:34-40`).
- S-35 · La comprobación «copia al día» del MCP compara con la versión de la LISTA, no con la del
  guardado (`usePaginas.ts:219-222`, `ejecutar.ts:142-146`).

Del revisor de la barra de encima (parte 3A; `BarraForma.tsx` salvo que se diga):
- S-36 · (Grave) «⋯ → Eliminar» mientras se escribe deja el texto vivo y huérfano (`containerId`
  a un rectángulo borrado) y así se guarda.
- S-37 · (Grave) Una ventanita abierta sigue abierta tras Ctrl+A si la primera cosa elegida es la
  misma: «Cambiar forma → Círculo» convierte textos, notas y flechas en elipses.
- S-38 · Bloquear un grupo con algo bloqueado dentro lo desbloquea todo (`includeElementsInFrames`).
- S-39 · Selección con algo bloqueado + algo libre: sale la barra entera y cambia lo bloqueado.
- S-40 · «Insertar enlace» no enseña el enlace que ya hay, y «Poner» vacío lo BORRA.
- S-41 · Escape en la casilla del enlace escribiendo rompe la edición (falta `stopPropagation`).
- S-42 · Ctrl+K en una forma sin texto abre DOS cuadros (el de la barra no hace nada).
- S-43 · Ctrl+K con texto abre además «Dirección del enlace» del panel escondido de Excalidraw.
- S-44 · En una forma SIN texto, Color del texto, Formato, Alinear y enlace no hacen nada (sin
  motivo), y Letra/Tamaño cambian lo siguiente sin que el botón lo enseñe.
- S-45 · Con varias cosas de valores distintos, la barra enseña el de la primera y elegir ese
  valor no cambia las demás (Letra, Tamaño, grosor, tope de las notas).
- S-46 · «Otro color…» mete un paso de deshacer por cada movimiento del selector.
- S-47 · «Pegar estilo» sobre una nota le pone borde y le quita las esquinas.
- S-48 · «La misma forma» del menú de unir, desde una nota, no crea una nota.
- S-49 · «Una foto» con dos formas elegidas borra la foto que ya tenía una.
- S-50 · (Leves) puntas mezcladas marcan «Sin punta»; «⋯ → Duplicar» deja elegida la original;
  «Tamaño» en «—» para siempre con notas en la mezcla; «Sin borde/Sin relleno» sin efecto sin
  motivo; «Agrupar» dentro de un grupo saca las cosas; bolígrafo + subrayador usan la paleta del
  bolígrafo; «Pegar estilo» sin nada copiado y en un texto pone la letra de fábrica; «Color del
  texto» con palabras elegidas enseña el de todo; Tab en una nota de un grupo la deja fuera.

Del revisor de piezas, paneles, páginas y panel (parte 3B):
- S-51 · (Grave) Los Apuntes vuelven al texto de al abrir tras pasar por la vista de móvil
  (ventana estrecha o DevTools) y la siguiente tecla pisa lo nuevo (`Apuntes.tsx:59-65`).
- S-52 · (Grave) El menú ⋮⋮ de fila/columna sigue abierto tras Ctrl+Z y actúa sobre una
  fila/columna que ya no existe: la tabla queda con ancho o alto NaN y desaparece.
- S-53 · Pasar a otro tema y volver a «Pizarra» NO devuelve los colores de notas, grupos,
  resaltados y gráficos, y funde colores distintos (contradice TM-1).
- S-54 · El tema cambia también las páginas BLOQUEADAS (y ahí no se puede deshacer).
- S-55 · Una tabla o un progreso que crece dentro de un Grupo queda cortado (no llama a
  `pizarraCrecerGrupos`).
- S-56 · Lo que se pone desde un panel encima de un Grupo (nota, ficha, publicación, icono, tabla,
  gráfico) NO entra en él.
- S-57 · «Barras horizontales» con 2+ series desaparece si la leyenda no cabe (error al pintar en
  cada fotograma).
- S-58 · Con una tabla elegida, un clic en algo que está ENCIMA de ella elige una casilla.
- S-59 · En Redes y en Iconos, Escape en la casilla con texto cierra el panel entero.
- S-60 · Un toque de L con el foco fuera de la pizarra deja puesto el láser con su panel.
- S-61 · Tras arrastrar una barra de Grosor/Opacidad/Duración, el teclado se queda en ella
  (Escape, R y Ctrl+Z no llegan; contradice E-7).
- S-62 · Un audio sigue sonando al plegar su Grupo, sin botón para pararlo.
- S-63 · Redes cierra el panel que se haya abierto mientras buscaba.
- S-64 · El buscador del panel «Mis pizarras» enseña un texto que ya no filtra; volver con Atrás
  enseña la lista vieja.
- S-65 · (Leves) Ctrl+K en cualquier casilla abre el enlace de la forma elegida; tabla: la barra no
  enseña el color de texto puesto; los avisos de 8 s no se van si se sigue dibujando; iconos con
  el dibujo del grosor anterior; pegar una columna de una hoja mete todo en una casilla; progreso
  con 150/100 dice «100 %» y las barras horizontales no dibujan negativos; tabla a zoom < 1,6 %
  con letra 16 en una caja enorme; la lista de grupos se come un Escape; Escape doble en el panel
  del móvil; «Clase 10» entre «Clase 1» y «Clase 2»; errores del panel en inglés («Failed to
  fetch»); el minimapa dibuja desplazados trazos y líneas giradas; dos clics rápidos en la
  estrella no la quitan; Enter en un botón reproduce la ficha elegida; escuchadores del audio
  anterior sin quitar; en modo zen se pierde el lápiz del estuche; «Esta carpeta no está» un
  momento al borrar la carpeta abierta.

Del revisor de velocidad (parte 5):
- S-66 · (Grave) La copia del navegador serializa y escribe la página ENTERA cada 300 ms mientras
  se edita (con sangría y stringify → parse → stringify): con 2.000 cosas, tirones al arrastrar.
- S-67 · (Grave) Al llegar una letra, se vuelve a medir la página entera una vez POR CADA trozo de
  texto distinto pintado antes (`remeasureRichTexts`): segundos congelada al abrir.
- S-68 · Cada guardado serializa el documento 2 veces (también si solo cambió la vista); Excalidraw
  entero se vuelve a pintar ~4 veces por guardado (`memo` que falla por `renderTopRightUI` y
  `<MenuPrincipal/>` nuevos); `coloresUsados` en cada aviso; una imagen nueva rehace las
  miniaturas de TODAS las páginas; al abrir se bajan todas las páginas; imágenes de una en una;
  `EnlaceAlPasar` recorre la escena en cada movimiento; tablas y gráficos no se aplazan al hacer
  zoom; el láser «mientras» sin tope de puntos; el MCP baja la página entera y fuerza la
  miniatura en cada orden (y espera con la CPU al 100 %); `leerInfo` O(k·n).

Del revisor del MCP e IA (parte 6):
- S-69 · (Grave) Las flechas del MCP se enganchan a la pieza MÁS ALTA cerca de cada punta, no a
  la pedida: con el hueco de 24 px que recomienda la guía, una flecha de «a» a «b» sale de b y sin
  final (`construir.ts:506` → `pizarraFormas.ts:40-51`).
- S-70 · (Grave) Mover un grupo con `piezas_cambiar` mueve solo el marco: lo de dentro se queda y
  deja de verse (el grupo recorta).
- S-71 · (Grave) Una orden que se pasa de tiempo (90 s) o cuya pestaña se recarga se aplica igual
  y el MCP dice «Repítelo»: piezas duplicadas.
- S-72 · (regresión de HOY) Cambiar el texto de una flecha con texto la desplaza de lado:
  `rehacerTextoDentro` le aplica `cajaSinPartir` como a una caja.
- S-73 · (regresión de HOY) `negrita: true` en un cambio borra el «tamaño por palabra»
  (`textoRicoDe` no copia `size`).
- S-74 · En las 8 formas de dibujo, la `x` de `piezas_cambiar` se mide desde el primer punto, no
  desde la esquina que da `pizarra_leer`.
- S-75 · Un Mermaid no soportado (pie, gantt…) deja una imagen ROTA sin avisar (se tiran los
  `files`).
- S-76 · Pegar un enlace de una red dentro de una casilla de la tabla crea una ficha (la casilla es
  `contenteditable="plaintext-only"`, y se mira `='true'`); igual en otros 4 sitios.
- S-77 · Los avisos del MCP faltan o engañan (pisadas solo entre piezas nuevas; forma ensanchada
  sin `ancho` no avisa; `ancho`/`alto` ignorados en textos y flechas cuentan como cambiados).
- S-78 · Si la reconexión del canal da un error HTTP, la pestaña deja de recibir órdenes para
  siempre (sin `onerror`) y el MCP abre OTRA pestaña.
- S-79 · (Leves) comprueba «ocupado» antes de bajar la página (se puede escribir entre medias);
  leer/ver/encajar con otra `pagina` cambian la página del usuario; una flecha hacia un grupo por
  su `ref` da «no encuentro»; en Linux sin xdg-open el MCP se cae; `pizarra_abrir` abre una 404
  si está en la papelera; Pasar a texto puede pagar dos veces si se mueven los trazos o el zoom
  mientras lee; tras un error (429 incluido) los trazos no se vuelven a leer nunca; YouTube sin
  `oar2` da una ficha 4:3 que no coincide; enlaces válidos rechazados (`x.com/i/web/status`,
  `m.tiktok.com/v/…`, `youtube.com/v/…`, `instagr.am`); una ficha pegada encima de un grupo no
  entra en él.

Del revisor del deshacer (parte 2). La raíz común: un cambio que se hace sin apuntar su paso queda
«pendiente» y se mete en el paso de lo siguiente que se haga (o, si lo siguiente es Ctrl+Z, queda
fijo para siempre):
- S-80 · (Grave) «Adjuntar → Imagen»: el paso se apunta con la imagen de 100 × 100; su tamaño real
  llega después sin paso. Deshacer lo siguiente la deja deformada (y así se guarda).
- S-81 · Una imagen SOLTADA o pegada no tiene paso propio: Ctrl+Z quita lo de antes y la imagen
  se queda (o desaparece entera al deshacer un movimiento).
- S-82 · «Otro color…»: un paso de deshacer por cada movimiento del selector (= S-46).
- S-83 · Arrastrar una barra de grosor u opacidad y soltar en el valor de partida no apunta paso,
  pero la vista previa ya cambió las cosas (selección mixta, iconos de antes).
- S-84 · Relleno, Borde, Tamaño, Letra, Alinear o Color del texto usados MIENTRAS SE ESCRIBE
  parten el texto en varios pasos de deshacer (y deshacer puede resucitar texto borrado).
- S-85 · «Deshacer» del aviso del tema apunta un paso NUEVO: el siguiente Ctrl+Z vuelve a poner
  el tema, solo en esa página.
- S-86 · Cambiar a una letra no cargada: el re-medido real llega después y se mete en la acción
  siguiente (deshacerla deja el texto mal medido).
- S-87 · (Leves) tras deshacer un tema, «Tema de colores» sigue marcando el nuevo; aplicar un tema
  tira el deshacer de las demás páginas (= S-13); rehacer una estrella la deja sin elegir; los
  pasos que llegan tarde (Pasar a texto, fichas, iconos) caen encima de lo hecho después y vacían
  «rehacer».

## No se puede confirmar desde aquí

- S-67 (al llegar una letra se vuelve a medir la página entera por cada trozo de texto): en una
  pestaña oculta las letras llegan cuando llegan; hace falta la pestaña a la vista y una pizarra
  con mucho texto. Lo prueba Alejandro abriendo una pizarra grande.
- S-78 (si el canal del MCP recibe un error del servidor, la pestaña deja de escuchar para
  siempre): para provocarlo habría que tocar el servidor, y la pasada no cambia código.
- S-80 («Adjuntar → Imagen» guarda el paso con la imagen de 100 × 100): necesita la ventana de
  Windows para elegir el archivo.
- El dedo de verdad en el móvil, la letra a mano de verdad y que un vídeo SUENE (FUERA del plan).

## Sospechas leves que no se probaron (quedan como sospecha)

S-6, S-7, S-9, S-11, S-13, S-14, S-15, S-17, S-25, S-32, S-35, S-38, S-48, S-50, S-60, S-62,
S-63, S-64, S-65, S-68, S-79, S-83, S-86 y S-87: detalles (leves según su revisor) o variantes de
un fallo ya apuntado. Van en la lista de la parada como «sospechas leves», sin medida.
