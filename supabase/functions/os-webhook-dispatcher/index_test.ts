/** Unit tests for the os-webhook-dispatcher delivery + signature. */
import {
  assertEquals,
  assertRejects,
  assertStrictEquals,
} from "https://deno.land/std@0.224.0/assert/mod.ts";

import { CircuitBreakerOpenError, CircuitBreaker } from "../_shared/circuit-breaker.ts";
import {
  blockedReason,
  deliverEvent,
  ERP_BREAKER_OPTIONS,
  eventsNeedingBlockedReason,
  QueuedOsEventSchema,
  signBody,
  type QueuedOsEvent,
} from "./lib.ts";
import { parseValue, VALIDATION_FAILED, VALIDATION_STATUS } from "../_shared/validation.ts";
import { OUTBOUND_CONTRACT_VERSION, resolveOutboundVersion } from "../_shared/contract-version.ts";

const EVENT: QueuedOsEvent = {
  event_id: "11111111-1111-4111-8111-111111111111",
  os_id: "22222222-2222-4222-8222-222222222222",
  event: "os.status_changed",
  payload: { os_number: "OS-001", status: "concluida", previous_status: "entregue" },
  attempts: 1,
};

Deno.test("signBody produces a 64-char lowercase hex HMAC-SHA256", async () => {
  const sig = await signBody(JSON.stringify({ a: 1 }), "sekrit");
  assertEquals(sig.length, 64);
  assertEquals(/^[0-9a-f]{64}$/.test(sig), true);
});

Deno.test("signBody is deterministic for same input+secret", async () => {
  const body = JSON.stringify({ hello: "world" });
  const a = await signBody(body, "s3cret");
  const b = await signBody(body, "s3cret");
  assertStrictEquals(a, b);
});

Deno.test("signBody differs when the secret changes", async () => {
  const body = JSON.stringify({ hello: "world" });
  const a = await signBody(body, "secret-a");
  const b = await signBody(body, "secret-b");
  assertEquals(a.length, 64);
  assertEquals(a === b, false);
});

Deno.test(
  "deliverEvent returns true on 2xx and sets signature/event-id headers + body",
  async () => {
    let captured: { url: string; body: string; signature: string; eventId: string } | null =
      null as { url: string; body: string; signature: string; eventId: string } | null;
    const fakeFetch = async (url: unknown, init?: RequestInit) => {
      const headers = (init?.headers ?? {}) as Record<string, string>;
      captured = {
        url: String(url),
        body: String(init?.body ?? ""),
        signature: headers["X-Webhook-Signature"] ?? "",
        eventId: headers["X-Webhook-Event-Id"] ?? "",
      };
      return new Response("{}", { status: 200 });
    };

    const ok = await deliverEvent(EVENT, "https://erp.example/hook", "sekrit", fakeFetch);
    assertEquals(ok, true);
    const c = captured!;
    assertEquals(c.url, "https://erp.example/hook");
    assertEquals(c.eventId, EVENT.event_id);
    const parsed = JSON.parse(c.body) as Record<string, unknown>;
    assertEquals(parsed.event_id, EVENT.event_id);
    assertEquals(parsed.event, "os.status_changed");
    assertEquals((parsed.payload as Record<string, unknown>).status, "concluida");
    assertEquals(c.signature.startsWith("sha256="), true);
    const hex = c.signature.replace("sha256=", "");
    assertEquals(/^[0-9a-f]{64}$/.test(hex), true);
  },
);

Deno.test("deliverEvent returns false on 5xx without throwing", async () => {
  const ok = await deliverEvent(EVENT, "https://erp.example/hook", "sekrit", async () => {
    return new Response("boom", { status: 500 });
  });
  assertEquals(ok, false);
});

Deno.test("deliverEvent returns false on 4xx (ERP rejects payload)", async () => {
  const ok = await deliverEvent(EVENT, "https://erp.example/hook", "sekrit", async () => {
    return new Response("invalid", { status: 422 });
  });
  assertEquals(ok, false);
});

Deno.test("deliverEvent rethrows on network failure (retryable)", async () => {
  let threw = false;
  try {
    await deliverEvent(EVENT, "https://erp.example/hook", "sekrit", async () => {
      throw new TypeError("fetch failed");
    });
  } catch {
    threw = true;
  }
  assertEquals(threw, true);
});

Deno.test("blockedReason is null when both ERP settings exist", () => {
  assertEquals(blockedReason("https://erp.example/hook", "sekrit"), null);
});

Deno.test("blockedReason names the single missing variable", () => {
  const onlyUrl = blockedReason("", "sekrit") ?? "";
  assertEquals(onlyUrl.includes("ERP_WEBHOOK_URL"), true);
  assertEquals(onlyUrl.includes("ERP_WEBHOOK_SECRET"), false);

  const onlySecret = blockedReason("https://erp.example/hook", "") ?? "";
  assertEquals(onlySecret.includes("ERP_WEBHOOK_SECRET"), true);
  assertEquals(onlySecret.includes("ERP_WEBHOOK_URL "), false);
});

Deno.test("blockedReason names both variables when nothing is configured", () => {
  const reason = blockedReason("", "") ?? "";
  assertEquals(reason.includes("ERP_WEBHOOK_URL e ERP_WEBHOOK_SECRET"), true);
});

Deno.test("blockedReason tells the operator the event is retried once configured", () => {
  const reason = blockedReason("", "sekrit") ?? "";
  assertEquals(reason.includes("ERP_WEBHOOK_URL"), true);
  assertEquals(reason.includes("fica na fila"), true);
  assertEquals(reason.includes("automaticamente"), true);
});

Deno.test("eventsNeedingBlockedReason skips rows that already carry the reason", () => {
  const reason = blockedReason("", "") ?? "";
  const rows = [
    { event_id: "a", last_error: null },
    { event_id: "b", last_error: reason },
    { event_id: "c", last_error: "outra mensagem" },
  ];
  assertEquals(eventsNeedingBlockedReason(rows, reason), ["a", "c"]);
});

Deno.test("eventsNeedingBlockedReason returns nothing when the queue is empty", () => {
  assertEquals(eventsNeedingBlockedReason([], "qualquer"), []);
});
Deno.test("deliverEvent abre o breaker depois de 5 entregas com erro 5xx", async () => {
  const breaker = new CircuitBreaker(ERP_BREAKER_OPTIONS);
  for (let i = 0; i < 5; i++) {
    await deliverEvent(
      EVENT,
      "https://erp.example/hook",
      "sekrit",
      async () => {
        return new Response("boom", { status: 503 });
      },
      breaker,
    );
  }
  assertEquals(breaker.getState(), "open");
  await assertRejects(
    () =>
      deliverEvent(
        EVENT,
        "https://erp.example/hook",
        "sekrit",
        async () => {
          throw new Error("nao deveria chamar o ERP com o breaker aberto");
        },
        breaker,
      ),
    CircuitBreakerOpenError,
  );
});

Deno.test("deliverEvent nao abre o breaker quando o ERP aceita", async () => {
  const breaker = new CircuitBreaker(ERP_BREAKER_OPTIONS);
  const ok = await deliverEvent(
    EVENT,
    "https://erp.example/hook",
    "sekrit",
    async () => {
      return new Response("ok", { status: 200 });
    },
    breaker,
  );
  assertEquals(ok, true);
  assertEquals(breaker.getState(), "closed");
});

/* ------------------------------------------------------------------ *
 * Contrato da linha da fila (QueuedOsEventSchema) e versao de contrato
 * ------------------------------------------------------------------ */

const RAW_ROW: Record<string, unknown> = {
  event_id: "11111111-1111-4111-8111-111111111111",
  os_id: "22222222-2222-4222-8222-222222222222",
  event: "os.status_changed",
  payload: { os_number: "OS-001", status: "concluida" },
  attempts: 1,
};

Deno.test("QueuedOsEventSchema aceita a linha valida do dequeue_os_webhooks", () => {
  const parsed = parseValue(RAW_ROW, QueuedOsEventSchema, "req-1");
  assertEquals(parsed.ok, true);
  if (!parsed.ok) throw new Error("linha valida deveria passar");
  assertEquals(parsed.data.event_id, RAW_ROW.event_id);
  assertEquals(parsed.data.attempts, 1);
  assertEquals(parsed.data.payload.status, "concluida");
});

Deno.test("QueuedOsEventSchema: campo obrigatorio ausente -> 422 VALIDATION_FAILED", () => {
  const { event_id: _omitido, ...semEventId } = RAW_ROW;
  const parsed = parseValue(semEventId, QueuedOsEventSchema, "req-2");
  assertEquals(parsed.ok, false);
  if (parsed.ok) throw new Error("linha sem event_id deveria reprovar");
  assertEquals(parsed.status, VALIDATION_STATUS);
  assertEquals(parsed.status, 422);
  assertEquals(parsed.body.code, VALIDATION_FAILED);
  assertEquals(parsed.body.fields.map((f) => f.field).includes("event_id"), true);
});

Deno.test("QueuedOsEventSchema: tipo incorreto -> 422 com code invalid_type no campo certo", () => {
  const parsed = parseValue({ ...RAW_ROW, attempts: "1" }, QueuedOsEventSchema, "req-3");
  if (parsed.ok) throw new Error("attempts string deveria reprovar");
  assertEquals(parsed.status, 422);
  const campo = parsed.body.fields.find((f) => f.field === "attempts");
  assertEquals(campo?.code, "invalid_type");
});

Deno.test("QueuedOsEventSchema: event vazio -> 422 com too_small", () => {
  const parsed = parseValue({ ...RAW_ROW, event: "" }, QueuedOsEventSchema, "req-4");
  if (parsed.ok) throw new Error("event vazio deveria reprovar");
  assertEquals(parsed.status, 422);
  const campo = parsed.body.fields.find((f) => f.field === "event");
  assertEquals(campo?.code, "too_small");
});

Deno.test("QueuedOsEventSchema: attempts negativo -> 422 com too_small", () => {
  const parsed = parseValue({ ...RAW_ROW, attempts: -1 }, QueuedOsEventSchema, "req-5");
  if (parsed.ok) throw new Error("attempts negativo deveria reprovar");
  const campo = parsed.body.fields.find((f) => f.field === "attempts");
  assertEquals(campo?.code, "too_small");
});

Deno.test("linha com dois campos quebrados nomeia ambos (motivo do mark_os_webhook_failed)", () => {
  const parsed = parseValue(
    { ...RAW_ROW, os_id: "nao-e-uuid", event: "" },
    QueuedOsEventSchema,
    "req-6",
  );
  if (parsed.ok) throw new Error("linha quebrada deveria reprovar");
  const nomes = parsed.body.fields.map((f) => f.field);
  assertEquals(nomes.includes("os_id"), true);
  assertEquals(nomes.includes("event"), true);
});

// Este endpoint NAO le o corpo da requisicao: a carga vem do RPC da fila e a
// autenticacao e o header do cron. O teste antigo aqui montava um Request com
// corpo quebrado e chamava `parseJsonBody` a mao, o que dava a impressao de que
// o endpoint recusa corpo malformado — ele simplesmente ignora o corpo.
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

Deno.test(
  "corpo de erro tem exatamente error/code/message/fields/requestId e error === message",
  () => {
    const parsed = parseValue({ ...RAW_ROW, attempts: "1" }, QueuedOsEventSchema, "req-8");
    if (parsed.ok) throw new Error("linha invalida deveria reprovar");
    assertEquals(Object.keys(parsed.body).sort(), [
      "code",
      "error",
      "fields",
      "message",
      "requestId",
    ]);
    assertEquals(typeof parsed.body.error, "string");
    assertEquals(parsed.body.error, parsed.body.message);
    assertEquals(parsed.body.requestId, "req-8");
  },
);

Deno.test("deliverEvent manda X-Contract-Version sem mudar o corpo nem a assinatura", async () => {
  let capturado: { body: string; headers: Record<string, string> } | null = null;
  const fakeFetch = async (_url: unknown, init?: RequestInit) => {
    capturado = {
      body: String(init?.body ?? ""),
      headers: (init?.headers ?? {}) as Record<string, string>,
    };
    return new Response("{}", { status: 200 });
  };

  // Corpo assinado de hoje: mesmas chaves, mesma ordem.
  const corpoEsperado = JSON.stringify({
    event_id: EVENT.event_id,
    event: EVENT.event,
    os_id: EVENT.os_id,
    payload: EVENT.payload,
    attempts: EVENT.attempts,
  });
  const assinaturaEsperada = await signBody(corpoEsperado, "sekrit");

  const ok = await deliverEvent(EVENT, "https://erp.example/hook", "sekrit", fakeFetch);
  assertEquals(ok, true);
  const c = capturado!;
  assertEquals(c.body, corpoEsperado);
  assertEquals(c.headers["X-Webhook-Signature"], `sha256=${assinaturaEsperada}`);
  assertEquals(c.headers["X-Contract-Version"], OUTBOUND_CONTRACT_VERSION);
  assertEquals(c.headers["X-Contract-Version"], "v1");
});

// ── v2 de saida (OS_WEBHOOK_CONTRACT_VERSION) ──────────────────────────────

function capturaFetch() {
  const calls: Array<{ body: string; headers: Record<string, string> }> = [];
  const fn = async (_url: unknown, init?: RequestInit) => {
    calls.push({
      body: String(init?.body ?? ""),
      headers: (init?.headers ?? {}) as Record<string, string>,
    });
    return new Response("{}", { status: 200 });
  };
  return { calls, fetchImpl: fn as unknown as typeof fetch };
}

Deno.test("v2: declara contract_version dentro do corpo assinado", async () => {
  const v2 = capturaFetch();
  const ok = await deliverEvent(
    EVENT,
    "https://erp.example/hook",
    "sekrit",
    v2.fetchImpl,
    new CircuitBreaker(ERP_BREAKER_OPTIONS),
    "v2",
  );
  assertEquals(ok, true);
  assertEquals(v2.calls[0].headers["X-Contract-Version"], "v2");

  const corpo = JSON.parse(v2.calls[0].body);
  assertEquals(corpo.contract_version, "v2");
  // Nenhum campo de negocio muda entre v1 e v2.
  delete corpo.contract_version;
  assertEquals(corpo, {
    event_id: EVENT.event_id,
    event: EVENT.event,
    os_id: EVENT.os_id,
    payload: EVENT.payload,
    attempts: EVENT.attempts,
  });
  // A assinatura cobre o corpo com o campo novo.
  assertEquals(
    v2.calls[0].headers["X-Webhook-Signature"],
    `sha256=${await signBody(v2.calls[0].body, "sekrit")}`,
  );
});

Deno.test("v2: sem o parametro, a entrega continua v1 byte a byte", async () => {
  const padrao = capturaFetch();
  await deliverEvent(EVENT, "https://erp.example/hook", "sekrit", padrao.fetchImpl);
  const corpoV1 = JSON.stringify({
    event_id: EVENT.event_id,
    event: EVENT.event,
    os_id: EVENT.os_id,
    payload: EVENT.payload,
    attempts: EVENT.attempts,
  });
  assertEquals(padrao.calls[0].body, corpoV1);
  assertEquals(padrao.calls[0].headers["X-Contract-Version"], OUTBOUND_CONTRACT_VERSION);
  assertEquals(padrao.calls[0].body.includes("contract_version"), false);
});

Deno.test("v2: variavel de ambiente ausente, vazia ou desconhecida cai no v1", () => {
  assertEquals(resolveOutboundVersion(undefined), "v1");
  assertEquals(resolveOutboundVersion(""), "v1");
  assertEquals(resolveOutboundVersion("  "), "v1");
  assertEquals(resolveOutboundVersion("v9"), "v1");
  assertEquals(resolveOutboundVersion("V2"), "v1");
  assertEquals(resolveOutboundVersion("v2"), "v2");
  assertEquals(resolveOutboundVersion(" v2 "), "v2");
});
