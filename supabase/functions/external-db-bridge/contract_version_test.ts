/**
 * Contrato de erro + versionamento do external-db-bridge.
 *
 * O bridge mantem o envelope PROPRIO (`{ success: false, error: { code, message } }`);
 * o que mudou e o status (422 para payload fora do schema, 400 so para corpo
 * que nem JSON e) e o novo `error.fields`, opcional, dizendo qual campo reprovou.
 *
 * Tudo unitario: exercita os mesmos helpers que o index.ts usa, sem rede e sem
 * subir a function.
 */
import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import {
  BRIDGE_ERROR_CODES,
  BridgeRequestSchema,
  BridgeResponseSchema,
  bridgeInvalidJson,
  bridgeInvalidPayload,
  missingShapeField,
  validateRequestShape,
} from "./contract.ts";
import { fieldsFromZod } from "../_shared/validation.ts";
import {
  contractVersionHeaders,
  resolveContractVersion,
  CONTRACT_VERSION_FIELD,
  CONTRACT_VERSION_HEADER,
} from "../_shared/contract-version.ts";

const VALID_PAYLOAD = {
  action: "sync_order",
  table: "service_orders",
  params: { id: "3f2504e0-4f89-11d3-9a0c-0305e82c3301", data: { status: "aberta" } },
};

/** Mesmo caminho do index.ts: parse do schema -> 422 com `fields` do zod. */
function rejectPayload(payload: unknown) {
  const parsed = BridgeRequestSchema.safeParse(payload);
  if (parsed.success) throw new Error("payload deveria ter sido reprovado");
  return bridgeInvalidPayload(
    "Payload does not match the bridge contract",
    fieldsFromZod(parsed.error),
  );
}

Deno.test("external-db-bridge: payload valido passa", () => {
  const parsed = BridgeRequestSchema.safeParse(VALID_PAYLOAD);
  assertEquals(parsed.success, true);
  assertEquals(validateRequestShape(BridgeRequestSchema.parse(VALID_PAYLOAD)), null);
});

Deno.test("external-db-bridge: campo obrigatorio ausente -> 422 com o campo em fields", () => {
  const { status, body } = rejectPayload({ table: "service_orders", params: {} });
  assertEquals(status, 422);
  if (body.success) throw new Error("esperava corpo de erro");
  assertEquals(body.error.code, "INVALID_PAYLOAD");
  assertEquals(body.error.fields?.map((f) => f.field).includes("action"), true);
});

Deno.test("external-db-bridge: tipo incorreto -> 422 com code invalid_type no campo certo", () => {
  const { status, body } = rejectPayload({ ...VALID_PAYLOAD, params: "nao-e-objeto" });
  assertEquals(status, 422);
  if (body.success) throw new Error("esperava corpo de erro");
  assertEquals(body.error.fields, [
    { field: "params", code: "invalid_type", message: "Expected object, received string" },
  ]);
});

Deno.test("external-db-bridge: valor vazio -> 422 apontando o campo vazio", () => {
  // `params.id` e `z.string().uuid()`: string vazia reprova como invalid_string.
  // O contrato do bridge nao tem nenhum `min()`, entao nao ha caso `too_small`.
  const { status, body } = rejectPayload({
    action: "sync_order",
    table: "service_orders",
    params: { id: "", data: { status: "aberta" } },
  });
  assertEquals(status, 422);
  if (body.success) throw new Error("esperava corpo de erro");
  assertEquals(
    body.error.fields?.map((f) => [f.field, f.code]),
    [["params.id", "invalid_string"]],
  );
});

Deno.test("external-db-bridge: enum vazio -> 422 com invalid_enum_value", () => {
  const { body } = rejectPayload({ action: "", table: "service_orders", params: {} });
  if (body.success) throw new Error("esperava corpo de erro");
  assertEquals(
    body.error.fields?.map((f) => [f.field, f.code]),
    [["action", "invalid_enum_value"]],
  );
});

Deno.test("external-db-bridge: corpo que nao e JSON -> 400 com field body", () => {
  let failure;
  try {
    JSON.parse("isto-nao-e-json");
    throw new Error("JSON.parse deveria ter falhado");
  } catch {
    failure = bridgeInvalidJson();
  }
  assertEquals(failure.status, 400);
  if (failure.body.success) throw new Error("esperava corpo de erro");
  assertEquals(failure.body.error.code, "INVALID_PAYLOAD");
  assertEquals(failure.body.error.fields, [
    { field: "body", code: "invalid_json", message: "Corpo nao e um JSON valido" },
  ]);
});

Deno.test("external-db-bridge: envelope publicado + o trio do formato unico no topo", () => {
  const { body } = rejectPayload({ table: "service_orders", params: {} });
  if (body.success) throw new Error("esperava corpo de erro");
  // O envelope publicado NAO muda: mesmas chaves, mesmos valores.
  assertEquals(Object.keys(body.error).sort(), ["code", "fields", "message"]);
  assertEquals(BridgeResponseSchema.safeParse(body).success, true);
  // E o mesmo trio aparece no topo, para o leitor unico do projeto.
  assertEquals(Object.keys(body).sort(), ["code", "error", "fields", "message", "success"]);
  assertEquals(body.code, body.error.code);
  assertEquals(body.message, body.error.message);
  assertEquals(body.fields, body.error.fields);
});

Deno.test("external-db-bridge: erro sem fields continua valido (401/404/500)", () => {
  assertEquals(
    BridgeResponseSchema.safeParse({
      success: false,
      error: { code: "UNAUTHORIZED", message: "Missing bearer token" },
    }).success,
    true,
  );
});

Deno.test("external-db-bridge: versao desconhecida -> 422 no envelope do bridge", () => {
  const req = new Request("https://x/external-db-bridge", {
    method: "POST",
    headers: { [CONTRACT_VERSION_HEADER]: "v9" },
  });
  const resolved = resolveContractVersion(req, "req-1", VALID_PAYLOAD);
  assertEquals(resolved.ok, false);
  if (resolved.ok) throw new Error("esperava versao recusada");

  const { status, body } = bridgeInvalidPayload(resolved.body.message, resolved.body.fields);
  assertEquals(status, 422);
  if (body.success) throw new Error("esperava corpo de erro");
  assertEquals(body.error.code, "INVALID_PAYLOAD");
  assertEquals(
    body.error.fields?.map((f) => f.field),
    ["contract_version"],
  );
  assertEquals(BridgeResponseSchema.safeParse(body).success, true);
});

Deno.test("external-db-bridge: versao vem do header, do corpo ou do default", () => {
  const withHeader = new Request("https://x/external-db-bridge", {
    method: "POST",
    headers: { [CONTRACT_VERSION_HEADER]: "v2" },
  });
  assertEquals(resolveContractVersion(withHeader, "req-1", VALID_PAYLOAD), {
    ok: true,
    version: "v2",
    source: "header",
  });

  const plain = new Request("https://x/external-db-bridge", { method: "POST" });
  assertEquals(
    resolveContractVersion(plain, "req-2", { ...VALID_PAYLOAD, contract_version: "v2" }),
    {
      ok: true,
      version: "v2",
      source: "body",
    },
  );
  assertEquals(resolveContractVersion(plain, "req-3", VALID_PAYLOAD), {
    ok: true,
    version: "v1",
    source: "default",
  });
});

Deno.test("external-db-bridge: contract_version no corpo nao reprova o payload", () => {
  // z.object ignora chave extra: emissor que manda `contract_version` no corpo
  // continua passando no schema do bridge.
  const parsed = BridgeRequestSchema.safeParse({ ...VALID_PAYLOAD, contract_version: "v1" });
  assertEquals(parsed.success, true);
});

Deno.test("external-db-bridge: resposta ecoa X-Contract-Version", () => {
  assertEquals(contractVersionHeaders("v1"), { "X-Contract-Version": "v1" });
  assertEquals(contractVersionHeaders("v2"), { "X-Contract-Version": "v2" });
});

/** Mesmo caminho do index.ts para falha de forma (acao x tabela validas, campo faltando). */
function rejectShape(payload: unknown) {
  const parsed = BridgeRequestSchema.parse(payload);
  if (validateRequestShape(parsed) !== "INVALID_PAYLOAD") {
    throw new Error("esperava INVALID_PAYLOAD de forma");
  }
  const missing = missingShapeField(parsed);
  const message = `${missing} is required for ${parsed.action}`;
  return bridgeInvalidPayload(message, [{ field: missing, code: "custom", message }]);
}

Deno.test("external-db-bridge: params.data ausente aponta params.data, nao 'not allowed'", () => {
  const { status, body } = rejectShape({
    action: "sync_order",
    table: "service_orders",
    params: { id: "3f2504e0-4f89-11d3-9a0c-0305e82c3301" },
  });
  assertEquals(status, 422);
  if (body.success) throw new Error("esperava corpo de erro");
  assertEquals(body.error.fields, [
    {
      field: "params.data",
      code: "custom",
      message: "params.data is required for sync_order",
    },
  ]);
  assertEquals(body.error.message.includes("not allowed"), false);
});

Deno.test("external-db-bridge: update_status sem params.id aponta params.id", () => {
  const { body } = rejectShape({
    action: "update_status",
    table: "service_orders",
    params: { data: { status: "aprovada" } },
  });
  if (body.success) throw new Error("esperava corpo de erro");
  assertEquals(
    body.error.fields?.map((f) => f.field),
    ["params.id"],
  );
  assertEquals(BridgeResponseSchema.safeParse(body).success, true);
});

Deno.test(
  "external-db-bridge: combinacao acao x tabela invalida continua ACTION_NOT_ALLOWED/400",
  () => {
    // Nao e falha de payload: segue no caminho do `fail()`, fora do envelope 422.
    const parsed = BridgeRequestSchema.parse({
      action: "fetch_inventory",
      table: "service_orders",
      params: {},
    });
    assertEquals(validateRequestShape(parsed), "ACTION_NOT_ALLOWED");
  },
);

// --- Descontinuação de versão: v1 em sunset continua atendido --------------
// Simula o único interruptor do sistema (DEPRECATED_VERSIONS em
// _shared/contract-version.ts, hoje vazio): todas as respostas do bridge
// passam por contractVersionHeaders, então marcar v1 aqui é o que acontece em
// produção no dia em que o v1 entrar em descontinuação.
const EM_DESCONTINUACAO = { v1: "2027-06-30T00:00:00Z" } as const;

Deno.test(
  "descontinuacao: emissor v1 continua aceito, com Deprecation e Sunset no cabecalho",
  () => {
    const req = new Request("https://x/external-db-bridge", {
      method: "POST",
      headers: { [CONTRACT_VERSION_HEADER]: "v1" },
    });
    const resolved = resolveContractVersion(req, "req-dep", VALID_PAYLOAD);
    // A versão em descontinuação NÃO vira recusa: o emissor de hoje segue passando.
    assertEquals(resolved, { ok: true, version: "v1", source: "header" });
    assertEquals(BridgeRequestSchema.safeParse(VALID_PAYLOAD).success, true);

    const headers = contractVersionHeaders("v1", EM_DESCONTINUACAO);
    assertEquals(headers["X-Contract-Version"], "v1");
    assertEquals(headers.Deprecation, "true");
    assertEquals(headers.Sunset, new Date("2027-06-30T00:00:00Z").toUTCString());
  },
);

Deno.test("descontinuacao: o corpo da resposta v1 nao muda (so o cabecalho avisa)", () => {
  const corpo = {
    success: true as const,
    action: "sync_order" as const,
    table: "service_orders" as const,
    data: [{ id: "1" }],
    metadata: { execution_time_ms: 12 },
  };
  assertEquals(BridgeResponseSchema.safeParse(corpo).success, true);
  // Mesmo corpo com e sem descontinuação: o aviso vive só nos headers.
  const semAviso = contractVersionHeaders("v1");
  const comAviso = contractVersionHeaders("v1", EM_DESCONTINUACAO);
  assertEquals(semAviso["X-Contract-Version"], comAviso["X-Contract-Version"]);
  assertEquals(semAviso.Deprecation, undefined);
  assertEquals(comAviso.Deprecation, "true");
});

Deno.test("descontinuacao: quem ja migrou para v2 nao recebe aviso nenhum", () => {
  const req = new Request("https://x/external-db-bridge", {
    method: "POST",
    headers: { [CONTRACT_VERSION_HEADER]: "v2" },
  });
  assertEquals(resolveContractVersion(req, "req-v2", VALID_PAYLOAD), {
    ok: true,
    version: "v2",
    source: "header",
  });
  const headers = contractVersionHeaders("v2", EM_DESCONTINUACAO);
  assertEquals(headers.Deprecation, undefined);
  assertEquals(headers.Sunset, undefined);
});

Deno.test(
  "descontinuacao: emissor sem header continua caindo no v1 (nao e empurrado para o v2)",
  () => {
    const req = new Request("https://x/external-db-bridge", { method: "POST" });
    const resolved = resolveContractVersion(req, "req-sem-header", VALID_PAYLOAD);
    assertEquals(resolved, { ok: true, version: "v1", source: "default" });
    assertEquals(contractVersionHeaders("v1", EM_DESCONTINUACAO).Deprecation, "true");
  },
);

Deno.test("descontinuacao: data de sunset ja vencida ainda assim e atendida", () => {
  // Compatibilidade retroativa de verdade: passar do Sunset avisa, nao bloqueia.
  const vencida = { v1: "2020-01-01T00:00:00Z" } as const;
  const req = new Request("https://x/external-db-bridge", {
    method: "POST",
    headers: { [CONTRACT_VERSION_HEADER]: "v1" },
  });
  assertEquals(resolveContractVersion(req, "req-vencida", VALID_PAYLOAD).ok, true);
  assertEquals(
    contractVersionHeaders("v1", vencida).Sunset,
    new Date("2020-01-01T00:00:00Z").toUTCString(),
  );
});

// --- Versao desconhecida tem codigo proprio, nao INVALID_PAYLOAD ------------

Deno.test("versao de contrato desconhecida responde UNSUPPORTED_CONTRACT_VERSION", () => {
  // Antes saia como INVALID_PAYLOAD e o emissor nao distinguia "corpo errado"
  // de "versao errada" — tentava consertar o payload no lugar do header.
  const req = new Request("https://x/external-db-bridge", {
    method: "POST",
    headers: { [CONTRACT_VERSION_HEADER]: "v9" },
  });
  const resolvida = resolveContractVersion(req, "req-v9", VALID_PAYLOAD);
  assertEquals(resolvida.ok, false);
  if (resolvida.ok) return;

  const { status, body } = bridgeInvalidPayload(
    resolvida.body.message,
    resolvida.body.fields,
    "UNSUPPORTED_CONTRACT_VERSION",
  );
  assertEquals(status, 422);
  if (body.success) throw new Error("esperava corpo de erro");
  assertEquals(body.code, "UNSUPPORTED_CONTRACT_VERSION");
  assertEquals(body.error.code, "UNSUPPORTED_CONTRACT_VERSION");
  assertEquals(body.fields?.[0].field, CONTRACT_VERSION_FIELD);
  // E o index.ts precisa passar o codigo, senao o teste acima nao representa nada.
  assertEquals(BRIDGE_ERROR_CODES.includes("UNSUPPORTED_CONTRACT_VERSION"), true);
});

Deno.test("index.ts passa o codigo de versao ao montar a recusa", async () => {
  const src = await Deno.readTextFile(new URL("./index.ts", import.meta.url));
  const trecho = src.slice(src.indexOf("resolveContractVersion(req"));
  assertEquals(
    /bridgeInvalidPayload\([\s\S]{0,200}?UNSUPPORTED_CONTRACT_VERSION/.test(trecho),
    true,
    "a recusa de versao tem de sair com UNSUPPORTED_CONTRACT_VERSION",
  );
});
