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

Deno.test(
  "external-db-bridge: corpo de erro tem exatamente success + error{code,message,fields}",
  () => {
    const { body } = rejectPayload({ table: "service_orders", params: {} });
    assertEquals(Object.keys(body).sort(), ["error", "success"]);
    if (body.success) throw new Error("esperava corpo de erro");
    assertEquals(Object.keys(body.error).sort(), ["code", "fields", "message"]);
    // O envelope publicado continua valido (teste antigo nao quebra).
    assertEquals(BridgeResponseSchema.safeParse(body).success, true);
  },
);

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
