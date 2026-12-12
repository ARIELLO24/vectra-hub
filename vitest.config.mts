import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      // "server-only" é resolvido pelo Next; nos testes unitários vira módulo vazio.
      "server-only": fileURLToPath(new URL("./tests/unit/server-only-stub.ts", import.meta.url)),
    },
  },
  test: {
    include: ["tests/unit/**/*.test.ts", "tests/db/**/*.test.ts"],
    environment: "node",
    // Os testes de banco sobem um PostgreSQL (PGlite/WASM) por arquivo.
    testTimeout: 20_000,
    hookTimeout: 60_000,
  },
});
