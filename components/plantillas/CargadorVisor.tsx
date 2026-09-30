"use client";

import dynamic from "next/dynamic";
import type { IdPlantilla } from "@/lib/mcp/esquemas";

const Visor = dynamic(
  async () => {
    // como en CargadorPizarra.tsx: ANTES de que se evalúe Excalidraw (si no, se
    // traería las fuentes de un CDN de fuera)
    window.EXCALIDRAW_ASSET_PATH = "/";
    return (await import("./VisorPlantilla")).default;
  },
  {
    ssr: false,
    loading: () => <div className="grid h-dvh w-screen place-items-center text-sm opacity-60">Cargando la plantilla…</div>,
  },
);

/** Plan 20: la plantilla en solo lectura (Excalidraw solo se monta en el navegador). */
export default function CargadorVisor({ id, nombre }: { id: IdPlantilla; nombre: string }) {
  return <Visor id={id} nombre={nombre} />;
}
