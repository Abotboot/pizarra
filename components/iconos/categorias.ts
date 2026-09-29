/**
 * Las categorías de los iconos (las de Phosphor), en español y en el orden del
 * panel. SIN la de marcas (logos con dueño: no se preparan, scripts/
 * preparar-iconos.mjs). Si Phosphor trae una nueva, ese script falla hasta
 * que se añade aquí y allí.
 */
export const CATEGORIAS: readonly { id: string; nombre: string }[] = [
  { id: "office", nombre: "Oficina" },
  { id: "people", nombre: "Personas" },
  { id: "communications", nombre: "Comunicación" },
  { id: "finances", nombre: "Dinero" },
  { id: "commerce", nombre: "Comercio" },
  { id: "technology & development", nombre: "Tecnología" },
  { id: "arrows", nombre: "Flechas" },
  { id: "system", nombre: "Sistema" },
  { id: "editor", nombre: "Edición" },
  { id: "design", nombre: "Diseño" },
  { id: "media", nombre: "Multimedia" },
  { id: "objects", nombre: "Objetos" },
  { id: "maps & travel", nombre: "Mapas y viajes" },
  { id: "health & wellness", nombre: "Salud" },
  { id: "nature", nombre: "Naturaleza" },
  { id: "weather", nombre: "Tiempo" },
  { id: "games", nombre: "Juegos" },
];

/**
 * Los grosores de Phosphor, con su nombre en español. «Relleno» y «Dos tonos»
 * (sus `fill` y `duotone`) ya no son grosores desde el 2026-09-29: se hacen
 * con el «Relleno» del icono, como en una forma (components/iconos/relleno.ts).
 */
export const GROSORES: readonly { id: string; nombre: string }[] = [
  { id: "thin", nombre: "Fino" },
  { id: "light", nombre: "Ligero" },
  { id: "regular", nombre: "Normal" },
  { id: "bold", nombre: "Grueso" },
];
