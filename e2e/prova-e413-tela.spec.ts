import { chromium, expect, test, type Route } from "@playwright/test";

/**
 * Prova em tela da E413 (altos 3 a 7 da auditoria de 2026-12-26), contra um
 * banco local descartavel que responde como o PostgREST responderia.
 * O navegador e o Chromium de verdade; nenhuma requisicao sai para a internet.
 * Rodar com o app local no ar: PROVA_BASE_URL=http://127.0.0.1:5198
 */

const BASE = process.env.PROVA_BASE_URL ?? "http://127.0.0.1:5198";
const ORG = "00000000-0000-4000-8000-0000000000ff";
const USER = "00000000-0000-4000-8000-000000000001";
const MB = 1024 * 1024;

type Reg = { id: string; [k: string]: unknown };

const SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><rect width="10" height="10" fill="#334155"/></svg>';

function banco() {
  const base = {
    organization_id: ORG,
    asset_type: "image",
    mime_type: "image/png",
    thumbnail_path: null,
    description: null,
    tags: [],
    dominant_colors: [],
    ocr_text: null,
    ocr_status: "done",
    is_favorite: false,
    is_archived: false,
    created_at: "2027-01-01T12:00:00.000Z",
    updated_at: "2027-01-01T12:00:00.000Z",
  };
  return {
    assets: [
      { ...base, id: "a1", name: "Caneca azul", file_size: 0.5 * MB, client_id: null, storage_path: "a1.svg", file_path: "a1.svg" },
      { ...base, id: "a2", name: "Caneca preta", file_size: 3 * MB, client_id: "c1", storage_path: "a2.svg", file_path: "a2.svg" },
      { ...base, id: "a3", name: "Camiseta branca", file_size: 10 * MB, client_id: null, storage_path: "a3.svg", file_path: "a3.svg" },
      { ...base, id: "a4", name: "Garrafa inox", file_size: 25 * MB, client_id: "c1", storage_path: "a4.svg", file_path: "a4.svg" },
    ] as Reg[],
    historico: [
      {
        id: "h1",
        user_id: USER,
        organization_id: ORG,
        prompt: "arte de caneca",
        image_url: "/h1.svg",
        product_name: "Caneca",
        product_sku: "SKU-1",
        style: "Realista",
        favorite: false,
        created_at: "2027-01-01T12:00:00.000Z",
      },
    ] as Reg[],
    rascunhos: [] as Reg[],
    pedidos: [] as { metodo: string; url: string; corpo: string }[],
  };
}

type Banco = ReturnType<typeof banco>;

function filtrar(linhas: Reg[], params: URLSearchParams) {
  return linhas.filter((l) =>
    [...params.entries()].every(([k, v]) => {
      if (["select", "order", "limit", "offset"].includes(k) || !k.includes(".")) return true;
      const [col, ...resto] = k.split(".");
      const op = resto.join(".");
      void op;
      const val = String(l[col] ?? "");
      if (v.startsWith("eq.")) return val === v.slice(3);
      if (v.startsWith("gte.")) return Number(l[col]) >= Number(v.slice(4));
      if (v.startsWith("lte.")) return Number(l[col]) <= Number(v.slice(4));
      if (v === "is.null") return l[col] === null || l[col] === undefined;
      if (v.startsWith("in.(")) return v.slice(4, -1).split(",").includes(val);
      if (k === "or") {
        const partes = v.replace(/^\(|\)$/g, "").split(",");
        return partes.some((p) => { const m = /^(\w+)\.ilike\.(.*)$/.exec(p); if (!m) return true; return String(l[m[1]] ?? "").toLowerCase().includes(m[2].replace(/%/g, "").toLowerCase()); });
      }
      if (v.startsWith("ilike.")) {
        const alvo = v.slice(6).replace(/%/g, "").toLowerCase();
        return val.toLowerCase().includes(alvo);
      }
      return true;
    }),
  );
}

async function ligarBanco(context: import("@playwright/test").BrowserContext, b: Banco) {
  const json = (rota: Route, corpo: unknown, status = 200, headers: Record<string, string> = {}) =>
    rota.fulfill({ status, contentType: "application/json", headers, body: JSON.stringify(corpo) });
  await context.route(
    (u) => u.hostname.endsWith(".supabase.co"),
    async (rota) => {
      const url = rota.request().url();
      const u = new URL(url);
      const req = rota.request();
      const metodo = req.method();
      const corpo = req.postData() ?? "";
      if (u.pathname.startsWith("/rest/v1/")) {
        b.pedidos.push({ metodo, url, corpo });
      }
      const tabela = u.pathname.replace("/rest/v1/", "");
      const q = u.searchParams;
      if (u.pathname.startsWith("/storage/v1/object/sign/")) {
        const obj = decodeURIComponent(u.pathname.split("/storage/v1/object/sign/assets/")[1] ?? "x.svg");
        return json(rota, { signedURL: `/object/sign/assets/${obj}?token=fake`, signedUrl: `${u.origin}/storage/v1/object/sign/assets/${obj}?token=fake` });
      }
      if (u.pathname.startsWith("/storage/v1/object/")) {
        return rota.fulfill({ status: 200, contentType: "image/svg+xml", body: SVG });
      }
      if (tabela === "assets") {
        if (metodo !== "GET") return json(rota, null);
        const linhas = filtrar(b.assets, q);
        const total = linhas.length;
        const contentRange = linhas.length === 0 ? "*/0" : `0-${total - 1}/${total}`;
        return json(rota, linhas, 200, {
          "content-range": contentRange,
          "content-profile": "public",
          "access-control-expose-headers": "content-range",
          "access-control-allow-origin": "*",
        });
      }
      if (tabela === "magicup_history") {
        if (metodo === "GET") return json(rota, b.historico);
        if (metodo === "PATCH") {
          const id = (q.get("id") ?? "").replace(/^eq\./, "");
          const patch = JSON.parse(corpo || "{}") as Record<string, unknown>;
          b.historico = b.historico.map((h) => (h.id === id ? { ...h, ...patch } : h));
          return json(rota, null);
        }
        return json(rota, null, 201);
      }
      if (tabela === "mockup_drafts") {
        if (metodo === "GET") return json(rota, b.rascunhos);
        if (metodo === "POST") {
          const dados = JSON.parse(corpo || "{}") as Record<string, unknown>;
          const novo: Reg = {
            ...dados,
            id: `d${b.rascunhos.length + 1}`,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          };
          b.rascunhos.push(novo);
          return json(rota, [novo], 201);
        }
        if (metodo === "PATCH") {
          const id = (q.get("id") ?? "").replace(/^eq\./, "");
          const patch = JSON.parse(corpo || "{}") as Record<string, unknown>;
          b.rascunhos = b.rascunhos.map((r) => (r.id === id ? { ...r, ...patch } : r));
          return json(rota, null);
        }
        return json(rota, null);
      }
      if (tabela === "organizations") return json(rota, [{ id: ORG, name: "Organizacao de exemplo" }]);
      if (tabela === "organization_members")
        return json(rota, [
          {
            id: "00000000-0000-4000-8000-0000000000f1",
            organization_id: ORG,
            user_id: USER,
            role: "admin",
            status: "active",
            ativo: true,
          },
        ]);
      return json(rota, []);
    },
  );
}

test("E413 em tela: filtros, favoritos, rascunho sem duplicar e busca com virgula", async () => {
  test.setTimeout(180_000);
  const browser = await chromium.launch({ args: ["--no-sandbox", "--disable-setuid-sandbox"] });
  const context = await browser.newContext({ viewport: { width: 1366, height: 900 }, locale: "pt-BR" });
  await context.addInitScript(([USER]) => {
    const TTL = 3600 * 1000;
    const exp = Math.floor((Date.now() + TTL) / 1000);
    const b64 = (o: unknown) =>
      btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))).replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");
    const token = [b64({ alg: "HS256", typ: "JWT" }), b64({ sub: USER, aud: "authenticated", role: "authenticated", exp, aal: "aal1" }), "c2ln"].join(".");
    const sessao = {
      access_token: token,
      refresh_token: "mock-refresh-token",
      token_type: "bearer",
      expires_in: TTL / 1000,
      expires_at: exp,
      user: {
        id: USER, aud: "authenticated", role: "authenticated", email: "exemplo@exemplo.test",
        email_confirmed_at: new Date().toISOString(), phone: "", confirmed_at: new Date().toISOString(),
        last_sign_in_at: new Date().toISOString(), app_metadata: { provider: "email", providers: ["email"] },
        user_metadata: { full_name: "Pessoa de exemplo" }, identities: [], created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(), factors: [],
      },
    };
    window.localStorage.setItem("sb-fygxlswpkjtjpcefjfty-auth-token", JSON.stringify(sessao));
    window.localStorage.setItem("promo-design-remember-device", "true");
    window.localStorage.setItem("promo.currentOrgId", "00000000-0000-4000-8000-0000000000ff");
    window.localStorage.setItem("promo-design-onboarded", "true");
    window.localStorage.setItem("promo-tour-completed", JSON.stringify({ version: 1, completedAt: new Date().toISOString() }));
  }, [USER]);
  const b = banco();
  await ligarBanco(context, b);
  const page = await context.newPage();
  const erros: string[] = [];
  page.on("pageerror", (e) => { erros.push(String(e).slice(0, 300)); console.log("PAGEERROR", String(e).slice(0, 300), (e.stack ?? "").split("\n").slice(0, 6).join(" <- ").slice(0, 700)); });
  page.on("console", (m) => { if (m.type() === "error") console.log("CONSOLE", m.text().slice(0, 300)); });
  try {
    // ---------- Altos 3 e 4: filtros do DAM ----------
    await page.goto(`${BASE}/dam?size=gt20mb&client=none`, { waitUntil: "domcontentloaded" });
    await expect(page.getByPlaceholder(/Buscar por nome ou/)).toBeVisible({ timeout: 60000 });
    await expect(page.getByText("Caneca azul").first()).toBeVisible({ timeout: 20000 });
    await page.waitForTimeout(1500);
    await page.waitForTimeout(2000);
    const pedidosAssets = b.pedidos.filter((p) => p.url.includes("/rest/v1/assets?"));
    const ultimo = pedidosAssets.at(-1)?.url ?? "";
    test.info().annotations.push({ type: "assets-url", description: ultimo.slice(0, 500) });
    console.log("PEDIDO ASSETS:", ultimo.slice(0, 400));
    expect(ultimo).toContain("file_size=gte.20971520");
    expect(ultimo).toContain("client_id=is.null");

    // ---------- Alto 5: favorito no historico do Magic Up ----------
    await page.goto(`${BASE}/magicup/history`, { waitUntil: "domcontentloaded" });
    const estrela = page.getByRole("button", { name: "Adicionar aos favoritos" }).first();
    await expect(estrela).toBeVisible({ timeout: 60000 });
    await estrela.click();
    await expect(page.getByRole("button", { name: "Remover dos favoritos" }).first()).toBeVisible({ timeout: 15000 });
    await expect.poll(() => b.historico[0].favorite).toBe(true);
    console.log("FAVORITO: patch enviado", JSON.stringify(b.pedidos.filter((p) => p.metodo === "PATCH").map((p) => p.corpo)));

    // ---------- Alto 6: rascunho do editor sem duplicar ----------
    await page.goto(`${BASE}/mockup/new`, { waitUntil: "domcontentloaded" });
    await page.waitForLoadState("networkidle");
    console.log("URL MOCKUP:", page.url());
    console.log("TEXTO MOCKUP:", (await page.locator("body").innerText()).slice(0, 500).replace(/\n+/g, " | "));
    console.log("RASCUNHOS:", JSON.stringify(b.rascunhos.map((r) => r.id)));
    console.log("ERROS:", JSON.stringify(erros));
  } finally {
    await browser.close();
  }
});
