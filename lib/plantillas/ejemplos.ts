/**
 * Plan 19 (plantillas): un contenido de EJEMPLO por plantilla (solo datos, sin
 * imports: lo lee el programa del MCP para `plantillas_ver` y lo usan las
 * pruebas). Cuándo usar cada una, en `PLANTILLAS_INFO` (`corto`: la línea de su tarjeta del panel).
 */

export const PLANTILLAS_INFO = {
  cerebro: {
    nombre: "El Cerebro",
    corto: "Una idea central con sus ramas",
    cuando: "«Todo mi X dentro de Y»: una idea central de la que salen de 3 a 6 ramas (salidas, áreas, usos), con lo que entra a un lado y cómo se monta al otro.",
  },
  fases: {
    nombre: "Las Fases",
    corto: "Fases con su entregable",
    cuando: "Roadmaps y progresiones: de 2 a 8 fases con su número gigante, leídas en Z (dos por fila), cada una con sus puntos, algo de más (un gráfico, un embudo…) y su entregable.",
  },
  serpiente: {
    nombre: "La Serpiente",
    corto: "Un proceso paso a paso",
    cuando: "Un proceso paso a paso: de 3 a 7 pasos que suben y bajan unidos por flechas curvas con su texto, y qué se rompe si te saltas uno.",
  },
  duelo: {
    nombre: "El Duelo",
    corto: "Antes y después, frente a frente",
    cuando: "Antes / después (o A contra B): el tablero partido en dos mitades enfrentadas, fila a fila, con el marcador de cifras de cada lado y cómo pasarse de lado.",
  },
  cadena: {
    nombre: "La Cadena",
    corto: "Carriles por actor y por momento",
    cuando: "Sistemas con varias cosas a la vez: carriles por actor (el cliente, la máquina, tú) y columnas por momento, con los saltos de un carril a otro.",
  },
} as const;

export const EJEMPLOS = {
  cerebro: {
    titulo: "Tu negocio entero dentro de un solo cerebro",
    subtitulo: "un cerebro, cuatro salidas, cero herramientas nuevas",
    metricas: [
      { etiqueta: "lo configuras", valor: "1 vez" },
      { etiqueta: "salidas", valor: "4" },
      { etiqueta: "horas ahorradas al mes", valor: "38", heroe: true },
    ],
    centro: { etiqueta: "el cerebro", nombre: "Tu manual", sub: "todo lo que sabe tu negocio" },
    etiquetaRamas: "el mismo contexto, cuatro salidas",
    ramas: [
      { nombre: "Contenido", puntos: ["Ideas con tu tono", "Guiones de 30 s", { titulo: "Antes", texto: "3 h por guion", destacado: true }], resultado: "3 h → 40 min" },
      { nombre: "Ventas", puntos: ["Propuestas en 10 min", "Respuestas a objeciones", "Seguimientos"], resultado: "+22 % cierre" },
      { nombre: "Clientes", puntos: ["Respuestas al momento", "Informes cada lunes", "Avisos de riesgo"], resultado: "clientes −30 %" },
      { nombre: "Equipo", puntos: ["Formación de nuevos", "Procesos escritos", "Dudas resueltas"], resultado: "1,5 → 0,4 h" },
    ],
    izquierda: {
      etiqueta: "lo que le metes al cerebro",
      puntos: [{ titulo: "Tu oferta", texto: "precios, garantías y a quién va" }, { titulo: "Tu tono", texto: "cómo hablas y cómo no" }, "Lo que NO dices nunca"],
      frase: "el 80 % de la gente pide cosas sueltas y nunca le da contexto",
    },
    derecha: {
      etiqueta: "cómo se monta en una tarde",
      pasos: ["Escribe tu manual en un solo documento", "Súbelo al proyecto", "Pide cada cosa desde ahí", "Revisa y corrige una vez al mes"],
    },
    conclusion: "no son cuatro herramientas: es un empleado que ya sabe cómo funcionas",
  },
  fases: {
    titulo: "Lanzar tu curso\nen 6 semanas",
    subtitulo: "de la idea a las primeras ventas",
    metricas: [
      { etiqueta: "semanas", valor: "6" },
      { etiqueta: "alumnos en la 1.ª edición", valor: "40", heroe: true },
    ],
    lectura: "Lee en Z: izquierda, derecha y bajas",
    fases: [
      { nombre: "Validar", rango: "semana 1", puntos: ["20 llamadas a tu cliente ideal", "Una página con la promesa", { titulo: "Sin esto", texto: "grabas un curso que nadie quiere", destacado: true }], entregable: "10 personas que dicen «lo compraría»" },
      { nombre: "Diseñar", rango: "semana 2", puntos: ["El temario en 5 módulos", "Un ejercicio por módulo", "El precio de salida"], extra: { embudo: ["Visitas", "Registros", "Llamadas", "Ventas"] }, entregable: "el temario cerrado" },
      { nombre: "Preventa", rango: "semanas 3-4", alerta: "cuello de botella", puntos: ["Lista de espera", "3 correos de lanzamiento", "Precio de fundador"], entregable: "las primeras 15 ventas" },
      { nombre: "Grabar", rango: "semana 5", puntos: ["Un módulo por día", "Sin editar de más", "Subir a la plataforma"], extra: { grafico: { titulo: "horas por módulo", grafico: "barras", datos: [{ etiqueta: "M1", valor: 4 }, { etiqueta: "M2", valor: 3 }, { etiqueta: "M3", valor: 2 }] } } },
      { nombre: "Lanzar", rango: "semana 6", puntos: ["Clase en directo", "Carrito abierto 5 días", "Cierre con bonus"], entregable: "40 alumnos dentro" },
      { nombre: "Mejorar", rango: "después", puntos: ["Encuesta al acabar", "Rehacer el módulo peor valorado", "Testimonios en vídeo"] },
    ],
  },
  serpiente: {
    antetitulo: "proceso · 5 pasos",
    titulo: "30 reels en 30 días\nsin sentarte a pensar",
    subtitulo: "una sola tarde al mes, cinco pasos",
    frase: "El problema nunca fue la creatividad: era decidir cada mañana qué publicar.",
    metricas: [
      { etiqueta: "horas al mes", valor: "4" },
      { etiqueta: "por reel", valor: "8 min", heroe: true },
    ],
    lectura: "El recorrido: sigue la línea",
    pasos: [
      { nombre: "Ideas", etiqueta: "20 min · 1 vez", puntos: ["30 ideas de tus comentarios", "Agrupadas en 3 temas", "Descartas las flojas"] },
      { nombre: "Guiones", etiqueta: "1 h", puntos: ["Plantilla de 3 partes", "Gancho en 2 s", "Un solo mensaje"], extra: { codigo: "Escríbeme 30 guiones de 30 s con este gancho…" } },
      { nombre: "Grabar", etiqueta: "2 h · en bloque", puntos: ["Misma ropa y luz", "Una toma buena", "Sin editar aún"] },
      { nombre: "Montar", etiqueta: "40 min", puntos: ["Subtítulos solos", "Portada en serie", "Música en bloque"] },
      { nombre: "Programar", etiqueta: "10 min", puntos: ["Un mes de golpe", "Horas fijas", { titulo: "Y te olvidas", texto: "hasta el mes que viene", destacado: true }] },
    ],
    uniones: ["en la misma tarde", "con las ideas ya hechas", "todo grabado", "listo para salir"],
    fallos: { titulo: "Lo que se rompe si te saltas un paso", puntos: ["Sin ideas: grabas lo primero que se te ocurre", "Sin guiones: repites tomas", "Sin programar: vuelves a publicar a mano"], remate: "el sistema no falla: falla el paso que te saltaste" },
  },
  duelo: {
    antes: { antetitulo: "la semana del que", palabra: "Improvisa" },
    despues: { antetitulo: "la semana del que tiene", palabra: "Sistema" },
    tesis: "Los dos publican. Uno cansado, otro sin pensar.",
    cabeceras: { antes: "lo que haces hoy", eje: "el mismo trabajo", despues: "lo que harías con sistema" },
    filas: [
      { eje: "Las ideas", antes: { titulo: "«¿De qué hablo hoy?»", detalle: "cada mañana, desde cero" }, despues: { titulo: "30 ideas decididas el día 1", detalle: "sacadas de tus comentarios" } },
      { eje: "Grabar", antes: { titulo: "Cuando me apetece", detalle: "y luego desaparezco una semana" }, despues: { titulo: "Una tarde al mes", detalle: "todo en bloque" } },
      { eje: "Las llamadas", antes: { titulo: "Se quedan en el aire", detalle: "sin notas ni seguimiento" }, despues: { titulo: "Cada llamada, un informe", detalle: "y el siguiente paso claro" } },
    ],
    marcador: [
      { etiqueta: "horas / semana", antes: "31 h", despues: "13 h" },
      { etiqueta: "piezas / mes", antes: "9", despues: "30" },
    ],
    pasos: { etiqueta: "cómo cambiarse de lado", items: [{ titulo: "Decide el contenido", detalle: "un día al mes" }, { titulo: "Graba en bloque", detalle: "una sola tarde" }, { titulo: "Automatiza lo que sale", detalle: "programado" }] },
    conclusion: "lo que te separa no es el talento: es tener un sistema",
  },
  cadena: {
    titulo: "Un cliente nuevo\nsin que muevas un dedo",
    subtitulo: "tres carriles, cinco momentos",
    metricas: [{ etiqueta: "tu tiempo", valor: "0 min", heroe: true }],
    tiempos: ["Día 1", "Día 2", "Día 3", "Día 5", "Día 7"],
    carriles: [
      { nombre: "Cliente", sub: "lo que vive", celdas: [["Ve un reel"], ["Descarga la guía"], ["Recibe 3 correos"], ["Reserva una llamada"], ["Compra"]] },
      { nombre: "La máquina", sub: "lo que pasa solo", estilo: "destacado", celdas: [["Etiqueta el origen"], ["Manda la guía"], ["Secuencia de correos"], ["Recordatorio 24 h antes"], ["Factura y acceso"]] },
      { nombre: "Tú", sub: "lo que ya no haces", estilo: "vacio", celdas: [["Nada"], ["Nada"], ["Nada"], ["La llamada"], ["Nada"]] },
    ],
    saltos: [{ columna: 2, desde: 1, hasta: 2, texto: "al descargar" }],
    reglas: { titulo: "Las 4 reglas", puntos: ["Un solo camino de entrada", "Todo lo repetible, automático", "Tú solo donde se decide", "Revisa los números cada lunes"] },
  },
} as const;
