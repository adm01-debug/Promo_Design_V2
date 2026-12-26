import { assertEquals, assert } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { z } from "https://esm.sh/zod@3.23.8";
import {
  contractError,
  fieldsFromZod,
  INVALID_JSON,
  INVALID_JSON_STATUS,
  parseJsonBody,
  parseValue,
  readContractError,
  summarize,
  validationError,
  VALIDATION_FAILED,
  VALIDATION_STATUS,
} from "./validation.ts";

const Schema = z.object({
  action: z.literal("enqueue"),
  prompt: z.string().trim().min(5).max(40),
  quantity: z.number().int().min(1),
  tags: z.array(z.string().min(1)).optional(),
});

function post(body: string | null, headers: Record<string, string> = {}): Request {
  return new Request("https://edge.test/fn", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body,
  });
}

const RID = "rid-test";

Deno.test("envelope: campos fixos e `error` string (o front so le string)", () => {
  const body = contractError(
    VALIDATION_FAILED,
    "msg",
    [{ field: "a", code: "c", message: "m" }],
    RID,
  );
  assertEquals(Object.keys(body).sort(), ["code", "error", "fields", "message", "requestId"]);
  assertEquals(typeof body.error, "string");
  assertEquals(body.error, body.message);
  assertEquals(body.requestId, RID);
});

Deno.test("payload valido passa e devolve data tipada", async () => {
  const r = await parseJsonBody(
    post(JSON.stringify({ action: "enqueue", prompt: "um prompt", quantity: 2 })),
    Schema,
    RID,
  );
  assert(r.ok);
  assertEquals(r.data.quantity, 2);
});

Deno.test("campo ausente -> 422 com o campo que faltou", async () => {
  const r = await parseJsonBody(
    post(JSON.stringify({ action: "enqueue", prompt: "um prompt" })),
    Schema,
    RID,
  );
  assert(!r.ok);
  assertEquals(r.status, VALIDATION_STATUS);
  assertEquals(r.body.code, VALIDATION_FAILED);
  assertEquals(
    r.body.fields.map((f) => f.field),
    ["quantity"],
  );
  assertEquals(r.body.fields[0].code, "invalid_type");
});

Deno.test("tipo errado -> 422 apontando o campo, nao o corpo inteiro", async () => {
  const r = await parseJsonBody(
    post(JSON.stringify({ action: "enqueue", prompt: "um prompt", quantity: "2" })),
    Schema,
    RID,
  );
  assert(!r.ok);
  assertEquals(r.status, VALIDATION_STATUS);
  assertEquals(r.body.fields[0], {
    field: "quantity",
    code: "invalid_type",
    message: "Expected number, received string",
  });
});

Deno.test("valor vazio -> 422 com too_small no campo certo", async () => {
  const r = await parseJsonBody(
    post(JSON.stringify({ action: "enqueue", prompt: "", quantity: 1 })),
    Schema,
    RID,
  );
  assert(!r.ok);
  assertEquals(
    r.body.fields.map((f) => [f.field, f.code]),
    [["prompt", "too_small"]],
  );
});

Deno.test("item vazio dentro de array -> campo com indice", async () => {
  const r = await parseJsonBody(
    post(JSON.stringify({ action: "enqueue", prompt: "um prompt", quantity: 1, tags: ["ok", ""] })),
    Schema,
    RID,
  );
  assert(!r.ok);
  assertEquals(r.body.fields[0].field, "tags.1");
});

Deno.test("varios campos invalidos -> todos na lista, resumo cita no maximo 3", async () => {
  const r = await parseJsonBody(
    post(JSON.stringify({ action: "x", prompt: "", quantity: 0, tags: [""] })),
    Schema,
    RID,
  );
  assert(!r.ok);
  assertEquals(r.body.fields.length, 4);
  assert(r.body.message.includes("(+1 campo)"), r.body.message);
});

Deno.test("corpo que nao e JSON -> 400 INVALID_JSON (nao 422)", async () => {
  const r = await parseJsonBody(post("{nao-json"), Schema, RID);
  assert(!r.ok);
  assertEquals(r.status, INVALID_JSON_STATUS);
  assertEquals(r.body.code, INVALID_JSON);
  assertEquals(r.body.fields[0].field, "body");
});

Deno.test("corpo vazio conta como {} e o schema diz o que faltou", async () => {
  const r = await parseJsonBody(post(null), Schema, RID);
  assert(!r.ok);
  assertEquals(r.status, VALIDATION_STATUS);
  assert(r.body.fields.some((f) => f.field === "prompt"));
});

Deno.test("parseValue valida linha vinda de RPC com a mesma forma de erro", () => {
  const Row = z.object({ event_id: z.string().uuid(), attempts: z.number().int().min(0) });
  const bad = parseValue({ event_id: "nao-uuid", attempts: -1 }, Row, RID);
  assert(!bad.ok);
  assertEquals(bad.body.code, VALIDATION_FAILED);
  assertEquals(bad.body.fields.map((f) => f.field).sort(), ["attempts", "event_id"]);
  const good = parseValue(
    { event_id: "11111111-1111-4111-8111-111111111111", attempts: 0 },
    Row,
    RID,
  );
  assert(good.ok);
});

Deno.test("discriminated union: discriminador errado vira campo action", () => {
  const Union = z.discriminatedUnion("action", [
    z.object({ action: z.literal("a"), x: z.number() }),
    z.object({ action: z.literal("b"), y: z.string() }),
  ]);
  const parsed = Union.safeParse({ action: "c" });
  assert(!parsed.success);
  const fields = fieldsFromZod(parsed.error);
  assertEquals(fields[0].field, "action");
});

Deno.test("summarize: sem campos nao gera mensagem vazia", () => {
  assertEquals(summarize([]), "Dados invalidos no corpo da requisicao");
});

Deno.test("validationError mantem code e status coerentes", () => {
  const parsed = Schema.safeParse({});
  assert(!parsed.success);
  const body = validationError(parsed.error, RID);
  assertEquals(body.code, VALIDATION_FAILED);
  assert(body.fields.length > 0);
});

// --- readContractError: so recusa de validacao, nada mais -------------------

Deno.test("readContractError ignora erro que nao e de validacao (sem lista de campos)", () => {
  // Um 503 de servico nao configurado tambem carrega `code`. Antes bastava isso
  // para o leitor devolver uma "recusa de validacao" e o chamador culpar o
  // payload do usuario por uma falha de configuracao do servidor.
  assertEquals(readContractError({ error: "IA indisponível", code: "AI_NOT_CONFIGURED" }), null);
  assertEquals(readContractError({ code: "INTERNAL", message: "falha" }), null);
  assertEquals(readContractError({ codigo: "ERRO_INTERNO", mensagem: "falha" }), null);

  // Com a lista (mesmo vazia) e recusa de validacao e o leitor responde.
  const lido = readContractError({
    error: "Parâmetros inválidos",
    code: VALIDATION_FAILED,
    message: "Parâmetros inválidos",
    fields: [{ field: "client_id", code: "invalid_type", message: "esperado uuid" }],
  });
  assertEquals(lido?.code, VALIDATION_FAILED);
  assertEquals(lido?.fields[0].field, "client_id");
  assertEquals(readContractError({ code: VALIDATION_FAILED, fields: [] })?.fields, []);
});
