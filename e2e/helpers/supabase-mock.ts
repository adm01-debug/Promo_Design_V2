import type { BrowserContext } from "@playwright/test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

/**
 * Deixa a tela abrir sem banco: sessao falsa no storage e resposta local para
 * tudo que iria para o Supabase (auth, rest, storage, functions e realtime).
 * Nenhuma requisicao chega ao projeto real; os dados sao inventados.
 */

/**
 * Chave de storage do supabase-js: `sb-<primeiro rotulo do host>-auth-token`.
 * Com VITE_SUPABASE_URL=https://fygxlswpkjtjpcefjfty.supabase.co e
 * `sb-fygxlswpkjtjpcefjfty-auth-token`; com um Supabase local em
 * 127.0.0.1:54421 e `sb-127-auth-token`. Errar a chave deixa o SDK sem sessao
 * e todo teste autenticado cai em /auth.
 */
export function chaveDeSessao(): string {
  const doEnv = (arquivo: string): string | undefined => {
    try {
      const texto = readFileSync(resolve(process.cwd(), arquivo), "utf8");
      return /^VITE_SUPABASE_URL=(.+)$/m
        .exec(texto)?.[1]
        ?.trim()
        .replace(/^["']|["']$/g, "");
    } catch {
      return undefined;
    }
  };
  // O Vite carrega .env.local por cima de .env: mesma ordem aqui.
  const url = doEnv(".env.local") ?? doEnv(".env") ?? "https://fygxlswpkjtjpcefjfty.supabase.co";
  return `sb-${new URL(url).hostname.split(".")[0]}-auth-token`;
}

export const AUTH_KEY = chaveDeSessao();
const USER_ID = "00000000-0000-4000-8000-000000000001";

const NOMES_LONGOS = [
  "Caneca de porcelana personalizada com alca reforcada e acabamento fosco premium",
  "Camiseta em algodao penteado com estampa em silk de tres cores e gola dupla",
  "Garrafa termica inox 500 ml com tampa rosqueavel e gravacao a laser",
  "Ecobag de algodao cru com alca reforcada e impressao em um lado",
  "Agenda executiva em couro sintetico com elasti co e marcador de pagina",
  "Copo de vidro duplo com fundo de bambu e caixa individual de presente",
  "Moleskine capa dura com bolso interno e faixa elastica para fechamento",
  "Chaveiro em metal escovado com corrente e pingente redondo gravado",
  "Bolsa termica em napa com ziper duplo e bolso frontal para documentos",
  "Caderneta de campo em papel reciclado com capa maleavel e costura aparente",
  "Capa de celular em silicone fosco com borda elevada e botoes metalicos",
  "Luminaria de mesa em bambu com LED dimerizavel e base giratoria",
];

const ORG_ID = "00000000-0000-4000-8000-0000000000ff";

// A organizacao precisa existir: sem ela as telas mostram "selecione uma
// organizacao" e nenhum conteudo abre.
const MEMBERSHIPS = [
  {
    id: "00000000-0000-4000-8000-0000000000f1",
    organization_id: ORG_ID,
    user_id: USER_ID,
    role: "owner",
    created_at: new Date(2026, 0, 1).toISOString(),
    organizations: {
      id: ORG_ID,
      name: "Organizacao de exemplo",
      slug: "organizacao-de-exemplo",
      created_by: USER_ID,
      created_at: new Date(2026, 0, 1).toISOString(),
    },
  },
];

const TABELAS: Record<string, Record<string, unknown>> = {
  dam_assets: {
    id: "00000000-0000-4000-8000-0000000000c1",
    organization_id: ORG_ID,
    name: "Logo principal",
    file_name: "logo-principal.png",
    display_title: "Logo principal",
    description: "Ativo de exemplo",
    asset_type: "logo",
    mime_type: "image/png",
    file_size: 2048,
    storage_path: "org/logo-principal.png",
    tags: ["exemplo", "marca"],
    dominant_colors: ["#334155"],
    ocr_text: null,
    metadata: {},
    width: 120,
    height: 90,
    version: 1,
    client_id: null,
    parent_asset_id: null,
    is_archived: false,
    created_by: USER_ID,
    created_at: new Date(2025, 0, 2).toISOString(),
    updated_at: new Date(2025, 0, 2).toISOString(),
  },
  products: { id: "00000000-0000-4000-8000-0000000000a1", name: "Produto de exemplo" },
  clients: { id: "00000000-0000-4000-8000-0000000000b1", name: "Cliente de exemplo" },
  service_orders: {
    id: "00000000-0000-4000-8000-0000000000c1",
    os_number: "OS-0001",
    code: "OS-0001",
    client_name: "Cliente de exemplo",
  },
  os_webhook_queue: {
    event_id: "00000000-0000-4000-8000-0000000000e1",
    event: "os.created",
    attempts: 0,
    last_error: null,
    delivered_at: null,
  },
  organizations: { id: USER_ID, name: "Organizacao de exemplo" },
};

function linhas(tabela: string): Record<string, unknown>[] {
  if (tabela === "organization_members") return MEMBERSHIPS;
  const base = TABELAS[tabela] ?? { id: USER_ID };
  return NOMES_LONGOS.map((nome, i) => ({
    ...base,
    id: `00000000-0000-4000-8000-${String(i).padStart(12, "0")}`,
    name: nome,
    title: nome,
    status: "aberta",
    created_at: new Date(2026, 0, i + 1).toISOString(),
    updated_at: new Date(2026, 0, i + 1).toISOString(),
    // campos que o app le como nao-nulos (fila de webhooks da OS)
    ...(tabela === "os_webhook_queue"
      ? {
          event_id: `00000000-0000-4000-8000-${String(i).padStart(12, "0")}e1`,
          os_id: "00000000-0000-4000-8000-0000000000c1",
          status: i % 2 === 0 ? "pending" : "delivered",
          next_attempt_at: new Date(2026, 0, i + 2).toISOString(),
        }
      : {}),
  }));
}

function tabelaDaUrl(url: string): string {
  const m = url.match(/\/rest\/v1\/([^?/]+)/);
  return m ? decodeURIComponent(m[1]) : "desconhecida";
}

function json(corpo: unknown): { status: number; contentType: string; body: string } {
  return { status: 200, contentType: "application/json", body: JSON.stringify(corpo) };
}

const SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="90"><rect width="120" height="90" fill="#334155"/><text x="60" y="50" font-size="12" fill="#e2e8f0" text-anchor="middle">exemplo</text></svg>`;

/** Instala a sessao falsa e as respostas locais. Chame antes do `page.goto`. */
export async function installSupabaseMock(
  context: BrowserContext,
  opcoes: { tema?: "dark" | "light" } = {},
): Promise<void> {
  const sessao = {
    // JWT de verdade (assinatura falsa): o SDK e o mfa leem o payload.
    access_token:
      "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIwMDAwMDAwMC0wMDAwLTQwMDAtODAwMC0wMDAwMDAwMDAwMDEiLCJhdWQiOiJhdXRoZW50aWNhdGVkIiwicm9sZSI6ImF1dGhlbnRpY2F0ZWQiLCJhYWwiOiJhYWwxIiwiZXhwIjoxOTgzODEyOTk2LCJpYXQiOjE3MDAwMDAwMDB9.5ptrQT4OJ2_N1dNnU2zk15sU6wp2hVf4SwdjFV23JZY",
    refresh_token: "mock-refresh-token",
    token_type: "bearer",
    expires_in: 3600,
    expires_at: Math.floor(Date.now() / 1000) + 3600,
    user: {
      id: USER_ID,
      aud: "authenticated",
      role: "authenticated",
      email: "exemplo@exemplo.test",
      email_confirmed_at: new Date().toISOString(),
      phone: "",
      confirmed_at: new Date().toISOString(),
      last_sign_in_at: new Date().toISOString(),
      app_metadata: { provider: "email", providers: ["email"] },
      user_metadata: { full_name: "Pessoa de exemplo" },
      identities: [],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
  };

  await context.addInitScript(
    ([chave, valor, tema]) => {
      window.sessionStorage.setItem(chave, valor);
      if (tema) window.localStorage.setItem("mockstudio-theme", tema);
      window.localStorage.setItem("promo.currentOrgId", "00000000-0000-4000-8000-0000000000ff");
      window.localStorage.setItem("promo-design-onboarded", "true");
      window.localStorage.setItem(
        "promo-tour-completed",
        JSON.stringify({ version: 1, completedAt: new Date().toISOString() }),
      );
    },
    [AUTH_KEY, JSON.stringify(sessao), opcoes.tema ?? ""],
  );

  const responder = async (url: string, metodo: string) => {
    if (url.includes("/auth/v1/")) {
      if (url.includes("/auth/v1/user")) return json(sessao.user);
      if (url.includes("/auth/v1/logout"))
        return { status: 204, contentType: "text/plain", body: "" };
      return json(sessao);
    }
    if (url.includes("/storage/v1/object/")) {
      return { status: 200, contentType: "image/svg+xml", body: SVG };
    }
    if (url.includes("/rest/v1/")) {
      const tabela = tabelaDaUrl(url);
      if (metodo === "GET") return json(linhas(tabela));
      return json({ ...linhas(tabela)[0] });
    }
    if (url.includes("/functions/v1/")) return json({ ok: true, data: [] });
    return null;
  };

  // Qualquer outra chamada externa e bloqueada; fontes continuam liberadas.
  await context.route("**/*", async (rota) => {
    const url = rota.request().url();
    if (!url.startsWith("http")) return rota.continue();
    let host: string;
    try {
      host = new URL(url).host;
    } catch {
      return rota.continue();
    }
    // 127.0.0.1 e "local" para o app, mas pode ser o Supabase local
    // (.env.local): a rota do Supabase (registrada depois, tem prioridade)
    // atende esse; aqui o resto de 127.0.0.1 segue para o dev server.
    const local = host.startsWith("localhost") || new URL(url).hostname === "127.0.0.1";
    const fonte = /fonts\.(googleapis|gstatic)\.com$/.test(host);
    if (local || fonte) return rota.continue();
    return rota.abort();
  });
  // A URL do projeto vem do .env.local: pode ser o projeto real ou um
  // Supabase local (127.0.0.1:54421). O padrao cobre os dois. Num host
  // 127.0.0.1 o path decide: so os caminhos da API sao do Supabase; o
  // documento e os modulos do app (qualquer que seja a porta) seguem para o
  // dev server, senao a tela vira o JSON "[]" da resposta do mock.
  const CAMINHOS_SUPABASE = /^\/(rest|auth|storage|realtime|functions)\/v1\//;
  const ehSupabase = (url: string): boolean => {
    try {
      const { hostname, pathname } = new URL(url);
      if (hostname.endsWith(".supabase.co")) return true;
      return hostname === "127.0.0.1" && CAMINHOS_SUPABASE.test(pathname);
    } catch {
      return false;
    }
  };
  await context.route(
    (url) => ehSupabase(url.href),
    async (rota) => {
      const resposta = await responder(rota.request().url(), rota.request().method());
      if (!resposta) return rota.fulfill(json([]));
      return rota.fulfill(resposta);
    },
  );

  // Em modo dev as Edge Functions saem pelo proprio endereco do app.
  await context.route("**/functions/v1/**", async (rota) => {
    const resposta = await responder(rota.request().url(), rota.request().method());
    if (!resposta) return rota.fulfill(json({ ok: true }));
    return rota.fulfill(resposta);
  });

  // Tempo real: aceita a conexao e nao envia nada.
  await context.routeWebSocket("**/realtime/v1/**", (ws) => {
    ws.onMessage(() => undefined);
  });
}
