import type { Metadata } from "next";
import { notFound } from "next/navigation";
import CargadorVisor from "@/components/plantillas/CargadorVisor";
import { PLANTILLAS_MCP, type IdPlantilla } from "@/lib/mcp/esquemas";
import { PLANTILLAS_INFO } from "@/lib/plantillas/ejemplos";

/**
 * Plan 20: /plantilla/<id>, una de las 5 plantillas de ejemplo para VERLA como
 * una pizarra (moverse y hacer zoom) sin poder cambiarla. Lo dibujado sale de
 * public/plantillas/<id>.json; no hay base de datos de por medio.
 */

const esPlantilla = (id: string): id is IdPlantilla => (PLANTILLAS_MCP as readonly string[]).includes(id);

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  return { title: esPlantilla(id) ? `${PLANTILLAS_INFO[id].nombre} · Plantilla` : "Pizarra" };
}

export default async function PaginaPlantilla({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!esPlantilla(id)) notFound();
  return <CargadorVisor id={id} nombre={PLANTILLAS_INFO[id].nombre} />;
}
