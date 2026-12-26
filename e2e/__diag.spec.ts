import { expect, test } from "@playwright/test";
import { installSupabaseMock } from "./helpers/supabase-mock";

test.use({ viewport: { width: 1366, height: 768 } });

test("diag", async ({ context, page }) => {
  await installSupabaseMock(context);
  await page.goto("/dam/preview", { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(5000);
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.waitForTimeout(500);
  const info = await page.evaluate(() => {
    const out: any[] = [];
    for (const el of Array.from(document.querySelectorAll("*"))) {
      const r = el.getBoundingClientRect();
      if (r.width > 1400 && out.length < 12)
        out.push({ w: Math.round(r.width), tag: el.tagName, cls: el.className.toString().slice(0, 90) });
    }
    return { out, scroll: document.documentElement.scrollWidth, inner: window.innerWidth };
  });
  console.log(JSON.stringify(info, null, 1));
  expect(true).toBe(true);
});
