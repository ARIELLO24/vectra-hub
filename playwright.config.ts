import { defineConfig, devices } from "@playwright/test";

// Os testes E2E são herméticos: geram o próprio build em .next-e2e, sempre com dados de demonstração,
// conteúdo do arquivo e SEM Supabase, independentemente do que estiver no .env.local.
// (Variáveis definidas aqui têm prioridade sobre o .env.local, que o Next só usa para o que faltar.)
// Porta 3100: demonstração normal. Porta 3101: mesmo build com a fonte de dados falhando (estado de erro).
const PORT = 3100;
const ERROR_PORT = 3101;

const HERMETIC_ENV = {
  NEXT_DIST_DIR: ".next-e2e",
  VECTRA_DATA_SOURCE: "mock",
  VECTRA_CONTENT_SOURCE: "file",
  SUPABASE_URL: "",
  SUPABASE_PUBLISHABLE_KEY: "",
  SUPABASE_SERVICE_ROLE_KEY: "",
  ROBLOX_OPEN_CLOUD_API_KEY: "",
  SYNC_SECRET: "",
};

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
      testIgnore: /error-state.spec.ts/,
      use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 }, baseURL: `http://localhost:${PORT}` },
    },
    {
      name: "mobile-360",
      testIgnore: /(error-state|api).spec.ts/,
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
      testMatch: /error-state.spec.ts/,
      use: { ...devices["Desktop Chrome"], baseURL: `http://localhost:${ERROR_PORT}` },
    },
  ],
  // Os servidores sobem em sequência: o primeiro gera o build isolado, o segundo reaproveita.
  webServer: [
    {
      command: `npx next build && npx next start -p ${PORT}`,
      url: `http://localhost:${PORT}`,
      reuseExistingServer: false,
      timeout: 300_000,
      env: { ...HERMETIC_ENV, VECTRA_MOCK_SCENARIO: "normal" },
    },
    {
      command: `npx next start -p ${ERROR_PORT}`,
      url: `http://localhost:${ERROR_PORT}`,
      reuseExistingServer: false,
      env: { ...HERMETIC_ENV, VECTRA_MOCK_SCENARIO: "error" },
    },
  ],
});
