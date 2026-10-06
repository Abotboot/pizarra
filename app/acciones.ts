"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import {
  crearCarpeta,
  crearPizarra,
  eliminarCarpeta,
  eliminarPizarraParaSiempre,
  enviarAPapelera,
  marcarFavorita,
  moverCarpeta,
  moverPizarra,
  renombrarCarpeta,
  renombrarPizarra,
  restaurarPizarra,
  vaciarPapelera,
} from "@/lib/pizarras";
import { PLANTILLAS_MCP } from "@/lib/mcp/esquemas";

/**
 * Las acciones del panel (Inicio, Favoritos, Carpetas, Papelera).
 *
 * Server Actions y no rutas: aquí los cuerpos son diminutos (un id, un nombre),
 * muy por debajo del tope de 1 MB, y así la lista se refresca sola en el mismo
 * viaje. (El GUARDADO de una pizarra sí va por ruta: ver app/api/pizarras.)
 *
 * ⚠️ Cualquiera que llegue al servidor puede llamarlas (así funcionan las
 * Server Actions): TODO lo que entra se valida. Y sin login, esto solo es
 * seguro mientras la Pizarra corra en el ordenador de Alejandro.
 */

const Id = z.uuid();
const Nombre = z
  .string()
  .transform((s) => s.trim().replace(/\s+/g, " "))
  .pipe(z.string().min(1, "El nombre no puede quedar vacío").max(120, "Nombre demasiado largo"));

/** Todas las vistas del panel comparten la barra lateral: se refrescan juntas. */
const refrescar = () => revalidatePath("/", "layout");

/**
 * Una pizarra nueva y abrirla. Plan 20: con una PLANTILLA y un ESTILO (la
 * ventana de «Nueva pizarra»): la pestaña, al abrirla, monta la plantilla con
 * su contenido de ejemplo y ese estilo (components/plantillas/usePlantillaInicial.ts).
 */
export async function accionNuevaPizarra(carpetaId: string | null, plantilla?: string | null, estilo?: string | null) {
  // todo comprobado ANTES de crearla (si no, un error dejaba una «Sin título» suelta)
  const carpeta = carpetaId === null ? null : Id.parse(carpetaId);
  const query = new URLSearchParams();
  if (plantilla) query.set("plantilla", z.enum(PLANTILLAS_MCP).parse(plantilla));
  if (estilo) query.set("estilo", z.string().trim().min(1).max(120).parse(estilo));
  const id = await crearPizarra(carpeta);
  refrescar();
  redirect(`/p/${id}${query.size ? `?${query}` : ""}`);
}

export async function accionRenombrarPizarra(id: string, nombre: string) {
  await renombrarPizarra(Id.parse(id), Nombre.parse(nombre));
  refrescar();
}

export async function accionFavorita(id: string, favorita: boolean) {
  await marcarFavorita(Id.parse(id), z.boolean().parse(favorita));
  refrescar();
}

export async function accionMoverPizarra(id: string, carpetaId: string | null) {
  await moverPizarra(Id.parse(id), carpetaId === null ? null : Id.parse(carpetaId));
  refrescar();
}

export async function accionEnviarAPapelera(id: string) {
  await enviarAPapelera(Id.parse(id));
  refrescar();
}

export async function accionRestaurar(id: string) {
  await restaurarPizarra(Id.parse(id));
  refrescar();
}

export async function accionEliminarParaSiempre(id: string) {
  await eliminarPizarraParaSiempre(Id.parse(id));
  refrescar();
}

export async function accionVaciarPapelera() {
  const borradas = await vaciarPapelera();
  refrescar();
  return borradas;
}

/** `padreId`: dentro de esa carpeta (Plan 28); sin él, en la raíz. */
export async function accionCrearCarpeta(nombre: string, padreId: string | null = null) {
  const id = await crearCarpeta(Nombre.parse(nombre), Id.nullable().parse(padreId));
  refrescar();
  return id;
}

export async function accionRenombrarCarpeta(id: string, nombre: string) {
  await renombrarCarpeta(Id.parse(id), Nombre.parse(nombre));
  refrescar();
}

/** Cuelga una carpeta (con lo suyo) de otra, o la sube a la raíz con `null` (Plan 28). */
export async function accionMoverCarpeta(id: string, padreId: string | null) {
  await moverCarpeta(Id.parse(id), Id.nullable().parse(padreId));
  refrescar();
}

/** Se lleva sus subcarpetas. Las pizarras no se borran: vuelven a Inicio sin carpeta. */
export async function accionEliminarCarpeta(id: string) {
  await eliminarCarpeta(Id.parse(id));
  refrescar();
}
