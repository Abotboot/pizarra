import { IconFolder } from "@tabler/icons-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { VistaPizarras } from "@/components/panel/VistaPizarras";
import { listarCarpetas, listarPizarras, obtenerCarpeta } from "@/lib/pizarras";

export async function generateMetadata({ params }: PageProps<"/carpetas/[id]">): Promise<Metadata> {
  const carpeta = await obtenerCarpeta((await params).id);
  return { title: carpeta ? `${carpeta.nombre} · Pizarra` : "Carpeta · Pizarra" };
}

/** Una carpeta: sus pizarras. «Nueva pizarra» la crea ya dentro. */
export default async function PaginaCarpeta({ params }: PageProps<"/carpetas/[id]">) {
  const { id } = await params;
  const carpeta = await obtenerCarpeta(id);
  if (!carpeta) notFound();
  const [pizarras, carpetas] = await Promise.all([listarPizarras({ tipo: "carpeta", id }), listarCarpetas()]);
  return (
    <VistaPizarras
      titulo={carpeta.nombre}
      pizarras={pizarras}
      carpetas={carpetas}
      carpetaActual={id}
      vacio={{
        icono: <IconFolder size={26} stroke={1.5} />,
        titulo: "Esta carpeta está vacía",
        texto: "Crea aquí una pizarra, o mueve una con el menú «⋯» de su tarjeta.",
        conBoton: true,
      }}
    />
  );
}
