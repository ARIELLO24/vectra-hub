import { defineConfig, devices } from "@playwright/test";

// Os testes rodam contra o build de produção (npm run build antes de npm run test:e2e).
// Porta 3100: dados de demonstração normais. Porta 3101: mesma build com a fonte falhando (estado de erro).
const PORT = 3100;
const ERROR_PORT = 3101;

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"]],
  use: {
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "desktop",
      testIgnore: /error-state\.spec\.ts/,
      use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 }, baseURL: `http://localhost:${PORT}` },
    },
    {
      name: "mobile-360",
      testIgnore: /(error-state|api)\.spec\.ts/,
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 360, height: 740 },
        isMobile: true,
        hasTouch: true,
        baseURL: `http://localhost:${PORT}`,
      },
    },
    {
      name: "error-state",
      testMatch: /error-state\.spec\.ts/,
      use: { ...devices["Desktop Chrome"], baseURL: `http://localhost:${ERROR_PORT}` },
    },
  ],
  webServer: [
    {
      command: `npx next start -p ${PORT}`,
      url: `http://localhost:${PORT}`,
      reuseExistingServer: !process.env.CI,
      // Supabase vazio de propósito: os testes cobrem o painel "não configurado" mesmo com .env.local.
      env: { VECTRA_DATA_SOURCE: "mock", VECTRA_MOCK_SCENARIO: "normal", SUPABASE_URL: "", SUPABASE_PUBLISHABLE_KEY: "" },
    },
    {
      command: `npx next start -p ${ERROR_PORT}`,
      url: `http://localhost:${ERROR_PORT}`,
      reuseExistingServer: !process.env.CI,
      env: { VECTRA_DATA_SOURCE: "mock", VECTRA_MOCK_SCENARIO: "error", SUPABASE_URL: "", SUPABASE_PUBLISHABLE_KEY: "" },
    },
  ],
});
