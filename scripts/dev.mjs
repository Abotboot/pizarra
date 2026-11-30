// `npm run dev`: arranca `next dev` escuchando SOLO en tu ordenador, salvo que se pida otra cosa.
//
// Para qué (2026-11-30, preparar el repo para open source): antes era `next dev -H 0.0.0.0`
// para todo el mundo. La Pizarra no tiene login, así que quien la instalara en una wifi
// compartida dejaba su pizarra abierta a cualquiera de esa wifi que se hiciera pasar por
// «localhost». Ahora la dirección donde escucha sale de `.env.local`:
//
//   1. `PIZARRA_HOST`, si está (p. ej. `0.0.0.0` para verla desde otro aparato);
//   2. si no, `0.0.0.0` cuando hay `PIZARRA_RED` (Tailscale: el caso de Alejandro, que sigue
//      exactamente igual que antes sin tocar su `.env.local`);
//   3. si no, `127.0.0.1`.
//
// Lo que se escriba detrás pasa tal cual a Next (`npm run dev -- -p 3300`), y un `-H` escrito
// a mano manda sobre todo lo anterior. `.env.local` se lee con el mismo cargador que usa Next
// (`@next/env`), así que vale lo mismo que la Pizarra ve.

import { spawn } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import nextEnv from "@next/env";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
nextEnv.loadEnvConfig(raiz, true, { info() {}, error: console.error });

const argumentos = process.argv.slice(2);
const conHost = argumentos.some((a) => a === "-H" || a === "--hostname" || a.startsWith("--hostname="));
const host =
  process.env.PIZARRA_HOST?.trim() || (process.env.PIZARRA_RED?.trim() ? "0.0.0.0" : "127.0.0.1");

const next = join(raiz, "node_modules", "next", "dist", "bin", "next");
const hijo = spawn(process.execPath, [next, "dev", ...(conHost ? [] : ["-H", host]), ...argumentos], {
  cwd: raiz,
  stdio: "inherit",
});

for (const senal of ["SIGINT", "SIGTERM"]) process.on(senal, () => hijo.kill(senal));
hijo.on("exit", (codigo, senal) => process.exit(codigo ?? (senal ? 1 : 0)));
