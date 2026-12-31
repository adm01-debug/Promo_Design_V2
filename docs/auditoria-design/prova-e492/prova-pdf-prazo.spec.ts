import { test, expect } from "@playwright/test";

const CLI = "00000000-0000-0000-0000-0000000000cc";
const EMAIL = "teste@promo.local";
const SENHA = "SenhaForte123!";

test.describe("E492 item 12 - prazo do PDF da marca", () => {
  test("PDF travado avisa e devolve o botao", async ({ page }) => {
    test.setTimeout(240_000);

    // Trava o construtor do jsPDF antes de qualquer modulo carregar.
    await page.addInitScript(() => {
      (window as unknown as { __TRAVAR_PDF__?: boolean }).__TRAVAR_PDF__ = true;
    });
    await page.route("**/jspdf*", async (route) => {
      const resp = await route.fetch();
      let corpo = await resp.text();
      const antes = corpo;
      corpo = corpo.replace(
        /class jsPDF \{/g,
        "class jsPDF { constructor(...a){ if(window.__TRAVAR_PDF__){ while(true){} } }",
      );
      await route.fulfill({ response: resp, body: corpo });
      test.info().annotations.push({ type: "trava", description: antes === corpo ? "NAO APLICADA" : "aplicada" });
    });

    await page.goto("/auth");
    await page.getByRole("textbox", { name: /e-?mail/i }).fill(EMAIL);
    await page.getByRole("textbox", { name: /senha/i }).fill(SENHA);
    await page
      .getByRole("form", { name: /bem-vindo de volta/i })
      .locator('button[type="submit"]')
      .click();
    await page.waitForURL((u) => !u.pathname.startsWith("/auth"), { timeout: 20000 });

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

    const inicio = Date.now();
    await botao.click();
    await page.waitForTimeout(300);
    const durante = await botao.isDisabled();
    await page.screenshot({ path: "p2-gerando.png", fullPage: true });

    // O prazo tem de devolver o botao e avisar, em vez de travar para sempre.
    await expect(botao).toBeEnabled({ timeout: 130_000 });
    const decorrido = Date.now() - inicio;
    await page.screenshot({ path: "p3-devolvido.png", fullPage: true });

    const aviso = page.getByText(/passou do limite|Não foi possível gerar o PDF/i).first();
    await expect(aviso).toBeVisible({ timeout: 10000 });
    const texto = (await aviso.textContent()) ?? "";
    expect(decorrido).toBeGreaterThan(110_000);
    expect(decorrido).toBeLessThan(140_000);
    test.info().attach("prova", {
      body: `botao desabilitado durante=${durante}; devolvido em ${decorrido} ms; aviso="${texto.trim()}"`,
      contentType: "text/plain",
    });
  });
});
