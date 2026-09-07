// Copia las fuentes de Excalidraw a public/ para que se sirvan DESDE AQUÍ.
//
// Por qué existe este script: por defecto Excalidraw pide sus fuentes a un CDN
// externo (esm.run). Eso significa que cada carga de la pizarra avisa a un
// servidor ajeno. La pizarra tiene que ser privada, así que las fuentes se
// sirven en local y `window.EXCALIDRAW_ASSET_PATH = "/"` (en app/page.tsx) le
// dice a Excalidraw que las busque aquí.
//
// Se ejecuta solo, por los ganchos `predev` y `prebuild` de package.json.
// En Node, no en shell, porque `cp -r` no existe en Windows.

import { cpSync, existsSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const origen = join(raiz, "node_modules", "@excalidraw", "excalidraw", "dist", "prod", "fonts");
const destino = join(raiz, "public", "fonts");

if (!existsSync(origen)) {
  console.error(`[fuentes] NO ENCONTRADO: ${origen}`);
  console.error("[fuentes] ¿Falta `npm install`? Sin esto la pizarra tirará del CDN externo.");
  process.exit(1);
}

// Se borra antes de copiar para que al actualizar Excalidraw no queden
// fuentes viejas mezcladas con las nuevas.
if (existsSync(destino)) rmSync(destino, { recursive: true, force: true });
cpSync(origen, destino, { recursive: true });

console.log(`[fuentes] Copiadas a public/fonts — se sirven en local, no desde un CDN.`);
