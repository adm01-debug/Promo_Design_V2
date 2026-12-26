/**
 * Contrato do `eventos-inbox` — o webhook público da malha de eventos.
 *
 * Este endpoint não usa o envelope de erro de `_shared/validation.ts`: quem valida
 * é o kit `promo-tarefas` (cópia travada por hash, proibido editar), com o
 * `EnvelopeSchema` em zod. Os testes abaixo fixam o que ele responde HOJE para
 * payload válido, campo ausente, tipo incorreto e valor vazio, para que uma
 * mudança de comportamento apareça aqui.
 *
 * O handler exercitado é montado aqui com o mesmo kit e as mesmas variáveis de
 * ambiente que o `index.ts` usa — a pasta `eventos-inbox/` é destino travado no
 * `.promo-tarefas.lock` e não aceita arquivo novo.
 *
 * DIVERGÊNCIA CONHECIDA do padrão 422: falha de schema aqui devolve **400**
 * com `{ erro: "<codigo>" }`, não 422 com `{ error, code, message, fields }`.
 * Alinhar exigiria mexer no kit travado e quebraria os emissores externos
 * (Champions, Gifts, Design, Estoki) — decisão de dono, registrada em
 * REPORT_VALIDATION.md.
 */
import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { cabecalhosAssinados, lerModoAssinatura } from "./_shared/promo-tarefas/assinatura.ts";
import { lerChaves, lerModoEnvelope, todasAsChaves } from "./_shared/promo-tarefas/envelope.ts";
import {
  type CaixaDeEntrada,
  criarHandlerRecebedor,
  type Envelope,
  lerModoContrato,
} from "./_shared/promo-tarefas/eventos.ts";

/**
 * Mesma montagem de `eventos-inbox/index.ts` (que não pode receber arquivo novo:
 * a pasta é destino vendorizado no `.promo-tarefas.lock`). O teste
 * `eventos-inbox: o index.ts le as mesmas variaveis` abaixo garante que as duas
 * não saiam de sincronia.
 */
function criarRecebedor(
  caixa: CaixaDeEntrada,
  env: (nome: string) => string | undefined,
  agoraMs?: () => number,
): (req: Request) => Promise<Response> {
  return criarHandlerRecebedor({
    segredos: todasAsChaves(lerChaves(env("PROMO_EVENTOS_WEBHOOK_SECRETS"))),
    caixa,
    modoContrato: lerModoContrato(env("PROMO_EVENTOS_CONTRATO")),
    modoEnvelope: lerModoEnvelope(env("PROMO_EVENTOS_ENVELOPE")),
    modoAssinatura: lerModoAssinatura(env("PROMO_EVENTOS_ASSINATURA")),
    agoraMs,
  });
}

const SEGREDO = "segredo-de-teste";
const AGORA_MS = 1_767_000_000_000;

function env(extra: Record<string, string> = {}) {
  const base: Record<string, string> = { PROMO_EVENTOS_WEBHOOK_SECRETS: SEGREDO, ...extra };
  return (nome: string) => base[nome];
}

/** Caixa de entrada em memória: nenhum teste toca banco. */
function caixa() {
  const recebidos: Envelope[] = [];
  return {
    recebidos,
    caixa: {
      receber: (e: Envelope) => {
        recebidos.push(e);
        return Promise.resolve(true);
      },
    },
  };
}

async function postar(corpo: unknown, extraEnv: Record<string, string> = {}) {
  const c = caixa();
  const handler = criarRecebedor(c.caixa, env(extraEnv), () => AGORA_MS);
  const texto = typeof corpo === "string" ? corpo : JSON.stringify(corpo);
  const req = new Request("https://edge.test/eventos-inbox", {
    method: "POST",
    headers: await cabecalhosAssinados(SEGREDO, texto, AGORA_MS),
    body: texto,
  });
  const res = await handler(req);
  return { status: res.status, body: await res.json(), recebidos: c.recebidos };
}

const VALIDO = {
  evento_id: "3f2504e0-4f89-11d3-9a0c-0305e82c3301",
  tipo: "os.criada",
  origem: "promo-design",
  ocorrido_em: "2026-12-26T00:00:00Z",
  ids: { os_id: "e1f2a3b4-0000-4000-8000-000000000001" },
  dados: { status: "aberta" },
};

Deno.test("eventos-inbox: envelope valido e aceito e chega na caixa", async () => {
  const { status, body, recebidos } = await postar(VALIDO);
  assertEquals(status, 200);
  assertEquals(body, { ok: true, repetido: false });
  assertEquals(recebidos.length, 1);
  assertEquals(recebidos[0].tipo, "os.criada");
});

Deno.test("eventos-inbox: campo obrigatorio ausente -> recusa citando o campo", async () => {
  const { evento_id: _omitido, ...semId } = VALIDO;
  const { status, body, recebidos } = await postar(semId);
  assertEquals(status, 400);
  assertEquals(body, { erro: "evento_id_invalido" });
  assertEquals(recebidos.length, 0);
});

Deno.test("eventos-inbox: tipo incorreto -> recusa citando o campo", async () => {
  const { status, body } = await postar({ ...VALIDO, tipo: 42 });
  assertEquals(status, 400);
  assertEquals(body, { erro: "tipo_invalido" });
});

Deno.test("eventos-inbox: dados que nao e objeto -> recusa em dados", async () => {
  const { status, body } = await postar({ ...VALIDO, dados: "nao-e-objeto" });
  assertEquals(status, 400);
  assertEquals(body, { erro: "dados_invalidos" });
});

Deno.test("eventos-inbox: valor vazio -> recusa citando o campo", async () => {
  assertEquals((await postar({ ...VALIDO, tipo: "" })).body, { erro: "tipo_invalido" });
  assertEquals((await postar({ ...VALIDO, evento_id: "" })).body, { erro: "evento_id_invalido" });
});

Deno.test("eventos-inbox: data invalida -> recusa em ocorrido_em", async () => {
  const { status, body } = await postar({ ...VALIDO, ocorrido_em: "ontem" });
  assertEquals(status, 400);
  assertEquals(body, { erro: "ocorrido_em_invalido" });
});

Deno.test("eventos-inbox: nome de id fora do contrato -> recusa em ids", async () => {
  const { status, body } = await postar({ ...VALIDO, ids: { osId: "x" } });
  assertEquals(status, 400);
  assertEquals(body, { erro: "ids_invalidos" });
});

Deno.test("eventos-inbox: corpo que nao e JSON -> 400 json_invalido", async () => {
  const { status, body } = await postar("isto-nao-e-json");
  assertEquals(status, 400);
  assertEquals(body, { erro: "json_invalido" });
});

Deno.test("eventos-inbox: toda recusa tem a mesma forma { erro: string }", async () => {
  for (const corpo of [
    { ...VALIDO, tipo: 42 },
    { ...VALIDO, dados: "x" },
    { ...VALIDO, evento_id: "" },
    "nao-e-json",
  ]) {
    const { body } = await postar(corpo);
    assertEquals(Object.keys(body), ["erro"]);
    assertEquals(typeof (body as { erro: unknown }).erro, "string");
  }
});

Deno.test("eventos-inbox: assinatura invalida -> 401 (nao passa pelo schema)", async () => {
  const c = caixa();
  const handler = criarRecebedor(c.caixa, env(), () => AGORA_MS);
  const texto = JSON.stringify(VALIDO);
  const res = await handler(
    new Request("https://edge.test/eventos-inbox", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-timestamp": String(Math.floor(AGORA_MS / 1000)),
        "x-webhook-signature": `sha256=${"0".repeat(64)}`,
      },
      body: texto,
    }),
  );
  assertEquals(res.status, 401);
  await res.body?.cancel();
  assertEquals(c.recebidos.length, 0);
});

// --- Versionamento do envelope (v1 padrao / v2 cobra correlacao) --------------

Deno.test(
  "eventos-inbox v1 (padrao): emissor de hoje, sem correlacao, continua passando",
  async () => {
    const { status } = await postar(VALIDO);
    assertEquals(status, 200);
  },
);

const CORRELACAO = "9f8e7d6c-5b4a-4321-8765-0a1b2c3d4e5f";
/** Envelope que atende v1 e v2 ao mesmo tempo. */
const VALIDO_V2 = { ...VALIDO, versao: 1, correlacao_id: CORRELACAO };

Deno.test("eventos-inbox v2: envelope v1 e recusado com 422 e o motivo por campo", async () => {
  const semCorrelacao = await postar(VALIDO, { PROMO_EVENTOS_ENVELOPE: "v2" });
  assertEquals(semCorrelacao.status, 422);
  assertEquals(semCorrelacao.body, { erro: "correlacao_ausente" });

  const semVersao = await postar(
    { ...VALIDO, correlacao_id: CORRELACAO },
    { PROMO_EVENTOS_ENVELOPE: "v2" },
  );
  assertEquals(semVersao.status, 422);
  assertEquals(semVersao.body, { erro: "contrato_versao_ausente" });

  const { ocorrido_em: _sem, ...semData } = VALIDO_V2;
  const semOcorrido = await postar(semData, { PROMO_EVENTOS_ENVELOPE: "v2" });
  assertEquals(semOcorrido.status, 422);
  assertEquals(semOcorrido.body, { erro: "ocorrido_em_ausente" });

  const semIds = await postar({ ...VALIDO_V2, ids: {} }, { PROMO_EVENTOS_ENVELOPE: "v2" });
  assertEquals(semIds.status, 422);
  assertEquals(semIds.body, { erro: "ids_ausentes" });
});

Deno.test("eventos-inbox v2: envelope completo passa e guarda a correlacao", async () => {
  const r = await postar(VALIDO_V2, { PROMO_EVENTOS_ENVELOPE: "v2" });
  assertEquals(r.status, 200);
  assertEquals(r.recebidos[0].ids.correlacao_id, CORRELACAO);
});

Deno.test(
  "eventos-inbox: compatibilidade retroativa — o payload do v2 tambem passa no v1",
  async () => {
    // Enquanto o v1 esta sendo descontinuado, emissor ja migrado e emissor
    // antigo convivem: o mesmo corpo v2 e aceito nos dois modos, e o corpo v1
    // segue aceito no modo v1.
    assertEquals((await postar(VALIDO_V2)).status, 200);
    assertEquals((await postar(VALIDO_V2, { PROMO_EVENTOS_ENVELOPE: "v2" })).status, 200);
    assertEquals((await postar(VALIDO)).status, 200);
  },
);

Deno.test("eventos-inbox: o index.ts le as mesmas variaveis que este teste monta", async () => {
  // Trava contra dessincronia: se o index.ts (vendorizado) passar a ler outra
  // variavel, este teste para de representar o endpoint e precisa ser revisto.
  const src = await Deno.readTextFile(
    new URL("./eventos-inbox/index.ts", import.meta.url).pathname,
  );
  for (const nome of [
    "PROMO_EVENTOS_WEBHOOK_SECRETS",
    "PROMO_EVENTOS_CONTRATO",
    "PROMO_EVENTOS_ENVELOPE",
    "PROMO_EVENTOS_ASSINATURA",
  ]) {
    assertEquals(src.includes(nome), true, `index.ts nao le mais ${nome}`);
  }
  assertEquals(src.includes("criarHandlerRecebedor"), true, "index.ts nao usa mais o kit");
});
