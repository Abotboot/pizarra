import type { Metadata } from "next";
import { GaleriaPlantillas } from "@/components/panel/GaleriaPlantillas";
import { listarCarpetas } from "@/lib/pizarras";

export const metadata: Metadata = { title: "Plantillas · Pizarra" };

/** Plan 20: el apartado «Plantillas» del panel (las 5 de ejemplo). */
export default async function Plantillas() {
  return <GaleriaPlantillas carpetas={await listarCarpetas()} />;
}
