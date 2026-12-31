import { defineConfig } from "@playwright/test";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const aqui = dirname(fileURLToPath(import.meta.url));
const raiz = resolve(aqui, "../../..");

export default defineConfig({
  testDir: aqui,
  testMatch: "prova-pdf-prazo.spec.ts",
  timeout: 180_000,
  retries: 0,
  use: {
    baseURL: "http://127.0.0.1:5181",
    launchOptions: { args: ["--no-sandbox", "--disable-setuid-sandbox"] },
  },
  webServer: {
    command: "npx vite --port 5181 --host 127.0.0.1",
    cwd: raiz,
    url: "http://127.0.0.1:5181",
    reuseExistingServer: false,
    timeout: 180_000,
  },
  projects: [{ name: "chromium", use: { browserName: "chromium" } }],
});
