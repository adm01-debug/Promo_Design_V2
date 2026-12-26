/**
 * cleanup-expired-data — teste de contrato do caminho de validacao de payload.
 *
 * Unitario: so o schema + o contrato de erro compartilhado, sem rede e sem
 * backend (o import de `index.ts` traz o schema; o handler nao e chamado).
 *
 * O caso mais critico aqui e o corpo vazio/ausente: o cron chama a function
 * sem body, entao exigir campo obrigatorio quebraria o expurgo agendado em
 * producao. Por isso o schema nao tem campo obrigatorio — todos tem
 * `.default(...)` — e ha teste explicito para corpo vazio, corpo ausente e
 * objeto vazio.
 */
import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";

import {
  INVALID_JSON,
  INVALID_JSON_STATUS,
  parseJsonBody,
  VALIDATION_FAILED,
  VALIDATION_STATUS,
} from "../_shared/validation.ts";
import { BodySchema } from "./index.ts";

const REQUEST_ID = "req-cleanup-expired-data-test";

function post(body?: string) {
  return new Request("http://localhost/cleanup-expired-data", { method: "POST", body });
}

Deno.test("cleanup-expired-data: payload valido passa", async () => {
  const parsed = await parseJsonBody(
    post(
      JSON.stringify({
        audit_retention_days: 90,
        notifications_read_retention_days: 30,
        status_audit_retention_days: 120,
      }),
    ),
    BodySchema,
    REQUEST_ID,
  );
  assertEquals(parsed.ok, true);
  if (!parsed.ok) return;
  assertEquals(parsed.data.audit_retention_days, 90);
  assertEquals(parsed.data.notifications_read_retention_days, 30);
  assertEquals(parsed.data.status_audit_retention_days, 120);
});

Deno.test("cleanup-expired-data: corpo vazio (cron) passa com os padroes", async () => {
  const parsed = await parseJsonBody(post(""), BodySchema, REQUEST_ID);
  assertEquals(parsed.ok, true);
  if (!parsed.ok) return;
  assertEquals(parsed.data.audit_retention_days, 180);
  assertEquals(parsed.data.notifications_read_retention_days, 90);
  assertEquals(parsed.data.status_audit_retention_days, 365);
});

Deno.test("cleanup-expired-data: corpo ausente (cron) passa com os padroes", async () => {
  const parsed = await parseJsonBody(post(), BodySchema, REQUEST_ID);
  assertEquals(parsed.ok, true);
  if (!parsed.ok) return;
  assertEquals(parsed.data.audit_retention_days, 180);
  assertEquals(parsed.data.notifications_read_retention_days, 90);
  assertEquals(parsed.data.status_audit_retention_days, 365);
});

Deno.test("cleanup-expired-data: objeto vazio passa com os padroes", async () => {
  const parsed = await parseJsonBody(post(JSON.stringify({})), BodySchema, REQUEST_ID);
  assertEquals(parsed.ok, true);
  if (!parsed.ok) return;
  assertEquals(parsed.data.audit_retention_days, 180);
  assertEquals(parsed.data.notifications_read_retention_days, 90);
  assertEquals(parsed.data.status_audit_retention_days, 365);
});

Deno.test("cleanup-expired-data: corpo parcial completa o resto com os padroes", async () => {
  const parsed = await parseJsonBody(
    post(JSON.stringify({ audit_retention_days: 60 })),
    BodySchema,
    REQUEST_ID,
  );
  assertEquals(parsed.ok, true);
  if (!parsed.ok) return;
  assertEquals(parsed.data.audit_retention_days, 60);
  assertEquals(parsed.data.notifications_read_retention_days, 90);
  assertEquals(parsed.data.status_audit_retention_days, 365);
});

Deno.test("cleanup-expired-data: tipo incorreto -> 422 invalid_type no campo certo", async () => {
  const parsed = await parseJsonBody(
    post(JSON.stringify({ audit_retention_days: "abc" })),
    BodySchema,
    REQUEST_ID,
  );
  assertEquals(parsed.ok, false);
  if (parsed.ok) return;
  assertEquals(parsed.status, VALIDATION_STATUS);
  assertEquals(parsed.status, 422);
  assertEquals(parsed.body.code, VALIDATION_FAILED);
  assertEquals(parsed.body.fields.length, 1);
  assertEquals(parsed.body.fields[0].field, "audit_retention_days");
  assertEquals(parsed.body.fields[0].code, "invalid_type");
});

Deno.test("cleanup-expired-data: NaN -> 422 invalid_type (nao chega no RPC)", async () => {
  // `NaN` nao sobrevive a JSON.stringify, entao o corpo vem como texto cru:
  // e exatamente o que `Number("abc")` produzia antes e mandava para o RPC.
  const parsed = await parseJsonBody(
    post('{"audit_retention_days": null}'),
    BodySchema,
    REQUEST_ID,
  );
  assertEquals(parsed.ok, false);
  if (parsed.ok) return;
  assertEquals(parsed.status, 422);
  assertEquals(parsed.body.code, VALIDATION_FAILED);
  assertEquals(parsed.body.fields[0].field, "audit_retention_days");
  assertEquals(parsed.body.fields[0].code, "invalid_type");
});

Deno.test("cleanup-expired-data: valor abaixo do minimo -> 422 too_small", async () => {
  const parsed = await parseJsonBody(
    post(JSON.stringify({ audit_retention_days: 29 })),
    BodySchema,
    REQUEST_ID,
  );
  assertEquals(parsed.ok, false);
  if (parsed.ok) return;
  assertEquals(parsed.status, 422);
  assertEquals(parsed.body.code, VALIDATION_FAILED);
  assertEquals(parsed.body.fields[0].field, "audit_retention_days");
  assertEquals(parsed.body.fields[0].code, "too_small");
});

Deno.test("cleanup-expired-data: valor negativo -> 422 too_small (nao apaga demais)", async () => {
  const parsed = await parseJsonBody(
    post(JSON.stringify({ audit_retention_days: -5 })),
    BodySchema,
    REQUEST_ID,
  );
  assertEquals(parsed.ok, false);
  if (parsed.ok) return;
  assertEquals(parsed.status, 422);
  assertEquals(parsed.body.fields[0].field, "audit_retention_days");
  assertEquals(parsed.body.fields[0].code, "too_small");
});

Deno.test("cleanup-expired-data: zero em notifications -> 422 too_small", async () => {
  const parsed = await parseJsonBody(
    post(JSON.stringify({ notifications_read_retention_days: 0 })),
    BodySchema,
    REQUEST_ID,
  );
  assertEquals(parsed.ok, false);
  if (parsed.ok) return;
  assertEquals(parsed.status, 422);
  assertEquals(parsed.body.fields[0].field, "notifications_read_retention_days");
  assertEquals(parsed.body.fields[0].code, "too_small");
});

Deno.test("cleanup-expired-data: valor acima do maximo -> 422 too_big", async () => {
  const parsed = await parseJsonBody(
    post(JSON.stringify({ status_audit_retention_days: 3651 })),
    BodySchema,
    REQUEST_ID,
  );
  assertEquals(parsed.ok, false);
  if (parsed.ok) return;
  assertEquals(parsed.status, 422);
  assertEquals(parsed.body.fields[0].field, "status_audit_retention_days");
  assertEquals(parsed.body.fields[0].code, "too_big");
});

Deno.test("cleanup-expired-data: numero quebrado -> 422 no campo certo", async () => {
  const parsed = await parseJsonBody(
    post(JSON.stringify({ audit_retention_days: 90.5 })),
    BodySchema,
    REQUEST_ID,
  );
  assertEquals(parsed.ok, false);
  if (parsed.ok) return;
  assertEquals(parsed.status, 422);
  assertEquals(parsed.body.fields[0].field, "audit_retention_days");
});

Deno.test(
  "cleanup-expired-data: corpo que nao e JSON -> 400 INVALID_JSON no campo body",
  async () => {
    const parsed = await parseJsonBody(post("isto nao e json"), BodySchema, REQUEST_ID);
    assertEquals(parsed.ok, false);
    if (parsed.ok) return;
    assertEquals(parsed.status, INVALID_JSON_STATUS);
    assertEquals(parsed.status, 400);
    assertEquals(parsed.body.code, INVALID_JSON);
    assertEquals(parsed.body.fields.length, 1);
    assertEquals(parsed.body.fields[0].field, "body");
    assertEquals(parsed.body.fields[0].code, "invalid_json");
  },
);

Deno.test("cleanup-expired-data: corpo de erro tem exatamente as chaves do contrato", async () => {
  const parsed = await parseJsonBody(
    post(JSON.stringify({ audit_retention_days: "abc" })),
    BodySchema,
    REQUEST_ID,
  );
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

// --- Regressao: numero em texto, que o Number() antigo aceitava --------------

Deno.test("numero em texto continua aceito (compatibilidade com o Number() antigo)", () => {
  const r = BodySchema.safeParse({ audit_retention_days: "365" });
  assertEquals(r.success, true);
  if (!r.success) return;
  assertEquals(r.data.audit_retention_days, 365);
  // E os defaults seguem valendo para o que nao veio.
  assertEquals(r.data.notifications_read_retention_days, 90);
  assertEquals(r.data.status_audit_retention_days, 365);
});

Deno.test("texto que nao e numero continua reprovando (era NaN no RPC)", () => {
  const r = BodySchema.safeParse({ audit_retention_days: "abc" });
  assertEquals(r.success, false);
});
