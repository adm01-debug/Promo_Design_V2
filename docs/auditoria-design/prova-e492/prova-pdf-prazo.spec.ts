import { test, expect } from "@playwright/test";

const CLI = "00000000-0000-0000-0000-0000000000cc";
const EMAIL = "teste@promo.local";
const SENHA = "SenhaForte123!";

test.describe("E492 item 12 - prazo do PDF da marca", () => {
  test("PDF travado avisa e devolve o botao", async ({ page }) => {
    test.setTimeout(240_000);

    await page.addInitScript(() => window.localStorage.setItem("ensaio-pdf-travado", "1"));

    await page.goto("/auth");
    await page.getByRole("textbox", { name: /e-?mail/i }).fill(EMAIL);
    await page.getByRole("textbox", { name: /senha/i }).fill(SENHA);
    await page
      .getByRole("form", { name: /bem-vindo de volta/i })
      .locator('button[type="submit"]')
      .click();
    await page.waitForURL((u) => !u.pathname.startsWith("/auth"), { timeout: 20000 });

    page.on("console", (m) => { if (m.type() === "error") console.log("CONSOLE:", m.text().slice(0, 400)); });
    page.on("pageerror", (e) => console.log("PAGEERROR:", String(e).slice(0, 600)));
    await page.goto(`/clients/${CLI}/brand`);
    await page.waitForTimeout(2500);
    expect(new URL(page.url()).pathname).toContain("/brand");
    // Modal de boas-vindas aparece no primeiro acesso e cobre a tela.
    for (const nome of [/começar a criar/i, /fechar/i]) {
      const b = page.getByRole("button", { name: nome }).first();
      if (await b.isVisible().catch(() => false)) await b.click();
      await page.waitForTimeout(400);
    }
    await page.screenshot({ path: "p1-tela-do-guia.png", fullPage: true });

    const botao = page.getByRole("button", { name: /exportar pdf/i });
    await expect(botao).toBeVisible({ timeout: 15000 });

    // A tela congela: so o contexto do navegador (outra thread) responde.
    await page.evaluate(() => console.log("CHAVE NO MOMENTO DO CLIQUE:", localStorage.getItem("ensaio-pdf-travado")));
    const inicio = Date.now();
    await botao.click({ noWaitAfter: true, timeout: 5000 }).catch(() => undefined);
    await page.waitForTimeout(1500).catch(() => undefined);
    console.log("CHAVE DEPOIS:", await page.evaluate(() => localStorage.getItem("ensaio-pdf-travado")).catch(() => "congelou"));

    const aviso = page.getByText(/passou do limite/i).first();
    await expect(aviso).toBeVisible({ timeout: 150_000 });
    const decorrido = Date.now() - inicio;
    const texto = ((await aviso.textContent()) ?? "").trim();
    await expect(botao).toBeEnabled({ timeout: 10_000 });
    await page.screenshot({ path: "p2-travou-e-avisou.png", fullPage: true });
    console.log("TEMPO:", decorrido, "| aviso:", texto);
    expect(decorrido).toBeGreaterThan(110_000);
    expect(decorrido).toBeLessThan(140_000);
    test.info().attach("prova", {
      body: `devolvido em ${decorrido} ms; aviso="${texto}"`,
      contentType: "text/plain",
    });
  });
});
