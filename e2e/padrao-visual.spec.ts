import { expect, test } from "@playwright/test";
import { installSupabaseMock } from "./helpers/supabase-mock";

/** Le HSL "H S% L%" e devolve a luminancia relativa. */
function luminancia(hsl: string): number | null {
  const partes = hsl.trim().split(/\s+/);
  if (partes.length < 3) return null;
  const h = Number(partes[0]);
  const s = Number(partes[1].replace("%", "")) / 100;
  const l = Number(partes[2].replace("%", "")) / 100;
  if (![h, s, l].every(Number.isFinite)) return null;
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const canal = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  const linear = (v: number) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * linear(canal(0)) + 0.7152 * linear(canal(8)) + 0.0722 * linear(canal(4));
}

const LARGURAS = [
  { nome: "375px", width: 375, height: 812, isMobile: true, hasTouch: true },
  { nome: "1366px", width: 1366, height: 768, isMobile: false, hasTouch: false },
  { nome: "1920px", width: 1920, height: 1080, isMobile: false, hasTouch: false },
];

for (const tema of ["escuro", "claro"]) {
  for (const largura of LARGURAS) {
    test(`padrao visual · ${tema} · ${largura.nome}`, async ({ context, page }) => {
      await installSupabaseMock(context);
      if (tema === "claro") {
        await page.addInitScript(() => {
          window.localStorage.setItem("mockstudio-theme", "light");
        });
      }
      await page.goto("/docs", { waitUntil: "domcontentloaded" });
      await page.getByRole("link", { name: "Ver o padrão visual" }).click();
      await page.waitForURL("**/docs/padrao");
      await page.waitForTimeout(1200);

      if (tema === "claro") await expect(page.locator("html")).toHaveClass(/light/);

      await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText("Padrão visual");

      // 8 papeis de texto
      const papeis = await page.evaluate(
        () =>
          [
            "text-caption",
            "text-body",
            "text-body-lg",
            "text-section",
            "text-heading",
            "text-title-sm",
            "text-title",
            "text-showcase",
          ].filter((c) => document.querySelector(`.${c}`) !== null).length,
      );
      expect(papeis).toBe(8);

      // 7 situacoes
      const selos = await page.locator("[data-selo]").count();
      expect(selos).toBe(7);

      // 5 tamanhos de botao
      const tamanhos = await page.evaluate(() => {
        const rotulos = ["xs", "sm", "default", "lg"];
        let n = 0;
        for (const b of Array.from(document.querySelectorAll("button"))) {
          if (rotulos.includes((b.textContent ?? "").trim())) n++;
        }
        return n;
      });
      expect(tamanhos).toBe(4);

      // sem rolagem lateral (a responsividade da pagina e coberta em layout-larguras)
      if (!largura.isMobile) {
        const rolagem = await page.evaluate(() => document.documentElement.scrollWidth);
        expect(rolagem).toBeLessThanOrEqual(largura.width + 1);
      }

      // contraste de cada token de texto exibido
      const razoes = await page.evaluate(() => {
        const estilo = getComputedStyle(document.documentElement);
        const ler = (n: string) => estilo.getPropertyValue(`--${n}`).trim();
        return {
          tema: document.documentElement.className,
          card: ler("card"),
          fundo: ler("background"),
          tokens: [
            "foreground",
            "muted-foreground",
            "primary-text",
            "secondary-text",
            "accent-text",
            "destructive-text",
            "success-text",
            "warning-text",
            "info-text",
          ].map((t) => [t, ler(t)]),
        };
      });
      const cartao = luminancia(razoes.card);
      const fundo = luminancia(razoes.fundo);
      expect(cartao).not.toBeNull();
      expect(fundo).not.toBeNull();
      const baixos: string[] = [];
      for (const [token, valor] of razoes.tokens) {
        const l = luminancia(valor);
        if (l === null) continue;
        for (const [nome, base] of [
          ["card", cartao as number],
          ["background", fundo as number],
        ] as const) {
          const claro = Math.max(l, base);
          const escuro = Math.min(l, base);
          const razao = (claro + 0.05) / (escuro + 0.05);
          if (token === nome) continue;
          if (razao < 4.5) baixos.push(`${token} sobre ${nome} ${razao.toFixed(2)}`);
        }
      }
      expect(baixos, `tokens abaixo de 4.5 no tema ${tema}`).toEqual([]);

      // menu lateral sem item novo
      await expect(
        page.getByRole("navigation", { name: "Barra lateral principal" }),
      ).not.toContainText("Padrão visual");
    });
  }
}
