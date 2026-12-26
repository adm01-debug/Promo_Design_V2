/** Unit tests for the brand-share edge logic. */
import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";

import { CreateSchema, isValidToken, parseJwtSub, tokenValidationError } from "./lib.ts";
import { parseJsonBody } from "../_shared/validation.ts";

Deno.test("isValidToken accepts a 48-char lowercase hex token", () => {
  assertEquals(isValidToken("a".repeat(48)), true);
});

Deno.test("isValidToken rejects malformed tokens", () => {
  assertEquals(isValidToken(""), false);
  assertEquals(isValidToken("a".repeat(47)), false);
  assertEquals(isValidToken("A".repeat(48)), false); // uppercase not allowed
  assertEquals(isValidToken("z".repeat(48)), false); // not hex
});

Deno.test("CreateSchema validates a create payload", () => {
  const guideline = "11111111-1111-4111-8111-111111111111";
  const org = "22222222-2222-4222-8222-222222222222";
  const ok = CreateSchema.safeParse({
    action: "create",
    brand_guideline_id: guideline,
    organization_id: org,
  });
  assertEquals(ok.success, true);
  const withDays = CreateSchema.safeParse({
    action: "create",
    brand_guideline_id: guideline,
    organization_id: org,
    valid_days: 7,
  });
  assertEquals(withDays.success, true);
});

Deno.test("CreateSchema rejects bad payloads", () => {
  const guideline = "11111111-1111-4111-8111-111111111111";
  const org = "22222222-2222-4222-8222-222222222222";
  const wrongAction = CreateSchema.safeParse({
    action: "delete",
    brand_guideline_id: guideline,
    organization_id: org,
  });
  assertEquals(wrongAction.success, false);
  const notUuid = CreateSchema.safeParse({
    action: "create",
    brand_guideline_id: "nope",
    organization_id: org,
  });
  assertEquals(notUuid.success, false);
  const badDays = CreateSchema.safeParse({
    action: "create",
    brand_guideline_id: guideline,
    organization_id: org,
    valid_days: 200,
  });
  assertEquals(badDays.success, false);
  const daysZero = CreateSchema.safeParse({
    action: "create",
    brand_guideline_id: guideline,
    organization_id: org,
    valid_days: 0,
  });
  assertEquals(daysZero.success, false);
});

Deno.test("parseJwtSub extracts sub from a signed fake JWT", () => {
  const b64 = (s: string) => btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const jwt = `${b64("{}")}.${b64(JSON.stringify({ sub: "user-123" }))}.sig`;
  assertEquals(parseJwtSub(jwt), "user-123");
});

Deno.test("parseJwtSub returns null on garbage", () => {
  assertEquals(parseJwtSub(""), null);
  assertEquals(parseJwtSub("a.b.c"), null);
  assertEquals(parseJwtSub("eyJ9.eyJzdWIiOiJ1c2VyIn0.sig"), "user");
});

// --- contrato de erro de validacao (envelope unico) ---

const REQUEST_ID = "req-brand-share-test";
const GUIDELINE_ID = "11111111-1111-4111-8111-111111111111";
const ORG_ID = "22222222-2222-4222-8222-222222222222";

function postBody(body: string): Request {
  return new Request("http://localhost/brand-share", { method: "POST", body });
}

Deno.test("contrato: payload de create valido passa pelo parseJsonBody", async () => {
  const parsed = await parseJsonBody(
    postBody(
      JSON.stringify({
        action: "create",
        brand_guideline_id: GUIDELINE_ID,
        organization_id: ORG_ID,
      }),
    ),
    CreateSchema,
    REQUEST_ID,
  );
  assertEquals(parsed.ok, true);
  if (!parsed.ok) return;
  assertEquals(parsed.data.brand_guideline_id, GUIDELINE_ID);
  assertEquals(parsed.data.organization_id, ORG_ID);
});

Deno.test("contrato: campo obrigatorio ausente vira 422 citando o campo", async () => {
  const parsed = await parseJsonBody(
    postBody(JSON.stringify({ action: "create", brand_guideline_id: GUIDELINE_ID })),
    CreateSchema,
    REQUEST_ID,
  );
  assertEquals(parsed.ok, false);
  if (parsed.ok) return;
  assertEquals(parsed.status, 422);
  assertEquals(parsed.body.code, "VALIDATION_FAILED");
  assertEquals(parsed.body.fields.map((f) => f.field).includes("organization_id"), true);
});

Deno.test("contrato: tipo incorreto vira 422 com code invalid_type no campo certo", async () => {
  const parsed = await parseJsonBody(
    postBody(
      JSON.stringify({
        action: "create",
        brand_guideline_id: GUIDELINE_ID,
        organization_id: ORG_ID,
        valid_days: "7",
      }),
    ),
    CreateSchema,
    REQUEST_ID,
  );
  assertEquals(parsed.ok, false);
  if (parsed.ok) return;
  assertEquals(parsed.status, 422);
  const field = parsed.body.fields.find((f) => f.field === "valid_days");
  assertEquals(field?.code, "invalid_type");
});

Deno.test("contrato: valor abaixo do minimo vira 422 com too_small", async () => {
  const parsed = await parseJsonBody(
    postBody(
      JSON.stringify({
        action: "create",
        brand_guideline_id: GUIDELINE_ID,
        organization_id: ORG_ID,
        valid_days: 0,
      }),
    ),
    CreateSchema,
    REQUEST_ID,
  );
  assertEquals(parsed.ok, false);
  if (parsed.ok) return;
  assertEquals(parsed.status, 422);
  const field = parsed.body.fields.find((f) => f.field === "valid_days");
  assertEquals(field?.code, "too_small");
});

Deno.test("contrato: corpo que nao e JSON vira 400 INVALID_JSON no field body", async () => {
  const parsed = await parseJsonBody(postBody("isto nao e json"), CreateSchema, REQUEST_ID);
  assertEquals(parsed.ok, false);
  if (parsed.ok) return;
  assertEquals(parsed.status, 400);
  assertEquals(parsed.body.code, "INVALID_JSON");
  assertEquals(parsed.body.fields[0].field, "body");
});

Deno.test("contrato: corpo de erro tem exatamente as chaves do envelope", async () => {
  const parsed = await parseJsonBody(postBody("{}"), CreateSchema, REQUEST_ID);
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

Deno.test("contrato: token malformado no link vira 422 com field token", () => {
  const body = tokenValidationError(REQUEST_ID);
  assertEquals(body.code, "VALIDATION_FAILED");
  assertEquals(body.fields.length, 1);
  assertEquals(body.fields[0].field, "token");
  assertEquals(body.error, body.message);
  assertEquals(Object.keys(body).sort(), ["code", "error", "fields", "message", "requestId"]);
});

Deno.test("contrato: token malformado no link traz texto legivel em error", () => {
  const body = tokenValidationError(REQUEST_ID);
  assertEquals(body.error, "Link inválido");
  assertEquals(body.fields[0].code, "invalid_string");
});
