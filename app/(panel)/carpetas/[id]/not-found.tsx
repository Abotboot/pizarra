import { IconFolderOff } from "@tabler/icons-react";
import Link from "next/link";

/**
 * Una carpeta que ya no existe (por ejemplo, borrada desde otra pestaña, o un
 * enlace guardado). Se ve DENTRO del panel, con la barra lateral a mano.
 */
export default function CarpetaNoEncontrada() {
  return (
    <div className="vacio">
      <div>
        <div className="vacio__icono" style={{ margin: "0 auto 14px" }}>
          <IconFolderOff size={26} stroke={1.5} />
        </div>
        <h2>Esta carpeta no está</h2>
        <p>Puede que se haya eliminado. Las pizarras que tenía no se borraron: siguen en Inicio.</p>
        <Link href="/" className="boton boton--principal">
          Ir a Inicio
        </Link>
      </div>
    </div>
  );
}
