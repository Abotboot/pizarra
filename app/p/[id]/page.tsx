import { notFound } from "next/navigation";
import CargadorPizarra from "@/components/CargadorPizarra";
import { obtenerPizarra } from "@/lib/pizarras";

/**
 * Una pizarra: /p/<id>. Se lee en el SERVIDOR (el navegador nunca habla con
 * Supabase) y se le pasa entera al lienzo. Las imágenes no van aquí: el lienzo
 * las pide después, una a una, a /api/pizarras/<id>/imagenes/<imagenId>.
 */
export default async function PaginaPizarra({ params }: PageProps<"/p/[id]">) {
  const { id } = await params;
  const pizarra = await obtenerPizarra(id);
  if (!pizarra) notFound();
  return (
    <CargadorPizarra
      pizarra={{
        id: pizarra.id,
        documento: pizarra.documento,
        vista: pizarra.vista,
        version: pizarra.version,
        actualizadaEn: pizarra.actualizadaEn,
      }}
    />
  );
}
