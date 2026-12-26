// Teste de contrato de brand-guidelines-infer: so o caminho de validacao de
// payload (RequestSchema) e o envelope unico de erro. Sem rede, sem backend.
import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import {
  INVALID_JSON,
  INVALID_JSON_STATUS,
  VALIDATION_FAILED,
  VALIDATION_STATUS,
  contractError,
  fieldsFromZod,
  parseJsonBody,
  parseValue,
} from "../_shared/validation.ts";
import { AI_CONTRACT_MISMATCH, ProposalSchema, RequestSchema } from "./lib.ts";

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

// ATENCAO: este teste exercita o SCHEMA pelo helper generico `parseValue`, que
// devolve 422. A resposta do ENDPOINT para a proposta reprovada e 502
// AI_CONTRACT_MISMATCH — a falha e do fornecedor de IA, nao do payload do
// chamador. O teste logo abaixo fixa esse caminho.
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

// --- Caminho real da proposta reprovada: 502 AI_CONTRACT_MISMATCH -----------

Deno.test("proposta da IA fora do contrato -> 502 AI_CONTRACT_MISMATCH, nao 422", async () => {
  const falha = ProposalSchema.safeParse({
    primary_colors: [{ name: "azul", hex: "azul" }],
    do_rules: ["usar o logo com respiro"],
  });
  assertEquals(falha.success, false);
  if (falha.success) return;

  // O corpo que o index.ts monta nesse ponto.
  const corpo = contractError(
    AI_CONTRACT_MISMATCH,
    "Proposta da IA falhou validação",
    fieldsFromZod(falha.error),
    REQUEST_ID,
  );
  assertEquals(corpo.code, AI_CONTRACT_MISMATCH);
  assertEquals(corpo.code === VALIDATION_FAILED, false);
  assertEquals(corpo.fields[0].field, "primary_colors.0.hex");
  assertEquals(typeof corpo.error, "string");

  // E o status: 502, porque quem errou foi o fornecedor, nao o chamador.
  const src = await Deno.readTextFile(new URL("./index.ts", import.meta.url));
  const trecho = src.slice(src.indexOf("ProposalSchema.safeParse"));
  assertEquals(
    /AI_CONTRACT_MISMATCH[\s\S]{0,400}?\n\s*502,/.test(trecho),
    true,
    "a proposta reprovada tem de sair em 502 com AI_CONTRACT_MISMATCH",
  );
});
