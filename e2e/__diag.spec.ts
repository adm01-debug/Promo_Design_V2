import { expect, test } from "@playwright/test";
import { installSupabaseMock } from "./helpers/supabase-mock";

test.use({ viewport: { width: 1366, height: 768 } });

test("diagnostico", async ({ context, page }) => {
  await installSupabaseMock(context);
  await page.goto("/dam/preview", { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => document.body.innerText.trim().length > 0, undefined, {
    timeout: 20000,
  });
  await page.waitForTimeout(2000);
  const info = await page.evaluate(() => ({
    inner: window.innerWidth,
    scroll: document.documentElement.scrollWidth,
    body: document.body.scrollWidth,
    path: location.pathname,
    texto: document.body.innerText.slice(0, 200),
    mains: Array.from(document.querySelectorAll("main")).map((m) => ({
      cls: m.className,
      w: m.getBoundingClientRect().width,
      sw: m.scrollWidth,
    })),
  }));
  console.log(JSON.stringify(info, null, 2));
  expect(info.inner).toBe(1366);
});
