import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import CargadorPizarra from "@/components/CargadorPizarra";
import { obtenerPizarra } from "@/lib/pizarras";

/**
 * Una pizarra: /p/<id>. Se lee en el SERVIDOR (el navegador nunca habla con
 * Supabase) y se le pasa entera al lienzo. Las imágenes no van aquí: el lienzo
 * las pide después, una a una, a /api/pizarras/<id>/imagenes/<imagenId>.
 */

// El título y la página la leen en la misma petición: una sola lectura.
const leer = cache(obtenerPizarra);

export async function generateMetadata({ params }: PageProps<"/p/[id]">): Promise<Metadata> {
  const pizarra = await leer((await params).id);
  return { title: pizarra ? `${pizarra.nombre} · Pizarra` : "Pizarra" };
}

export default async function PaginaPizarra({ params }: PageProps<"/p/[id]">) {
  const pizarra = await leer((await params).id);
  if (!pizarra) notFound();
  return (
    <CargadorPizarra
      pizarra={{
        id: pizarra.id,
        nombre: pizarra.nombre,
        documento: pizarra.documento,
        vista: pizarra.vista,
        version: pizarra.version,
        actualizadaEn: pizarra.actualizadaEn,
        notas: pizarra.notas,
      }}
    />
  );
}
