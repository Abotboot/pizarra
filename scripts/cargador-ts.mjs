// Para las pruebas de node: un import sin extensión («./catalogo») busca el
// «.ts» (así se escriben en el código, que compila Next). Lo registra la prueba
// que lo necesita (`register("./cargador-ts.mjs", import.meta.url)`), antes de
// importar lo que quiere probar.
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

export async function resolve(especificador, contexto, siguiente) {
  if (
    (especificador.startsWith("./") || especificador.startsWith("../")) &&
    !/\.[cm]?[jt]sx?$/.test(especificador) &&
    contexto.parentURL
  ) {
    const url = new URL(`${especificador}.ts`, contexto.parentURL);
    if (existsSync(fileURLToPath(url))) return siguiente(url.href, contexto);
  }
  return siguiente(especificador, contexto);
}
