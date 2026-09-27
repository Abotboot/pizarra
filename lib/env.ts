import "server-only";

/**
 * Variables de entorno del SERVIDOR. Nunca llegan al navegador: este módulo es
 * server-only y ninguna lleva `NEXT_PUBLIC_`. (Mismo patrón que ai-studio/lib/env.ts.)
 */

function requerida(nombre: string): string {
  const valor = process.env[nombre];
  if (!valor) {
    throw new Error(`Falta la variable de entorno ${nombre}. Copia .env.example a .env.local y rellénala.`);
  }
  return valor;
}

export const env = {
  // Hoy, las del proyecto de Supabase de AI Studio (Golden Rule #7). Separar la
  // Pizarra = cambiar estas dos (docs/separar-de-ai-studio.md).
  supabaseUrl: () => requerida("SUPABASE_URL"),
  supabaseClaveServidor: () => requerida("SUPABASE_SERVICE_ROLE_KEY"),
  // «Pasar a texto» (lib/escritura.ts). Opcional: sin clave, la Pizarra funciona
  // igual y lo escrito a mano se queda a mano (con un aviso).
  geminiClave: () => process.env.GEMINI_API_KEY?.trim() || null,
  // Lo pone Google y lo jubila sin avisar: cambiarlo es editar el .env.local.
  geminiModelo: () => process.env.GEMINI_MODEL?.trim() || "gemini-3.1-flash-lite",
};
