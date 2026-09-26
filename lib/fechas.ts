/**
 * «Editada hoy», «ayer», «hace 3 días»… en español y contando días de
 * CALENDARIO (ayer a las 23:59 es «ayer», no «hace 1 minuto»).
 */

const DIA_MS = 24 * 60 * 60 * 1000;

function inicioDelDia(fecha: Date): number {
  return new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate()).getTime();
}

export function haceCuanto(iso: string, ahora: Date = new Date()): string {
  const fecha = new Date(iso);
  const dias = Math.round((inicioDelDia(ahora) - inicioDelDia(fecha)) / DIA_MS);
  if (dias <= 0) return "hoy";
  if (dias === 1) return "ayer";
  if (dias < 7) return `hace ${dias} días`;
  if (dias < 14) return "hace 1 semana";
  if (dias < 30) return `hace ${Math.floor(dias / 7)} semanas`;
  const mismoAnio = fecha.getFullYear() === ahora.getFullYear();
  return `el ${fecha.toLocaleDateString("es-ES", {
    day: "numeric",
    month: "short",
    ...(mismoAnio ? {} : { year: "numeric" }),
  })}`;
}

/** Para buscar sin que importen tildes ni mayúsculas: «optica» encuentra «Óptica». */
export function normalizar(texto: string): string {
  return texto.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();
}
