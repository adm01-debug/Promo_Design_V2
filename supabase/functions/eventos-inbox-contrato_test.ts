/**
 * Contrato do `eventos-inbox` — o webhook público da malha de eventos.
 *
 * Quem valida é o kit `promo-tarefas` (cópia travada por hash, proibido editar),
 * com o `EnvelopeSchema` em zod. A partir do kit 0.22.0 a recusa de schema sai
 * em **422** no formato único do kit — `{ erro, codigo, mensagem, campos[] }` —,
 * que é o mesmo contrato de `_shared/validation.ts` com as chaves em PT-BR
 * (`erro`/`codigo`/`mensagem`/`campos` no lugar de
 * `error`/`code`/`message`/`fields`) e `erro` preservado para quem já lia
 * `corpo.erro`. Os testes abaixo fixam isso para payload válido, campo ausente,
 * tipo incorreto e valor vazio.
 *
 * O handler exercitado é montado aqui com o mesmo kit e as mesmas variáveis de
 * ambiente que o `index.ts` usa — a pasta `eventos-inbox/` é destino travado no
 * `.promo-tarefas.lock` e não aceita arquivo novo.
 *
 * Continua em **400** só o corpo que nem JSON é (erro de sintaxe, antes do
 * schema), igual às outras 13 functions.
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
import { lerData } from "./_shared/promo-tarefas/versionamento.ts";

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
    sunsetEnvelopeV1: lerData(env("PROMO_EVENTOS_ENVELOPE_SUNSET")),
    modoAssinatura: lerModoAssinatura(env("PROMO_EVENTOS_ASSINATURA")),
    agoraMs,
  });
}

/** Formato único da recusa no kit (chaves em PT-BR). */
interface Recusa {
  erro: string;
  codigo: string;
  mensagem: string;
  campos: Array<{ campo: string; motivo: string; mensagem: string }>;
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
  const headers: Record<string, string> = {};
  res.headers.forEach((valor, nome) => {
    headers[nome] = valor;
  });
  return { status: res.status, body: await res.json(), headers, recebidos: c.recebidos };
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

Deno.test("eventos-inbox: campo obrigatorio ausente -> 422 citando o campo", async () => {
  const { evento_id: _omitido, ...semId } = VALIDO;
  const { status, body, recebidos } = await postar(semId);
  assertEquals(status, 422);
  const b = body as Recusa;
  assertEquals(b.erro, "evento_id_invalido");
  assertEquals(b.codigo, "evento_id_invalido");
  assertEquals(b.campos, [
    { campo: "evento_id", motivo: "obrigatorio", mensagem: "campo obrigatório ausente" },
  ]);
  assertEquals(recebidos.length, 0);
});

Deno.test("eventos-inbox: tipo incorreto -> 422 com motivo tipo_invalido", async () => {
  const { status, body } = await postar({ ...VALIDO, tipo: 42 });
  assertEquals(status, 422);
  assertEquals((body as Recusa).campos, [
    { campo: "tipo", motivo: "tipo_invalido", mensagem: "tipo de valor errado" },
  ]);
});

Deno.test("eventos-inbox: dados que nao e objeto -> 422 apontando dados", async () => {
  const { status, body } = await postar({ ...VALIDO, dados: "nao-e-objeto" });
  assertEquals(status, 422);
  assertEquals((body as Recusa).erro, "dados_invalidos");
  assertEquals((body as Recusa).campos[0].campo, "dados");
});

Deno.test("eventos-inbox: valor vazio -> 422 com motivo vazio", async () => {
  const vazio = await postar({ ...VALIDO, tipo: "" });
  assertEquals(vazio.status, 422);
  assertEquals((vazio.body as Recusa).campos, [
    { campo: "tipo", motivo: "vazio", mensagem: "valor vazio" },
  ]);
  const semId = await postar({ ...VALIDO, evento_id: "" });
  assertEquals(semId.status, 422);
  assertEquals((semId.body as Recusa).erro, "evento_id_invalido");
});

Deno.test("eventos-inbox: data invalida -> 422 com motivo formato_invalido", async () => {
  const { status, body } = await postar({ ...VALIDO, ocorrido_em: "ontem" });
  assertEquals(status, 422);
  assertEquals((body as Recusa).campos, [
    { campo: "ocorrido_em", motivo: "formato_invalido", mensagem: "formato inválido" },
  ]);
});

Deno.test("eventos-inbox: nome de id fora do contrato -> 422 apontando o id", async () => {
  const { status, body } = await postar({ ...VALIDO, ids: { osId: "x" } });
  assertEquals(status, 422);
  assertEquals((body as Recusa).erro, "ids_invalidos");
  assertEquals((body as Recusa).campos[0].campo, "ids.osId");
});

Deno.test(
  "eventos-inbox: corpo que nao e JSON -> 400 (erro de sintaxe, nao de schema)",
  async () => {
    const { status, body } = await postar("isto-nao-e-json");
    assertEquals(status, 400);
    assertEquals(body, { erro: "json_invalido" });
  },
);

Deno.test("eventos-inbox: toda recusa de schema tem as mesmas 4 chaves", async () => {
  for (const corpo of [
    { ...VALIDO, tipo: 42 },
    { ...VALIDO, dados: "x" },
    { ...VALIDO, evento_id: "" },
    { ...VALIDO, ocorrido_em: "ontem" },
  ]) {
    const { status, body } = await postar(corpo);
    assertEquals(status, 422);
    assertEquals(Object.keys(body).sort(), ["campos", "codigo", "erro", "mensagem"]);
    const b = body as Recusa;
    // `erro` e `codigo` carregam o mesmo valor: quem lia so `corpo.erro` segue lendo.
    assertEquals(b.erro, b.codigo);
    assertEquals(typeof b.mensagem, "string");
    assertEquals(b.campos.length > 0, true);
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
  assertEquals((semCorrelacao.body as Recusa).erro, "correlacao_ausente");
  assertEquals((semCorrelacao.body as Recusa).campos[0].campo, "correlacao_id");

  const semVersao = await postar(
    { ...VALIDO, correlacao_id: CORRELACAO },
    { PROMO_EVENTOS_ENVELOPE: "v2" },
  );
  assertEquals(semVersao.status, 422);
  assertEquals((semVersao.body as Recusa).erro, "contrato_versao_ausente");

  const { ocorrido_em: _sem, ...semData } = VALIDO_V2;
  const semOcorrido = await postar(semData, { PROMO_EVENTOS_ENVELOPE: "v2" });
  assertEquals(semOcorrido.status, 422);
  assertEquals((semOcorrido.body as Recusa).erro, "ocorrido_em_ausente");

  const semIds = await postar({ ...VALIDO_V2, ids: {} }, { PROMO_EVENTOS_ENVELOPE: "v2" });
  assertEquals(semIds.status, 422);
  assertEquals((semIds.body as Recusa).erro, "ids_ausentes");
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
    "PROMO_EVENTOS_ENVELOPE_SUNSET",
    "PROMO_EVENTOS_ASSINATURA",
  ]) {
    assertEquals(src.includes(nome), true, `index.ts nao le mais ${nome}`);
  }
  assertEquals(src.includes("criarHandlerRecebedor"), true, "index.ts nao usa mais o kit");
});

// --- Descontinuacao do envelope v1 (modo `transicao`, kit 0.22.0) -----------

Deno.test(
  "eventos-inbox transicao: emissor v1 continua aceito e recebe o aviso de descontinuacao",
  async () => {
    const r = await postar(VALIDO, {
      PROMO_EVENTOS_ENVELOPE: "transicao",
      PROMO_EVENTOS_ENVELOPE_SUNSET: "2027-06-30",
    });
    // Compatibilidade retroativa: em transicao o v1 NAO e recusado.
    assertEquals(r.status, 200);
    assertEquals(r.body, { ok: true, repetido: false });
    assertEquals(r.recebidos.length, 1);
    // E o emissor fica sabendo do prazo pelos cabecalhos.
    assertEquals(typeof r.headers["x-promo-descontinuado"], "string");
    assertEquals(r.headers["x-promo-descontinuado"].includes("envelope"), true);
    assertEquals(r.headers["sunset"], new Date("2027-06-30T00:00:00Z").toUTCString());
  },
);

Deno.test("eventos-inbox transicao: quem ja manda o v2 nao recebe aviso", async () => {
  const r = await postar(VALIDO_V2, {
    PROMO_EVENTOS_ENVELOPE: "transicao",
    PROMO_EVENTOS_ENVELOPE_SUNSET: "2027-06-30",
  });
  assertEquals(r.status, 200);
  assertEquals(r.headers["x-promo-descontinuado"], undefined);
  assertEquals(r.headers["sunset"], undefined);
});

Deno.test("eventos-inbox transicao: sem data de sunset, avisa sem prometer prazo", async () => {
  const r = await postar(VALIDO, { PROMO_EVENTOS_ENVELOPE: "transicao" });
  assertEquals(r.status, 200);
  assertEquals(typeof r.headers["x-promo-descontinuado"], "string");
  assertEquals(r.headers["sunset"], undefined);
});

Deno.test(
  "eventos-inbox: no modo v2 o mesmo emissor v1 e recusado (o corte, depois do aviso)",
  async () => {
    const aviso = await postar(VALIDO, { PROMO_EVENTOS_ENVELOPE: "transicao" });
    const corte = await postar(VALIDO, { PROMO_EVENTOS_ENVELOPE: "v2" });
    assertEquals(aviso.status, 200);
    assertEquals(corte.status, 422);
    assertEquals((corte.body as Recusa).erro, "correlacao_ausente");
  },
);
