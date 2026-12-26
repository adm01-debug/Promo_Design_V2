import { expect, test } from "@playwright/test";
import { installSupabaseMock } from "./helpers/supabase-mock";

test.use({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true });

test("diag", async ({ context, page }) => {
  await installSupabaseMock(context);
  await page.goto("/mockup/editor", { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(7000);
  const info = await page.evaluate(() => {
    const out: any[] = [];
    for (const el of Array.from(document.querySelectorAll("button, a[href], input, select, textarea, [role=button]"))) {
      const c = el.getBoundingClientRect();
      if (c.right > 376 && c.width > 4) {
        const chain: string[] = [];
        let p: Element | null = el.parentElement;
        while (p && chain.length < 4) { chain.push(p.tagName + "." + p.className.toString().slice(0, 50)); p = p.parentElement; }
        out.push({ t: (el.textContent || "").trim().slice(0, 20), r: Math.round(c.right), cls: el.className.toString().slice(0, 60), chain });
        if (out.length >= 4) break;
      }
    }
    return out;
  });
  console.log(JSON.stringify(info, null, 1));
  expect(true).toBe(true);
});
