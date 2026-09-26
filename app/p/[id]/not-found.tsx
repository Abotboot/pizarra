import Link from "next/link";
import "../../(panel)/panel.css";

/** Una pizarra que no existe, o que está en la papelera. */
export default function PizarraNoEncontrada() {
  return (
    <div className="panel" style={{ display: "grid", gridTemplateColumns: "1fr" }}>
      <div className="vacio" style={{ alignSelf: "center" }}>
        <div>
          <h2>Esta pizarra no está</h2>
          <p>No existe, o está en la papelera. Si está en la papelera, puedes restaurarla desde allí.</p>
          <div style={{ display: "flex", gap: 8, justifyContent: "center" }}>
            <Link href="/" className="boton boton--principal">
              Mis pizarras
            </Link>
            <Link href="/papelera" className="boton boton--borde">
              Papelera
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
