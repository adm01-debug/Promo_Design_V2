import { defineConfig } from "vitest/config";

/**
 * Testes dos scripts de `scripts/`.
 *
 * O `vitest.config.ts` principal so enxerga `src/**` (jsdom + aliases do app),
 * entao nenhum script jamais rodou em teste. Aqui o ambiente e node puro, que e
 * onde os scripts de fato executam.
 */
export default defineConfig({
  test: {
    environment: "node",
    globals: true,
    testTimeout: 20000,
    include: ["scripts/**/*.test.mjs"],
  },
});
