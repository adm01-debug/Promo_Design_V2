import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  // prova-e413-tela.spec.ts e prova de aceite apontada para um app vivo em
  // PROVA_BASE_URL (padrao 127.0.0.1:5198); fora do CI ela nao tem alvo.
  testIgnore: ["**/prova-e413-tela.spec.ts"],
  timeout: 30000,
  retries: 1,
  use: {
    // App dev roda em :8080 (vite.config.ts). PLAYWRIGHT_TEST_BASE_URL permite
    // apontar para preview/prod em CI (ex.: vercel preview URL).
    baseURL: process.env.PLAYWRIGHT_TEST_BASE_URL || "http://localhost:8080",
    trace: "on-first-retry",
    launchOptions: {
      args: ["--no-sandbox", "--disable-setuid-sandbox"],
    },
  },
  webServer: {
    command: "npm run dev",
    url: "http://localhost:8080",
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
