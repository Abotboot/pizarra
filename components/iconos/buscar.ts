/**
 * Buscar ICONOS (Plan 13, panel de «Más elementos» → Iconos). Los nombres y
 * etiquetas de Phosphor están en inglés; además se entienden unas 150 palabras
 * en español de las más usadas en tableros («casa», «reloj», «dinero»…), que
 * se traducen a sus nombres en inglés. Sin tildes ni mayúsculas.
 *
 * PURO y sin imports: `npm run probar:iconos`.
 */

export type EntradaIcono = { n: string; c: string[]; t: string[] };

export const normalizar = (texto: string) =>
  texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9ñ\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/** Español → nombres (o partes de nombres) de Phosphor. */
export const SINONIMOS: Readonly<Record<string, readonly string[]>> = {
  casa: ["house", "home"],
  inicio: ["house", "home"],
  hogar: ["house", "home"],
  reloj: ["clock", "watch"],
  tiempo: ["clock", "timer", "hourglass"],
  hora: ["clock"],
  temporizador: ["timer"],
  calendario: ["calendar"],
  fecha: ["calendar"],
  dinero: ["money", "currency", "coins", "wallet"],
  moneda: ["coin", "currency"],
  monedas: ["coins"],
  euro: ["currency-eur"],
  dolar: ["currency-dollar"],
  pago: ["credit-card", "money", "receipt"],
  pagos: ["credit-card", "money"],
  tarjeta: ["credit-card", "cards"],
  banco: ["bank"],
  cartera: ["wallet"],
  factura: ["receipt", "invoice"],
  precio: ["tag", "currency"],
  etiqueta: ["tag"],
  oferta: ["tag", "percent", "seal-percent"],
  descuento: ["percent", "seal-percent"],
  porcentaje: ["percent"],
  carrito: ["shopping-cart"],
  compra: ["shopping-cart", "bag", "basket"],
  tienda: ["storefront", "shop"],
  bolsa: ["bag", "handbag"],
  regalo: ["gift"],
  usuario: ["user"],
  persona: ["user", "person"],
  personas: ["users", "person"],
  equipo: ["users-three", "users"],
  cliente: ["user", "handshake"],
  clientes: ["users", "handshake"],
  gente: ["users"],
  hombre: ["user", "gender-male"],
  mujer: ["user", "gender-female"],
  bebe: ["baby"],
  cara: ["smiley", "face"],
  sonrisa: ["smiley"],
  corazon: ["heart"],
  amor: ["heart"],
  estrella: ["star"],
  favorito: ["star", "heart"],
  like: ["thumbs-up", "heart"],
  pulgar: ["thumbs-up", "thumbs-down"],
  acuerdo: ["handshake"],
  correo: ["envelope", "mail"],
  email: ["envelope", "at"],
  mensaje: ["chat", "message", "envelope"],
  mensajes: ["chats", "chat"],
  chat: ["chat"],
  comentario: ["chat", "chat-text"],
  telefono: ["phone"],
  llamada: ["phone"],
  movil: ["device-mobile"],
  ordenador: ["desktop", "laptop", "computer"],
  portatil: ["laptop"],
  pantalla: ["monitor", "desktop"],
  teclado: ["keyboard"],
  raton: ["mouse"],
  impresora: ["printer"],
  camara: ["camera"],
  foto: ["image", "camera"],
  imagen: ["image"],
  video: ["video", "film"],
  pelicula: ["film"],
  musica: ["music-note", "music"],
  audio: ["speaker", "waveform"],
  microfono: ["microphone"],
  altavoz: ["speaker"],
  auriculares: ["headphones"],
  libro: ["book"],
  libros: ["books"],
  documento: ["file", "document"],
  archivo: ["file", "folder", "archive"],
  carpeta: ["folder"],
  nota: ["note", "notepad"],
  notas: ["notepad", "note"],
  lapiz: ["pencil"],
  editar: ["pencil", "pen"],
  escribir: ["pen", "pencil"],
  boligrafo: ["pen"],
  borrar: ["trash", "eraser"],
  papelera: ["trash"],
  basura: ["trash"],
  guardar: ["floppy-disk"],
  descargar: ["download"],
  subir: ["upload"],
  compartir: ["share"],
  enlace: ["link"],
  buscar: ["magnifying-glass"],
  lupa: ["magnifying-glass"],
  ajustes: ["gear", "sliders"],
  configuracion: ["gear", "sliders"],
  herramienta: ["wrench", "hammer"],
  herramientas: ["toolbox", "wrench"],
  llave: ["key", "wrench"],
  candado: ["lock"],
  seguridad: ["shield", "lock"],
  escudo: ["shield"],
  alerta: ["warning", "bell"],
  aviso: ["warning", "info"],
  peligro: ["warning"],
  campana: ["bell"],
  notificacion: ["bell"],
  informacion: ["info"],
  pregunta: ["question"],
  ayuda: ["question", "lifebuoy"],
  hecho: ["check", "check-circle"],
  correcto: ["check"],
  error: ["x", "warning"],
  cerrar: ["x"],
  mas: ["plus"],
  menos: ["minus"],
  flecha: ["arrow"],
  arriba: ["arrow-up", "caret-up"],
  abajo: ["arrow-down", "caret-down"],
  izquierda: ["arrow-left", "caret-left"],
  derecha: ["arrow-right", "caret-right"],
  siguiente: ["arrow-right", "caret-right"],
  ciclo: ["arrows-clockwise", "recycle"],
  recargar: ["arrows-clockwise"],
  grafico: ["chart"],
  estadisticas: ["chart-bar", "chart-line"],
  datos: ["database", "chart"],
  servidor: ["hard-drives"],
  nube: ["cloud"],
  internet: ["globe", "wifi"],
  mundo: ["globe"],
  mapa: ["map"],
  ubicacion: ["map-pin"],
  lugar: ["map-pin"],
  coche: ["car"],
  avion: ["airplane"],
  tren: ["train"],
  autobus: ["bus"],
  barco: ["boat"],
  bici: ["bicycle"],
  bicicleta: ["bicycle"],
  camion: ["truck"],
  envio: ["truck", "package"],
  paquete: ["package"],
  caja: ["package", "box"],
  edificio: ["building"],
  oficina: ["building-office", "briefcase"],
  empresa: ["buildings", "briefcase"],
  trabajo: ["briefcase"],
  maletin: ["briefcase"],
  reunion: ["users", "video-camera"],
  presentacion: ["presentation"],
  pizarra: ["chalkboard"],
  idea: ["lightbulb"],
  bombilla: ["lightbulb"],
  objetivo: ["target"],
  meta: ["flag", "target"],
  bandera: ["flag"],
  trofeo: ["trophy"],
  premio: ["medal", "trophy"],
  medalla: ["medal"],
  cohete: ["rocket"],
  lanzamiento: ["rocket"],
  crecimiento: ["trend-up", "chart-line-up"],
  tendencia: ["trend-up", "trend-down"],
  bajada: ["trend-down"],
  rayo: ["lightning"],
  energia: ["lightning"],
  fuego: ["fire"],
  agua: ["drop"],
  sol: ["sun"],
  luna: ["moon"],
  lluvia: ["cloud-rain"],
  nieve: ["snowflake"],
  arbol: ["tree"],
  planta: ["plant"],
  flor: ["flower"],
  hoja: ["leaf"],
  perro: ["dog"],
  gato: ["cat"],
  comida: ["fork-knife", "hamburger"],
  cafe: ["coffee"],
  restaurante: ["fork-knife"],
  salud: ["heartbeat", "first-aid"],
  medico: ["stethoscope"],
  hospital: ["hospital"],
  pastilla: ["pill"],
  deporte: ["soccer-ball", "barbell"],
  juego: ["game-controller"],
  puzzle: ["puzzle-piece"],
  codigo: ["code"],
  programacion: ["code", "terminal"],
  robot: ["robot"],
  ia: ["robot", "brain", "sparkle"],
  cerebro: ["brain"],
  magia: ["magic-wand", "sparkle"],
  lista: ["list"],
  tareas: ["list-checks", "check-square"],
  tarea: ["check-square", "clipboard"],
  portapapeles: ["clipboard"],
  ojo: ["eye"],
  ver: ["eye"],
  filtro: ["funnel"],
  embudo: ["funnel"],
  tabla: ["table"],
  capas: ["stack"],
  copiar: ["copy"],
  cortar: ["scissors"],
  pintura: ["paint-brush", "palette"],
  color: ["palette"],
  diseno: ["palette", "pen-nib"],
  formas: ["shapes"],
  texto: ["text-t"],
  bateria: ["battery"],
  enchufe: ["plug"],
  conexion: ["plug", "link"],
  escuela: ["student", "graduation-cap"],
  estudiante: ["student"],
  aprender: ["graduation-cap", "book-open"],
  universidad: ["graduation-cap"],
  proceso: ["flow-arrow", "arrows-clockwise"],
  estrategia: ["strategy", "target"],
  mercado: ["storefront", "chart-line"],
  marketing: ["megaphone"],
  altavoces: ["megaphone"],
  anuncio: ["megaphone"],
  redes: ["share-network"],
  red: ["share-network", "network"],
  contrato: ["file-text", "signature"],
  firma: ["signature"],
  ley: ["scales", "gavel"],
  balanza: ["scales"],
  seguro: ["shield-check"],
  velocidad: ["gauge", "lightning"],
  rendimiento: ["gauge"],
  ahorro: ["piggy-bank"],
  hucha: ["piggy-bank"],
  inversion: ["chart-line-up", "coins"],
  venta: ["tag", "shopping-cart"],
  ventas: ["chart-line-up", "shopping-cart"],
};

/** Los términos en inglés que busca una palabra (la propia y sus traducciones). */
const terminos = (palabra: string): string[] => {
  const salida = new Set([palabra]);
  for (const t of SINONIMOS[palabra] ?? []) salida.add(t);
  // también a medio escribir («calend» → calendario)
  if (palabra.length >= 3) {
    for (const [clave, traducciones] of Object.entries(SINONIMOS)) {
      if (clave.startsWith(palabra)) traducciones.forEach((t) => salida.add(t));
    }
  }
  return [...salida];
};

/** Lo que puntúa un término en un icono (0 = nada). */
const puntos = (icono: EntradaIcono, termino: string) => {
  if (icono.n === termino) return 100;
  const partes = icono.n.split("-");
  if (partes.includes(termino) || icono.n.startsWith(`${termino}-`)) return 60;
  if (icono.n.startsWith(termino)) return 40;
  if (icono.t.some((t) => t === termino)) return 30;
  if (icono.n.includes(termino)) return 20;
  if (icono.t.some((t) => t.startsWith(termino))) return 15;
  return 0;
};

/**
 * Los nombres de los iconos que encajan con lo buscado (TODAS las palabras
 * tienen que encajar), de más a menos parecido, en esa categoría (o en todas).
 * Sin nada escrito, los de la categoría en su orden.
 */
export const buscarIconos = (
  indice: readonly EntradaIcono[],
  consulta: string,
  categoria: string | null,
  maximo = 240,
): string[] => {
  const enCategoria = categoria ? indice.filter((i) => i.c.includes(categoria)) : indice;
  const palabras = normalizar(consulta).split(" ").filter(Boolean);
  if (!palabras.length) return enCategoria.slice(0, maximo).map((i) => i.n);
  const grupos = palabras.map(terminos);
  const puntuados: { n: string; p: number }[] = [];
  for (const icono of enCategoria) {
    let total = 0;
    let todas = true;
    for (const grupo of grupos) {
      const mejor = Math.max(0, ...grupo.map((t) => puntos(icono, t)));
      if (!mejor) {
        todas = false;
        break;
      }
      total += mejor;
    }
    if (todas) puntuados.push({ n: icono.n, p: total });
  }
  puntuados.sort((a, b) => b.p - a.p || a.n.localeCompare(b.n));
  return puntuados.slice(0, maximo).map((x) => x.n);
};
