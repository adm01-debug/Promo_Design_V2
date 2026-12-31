import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { installSupabaseMock } from "./helpers/supabase-mock";

/**
 * E149 — nenhuma tela pode rolar para o lado nem cortar controle.
 * Roda em tres larguras; o job e2e do CI roda tudo que esta em e2e/.
 */

const LARGURAS = [
  { nome: "375", width: 375, height: 812, isMobile: true, hasTouch: true },
  { nome: "1366", width: 1366, height: 768, isMobile: false, hasTouch: false },
  { nome: "1920", width: 1920, height: 1080, isMobile: false, hasTouch: false },
];

// Rotas publicas primeiro: nao dependem de sessao.
const ROTAS = [
  "/auth",
  "/reset-password",
  "/mockup/approve/exemplo-de-token",
  "/brand/public/exemplo-de-token",
  "/",
  "/dashboard/widgets",
  "/dashboard/analytics",
  "/mockup/new",
  "/mockup/drafts",
  "/mockup/templates",
  "/mockup/compare",
  "/mockup/history",
  "/mockup/editor",
  "/mockup/service-order",
  "/mockup/service-orders",
  "/mockup/service-dashboard",
  "/catalog",
  "/magicup/generate",
  "/magicup/prompts",
  "/magicup/history",
  "/magicup/favorites",
  "/magicup/styles",
  "/magicup/jobs",
  "/video/new",
  "/video/moodboard",
  "/video/photodump",
  "/video/cinema",
  "/video/inspiration",
  "/video/characters",
  "/video/history",
  "/settings",
  "/organization",
  "/organization/archived",
  "/clients",
  "/dam",
  "/dam/collections",
  "/dam/trash",
  "/dam/preview",
  "/integrations",
  "/audit",
  "/audit/event/exemplo",
  "/docs",
  "/docs/padrao",
  "/rota-que-nao-existe",
];

const REDIRECIONAM = ["/mockup", "/magicup", "/video", "/video/gallery", "/templates", "/editor"];

function rotasDoApp(): string[] {
  const fonte = readFileSync(resolve(process.cwd(), "src/App.tsx"), "utf8");
  return [...fonte.matchAll(/<Route\s+path="([^"]+)"/g)]
    .map((m) => m[1])
    .filter((p) => p !== "*" && !REDIRECIONAM.includes(p) && !p.includes(":"));
}

async function esperarTela(page: Page, rota: string) {
  await page.waitForLoadState("domcontentloaded");
  // A tela so esta pronta quando o Suspense sai do carregamento.
  await page.waitForFunction(() => document.body.innerText.trim().length > 0, undefined, {
    timeout: 20000,
  });
  await expect(page.locator("main, body").first()).toBeVisible();
  if (rota !== "/auth" && rota !== "/reset-password") {
    await page.waitForTimeout(150);
  }
}

async function problemasDeLayout(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const problemas: string[] = [];
    const largura = window.innerWidth;

    if (document.documentElement.scrollWidth > largura) {
      problemas.push(
        `rolagem lateral: conteudo ${document.documentElement.scrollWidth}px > tela ${largura}px`,
      );
    }

    const rolavel = (el: Element): boolean => {
      let pai: Element | null = el.parentElement;
      while (pai && pai !== document.documentElement) {
        const est = getComputedStyle(pai);
        if (est.overflowX === "auto" || est.overflowX === "scroll") return true;
        pai = pai.parentElement;
      }
      return false;
    };

    const controles = document.querySelectorAll(
      "button, a[href], input, select, textarea, [role=button]",
    );
    for (const el of Array.from(controles)) {
      const caixa = el.getBoundingClientRect();
      const est = getComputedStyle(el);
      if (est.visibility === "hidden" || est.display === "none") continue;
      if (caixa.width <= 4 || caixa.height <= 4) continue;
      if (caixa.bottom < 0 || caixa.top > window.innerHeight * 3) continue;
      if (rolavel(el)) continue;
      if (caixa.left < -1 || caixa.right > largura + 1) {
        const texto = (el.textContent ?? el.getAttribute("aria-label") ?? el.tagName)
          .trim()
          .slice(0, 40);
        problemas.push(
          `controle fora da tela: ${texto} [${Math.round(caixa.left)}, ${Math.round(caixa.right)}]`,
        );
      }
    }
    return problemas.slice(0, 5);
  });
}

for (const largura of LARGURAS) {
  test.describe(`largura ${largura.nome}px`, () => {
    test.use({
      viewport: { width: largura.width, height: largura.height },
      isMobile: largura.isMobile,
      hasTouch: largura.hasTouch,
    });

    for (const rota of ROTAS) {
      test(`${rota} sem rolagem lateral e sem corte`, async ({ context, page }) => {
        await installSupabaseMock(context);
        await page.goto(rota, { waitUntil: "domcontentloaded" });
        await esperarTela(page, rota);
        const problemas = await problemasDeLayout(page);
        expect(problemas, `${rota} em ${largura.width}px: ${problemas.join(" | ")}`).toEqual([]);
      });
    }
  });
}

/**
 * E010 — o recuo do conteudo nao pode depender do tema.
 *
 * --app-sidebar so existia no tema claro; no escuro (o padrao) o margin-left do
 * main ficava sem valor e virava 0, e ~240 px de cada tela ficavam sob o menu.
 */
test.describe("recuo do menu", () => {
  for (const tema of ["dark", "light"] as const) {
    for (const largura of LARGURAS.filter((l) => !l.isMobile)) {
      test.describe(`${tema} em ${largura.nome}px`, () => {
        test.use({
          viewport: { width: largura.width, height: largura.height },
          isMobile: largura.isMobile,
          hasTouch: largura.hasTouch,
        });

        test(`${tema} em ${largura.nome}px: o conteudo comeca depois do menu aberto`, async ({
          context,
          page,
        }) => {
          await installSupabaseMock(context);
          await page.goto("/dashboard/analytics", { waitUntil: "domcontentloaded" });
          await esperarTela(page, "/dashboard/analytics");
          await page.evaluate((t) => {
            window.localStorage.setItem("mockstudio-theme", t);
            document.documentElement.classList.toggle("dark", t === "dark");
            document.documentElement.classList.toggle("light", t === "light");
          }, tema);
          await page.waitForTimeout(100);

          const medidas = await page.evaluate(() => {
            const menu = document.querySelector("aside");
            const main = document.getElementById("main-content");
            if (!menu || !main) return null;
            return {
              menuDireita: menu.getBoundingClientRect().right,
              mainEsquerda: main.getBoundingClientRect().left,
              recuo: getComputedStyle(main).marginLeft,
            };
          });

          if (!medidas) {
            const diag = await page.evaluate(() => ({
              url: location.pathname,
              asides: document.querySelectorAll("aside").length,
              mains: document.querySelectorAll("main").length,
              mainContent: !!document.getElementById("main-content"),
              recuo: getComputedStyle(document.querySelector("main") ?? document.body).marginLeft,
              texto: document.body.innerText.slice(0, 80),
            }));
            console.log("DIAG", JSON.stringify(diag));
          }
          expect(medidas, "menu aberto e main visiveis").not.toBeNull();
          expect(medidas!.recuo, "o recuo do conteudo tem valor").not.toBe("0px");
          expect(
            medidas!.mainEsquerda,
            `main em ${medidas!.mainEsquerda}px x menu termina em ${medidas!.menuDireita}px`,
          ).toBeGreaterThanOrEqual(medidas!.menuDireita);
        });
      });
    }
  }
});

test.describe("lista de rotas", () => {
  test("toda rota do App.tsx esta coberta", () => {
    const cobertas = new Set([
      ...ROTAS.map((r) => r.replace(/\/exemplo.*$/, "")),
      "/mockup/approve/:token",
      "/brand/public/:token",
      "/clients/:clientId/brand",
      "/clients/:clientId/brand/history",
      "/audit/event/:eventId",
    ]);
    const faltando = rotasDoApp().filter((rota) => !cobertas.has(rota));
    expect(faltando, `rotas sem caso de largura: ${faltando.join(", ")}`).toEqual([]);
  });
});
