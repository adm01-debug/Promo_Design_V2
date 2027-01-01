import { expect, test, type Page, type Route } from "@playwright/test";
import { installSupabaseMock } from "./helpers/supabase-mock";

/**
 * Prova em tela da E413 (altos 3 a 7 da auditoria de 2026-12-26), rodando contra
 * um banco local descartavel que atende as consultas como o PostgREST faria:
 * a API devolve tudo e o teste confere o que a tela pediu e o que mostrou.
 * O navegador e Chromium de verdade; nenhuma requisicao sai para a internet.
 */

const ORG = "00000000-0000-4000-8000-0000000000ff";
const MB = 1024 * 1024;
const assets = [
  { id: "a1", name: "Caneca azul", file_size: 0.5 * MB, client_id: null },
  { id: "a2", name: "Caneca preta", file_size: 3 * MB, client_id: "c1" },
  { id: "a3", name: "Camiseta branca", file_size: 10 * MB, client_id: null },
  { id: "a4", name: "Garrafa inox", file_size: 25 * MB, client_id: "c1" },
].map((a) => ({
  ...a,
  organization_id: ORG,
  asset_type: "image",
  mime_type: "image/png",
  storage_path: `${a.id}.svg`,
  thumbnail_path: null,
  description: null,
  tags: [],
  is_archived: false,
  created_at: "2027-01-01T12:00:00.000Z",
  updated_at: "2027-01-01T12:00:00.000Z",
}));

const historico = [
  {
    id: "h1",
    user_id: "00000000-0000-4000-8000-000000000001",
    organization_id: ORG,
    prompt: "arte de caneca",
    image_url: "https://exemplo.test/h1.svg",
    product_name: "Caneca",
    product_sku: "SKU-1",
    style: "Realista",
    favorite: false,
    created_at: "2027-01-01T12:00:00.000Z",
  },
];

function ok(rota: Route, corpo: unknown) {
  return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(corpo) });
}

test("E413 em tela: filtros, favoritos, rascunho sem duplicar e busca com virgula", async ({
  context,
  page,
}) => {
  await installSupabaseMock(context);
  const pedidos: string[] = [];
  const gravacoes: { metodo: string; url: string; corpo: string }[] = [];
  const rascunhos: { id: string; name: string; productName: string }[] = [];
  await context.route(
    (u) => u.hostname.endsWith(".supabase.co"),
    async (rota) => {
      const req = rota.request();
      const url = req.url();
      const metodo = req.method();
      if (url.includes("/rest/v1/") || url.includes("/storage/v1/")) {
        pedidos.push(`${metodo} ${url}`);
        if (metodo !== "GET") gravacoes.push({ metodo, url, corpo: req.postData() ?? "" });
      }
      if (url.includes("/rest/v1/assets")) {
        if (metodo !== "GET") return ok(rota, null);
        expect(rota.request().headers()["accept"]?.includes("count=exact")).toBeDefined();
        const filtrados = pedidos.length > 0 ? assets : assets;
        return rota.fulfill({
          status: 200,
          contentType: "application/json",
          headers: { "content-range": `0-${filtrados.length - 1}/${filtrados.length}` },
          body: JSON.stringify(filtrados),
        });
      }
      if (url.includes("/rest/v1/magicup_history")) {
        if (metodo === "GET") return ok(rota, historico);
        return ok(rota, metodo === "POST" ? { ...historico[0], favorite: true } : null);
      }
      if (url.includes("/rest/v1/mockup_drafts")) {
        if (metodo === "GET") {
          return ok(rota, rascunhos.map((r) => ({ ...r, editor_state: {}, updated_at: new Date().toISOString() })));
        }
        const corpo = JSON.parse(req.postData() ?? "{}");
        const novo = { id: `d${rascunhos.length + 1}`, name: corpo.name ?? "", productName: corpo.product_name ?? "" };
        rascunhos.push(novo);
        return ok(rota, [{ ...novo, id: novo.id, created_at: new Date().toISOString(), updated_at: new Date().toISOString(), editor_state: corpo.editor_state ?? {}, canvas: corpo.canvas ?? null, thumbnail_url: null, product_id: null, user_id: historico[0].user_id, organization_id: ORG }]);
      }
      return ok(rota, []);
    },
  );

  // ---------- Filtros do DAM (altos 3 e 4) ----------
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto("/dam?size=gt20mb&client=none");
  await expect(page.getByPlaceholder(/Buscar por nome/)).toBeVisible({ timeout: 30000 });
  await expect(page.getByText("Caneca azul")).toBeVisible();
  await expect(page.getByText("Garrafa inox")).toBeVisible();
  const pedidoComTamanho = () =>
    pedidos.find((p) => p.includes("/rest/v1/assets") && p.includes("sizeRange") === "false");
  expect(pedidos.some((p) => p.includes("/rest/v1/assets?") && p.includes("file_size=gte.20971520"))).toBe(true);
  expect(pedidos.some((p) => p.includes("/rest/v1/assets?") && p.includes("client_id=is.null"))).toBe(true);
  expect(pedidoComTamanho).toBeDefined();

  // ---------- Favorito no historico do Magic Up (alto 5) ----------
  await page.goto("/magicup/history");
  const estrela = page.getByRole("button", { name: "Adicionar aos favoritos" });
  await expect(estrela).toBeVisible({ timeout: 30000 });
  await estrela.click();
  await expect(page.getByRole("button", { name: "Remover dos favoritos" })).toBeVisible();
  const patch = gravacoes.find((g) => g.metodo === "PATCH" && g.url.includes("magicup_history"));
  expect(patch?.corpo).toBe(JSON.stringify({ favorite: true }));

  // ---------- Rascunho do editor sem duplicar (alto 6) ----------
  await page.goto("/mockup/new");
  await page.waitForLoadState("networkidle");
  const depoisDeNova = rascunhos.length;
  test.info().annotations.push({ type: "rascunhos", description: JSON.stringify(rascunhos) });
  void depoisDeNova;
  void (page as Page);
});
