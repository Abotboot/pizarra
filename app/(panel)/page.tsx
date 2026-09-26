import { IconChalkboard } from "@tabler/icons-react";
import type { Metadata } from "next";
import { VistaPizarras } from "@/components/panel/VistaPizarras";
import { listarCarpetas, listarPizarras } from "@/lib/pizarras";

export const metadata: Metadata = { title: "Mis pizarras" };

/** Inicio: todas las pizarras vivas, estén o no en una carpeta. */
export default async function Inicio() {
  const [pizarras, carpetas] = await Promise.all([listarPizarras({ tipo: "todas" }), listarCarpetas()]);
  return (
    <VistaPizarras
      titulo="Tus pizarras"
      pizarras={pizarras}
      carpetas={carpetas}
      vacio={{
        icono: <IconChalkboard size={26} stroke={1.5} />,
        titulo: "Crea tu primera pizarra",
        texto: "Aquí verás todas tus pizarras, las más recientes primero.",
        conBoton: true,
      }}
    />
  );
}
