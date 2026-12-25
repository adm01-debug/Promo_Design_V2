// Teste de contrato de brand-guidelines-infer: so o caminho de validacao de
// payload (RequestSchema) e o envelope unico de erro. Sem rede, sem backend.
import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import {
  INVALID_JSON,
  INVALID_JSON_STATUS,
  VALIDATION_FAILED,
  VALIDATION_STATUS,
  parseJsonBody,
  parseValue,
} from "../_shared/validation.ts";
import { ProposalSchema, RequestSchema } from "./index.ts";

const REQUEST_ID = "req-brand-guidelines-infer";
const CLIENT_ID = "11111111-2222-3333-4444-555555555555";

function postJson(body: string): Request {
  return new Request("http://localhost/brand-guidelines-infer", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
  });
}

Deno.test("payload valido passa", () => {
  const parsed = parseValue(
    { client_id: CLIENT_ID, asset_urls: ["https://exemplo.com/logo.png"] },
    RequestSchema,
    REQUEST_ID,
  );
  assertEquals(parsed.ok, true);
  if (parsed.ok) {
    assertEquals(parsed.data.client_id, CLIENT_ID);
    assertEquals(parsed.data.asset_urls, ["https://exemplo.com/logo.png"]);
  }
});

Deno.test("asset_urls e opcional", () => {
  const parsed = parseValue({ client_id: CLIENT_ID }, RequestSchema, REQUEST_ID);
  assertEquals(parsed.ok, true);
  if (parsed.ok) assertEquals(parsed.data.asset_urls, undefined);
});

Deno.test("campo obrigatorio ausente -> 422 com o campo em fields", () => {
  const parsed = parseValue({}, RequestSchema, REQUEST_ID);
  assertEquals(parsed.ok, false);
  if (parsed.ok) return;
  assertEquals(parsed.status, VALIDATION_STATUS);
  assertEquals(parsed.body.code, VALIDATION_FAILED);
  assertEquals(parsed.body.fields.map((f) => f.field).includes("client_id"), true);
});

Deno.test("tipo incorreto -> 422 com invalid_type no campo certo", () => {
  const parsed = parseValue({ client_id: 123 }, RequestSchema, REQUEST_ID);
  assertEquals(parsed.ok, false);
  if (parsed.ok) return;
  assertEquals(parsed.status, VALIDATION_STATUS);
  assertEquals(parsed.body.code, VALIDATION_FAILED);
  assertEquals(parsed.body.fields[0].field, "client_id");
  assertEquals(parsed.body.fields[0].code, "invalid_type");
});

Deno.test("asset_urls com item que nao e URL -> 422 apontando o indice", () => {
  const parsed = parseValue(
    { client_id: CLIENT_ID, asset_urls: ["   "] },
    RequestSchema,
    REQUEST_ID,
  );
  assertEquals(parsed.ok, false);
  if (parsed.ok) return;
  assertEquals(parsed.status, VALIDATION_STATUS);
  assertEquals(parsed.body.fields[0].field, "asset_urls.0");
  assertEquals(parsed.body.fields[0].code, "invalid_string");
});

Deno.test("client_id vazio -> 422 (uuid invalido)", () => {
  const parsed = parseValue({ client_id: "" }, RequestSchema, REQUEST_ID);
  assertEquals(parsed.ok, false);
  if (parsed.ok) return;
  assertEquals(parsed.status, VALIDATION_STATUS);
  assertEquals(parsed.body.fields[0].field, "client_id");
});

Deno.test("valor vazio onde ha min -> 422 com too_small (ProposalSchema)", () => {
  const parsed = parseValue(
    { primary_colors: [{ name: "", hex: "#aabbcc" }], do_rules: ["ab"] },
    ProposalSchema,
    REQUEST_ID,
  );
  assertEquals(parsed.ok, false);
  if (parsed.ok) return;
  assertEquals(parsed.status, VALIDATION_STATUS);
  assertEquals(
    parsed.body.fields.map((f) => `${f.field}:${f.code}`),
    ["primary_colors.0.name:too_small", "do_rules.0:too_small"],
  );
});

Deno.test("corpo que nao e JSON -> 400 INVALID_JSON no campo body", async () => {
  const parsed = await parseJsonBody(postJson("isto nao e json"), RequestSchema, REQUEST_ID);
  assertEquals(parsed.ok, false);
  if (parsed.ok) return;
  assertEquals(parsed.status, INVALID_JSON_STATUS);
  assertEquals(parsed.body.code, INVALID_JSON);
  assertEquals(parsed.body.fields[0].field, "body");
});

Deno.test("corpo de erro tem exatamente as chaves do contrato e error === message", async () => {
  const parsed = await parseJsonBody(postJson(JSON.stringify({})), RequestSchema, REQUEST_ID);
  assertEquals(parsed.ok, false);
  if (parsed.ok) return;
  assertEquals(Object.keys(parsed.body).sort(), [
    "code",
    "error",
    "fields",
    "message",
    "requestId",
  ]);
  assertEquals(parsed.body.error, parsed.body.message);
  assertEquals(typeof parsed.body.error, "string");
  assertEquals(parsed.body.requestId, REQUEST_ID);
});
