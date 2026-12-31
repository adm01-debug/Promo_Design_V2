import { test } from "@playwright/test";
import { installSupabaseMock } from "./helpers/supabase-mock";

test.describe("probe", () => {
  test.use({ viewport: { width: 1366, height: 768 }, isMobile: false, hasTouch: false });
  test("quem chama auth", async ({ context, page }) => {
    await installSupabaseMock(context);
    page.on("request", (r) => { if (r.url().includes("/auth/v1/")) console.log("REQ", r.method(), r.url()); });
    page.on("response", async (r) => {
      if (r.url().includes("/auth/v1/")) console.log("RES", r.status(), r.url(), (await r.text()).slice(0, 80));
    });
    page.on("pageerror", (e) => console.log("PAGEERR", e.message.slice(0, 160)));
    await page.goto("/dashboard/analytics", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(2500);
    console.log("URL", await page.evaluate(() => location.pathname));
  });
});
