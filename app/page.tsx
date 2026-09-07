"use client";

import dynamic from "next/dynamic";

const Pizarra = dynamic(
  async () => {
    // ⚠️ ORDEN CRÍTICO: esto tiene que quedar puesto ANTES de que se evalúe el
    // módulo de Excalidraw, porque él lo lee al cargarse. Si se pusiera en un
    // `import` normal arriba del fichero, el import se adelantaría (los
    // imports se izan) y Excalidraw se traería las fuentes de un CDN externo.
    // Aquí, dentro del cargador de `dynamic`, el orden está garantizado.
    window.EXCALIDRAW_ASSET_PATH = "/";
    return (await import("@/components/Pizarra")).default;
  },
  {
    ssr: false,
    loading: () => (
      <div className="grid h-dvh w-screen place-items-center text-sm opacity-60">
        Cargando la pizarra…
      </div>
    ),
  },
);

export default function Home() {
  return <Pizarra />;
}
