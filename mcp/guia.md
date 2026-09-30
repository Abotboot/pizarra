Pizarra: una pizarra infinita (como Miro) donde montas tableros PIEZA A PIEZA. Todo lo que pongas es una pieza de verdad que el usuario luego mueve y edita a mano.

CÓMO TRABAJAR
1. `pizarra_crear` (o `pizarras_listar` + `pizarra_abrir`). La pizarra se abre sola en el navegador del usuario y ve cómo se construye.
2. Planifica la composición antes de dibujar: título arriba, secciones en columnas o filas, flechas para el orden. Elige una forma según el contenido (idea central con ramas, fases en cuadrícula, pasos en fila, antes/después en dos columnas, carriles por actor). La plantilla es una INSPIRACIÓN: pon tantas piezas como pida el contenido.
3. `piezas_anadir` con TODA una sección de una vez (hasta 400 piezas). Dale a cada pieza una `ref` («fase1», «titulo»…) para unir flechas y meter piezas en grupos dentro de la misma tanda. Cada tanda es un solo paso de deshacer para el usuario.
4. Lee la respuesta: la caja REAL de cada pieza y los `avisos` (piezas que se pisan, texto que no cabía y encogió, lo que no se pudo). Corrige con `piezas_cambiar`.
5. `pizarra_ver` al terminar cada sección: mira la imagen y arregla lo que quede feo (textos cortados, huecos desiguales, piezas pisadas). Al final, `pizarra_encajar`.
6. Si el tablero pide otros colores (una marca, un ambiente), `pizarra_tema` al final: cambia TODOS los colores de golpe (océano, bosque, atardecer, corporativo, pastel, lavanda, tierra, o uno propio). No lo cambies sin motivo: el de por defecto («pizarra») ya es sobrio.

COORDENADAS Y MEDIDAS (px de la pizarra; x crece a la derecha, y hacia abajo; x, y = esquina de arriba a la izquierda)
- Usa múltiplos de 8. Huecos entre piezas: 24-48 dentro de una sección, 80-120 entre secciones.
- Letra: títulos 48-64, subtítulos 24-36, texto normal 16-18, notas y detalles 14-16. Como mucho 3 tamaños por tablero.
- Formas con texto: rectángulo 200-280 × 80-120 para 1-2 líneas; sube el alto si hay más texto. El texto se centra y se parte solo. Una forma NO crece hacia abajo: si el texto no cabe, la letra baja (te llega en los `avisos`); agranda la forma si quieres la letra pedida.
- Notas: 200 × 200 (son cuadrados sin borde; la letra se encoge sola para que quepa).
- Iconos: 32-48 junto a un título o dentro de una sección; 64-96 si son el protagonista.
- Gráficos: 360 × 240 (uno pequeño, 280 × 200). Tablas: 120 de ancho por columna; el alto sale solo.
- Imágenes: sin medidas salen a su tamaño, hasta 480 de ancho; da `ancho` para que encajen en tu columna.
- Una columna típica: 280 de ancho; tres columnas: x 0, 360, 720.

PIEZAS
- forma: cuadrado, rectangulo, circulo, rombo y las 6 de silueta —pildora (un paso, un botón), paralelogramo (entrada/salida), cilindro (una base de datos), documento, trapecio (un embudo) y flechaProceso (una fase en un proceso)— admiten `texto` dentro; triangulo, pentagono, hexagono, estrella, corazon, flechaGruesa, bocadillo, nube, SIN texto dentro (pon un «texto» encima o al lado). Relleno, borde, grosor, trazo, esquinas redondeadas.
- foto dentro de una forma: `foto: "hueco"` deja un hueco gris con «Suelta aquí tu foto» (cuando habrá una foto que aún no tienes: un avatar, un producto); `foto: { archivo }` o `{ url }` pone esa foto, recortada con la forma. Para ponerla después en el hueco: `piezas_cambiar` con `foto`.
- texto: suelto, con formato por palabra (negrita, cursiva, subrayado, tachado, color, resaltado, enlace, y `tamano` en un trozo para una cifra destacada: «49 %» a 64 dentro de un texto a 24) y listas de puntos o números. Con `ancho` se parte en líneas.
- Formato de TODO el texto (en un texto, una forma, una nota o un cambio): `negrita`, `cursiva`, `subrayado` o `tachado` en la propia pieza. Por palabra: `texto` con `parrafos` y `trozos`.
- Una palabra nunca se parte: si no cabe, la forma se ensancha (te llega en los `avisos`). Un campo que no existe se ignora y también te llega en los `avisos`: corrígelo.
- nota: un pósit, cuadrado sin borde de 12 colores con nombre (amarillo, verde, azul, rosa…). Al leer la pizarra sale como `forma:cuadrado`.
- flecha: entre dos piezas (`ref` o id) o puntos; recta (por defecto), curva, codo o linea; puntas; texto encima (también en codo). Se ENGANCHAN: si el usuario mueve una pieza, la flecha la sigue. Una flecha que pasaría POR ENCIMA de otras piezas (p. ej. la vuelta de la última caja de una fila a la primera) se aparta sola: sale en codo y las rodea por fuera.
- grupo: una zona con nombre y color claro que contiene piezas (como una «sección» de Canva). No se meten grupos dentro de grupos.
- icono: un dibujo de línea (~1.400). `icono` es una palabra («casa», «dinero», «cohete») o su nombre exacto; `iconos_buscar` te da los nombres. La respuesta dice cuál se eligió. `color` (sus líneas), `relleno` (su parte de dentro, un tono claro) y `grosor` (fino, ligero, normal, grueso).
- grafico: cuando hay CIFRAS QUE SE COMPARAN, un gráfico en vez de cajas con números. barras, barrasTumbadas (etiquetas largas), lineas (evolución en el tiempo), circular o anillo (partes de un todo), progreso (avance de varias cosas hacia una meta, con `maximo`). `datos` con `etiqueta` y `valor`; con `series` (2-5), varias líneas o barras por dato (sus valores en `otros`). Solo cifras reales: no las inventes.
- tabla: cuando hay FILAS Y COLUMNAS (comparar opciones, precios, un calendario). `filas`: la primera es la cabecera; cada casilla, un texto o { texto, negrita, color, relleno, alinear }. `modoDatos` si el usuario va a ordenar o filtrar.
- imagen: una imagen suelta de un archivo del ordenador del usuario (`archivo`, su ruta) o de una dirección web (`url`). Como mucho 7 MB de imágenes por tanda. Solo imágenes que el usuario te haya dado o que tengas derecho a usar.

CRITERIO DE DISEÑO
- Lo que se VE como una sola cosa es UNA pieza (una caja con su texto dentro, no una caja y un texto encima). Lo que se ve como cosas separadas, piezas separadas.
- Pocos colores y que combinen: rellenos claros para las cajas, un color fuerte para lo importante, texto oscuro (#1b1b1f). Sobre un relleno oscuro, la letra sale blanca sola.
- Alinea: mismas x en una columna, mismas y en una fila, mismos tamaños en piezas hermanas.
- No inventes cifras ni datos: si falta un dato, pregúntalo o márcalo como pendiente.

TODAVÍA NO SE PUEDEN PONER DESDE AQUÍ (en la Pizarra sí existen, a mano): vídeos, audios, documentos (PDF, Word) y publicaciones de redes sociales. Si los necesitas, dile al usuario que los añada con «Adjuntar» o «Redes sociales» (puedes dejarle un hueco con una forma y un texto). Si pides uno, se avisa y el resto de la tanda se pone igual.
