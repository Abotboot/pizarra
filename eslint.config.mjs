import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // La copia propia de Excalidraw: se revisa al construirla (su propio
    // TypeScript, en vendor/excalidraw/scripts/construir.mjs), con sus reglas
    "vendor/**",
    // pdf.js copiado de node_modules (scripts/copiar-pdfjs.mjs): código ajeno
    // y minificado, como el de node_modules
    "public/pdfjs/**",
    "public/iconos/**",
    // Las copias de los worktrees de otras sesiones de Claude (con su propio
    // .next): sin esto, sus miles de avisos taparían los de verdad
    ".claude/**",
  ]),
]);

export default eslintConfig;
