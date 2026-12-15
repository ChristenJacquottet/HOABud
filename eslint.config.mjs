import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores([
    ".next/**",
    "node_modules/**",
    "next-env.d.ts",
    "lib/supabase/database.types.ts",
    // Vendored shadcn / assistant-ui registry components.
    "components/ui/**",
    "components/assistant-ui/**",
    "hooks/**",
    // Untracked design reference mockups.
    "brainstorm/**"
  ])
]);
