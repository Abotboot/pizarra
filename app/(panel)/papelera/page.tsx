import { IconTrash } from "@tabler/icons-react";
import type { Metadata } from "next";
import { VistaPizarras } from "@/components/panel/VistaPizarras";
import { listarCarpetas, listarPizarras } from "@/lib/pizarras";

export const metadata: Metadata = { title: "Papelera · Pizarra" };

/** Lo que está en la papelera: se restaura o se elimina para siempre. */
export default async function Papelera() {
  const [pizarras, carpetas] = await Promise.all([listarPizarras({ tipo: "papelera" }), listarCarpetas()]);
  return (
    <VistaPizarras
      titulo="Papelera"
      pizarras={pizarras}
      carpetas={carpetas}
      enPapelera
      vacio={{
        icono: <IconTrash size={26} stroke={1.5} />,
        titulo: "La papelera está vacía",
        texto: "Lo que envíes aquí se puede restaurar hasta que lo elimines para siempre.",
      }}
    />
  );
}
