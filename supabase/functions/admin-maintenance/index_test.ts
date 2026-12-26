/**
 * admin-maintenance — teste de contrato do caminho de validacao de payload.
 *
 * Unitario: so o schema + o contrato de erro compartilhado, sem rede e sem
 * backend (o import de `index.ts` traz o schema; o handler nao e chamado).
 */
import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";

import {
  INVALID_JSON,
  INVALID_JSON_STATUS,
  parseJsonBody,
  VALIDATION_FAILED,
  VALIDATION_STATUS,
} from "../_shared/validation.ts";
import { BodySchema, requiredForAction } from "./index.ts";

const REQUEST_ID = "req-admin-maintenance-test";

function post(body: string) {
  return new Request("http://localhost/admin-maintenance", { method: "POST", body });
}

Deno.test("admin-maintenance: payload valido passa", async () => {
  const parsed = await parseJsonBody(
    post(JSON.stringify({ action: "stats" })),
    BodySchema,
    REQUEST_ID,
  );
  assertEquals(parsed.ok, true);
  if (parsed.ok) assertEquals(parsed.data.action, "stats");
});

Deno.test("admin-maintenance: payload valido com parametros opcionais passa", async () => {
  const parsed = await parseJsonBody(
    post(JSON.stringify({ action: "history", history_limit: 50 })),
    BodySchema,
    REQUEST_ID,
  );
  assertEquals(parsed.ok, true);
  if (parsed.ok) assertEquals(parsed.data.history_limit, 50);
});

Deno.test("admin-maintenance: campo obrigatorio ausente -> 422 VALIDATION_FAILED", async () => {
  const parsed = await parseJsonBody(post(JSON.stringify({})), BodySchema, REQUEST_ID);
  assertEquals(parsed.ok, false);
  if (parsed.ok) return;
  assertEquals(parsed.status, VALIDATION_STATUS);
  assertEquals(parsed.status, 422);
  assertEquals(parsed.body.code, VALIDATION_FAILED);
  assertEquals(
    parsed.body.fields.some((f) => f.field === "action"),
    true,
  );
});

Deno.test("admin-maintenance: tipo incorreto -> 422 invalid_type no campo certo", async () => {
  const parsed = await parseJsonBody(
    post(JSON.stringify({ action: "history", history_limit: "50" })),
    BodySchema,
    REQUEST_ID,
  );
  assertEquals(parsed.ok, false);
  if (parsed.ok) return;
  assertEquals(parsed.status, VALIDATION_STATUS);
  assertEquals(parsed.body.code, VALIDATION_FAILED);
  const field = parsed.body.fields.find((f) => f.field === "history_limit");
  assertEquals(field?.code, "invalid_type");
});

Deno.test("admin-maintenance: action fora do enum -> 422 com o campo action", async () => {
  const parsed = await parseJsonBody(
    post(JSON.stringify({ action: "drop_database" })),
    BodySchema,
    REQUEST_ID,
  );
  assertEquals(parsed.ok, false);
  if (parsed.ok) return;
  assertEquals(parsed.status, VALIDATION_STATUS);
  assertEquals(parsed.body.fields[0].field, "action");
});

Deno.test("admin-maintenance: string vazia onde ha min -> 422 too_small", async () => {
  const parsed = await parseJsonBody(
    post(JSON.stringify({ action: "manual_analyze", analyze_table: "" })),
    BodySchema,
    REQUEST_ID,
  );
  assertEquals(parsed.ok, false);
  if (parsed.ok) return;
  assertEquals(parsed.status, VALIDATION_STATUS);
  const field = parsed.body.fields.find((f) => f.field === "analyze_table");
  assertEquals(field?.code, "too_small");
});

Deno.test("admin-maintenance: corpo que nao e JSON -> 400 INVALID_JSON no campo body", async () => {
  const parsed = await parseJsonBody(post("isto nao e json"), BodySchema, REQUEST_ID);
  assertEquals(parsed.ok, false);
  if (parsed.ok) return;
  assertEquals(parsed.status, INVALID_JSON_STATUS);
  assertEquals(parsed.status, 400);
  assertEquals(parsed.body.code, INVALID_JSON);
  assertEquals(parsed.body.fields.length, 1);
  assertEquals(parsed.body.fields[0].field, "body");
});

Deno.test("admin-maintenance: corpo de erro tem exatamente as chaves do contrato", async () => {
  const parsed = await parseJsonBody(post(JSON.stringify({})), BodySchema, REQUEST_ID);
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
  assertEquals(parsed.body.requestId, REQUEST_ID);
});

Deno.test(
  "admin-maintenance: cleanup_per_org sem organization_id -> 422 required_for_action",
  () => {
    // O schema aceita (organization_id e opcional para as outras actions); quem
    // reprova e a checagem por acao dentro do handler.
    const schemaOk = BodySchema.safeParse({ action: "cleanup_per_org" });
    assertEquals(schemaOk.success, true);

    const body = requiredForAction("organization_id", "cleanup_per_org", REQUEST_ID);
    assertEquals(body.code, VALIDATION_FAILED);
    assertEquals(body.fields, [
      {
        field: "organization_id",
        code: "required_for_action",
        message: "organization_id é obrigatório para a ação cleanup_per_org",
      },
    ]);
    assertEquals(Object.keys(body).sort(), ["code", "error", "fields", "message", "requestId"]);
    assertEquals(body.error, body.message);
    assertEquals(body.requestId, REQUEST_ID);
  },
);

Deno.test("admin-maintenance: kill_backend sem kill_pid -> 422 required_for_action", () => {
  const schemaOk = BodySchema.safeParse({ action: "kill_backend" });
  assertEquals(schemaOk.success, true);

  const body = requiredForAction("kill_pid", "kill_backend", REQUEST_ID);
  assertEquals(body.code, VALIDATION_FAILED);
  assertEquals(body.fields[0].field, "kill_pid");
  assertEquals(body.fields[0].code, "required_for_action");
});
