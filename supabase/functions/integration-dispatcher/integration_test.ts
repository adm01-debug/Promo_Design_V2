/** Testes dos adapters de destino e das primitivas de entrega. */
import { assertEquals, assertStringIncludes } from "https://deno.land/std@0.224.0/assert/mod.ts";

import {
  type AdapterContext,
  type DesignPayload,
  type OsPayload,
  type QueuedEvent,
  QueuedEventSchema,
} from "./contracts.ts";
import { parseValue, VALIDATION_FAILED, VALIDATION_STATUS } from "../_shared/validation.ts";
import { OUTBOUND_CONTRACT_VERSION } from "../_shared/contract-version.ts";
import { cleanText, positiveNumber, postJson, signBody, toIsoDate } from "./lib.ts";
import { deliverToChampions } from "./adapters/champions.ts";
import { deliverToFastGravacoes } from "./adapters/fast_gravacoes.ts";
import {
  deliverToSupply,
  grupoMaterial,
  grupoProducao,
  quantidadeDeCompra,
  quantidadeLiberada,
} from "./adapters/supply.ts";
import { conferirAssinatura } from "../_shared/promo-tarefas/assinatura.ts";
import { EnvelopeSchema } from "../_shared/promo-tarefas/eventos.ts";
import { validarContrato } from "../_shared/promo-tarefas/contrato.ts";

const CONFIG = { url: "https://dest.example", secret: "sekrit" };

function osEvent(overrides: Partial<OsPayload> = {}, event = "os.closed"): QueuedEvent {
  const payload: OsPayload = {
    os_id: "11111111-1111-4111-8111-111111111111",
    os_number: "OS-2026-001",
    status: "pronta",
    client_name: "Fulano",
    client_company: "ACME",
    client_email: "cliente@acme.com",
    client_phone: "11999",
    product_name: "Caneca",
    product_sku: "SKU-1",
    product_material: "Ceramica",
    technique: "Sublimação - Caneca",
    fg_technique_id: "sublimation-mug",
    quantity: 10,
    delivery_date: "2026-12-01",
    observations: "urgente",
    execucao: "interna",
    champions_pedido_id: "55555555-5555-4555-8555-555555555555",
    champions_item_id: "66666666-6666-4666-8666-666666666666",
    owner_email: "vendedor@promo.com",
    ...overrides,
  };
  return {
    event_id: "22222222-2222-4222-8222-222222222222",
    entity: "service_order",
    entity_id: payload.os_id,
    event,
    destination: "fast_gravacoes",
    payload: payload as unknown as Record<string, unknown>,
    attempts: 1,
  };
}

function designEvent(): QueuedEvent {
  const payload: DesignPayload = {
    design_id: "33333333-3333-4333-8333-333333333333",
    name: "Arte Caneca ACME",
    product_name: "Caneca",
    product_sku: "SKU-1",
    thumbnail_url: "https://cdn.example/t.png",
    owner_email: "vendedor@promo.com",
    updated_at: "2026-11-23T10:00:00.000Z",
  };
  return {
    event_id: "44444444-4444-4444-8444-444444444444",
    entity: "design",
    entity_id: payload.design_id,
    event: "design.created",
    destination: "champions",
    payload: payload as unknown as Record<string, unknown>,
    attempts: 1,
  };
}

interface Captured {
  url: string;
  body: string;
  headers: Record<string, string>;
}

function captureFetch(status = 200, responseBody = "{}") {
  const calls: Captured[] = [];
  const fn = async (url: unknown, init?: RequestInit) => {
    calls.push({
      url: String(url),
      body: String(init?.body ?? ""),
      headers: (init?.headers ?? {}) as Record<string, string>,
    });
    return new Response(responseBody, { status });
  };
  return { calls, fetchImpl: fn as unknown as typeof fetch };
}

function ctx(fetchImpl: typeof fetch, config = CONFIG): AdapterContext {
  return { fetchImpl, config };
}

// ── primitivas ──────────────────────────────────────────────────────────────

Deno.test("signBody devolve 64 hex minusculos e e deterministico", async () => {
  const a = await signBody('{"a":1}', "s");
  const b = await signBody('{"a":1}', "s");
  assertEquals(/^[0-9a-f]{64}$/.test(a), true);
  assertEquals(a, b);
  assertEquals(a === (await signBody('{"a":1}', "outro")), false);
});

Deno.test("toIsoDate extrai YYYY-MM-DD de timestamp ISO e ignora lixo", () => {
  assertEquals(toIsoDate("2026-12-01T00:00:00Z"), "2026-12-01");
  assertEquals(toIsoDate("2026-12-01"), "2026-12-01");
  assertEquals(toIsoDate(null), undefined);
  assertEquals(toIsoDate("sem data"), undefined);
});

Deno.test("cleanText e positiveNumber normalizam entrada ausente", () => {
  assertEquals(cleanText("  x  "), "x");
  assertEquals(cleanText("   "), undefined);
  assertEquals(cleanText(null), undefined);
  assertEquals(positiveNumber(5), 5);
  assertEquals(positiveNumber("7"), 7);
  assertEquals(positiveNumber(0), undefined);
  assertEquals(positiveNumber(-3), undefined);
  assertEquals(positiveNumber(undefined), undefined);
});

Deno.test("postJson nao lanca em erro de rede (status 0)", async () => {
  const res = await postJson("https://x.example", "{}", {}, (async () => {
    throw new TypeError("fetch failed");
  }) as unknown as typeof fetch);
  assertEquals(res.ok, false);
  assertEquals(res.status, 0);
});

// ── Fast Gravacoes ─────────────────────────────────────────────────────────

Deno.test("FG: POST /jobs com x-api-key e payload do ERPJobRequest", async () => {
  const { calls, fetchImpl } = captureFetch(201);
  const r = await deliverToFastGravacoes(osEvent(), ctx(fetchImpl));
  assertEquals(r.outcome, "delivered");
  assertEquals(calls.length, 1);
  assertEquals(calls[0].url, "https://dest.example/jobs");
  assertEquals(calls[0].headers["x-api-key"], "sekrit");
  const body = JSON.parse(calls[0].body);
  assertEquals(body.order_number, "OS-2026-001");
  assertEquals(body.technique_id, "sublimation-mug");
  assertEquals(body.quantity, 10);
  assertEquals(body.scheduled_date, "2026-12-01");
  assertEquals(body.client, "ACME");
  // Idempotencia: erp-api devolve o job existente quando a mesma OS reenvia.
  assertEquals(body.external_ref, "11111111-1111-4111-8111-111111111111");
});

Deno.test("FG: tecnica sem mapeamento vira skipped, nao retry", async () => {
  const { calls, fetchImpl } = captureFetch(201);
  const r = await deliverToFastGravacoes(
    osEvent({ technique: "Tecnica Nova", fg_technique_id: null }),
    ctx(fetchImpl),
  );
  assertEquals(r.outcome, "skipped");
  assertEquals(calls.length, 0);
  assertEquals((r.reason ?? "").includes("Tecnica Nova"), true);
});

Deno.test("FG: quantidade ausente vira skipped", async () => {
  const { fetchImpl } = captureFetch(201);
  const r = await deliverToFastGravacoes(osEvent({ quantity: null }), ctx(fetchImpl));
  assertEquals(r.outcome, "skipped");
});

Deno.test("FG: 5xx do destino vira retry com o status no motivo", async () => {
  const { fetchImpl } = captureFetch(503, "unavailable");
  const r = await deliverToFastGravacoes(osEvent(), ctx(fetchImpl));
  assertEquals(r.outcome, "retry");
  assertEquals(r.status, 503);
  assertEquals((r.reason ?? "").includes("503"), true);
});

Deno.test("FG: 409 (job ja existe) conta como entregue", async () => {
  const { fetchImpl } = captureFetch(409);
  const r = await deliverToFastGravacoes(osEvent(), ctx(fetchImpl));
  assertEquals(r.outcome, "delivered");
});

Deno.test("FG: manda Authorization do gateway quando FAST_GRAVACOES_ANON_KEY existe", async () => {
  const { calls, fetchImpl } = captureFetch(201);
  const config = { ...CONFIG, anonKey: "anon-jwt" };
  const r = await deliverToFastGravacoes(osEvent(), ctx(fetchImpl, config));
  assertEquals(r.outcome, "delivered");
  assertEquals(calls[0].headers["Authorization"], "Bearer anon-jwt");
  // A credencial real continua sendo a x-api-key.
  assertEquals(calls[0].headers["x-api-key"], "sekrit");
});

Deno.test("FG: sem anon key nao inventa Authorization (x-api-key sozinha)", async () => {
  const { calls, fetchImpl } = captureFetch(201);
  const r = await deliverToFastGravacoes(osEvent(), ctx(fetchImpl));
  assertEquals(r.outcome, "delivered");
  assertEquals(calls[0].headers["Authorization"], undefined);
});

Deno.test("FG: 401 do gateway vira skipped com a env que falta, nao retry", async () => {
  const { fetchImpl } = captureFetch(
    401,
    '{"code":"UNAUTHORIZED_NO_AUTH_HEADER","message":"Missing authorization header"}',
  );
  const r = await deliverToFastGravacoes(osEvent(), ctx(fetchImpl));
  assertEquals(r.outcome, "skipped");
  assertEquals(r.status, 401);
  assertEquals((r.reason ?? "").includes("FAST_GRAVACOES_ANON_KEY"), true);
});

Deno.test("FG: 401 do handler (x-api-key invalida) continua retry", async () => {
  const { fetchImpl } = captureFetch(401, '{"error":"Unauthorized"}');
  const r = await deliverToFastGravacoes(osEvent(), ctx(fetchImpl));
  assertEquals(r.outcome, "retry");
  assertEquals(r.status, 401);
});

// ── Champions ──────────────────────────────────────────────────────────────

Deno.test("Champions: envelope PromoGifts com HMAC hex e correlation_key", async () => {
  const { calls, fetchImpl } = captureFetch(200);
  const r = await deliverToChampions(designEvent(), ctx(fetchImpl));
  assertEquals(r.outcome, "delivered");
  const body = JSON.parse(calls[0].body);
  assertEquals(body.event, "design.created");
  assertEquals(body.correlation_key, "33333333-3333-4333-8333-333333333333:design.created");
  assertEquals(body.payload.seller_email, "vendedor@promo.com");
  const sig = calls[0].headers["x-webhook-signature"];
  assertEquals(sig.startsWith("sha256="), true);
  const hex = sig.slice("sha256=".length);
  assertEquals(/^[0-9a-f]{64}$/.test(hex), true);
  // A assinatura precisa bater com o corpo exato: e o que o destino valida.
  assertEquals(hex, await signBody(calls[0].body, "sekrit"));
  assertEquals(
    calls[0].headers["x-correlation-key"],
    "33333333-3333-4333-8333-333333333333:design.created",
  );
});

Deno.test(
  "Champions: design.created e design.updated do mesmo design nao colidem no dedupe",
  async () => {
    const a = captureFetch(200);
    await deliverToChampions(designEvent(), ctx(a.fetchImpl));
    const b = captureFetch(200);
    const updated = designEvent();
    updated.event = "design.updated";
    await deliverToChampions(updated, ctx(b.fetchImpl));
    const kCreated = JSON.parse(a.calls[0].body).correlation_key;
    const kUpdated = JSON.parse(b.calls[0].body).correlation_key;
    assertEquals(kCreated === kUpdated, false);
    // Mesmo design nos dois - o CRM precisa sobrescrever a mesma linha.
    assertEquals(
      JSON.parse(a.calls[0].body).payload.design_id,
      JSON.parse(b.calls[0].body).payload.design_id,
    );
  },
);

Deno.test("Champions: design sem nome vira skipped", async () => {
  const ev = designEvent();
  (ev.payload as Record<string, unknown>).name = "   ";
  const { fetchImpl } = captureFetch(200);
  const r = await deliverToChampions(ev, ctx(fetchImpl));
  assertEquals(r.outcome, "skipped");
});

// ── Supply ─────────────────────────────────────────────────────────────────

Deno.test("Supply: envia o que o receptor precisa para abrir a solicitacao", async () => {
  const { calls, fetchImpl } = captureFetch(201);
  const r = await deliverToSupply(osEvent(), ctx(fetchImpl));
  assertEquals(r.outcome, "delivered");
  const body = JSON.parse(calls[0].body);
  // `tipo` nao vai no payload: quem grava 'material' e o receptor, respeitando
  // o CHECK do schema de compras.
  assertEquals(body.payload.tipo, undefined);
  assertEquals(body.payload.os_id, "11111111-1111-4111-8111-111111111111");
  assertEquals(body.payload.produto, "Caneca");
  assertEquals(body.payload.quantidade, 10);
  assertEquals(body.payload.produto_sku, "SKU-1");
  assertEquals(body.correlation_key, "OS-2026-001");
  assertEquals(body.payload.source, "promo_design");
});

Deno.test("Supply: manda o e-mail do dono para resolver tenant no destino", async () => {
  const { calls, fetchImpl } = captureFetch(201);
  await deliverToSupply(osEvent(), ctx(fetchImpl));
  assertEquals(JSON.parse(calls[0].body).payload.solicitante_email, "vendedor@promo.com");
});

Deno.test("Supply: sem owner_email cai no client_email como solicitante", async () => {
  const { calls, fetchImpl } = captureFetch(201);
  const r = await deliverToSupply(osEvent({ owner_email: null }), ctx(fetchImpl));
  assertEquals(r.outcome, "delivered");
  assertEquals(JSON.parse(calls[0].body).payload.solicitante_email, "cliente@acme.com");
});

Deno.test("Supply: leva a execucao da OS (interna/externa) para o receptor", async () => {
  for (const execucao of ["interna", "externa"] as const) {
    const { calls, fetchImpl } = captureFetch(201);
    await deliverToSupply(osEvent({ execucao }), ctx(fetchImpl));
    assertEquals(JSON.parse(calls[0].body).payload.execucao, execucao);
  }
});

Deno.test("Supply: OS sem execucao informada nao inventa producao propria", async () => {
  const { calls, fetchImpl } = captureFetch(201);
  await deliverToSupply(osEvent({ execucao: null }), ctx(fetchImpl));
  assertEquals(JSON.parse(calls[0].body).payload.execucao, null);
});

Deno.test(
  "Supply: leva o pedido e o item do Champions, para a compra nao sair em dobro",
  async () => {
    const { calls, fetchImpl } = captureFetch(201);
    await deliverToSupply(osEvent(), ctx(fetchImpl));
    const { payload } = JSON.parse(calls[0].body);
    assertEquals(payload.champions_pedido_id, "55555555-5555-4555-8555-555555555555");
    assertEquals(payload.champions_item_id, "66666666-6666-4666-8666-666666666666");
  },
);

Deno.test("Supply: O.S. sem pedido ou sem item nao sai, e o motivo fica na fila", async () => {
  for (const falta of [{ champions_item_id: null }, { champions_pedido_id: undefined }]) {
    const { calls, fetchImpl } = captureFetch(201);
    const r = await deliverToSupply(osEvent(falta), ctx(fetchImpl));
    assertEquals([r.outcome, calls.length], ["skipped", 0]);
    assertStringIncludes(r.reason ?? "", "sem item do pedido");
  }
});

Deno.test("Supply: sem produto ou quantidade nao cria solicitacao", async () => {
  assertEquals(
    (await deliverToSupply(osEvent({ product_name: null }), ctx(captureFetch(201).fetchImpl)))
      .outcome,
    "skipped",
  );
  assertEquals(
    (await deliverToSupply(osEvent({ quantity: 0 }), ctx(captureFetch(201).fetchImpl))).outcome,
    "skipped",
  );
});

Deno.test("Supply: 422 vira skipped, nao retry (lacuna de cadastro)", async () => {
  const { fetchImpl } = captureFetch(422, JSON.stringify({ error: "tenant_id nao resolvido" }));
  const r = await deliverToSupply(osEvent(), ctx(fetchImpl));
  assertEquals(r.outcome, "skipped");
  assertEquals(r.status, 422);
});

Deno.test("Supply: 500 continua retry", async () => {
  const { fetchImpl } = captureFetch(500, JSON.stringify({ error: "boom" }));
  const r = await deliverToSupply(osEvent(), ctx(fetchImpl));
  assertEquals(r.outcome, "retry");
});

// ── contrato da linha da fila (QueuedEventSchema) ──────────────────────────

const RID = "req-test";

/** Linha crua como o RPC `dequeue_integration_events` devolve. */
function queueRow(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    event_id: "22222222-2222-4222-8222-222222222222",
    entity: "service_order",
    entity_id: "11111111-1111-4111-8111-111111111111",
    event: "os.closed",
    destination: "fast_gravacoes",
    payload: { os_number: "OS-2026-001" },
    attempts: 0,
    ...overrides,
  };
}

Deno.test("fila: linha valida passa e preserva os campos", () => {
  const parsed = parseValue(queueRow(), QueuedEventSchema, RID);
  assertEquals(parsed.ok, true);
  if (!parsed.ok) return;
  assertEquals(parsed.data.event_id, "22222222-2222-4222-8222-222222222222");
  assertEquals(parsed.data.destination, "fast_gravacoes");
  assertEquals(parsed.data.attempts, 0);
  assertEquals(parsed.data.payload.os_number, "OS-2026-001");
});

Deno.test("fila: campo obrigatorio ausente vira 422 citando o campo", () => {
  const row = queueRow();
  delete row.destination;
  const parsed = parseValue(row, QueuedEventSchema, RID);
  assertEquals(parsed.ok, false);
  if (parsed.ok) return;
  assertEquals(parsed.status, VALIDATION_STATUS);
  assertEquals(parsed.body.code, VALIDATION_FAILED);
  assertEquals(parsed.body.fields.map((f) => f.field).includes("destination"), true);
  assertEquals(parsed.body.message.includes("destination"), true);
});

Deno.test("fila: tipo incorreto vira 422 com code invalid_type no campo certo", () => {
  const parsed = parseValue(queueRow({ attempts: "3" }), QueuedEventSchema, RID);
  assertEquals(parsed.ok, false);
  if (parsed.ok) return;
  assertEquals(parsed.status, VALIDATION_STATUS);
  assertEquals(parsed.body.code, VALIDATION_FAILED);
  assertEquals(parsed.body.fields.length, 1);
  assertEquals(parsed.body.fields[0].field, "attempts");
  assertEquals(parsed.body.fields[0].code, "invalid_type");
});

Deno.test("fila: payload nulo (o cast antigo deixava passar) reprova", () => {
  const parsed = parseValue(queueRow({ payload: null }), QueuedEventSchema, RID);
  assertEquals(parsed.ok, false);
  if (parsed.ok) return;
  assertEquals(parsed.body.fields[0].field, "payload");
  assertEquals(parsed.body.fields[0].code, "invalid_type");
});

Deno.test("fila: valor vazio vira 422 com too_small", () => {
  const vazio = parseValue(queueRow({ event: "" }), QueuedEventSchema, RID);
  assertEquals(vazio.ok, false);
  if (vazio.ok) return;
  assertEquals(vazio.status, VALIDATION_STATUS);
  assertEquals(vazio.body.fields[0].field, "event");
  assertEquals(vazio.body.fields[0].code, "too_small");

  // attempts negativo cai na mesma familia de erro (limite inferior).
  const negativo = parseValue(queueRow({ attempts: -1 }), QueuedEventSchema, RID);
  assertEquals(negativo.ok, false);
  if (negativo.ok) return;
  assertEquals(negativo.body.fields[0].field, "attempts");
  assertEquals(negativo.body.fields[0].code, "too_small");
});

Deno.test("fila: destino desconhecido reprova em vez de virar POST as cegas", () => {
  const parsed = parseValue(queueRow({ destination: "erp_generico" }), QueuedEventSchema, RID);
  assertEquals(parsed.ok, false);
  if (parsed.ok) return;
  assertEquals(parsed.body.fields[0].field, "destination");
  assertEquals(parsed.body.fields[0].code, "invalid_enum_value");
});

// Como o os-webhook-dispatcher, este endpoint NAO le o corpo: a carga vem do
// RPC da fila. O teste antigo chamava `parseJsonBody` a mao e sugeria um
// contrato de payload que o endpoint nao tem.
Deno.test("o handler nao le o corpo da requisicao (a carga vem da fila)", async () => {
  const src = await Deno.readTextFile(new URL("./index.ts", import.meta.url));
  for (const leitura of ["req.json(", "req.text(", "parseJsonBody(", "req.formData("]) {
    assertEquals(
      src.includes(leitura),
      false,
      `index.ts passou a ler o corpo (${leitura}): o contrato de payload precisa de teste proprio`,
    );
  }
});

Deno.test("fila: corpo de erro tem exatamente as 5 chaves e error === message", () => {
  const parsed = parseValue(queueRow({ event_id: "nao-uuid" }), QueuedEventSchema, RID);
  assertEquals(parsed.ok, false);
  if (parsed.ok) return;
  assertEquals(Object.keys(parsed.body).sort(), [
    "code",
    "error",
    "fields",
    "message",
    "requestId",
  ]);
  assertEquals(typeof parsed.body.error, "string");
  assertEquals(parsed.body.error, parsed.body.message);
  assertEquals(parsed.body.requestId, RID);
});

// ── versao de contrato nos POSTs de saida ──────────────────────────────────

Deno.test("FG: declara X-Contract-Version sem mudar o corpo", async () => {
  const { calls, fetchImpl } = captureFetch(201);
  const r = await deliverToFastGravacoes(osEvent(), ctx(fetchImpl));
  assertEquals(r.outcome, "delivered");
  assertEquals(calls[0].headers["X-Contract-Version"], OUTBOUND_CONTRACT_VERSION);
  assertEquals(calls[0].headers["x-api-key"], "sekrit");
  // Corpo intocado: mesmas chaves obrigatorias de antes, nada de versao dentro
  // do JSON. Arte, mockup e cores (E292) so entram quando a O.S. os tem.
  const corpo = JSON.parse(calls[0].body);
  for (const chave of [
    "client",
    "external_ref",
    "notes",
    "order_number",
    "product",
    "quantity",
    "scheduled_date",
    "technique_id",
  ]) {
    assertEquals(chave in corpo, true, `falta ${chave}`);
  }
  // E292: prioridade nao e mais inventada.
  assertEquals("priority" in corpo, false);
  assertEquals("cores" in corpo, false);
  assertEquals("mockup_url" in corpo, false);
  assertEquals(calls[0].body.includes("ontract"), false);
});

Deno.test("FG: leva arte, mockup, cores e numero do pedido quando a O.S. tem", async () => {
  const { calls, fetchImpl } = captureFetch(201);
  const r = await deliverToFastGravacoes(
    osEvent({
      art_asset_id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      art_path: "2026/01/arte-17.pdf",
      art_url: "https://exemplo/arte-17.pdf",
      mockup_url: "https://exemplo/mockup-17.png",
      cores: ["azul", " branco ", ""],
      pedido_numero: "PED-2026-042",
    }),
    ctx(fetchImpl),
  );
  assertEquals(r.outcome, "delivered");
  const corpo = JSON.parse(calls[0].body);
  assertEquals(corpo.art_path, "2026/01/arte-17.pdf");
  assertEquals(corpo.art_url, "https://exemplo/arte-17.pdf");
  assertEquals(corpo.mockup_url, "https://exemplo/mockup-17.png");
  // Apara e descarta vazio: o contrato exige cor com minLength 1.
  assertEquals(corpo.cores, ["azul", "branco"]);
  assertEquals(corpo.pedido_numero, "PED-2026-042");
});

Deno.test("FG: prioridade vem da O.S., nao e mais 'high' fixo", async () => {
  const { calls, fetchImpl } = captureFetch(201);
  await deliverToFastGravacoes(osEvent({ priority: "low" }), ctx(fetchImpl));
  assertEquals(JSON.parse(calls[0].body).priority, "low");
});

Deno.test("Champions: X-Contract-Version fora do corpo assinado", async () => {
  const { calls, fetchImpl } = captureFetch(200);
  const r = await deliverToChampions(designEvent(), ctx(fetchImpl));
  assertEquals(r.outcome, "delivered");
  assertEquals(calls[0].headers["X-Contract-Version"], OUTBOUND_CONTRACT_VERSION);
  assertEquals(Object.keys(JSON.parse(calls[0].body)).sort(), [
    "correlation_key",
    "event",
    "payload",
  ]);
  assertEquals(calls[0].body.includes("ontract"), false);
  // A assinatura continua cobrindo exatamente o corpo enviado.
  assertEquals(
    calls[0].headers["x-webhook-signature"],
    `sha256=${await signBody(calls[0].body, "sekrit")}`,
  );
});

Deno.test("Supply: X-Contract-Version fora do corpo assinado", async () => {
  const { calls, fetchImpl } = captureFetch(201);
  const r = await deliverToSupply(osEvent(), ctx(fetchImpl));
  assertEquals(r.outcome, "delivered");
  assertEquals(calls[0].headers["X-Contract-Version"], OUTBOUND_CONTRACT_VERSION);
  assertEquals(Object.keys(JSON.parse(calls[0].body)).sort(), [
    "correlation_key",
    "event",
    "payload",
  ]);
  assertEquals(calls[0].body.includes("ontract"), false);
  assertEquals(
    calls[0].headers["x-webhook-signature"],
    `sha256=${await signBody(calls[0].body, "sekrit")}`,
  );
});

// ── v2 de saida: mesma carga, versao declarada dentro da assinatura ─────────
// O interruptor e INTEGRATION_CONTRACT_VERSION (padrao v1). Em v1 o corpo e
// byte a byte o de hoje — e quem garante isso sao os testes acima, que
// continuam passando sem mudanca.

function ctxV2(fetchImpl: typeof fetch): AdapterContext {
  return { fetchImpl, config: CONFIG, contractVersion: "v2" };
}

Deno.test("v2: FG declara a versao no corpo assinado, sem perder nenhum campo", async () => {
  const v1 = captureFetch(201);
  await deliverToFastGravacoes(osEvent(), ctx(v1.fetchImpl));
  const v2 = captureFetch(201);
  const r = await deliverToFastGravacoes(osEvent(), ctxV2(v2.fetchImpl));

  assertEquals(r.outcome, "delivered");
  assertEquals(v2.calls[0].headers["X-Contract-Version"], "v2");

  const corpoV1 = JSON.parse(v1.calls[0].body);
  const corpoV2 = JSON.parse(v2.calls[0].body);
  assertEquals(corpoV2.contract_version, "v2");
  // Nada de negocio muda: o v2 e o v1 mais a declaracao da versao.
  delete corpoV2.contract_version;
  assertEquals(corpoV2, corpoV1);
});

Deno.test("v2: Champions declara a versao e a assinatura cobre o campo novo", async () => {
  const v2 = captureFetch(200);
  const r = await deliverToChampions(designEvent(), ctxV2(v2.fetchImpl));
  assertEquals(r.outcome, "delivered");
  assertEquals(v2.calls[0].headers["X-Contract-Version"], "v2");
  assertEquals(JSON.parse(v2.calls[0].body).contract_version, "v2");
  // A assinatura e do corpo COM o campo: receptor que confere HMAC nao recusa.
  const esperada = await signBody(v2.calls[0].body, CONFIG.secret);
  assertEquals(v2.calls[0].headers["x-webhook-signature"], `sha256=${esperada}`);
});

Deno.test("v2: Supply declara a versao e a assinatura cobre o campo novo", async () => {
  const v2 = captureFetch(200);
  const r = await deliverToSupply(osEvent(), ctxV2(v2.fetchImpl));
  assertEquals(r.outcome, "delivered");
  assertEquals(v2.calls[0].headers["X-Contract-Version"], "v2");
  assertEquals(JSON.parse(v2.calls[0].body).contract_version, "v2");
  const esperada = await signBody(v2.calls[0].body, CONFIG.secret);
  assertEquals(v2.calls[0].headers["x-webhook-signature"], `sha256=${esperada}`);
});

Deno.test("v2: a assinatura do v1 continua valendo para o corpo do v1", async () => {
  // Compatibilidade retroativa: ligar o v2 em um destino nao muda o outro.
  const v1 = captureFetch(200);
  await deliverToSupply(osEvent(), ctx(v1.fetchImpl));
  assertEquals(v1.calls[0].headers["X-Contract-Version"], "v1");
  assertEquals(JSON.parse(v1.calls[0].body).contract_version, undefined);
  const esperada = await signBody(v1.calls[0].body, CONFIG.secret);
  assertEquals(v1.calls[0].headers["x-webhook-signature"], `sha256=${esperada}`);
});

Deno.test("v2: contexto sem versao cai no v1 (destino nao configurado nao muda)", async () => {
  const semVersao = captureFetch(201);
  await deliverToFastGravacoes(osEvent(), { fetchImpl: semVersao.fetchImpl, config: CONFIG });
  assertEquals(semVersao.calls[0].headers["X-Contract-Version"], OUTBOUND_CONTRACT_VERSION);
  assertEquals(semVersao.calls[0].body.includes("contract_version"), false);
});

Deno.test("marcar linha invalida e protegido: falha no banco nao derruba o lote", async () => {
  const src = await Deno.readTextFile(new URL("./index.ts", import.meta.url));
  const trecho = src.slice(src.indexOf("linha invalida da fila"));
  const ate = trecho.slice(0, trecho.indexOf("summary[destination].failed"));
  assertEquals(
    /try\s*\{[\s\S]*?mark_integration_failed[\s\S]*?\}\s*catch/.test(ate),
    true,
    "mark_integration_failed sem try/catch derruba o serve e os destinos seguintes",
  );
});

// ---------------------------------------------------------------------------
// E343: O.S. externa vai ao Supply como envelope os.fechada@1 do kit.
// ---------------------------------------------------------------------------
function osExternaEvent(over: Record<string, unknown> = {}): QueuedEvent {
  const designOsId = "11111111-1111-4111-8111-111111111111";
  const payload = {
    evento_id: "22222222-2222-4222-8222-222222222222",
    tipo: "os.fechada",
    versao: 1,
    origem: "Promo_Design_V2",
    ocorrido_em: "2026-12-01T10:00:00Z",
    correlacao_id: "OS-2026-001",
    ids: {
      design_os_id: designOsId,
      champions_pedido_id: "55555555-5555-4555-8555-555555555555",
      champions_item_id: "66666666-6666-4666-8666-666666666666",
    },
    dados: {
      arte_url: "https://cdn.example/arte.pdf",
      mockup_url: "https://cdn.example/mockup.png",
      cores: ["azul"],
      pedido_numero: "OS-2026-001",
      aprovado_em: "2026-12-01T10:00:00Z",
      execucao: "externa",
      os: "OS-2026-001",
      design_os_id: designOsId,
      produto_nome: "Caneca",
      produto_sku: "SKU-1",
      produto_material: "Ceramica",
      tecnica: "Sublimacao",
      qtd_pedida: 100,
      grupo_material: "outro",
      grupo_producao: "fabricado_personalizado",
      prazo_entrega: "2026-12-20",
      solicitante_email: "vendedor@promo.com",
      source: "promo_design",
      ...over,
    },
  };
  return {
    event_id: "22222222-2222-4222-8222-222222222222",
    entity: "service_order",
    entity_id: designOsId,
    event: "os.closed",
    destination: "supply",
    payload,
    attempts: 1,
  };
}

const KIT_CONFIG = {
  url: "https://supply.example/receive-os-sync",
  secret: "segredo-porta-antiga",
  kitUrl: "https://supply.example/tarefas-inbox",
  kitSecret: "segredo-supply",
};

Deno.test("E343: externa completa sai como envelope os.fechada@1 assinado pelo kit", async () => {
  const { calls, fetchImpl } = captureFetch(200, '{"ok":true}');
  const r = await deliverToSupply(osExternaEvent(), ctx(fetchImpl, KIT_CONFIG));
  assertEquals(r.outcome, "delivered");
  assertEquals(calls.length, 1);
  assertEquals(calls[0].url, KIT_CONFIG.kitUrl);
  const headers = calls[0].headers as Record<string, string>;
  const corpo = calls[0].body;
  const ts = headers["x-timestamp"];
  const sig = headers["x-webhook-signature"];
  assertEquals(typeof ts, "string");
  assertEquals(typeof sig, "string");
  const conf = await conferirAssinatura({
    segredos: [KIT_CONFIG.kitSecret],
    assinatura: sig,
    timestamp: ts,
    corpo,
  });
  assertEquals(conf.ok, true);
  const env = EnvelopeSchema.parse(JSON.parse(corpo));
  assertEquals(env.tipo, "os.fechada");
  assertEquals(env.ids.champions_pedido_id, "55555555-5555-4555-8555-555555555555");
  const contrato = validarContrato("os.fechada", 1, { ids: env.ids, dados: env.dados });
  assertEquals(contrato.ok, true);
  const d = env.dados as Record<string, unknown>;
  assertEquals(d.produto_nome, "Caneca");
  assertEquals(d.quantidade_compra, 102);
  assertEquals(d.acrescimo_percentual, 2);
  assertEquals(d.grupo_material, "outro");
  assertEquals(headers["x-evento-contrato"], "os.fechada@1");
});

Deno.test(
  "E343: quantidade de compra — 2% (3% vidro/porcelana) para cima; lisa usa liberada",
  () => {
    assertEquals(quantidadeDeCompra({ pedida: 100, grupo: "outro" }), 102);
    assertEquals(quantidadeDeCompra({ pedida: 101, grupo: "outro" }), 104);
    assertEquals(quantidadeDeCompra({ pedida: 1, grupo: "outro" }), 2);
    assertEquals(quantidadeDeCompra({ pedida: 100, grupo: "vidro" }), 103);
    assertEquals(quantidadeDeCompra({ pedida: 101, grupo: "vidro" }), 105);
    assertEquals(quantidadeDeCompra({ pedida: 100, grupo: "gravacao_externa", liberada: 80 }), 80);
    assertEquals(
      quantidadeDeCompra({ pedida: 100, grupo: "gravacao_externa", liberada: undefined }),
      102,
    );
    assertEquals(quantidadeLiberada("100 peças"), 100);
    assertEquals(quantidadeLiberada("1.000 peças"), 1000);
    assertEquals(quantidadeLiberada("  "), undefined);
    assertEquals(grupoMaterial("Porcelana"), "vidro");
    assertEquals(grupoMaterial("Vidro temperado"), "vidro");
    assertEquals(grupoMaterial("Metal"), "outro");
    assertEquals(grupoProducao("Peça lisa"), "gravacao_externa");
    assertEquals(grupoProducao("Bordado colorido"), "fabricado_personalizado");
  },
);

Deno.test("E343: vidro/porcelana leva grupo_material vidro e quantidade 3% a mais", async () => {
  const { calls, fetchImpl } = captureFetch(200);
  const ev = osExternaEvent({ produto_material: "Porcelana", grupo_material: undefined });
  const r = await deliverToSupply(ev, ctx(fetchImpl, KIT_CONFIG));
  assertEquals(r.outcome, "delivered");
  const d = JSON.parse(calls[0].body).dados;
  assertEquals(d.grupo_material, "vidro");
  assertEquals(d.quantidade_compra, 103);
  assertEquals(d.acrescimo_percentual, 3);
});

Deno.test("E343: peca lisa usa a quantidade liberada pela triagem", async () => {
  const { calls, fetchImpl } = captureFetch(200);
  const ev = osExternaEvent({ qtd_liberada: "80" });
  const r = await deliverToSupply(ev, ctx(fetchImpl, KIT_CONFIG));
  assertEquals(r.outcome, "delivered");
  const d = JSON.parse(calls[0].body).dados;
  assertEquals(d.grupo_producao, "gravacao_externa");
  assertEquals(d.quantidade_compra, 80);
  assertEquals(d.acrescimo_percentual, 0);
});

Deno.test("E343: falta mockup/arte/cores -> skipped com motivo, sem chamar o Supply", async () => {
  const { calls, fetchImpl } = captureFetch(200);
  for (const [campo, msg] of [
    ["arte_url", /arte_url/],
    ["mockup_url", /mockup_url/],
    ["cores", /cores/],
  ] as const) {
    const ev = osExternaEvent({ [campo]: campo === "cores" ? [] : "" });
    const r = await deliverToSupply(ev, ctx(fetchImpl, KIT_CONFIG));
    assertEquals(r.outcome, "skipped", campo);
    assertEquals(msg.test(r.reason ?? ""), true, `${campo}: ${r.reason}`);
  }
  assertEquals(calls.length, 0);
});

Deno.test("E343: sem item do pedido ou sem quantidade -> skipped sem chamar o Supply", async () => {
  const { calls, fetchImpl } = captureFetch(200);
  const semItem = osExternaEvent();
  delete (semItem.payload.ids as Record<string, unknown>).champions_item_id;
  const r1 = await deliverToSupply(semItem, ctx(fetchImpl, KIT_CONFIG));
  assertEquals(r1.outcome, "skipped");
  assertEquals(/champions_item_id/.test(r1.reason ?? ""), true, r1.reason);
  const semQtd = osExternaEvent({ qtd_pedida: 0 });
  const r2 = await deliverToSupply(semQtd, ctx(fetchImpl, KIT_CONFIG));
  assertEquals(r2.outcome, "skipped");
  assertEquals(/quantidade/.test(r2.reason ?? ""), true, r2.reason);
  assertEquals(calls.length, 0);
});

Deno.test("E343: tarefas-inbox 422 -> skipped; 500 -> retry; 409 -> delivered", async () => {
  const ev = osExternaEvent();
  for (const [status, esperado] of [
    [422, "skipped"],
    [500, "retry"],
    [409, "delivered"],
  ] as const) {
    const { fetchImpl } = captureFetch(status, '{"erro":"x"}');
    const r = await deliverToSupply(ev, ctx(fetchImpl, KIT_CONFIG));
    assertEquals(r.outcome, esperado, String(status));
    if (status === 422) assertEquals(/tarefas-inbox 422/.test(r.reason ?? ""), true);
  }
});

Deno.test(
  "E343: sem tarefas-inbox cadastrada nao manda o envelope para a porta antiga",
  async () => {
    const { calls, fetchImpl } = captureFetch(200);
    const r = await deliverToSupply(
      osExternaEvent(),
      ctx(fetchImpl, { url: KIT_CONFIG.url, secret: "s2" }),
    );
    assertEquals(r.outcome, "skipped");
    assertEquals(/nao cadastrado/.test(r.reason ?? ""), true, r.reason);
    assertEquals(calls.length, 0);
  },
);
