import { IconStar } from "@tabler/icons-react";
import type { Metadata } from "next";
import { VistaPizarras } from "@/components/panel/VistaPizarras";
import { listarCarpetas, listarPizarras } from "@/lib/pizarras";

export const metadata: Metadata = { title: "Favoritos · Pizarra" };

export default async function Favoritas() {
  const [pizarras, carpetas] = await Promise.all([listarPizarras({ tipo: "favoritas" }), listarCarpetas()]);
  return (
    <VistaPizarras
      titulo="Favoritos"
      pizarras={pizarras}
      carpetas={carpetas}
      vacio={{
        icono: <IconStar size={26} stroke={1.5} />,
        titulo: "Marca con la estrella las que más uses",
        texto: "Pulsa la estrella de cualquier pizarra y aparecerá aquí.",
      }}
    />
  );
}
