/** Sessão conferida pelo servidor de login, com o cliente real e um servidor de teste. */
import { assertEquals, assertRejects } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { usuarioDaSessao } from "./sessao.ts";

const ATIVO = "11111111-1111-4111-8111-111111111111";
const REMOVIDO = "22222222-2222-4222-8222-222222222222";
const SEGREDO = "segredo-so-do-teste";

const b64url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
const texto = (v: unknown) => b64url(new TextEncoder().encode(JSON.stringify(v)));

async function assinatura(conteudo: string, segredo: string): Promise<string> {
  const chave = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(segredo),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const bytes = await crypto.subtle.sign("HMAC", chave, new TextEncoder().encode(conteudo));
  return b64url(new Uint8Array(bytes));
}

async function sessao(sub: string, validade = 3600, segredo = SEGREDO): Promise<string> {
  const exp = Math.floor(Date.now() / 1000) + validade;
  const conteudo = `${texto({ alg: "HS256", typ: "JWT" })}.${texto({ sub, exp })}`;
  return `${conteudo}.${await assinatura(conteudo, segredo)}`;
}

/** Responde `/auth/v1/user` como o servidor de login: assinatura, validade e conta ativa. */
async function comServidorDeLogin(
  caso: (login: Parameters<typeof usuarioDaSessao>[0]) => Promise<void>,
  fora = false,
) {
  const servidor = Deno.serve({ port: 0, onListen: () => {} }, async (req) => {
    if (fora) return new Response("{}", { status: 503 });
    const recusa = (msg: string) =>
      Response.json({ code: 403, error_code: "bad_jwt", msg }, { status: 403 });
    const [cabeca, corpo, selo] = (req.headers.get("authorization") ?? "").slice(7).split(".");
    if (!selo || (await assinatura(`${cabeca}.${corpo}`, SEGREDO)) !== selo) {
      return recusa("invalid signature");
    }
    const { sub, exp } = JSON.parse(atob(corpo));
    if (exp < Date.now() / 1000) return recusa("token is expired");
    if (sub !== ATIVO) return recusa("User from sub claim in JWT does not exist");
    return Response.json({ id: sub, aud: "authenticated" });
  });
  try {
    const url = `http://127.0.0.1:${(servidor.addr as Deno.NetAddr).port}`;
    const sb = createClient(url, "chave-de-teste", {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    await caso(sb.auth);
  } finally {
    await servidor.shutdown();
  }
}

Deno.test("sessão válida devolve o usuário confirmado pelo servidor", () =>
  comServidorDeLogin(async (login) => {
    assertEquals(await usuarioDaSessao(login, `Bearer ${await sessao(ATIVO)}`), ATIVO);
  }),
);

Deno.test("sessão que o servidor não confirma não identifica ninguém", () =>
  comServidorDeLogin(async (login) => {
    const recusados = {
      "sem assinatura": `Bearer ${texto({ alg: "none" })}.${texto({ sub: ATIVO })}.`,
      "assinatura qualquer": `Bearer ${texto({ alg: "HS256" })}.${texto({ sub: ATIVO })}.sig`,
      "outro segredo": `Bearer ${await sessao(ATIVO, 3600, "outro")}`,
      vencida: `Bearer ${await sessao(ATIVO, -60)}`,
      "conta removida": `Bearer ${await sessao(REMOVIDO)}`,
      "texto solto": "Bearer abc",
      "sem Bearer": await sessao(ATIVO),
      vazio: "",
      ausente: null,
    };
    for (const [caso, cabecalho] of Object.entries(recusados)) {
      assertEquals(await usuarioDaSessao(login, cabecalho), null, caso);
    }
  }),
);

Deno.test("servidor de login fora do ar é falha, não falta de permissão", () =>
  comServidorDeLogin(async (login) => {
    const cabecalho = `Bearer ${await sessao(ATIVO)}`;
    await assertRejects(() => usuarioDaSessao(login, cabecalho), Error, "indisponivel");
  }, true),
);
