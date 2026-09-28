import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import CargadorPizarra from "@/components/CargadorPizarra";
import { obtenerNombrePizarra } from "@/lib/pizarras";

/**
 * Una pizarra: /p/<id>. El SERVIDOR solo mira que exista, su nombre (el
 * título de la pestaña) y sus «Apuntes» (Plan 10). Sus páginas las pide el lienzo desde el navegador a
 * /api/pizarras/<id>/paginas, sin caché: así están al día también al volver
 * con «Atrás» (2026-09-28). El navegador nunca habla con Supabase. Las imágenes
 * tampoco van aquí: el lienzo las pide una a una a /api/pizarras/<id>/imagenes/….
 */

// El título y la página la leen en la misma petición: una sola lectura.
const leer = cache(obtenerNombrePizarra);

export async function generateMetadata({ params }: PageProps<"/p/[id]">): Promise<Metadata> {
  const pizarra = await leer((await params).id);
  return { title: pizarra ? `${pizarra.nombre} · Pizarra` : "Pizarra" };
}

export default async function PaginaPizarra({ params }: PageProps<"/p/[id]">) {
  const pizarra = await leer((await params).id);
  if (!pizarra) notFound();
  return <CargadorPizarra pizarra={{ id: pizarra.id, nombre: pizarra.nombre, notas: pizarra.notas }} />;
}
