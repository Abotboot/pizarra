import Link from "next/link";
import "./(panel)/panel.css";

/**
 * Cualquier dirección que no existe. Sin esto, Next enseña su página de error
 * en inglés («This page could not be found»).
 */
export default function PaginaNoEncontrada() {
  return (
    <div className="panel" style={{ display: "grid", gridTemplateColumns: "1fr" }}>
      <div className="vacio" style={{ alignSelf: "center" }}>
        <div>
          <h2>Esta página no existe</h2>
          <p>Puede que la dirección esté mal escrita o que el enlace sea antiguo.</p>
          <Link href="/" className="boton boton--principal">
            Mis pizarras
          </Link>
        </div>
      </div>
    </div>
  );
}
