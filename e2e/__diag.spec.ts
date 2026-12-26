import { expect, test } from "@playwright/test";
import { installSupabaseMock } from "./helpers/supabase-mock";

test("diag", async ({ context, page }) => {
  await installSupabaseMock(context);
  await page.goto("/docs/padrao", { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(2500);
  const info = await page.evaluate(() => ({
    badges: document.querySelectorAll("[aria-label^='status-']").length,
    span: document.querySelectorAll("span[aria-label^='status-']").length,
    div: document.querySelectorAll("div[aria-label^='status-']").length,
    secao: Array.from(document.querySelectorAll("section")).map(s => (s.textContent ?? "").slice(0, 40)),
    badges: Array.from(document.querySelectorAll("h2, h3")).map(h => h.textContent),
    h1: document.querySelectorAll("h1").length,
  }));
  console.log(JSON.stringify(info, null, 1));
  expect(true).toBe(true);
});
