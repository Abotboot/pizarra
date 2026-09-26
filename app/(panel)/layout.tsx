import { Suspense } from "react";
import { BarraLateral } from "@/components/panel/BarraLateral";
import { ProveedorPanel } from "@/components/panel/Proveedor";
import { listarCarpetas } from "@/lib/pizarras";
import "./panel.css";

/**
 * El panel de «Mis pizarras»: la barra lateral común a Inicio, Favoritos,
 * Carpetas y Papelera. Todo se lee en el SERVIDOR (el navegador nunca habla
 * con Supabase) y sin documentos (Golden Rule #8).
 */
export const dynamic = "force-dynamic";

export default async function LayoutPanel({ children }: { children: React.ReactNode }) {
  const carpetas = await listarCarpetas();
  return (
    <ProveedorPanel>
      <div className="panel">
        <Suspense>
          <BarraLateral carpetas={carpetas} />
        </Suspense>
        <main className="principal">
          <Suspense>{children}</Suspense>
        </main>
      </div>
    </ProveedorPanel>
  );
}
