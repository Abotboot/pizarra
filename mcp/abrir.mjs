// Abre una dirección de la Pizarra en el navegador por defecto del usuario
// (Plan 14). Solo direcciones http(s) ya montadas por el MCP con un id comprobado.
import { spawn } from "node:child_process";

export function abrirEnElNavegador(url) {
  const u = new URL(url);
  if (u.protocol !== "http:" && u.protocol !== "https:") throw new Error("dirección no válida");
  const direccion = u.toString();
  const [orden, args] =
    process.platform === "win32"
      ? // el "" es el título de la ventana que pide `start` (Node lo pasa entre comillas)
        ["cmd", ["/c", "start", "", direccion]]
      : process.platform === "darwin"
        ? ["open", [direccion]]
        : ["xdg-open", [direccion]];
  try {
    spawn(orden, args, { detached: true, stdio: "ignore", windowsHide: true }).unref();
  } catch {
    // sin navegador: el MCP dirá que la abra a mano
  }
}
