/**
 * El último tamaño elegido en un texto SUELTO (su barra, «Tamaño»): los textos
 * nuevos salen de ese tamaño (2026-11-10, punto 13, opción B; la cuenta, en
 * texto/tamano.ts). Una preferencia de este navegador, como los lápices o la rueda.
 */
const CLAVE = "pizarra-texto-tamano";

export function leerUltimoTamano(): number | null {
  try {
    const v = Number(localStorage.getItem(CLAVE));
    return Number.isFinite(v) && v > 0 ? v : null;
  } catch {
    return null;
  }
}

export function guardarUltimoTamano(tamano: number) {
  if (!Number.isFinite(tamano) || tamano <= 0) return;
  try {
    localStorage.setItem(CLAVE, String(tamano));
  } catch {
    // sin almacenamiento (ventana privada): sale el de fábrica
  }
}
