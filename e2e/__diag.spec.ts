import { expect, test } from "@playwright/test";
import { installSupabaseMock } from "./helpers/supabase-mock";

test.use({ viewport: { width: 1366, height: 768 } });

test("diag", async ({ context, page }) => {
  await installSupabaseMock(context);
  await page.goto("/dam/preview", { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(6000);
  const info = await page.evaluate(() => {
    const main = document.querySelector("main")!;
    const sb = document.querySelector('[aria-label="Barra lateral principal"]');
    const el = (q: string) => { const n = document.querySelector(q); if (!n) return null;
      const r = n.getBoundingClientRect(); return { l: Math.round(r.left), r: Math.round(r.right), w: Math.round(r.width) }; };
    const cs = getComputedStyle(main);
    return {
      main: el("main"), aside: el("aside"), nav: el("nav"), sidebar: el('[aria-label="Barra lateral principal"]'),
      sidebarStyles: sb ? { pos: getComputedStyle(sb).position, w: getComputedStyle(sb).width, tr: getComputedStyle(sb).transform, ml: getComputedStyle(sb).marginLeft } : null,
      mainStyles: { ml: cs.marginLeft, w: cs.width, flex: cs.flex },
      rootVars: { sb: getComputedStyle(document.documentElement).getPropertyValue("--app-sidebar") },
      classes: sb?.className.slice(0, 200),
    };
  });
  console.log(JSON.stringify(info, null, 1));
  expect(true).toBe(true);
});
