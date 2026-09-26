import { redirect } from "next/navigation";
import { crearPizarra, ultimaPizarra } from "@/lib/pizarras";

/**
 * ⚠️ TEMPORAL, hasta el plan 2 (Inicio, Favoritos, Carpetas y Papelera).
 * Hoy la portada solo abre la última pizarra editada, o crea una si no hay
 * ninguna. El plan 2 la sustituye por la pantalla de Inicio.
 */
export const dynamic = "force-dynamic";

export default async function Portada() {
  const id = (await ultimaPizarra()) ?? (await crearPizarra());
  redirect(`/p/${id}`);
}
