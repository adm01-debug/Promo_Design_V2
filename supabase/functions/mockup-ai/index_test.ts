import { assertEquals, assertExists } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { z } from "https://esm.sh/zod@3.23.8";
import {
  INVALID_JSON,
  INVALID_JSON_STATUS,
  parseJsonBody,
  VALIDATION_FAILED,
  VALIDATION_STATUS,
} from "../_shared/validation.ts";

// ─── Zod Schema Unit Tests (mirrors edge function schemas) ──

const RemoveBgSchema = z.object({
  action: z.literal("remove-bg"),
  imageBase64: z.string().min(10).max(10_000_000),
});

const SuggestPlacementSchema = z.object({
  action: z.literal("suggest-placement"),
  productName: z.string().max(500).optional(),
  templateId: z.string().max(100).optional(),
  areaWidth: z.number().min(0.1).max(200).optional(),
  areaHeight: z.number().min(0.1).max(200).optional(),
});

const RequestSchema = z.discriminatedUnion("action", [RemoveBgSchema, SuggestPlacementSchema]);

Deno.test("RequestSchema - valid remove-bg", () => {
  const result = RequestSchema.safeParse({
    action: "remove-bg",
    imageBase64: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUg==",
  });
  assertEquals(result.success, true);
});

Deno.test("RequestSchema - remove-bg rejects missing imageBase64", () => {
  const result = RequestSchema.safeParse({ action: "remove-bg" });
  assertEquals(result.success, false);
});

Deno.test("RequestSchema - remove-bg rejects short imageBase64", () => {
  const result = RequestSchema.safeParse({ action: "remove-bg", imageBase64: "short" });
  assertEquals(result.success, false);
});

Deno.test("RequestSchema - valid suggest-placement minimal", () => {
  const result = RequestSchema.safeParse({ action: "suggest-placement" });
  assertEquals(result.success, true);
});

Deno.test("RequestSchema - valid suggest-placement full", () => {
  const result = RequestSchema.safeParse({
    action: "suggest-placement",
    productName: "Caneca 300ml",
    templateId: "tpl-001",
    areaWidth: 15,
    areaHeight: 10,
  });
  assertEquals(result.success, true);
  if (result.success && result.data.action === "suggest-placement") {
    assertExists(result.data.productName);
  }
});

Deno.test("RequestSchema - rejects unknown action", () => {
  const result = RequestSchema.safeParse({ action: "hack-server" });
  assertEquals(result.success, false);
});

Deno.test("RequestSchema - rejects missing action", () => {
  const result = RequestSchema.safeParse({ imageBase64: "abcdef1234" });
  assertEquals(result.success, false);
});

Deno.test("RequestSchema - rejects productName over 500 chars", () => {
  const result = RequestSchema.safeParse({
    action: "suggest-placement",
    productName: "x".repeat(501),
  });
  assertEquals(result.success, false);
});

Deno.test("RequestSchema - rejects areaWidth out of range", () => {
  const negativeWidth = RequestSchema.safeParse({
    action: "suggest-placement",
    areaWidth: 0,
  });
  assertEquals(negativeWidth.success, false);

  const tooLarge = RequestSchema.safeParse({
    action: "suggest-placement",
    areaWidth: 201,
  });
  assertEquals(tooLarge.success, false);
});

Deno.test("RequestSchema - accepts edge values for dimensions", () => {
  const result = RequestSchema.safeParse({
    action: "suggest-placement",
    areaWidth: 0.1,
    areaHeight: 200,
  });
  assertEquals(result.success, true);
});

Deno.test("RequestSchema - rejects non-object input", () => {
  assertEquals(RequestSchema.safeParse(null).success, false);
  assertEquals(RequestSchema.safeParse("string").success, false);
  assertEquals(RequestSchema.safeParse(42).success, false);
  assertEquals(RequestSchema.safeParse([]).success, false);
});

// ─── Contrato de erro de validacao (_shared/validation.ts) ──
//
// O schema aqui espelha o de `index.ts` de proposito: `index.ts` chama
// `serve(...)` no topo do modulo, entao importa-lo subiria um servidor HTTP
// dentro do teste. O que importa abaixo e o envelope real de erro, importado
// de `_shared/validation.ts`.

function postBody(raw: string): Request {
  return new Request("https://exemplo.test/mockup-ai", { method: "POST", body: raw });
}

Deno.test("contrato - payload valido passa", async () => {
  const parsed = await parseJsonBody(
    postBody(
      JSON.stringify({
        action: "remove-bg",
        imageBase64: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUg==",
      }),
    ),
    RequestSchema,
    "req-ok",
  );
  assertEquals(parsed.ok, true);
  if (parsed.ok) {
    assertEquals(parsed.data.action, "remove-bg");
  }
});

Deno.test("contrato - campo obrigatorio ausente vira 422 VALIDATION_FAILED", async () => {
  const parsed = await parseJsonBody(
    postBody(JSON.stringify({ action: "remove-bg" })),
    RequestSchema,
    "req-faltando",
  );
  assertEquals(parsed.ok, false);
  if (parsed.ok) return;
  assertEquals(parsed.status, VALIDATION_STATUS);
  assertEquals(parsed.status, 422);
  assertEquals(parsed.body.code, VALIDATION_FAILED);
  assertEquals(
    parsed.body.fields.some((f) => f.field === "imageBase64"),
    true,
  );
  assertEquals(parsed.body.requestId, "req-faltando");
});

Deno.test("contrato - tipo incorreto vira 422 invalid_type no campo certo", async () => {
  const parsed = await parseJsonBody(
    postBody(JSON.stringify({ action: "remove-bg", imageBase64: 12345 })),
    RequestSchema,
    "req-tipo",
  );
  assertEquals(parsed.ok, false);
  if (parsed.ok) return;
  assertEquals(parsed.status, VALIDATION_STATUS);
  const field = parsed.body.fields.find((f) => f.field === "imageBase64");
  assertExists(field);
  assertEquals(field.code, "invalid_type");
});

Deno.test("contrato - valor vazio vira 422 too_small", async () => {
  const parsed = await parseJsonBody(
    postBody(JSON.stringify({ action: "remove-bg", imageBase64: "" })),
    RequestSchema,
    "req-vazio",
  );
  assertEquals(parsed.ok, false);
  if (parsed.ok) return;
  assertEquals(parsed.status, VALIDATION_STATUS);
  const field = parsed.body.fields.find((f) => f.field === "imageBase64");
  assertExists(field);
  assertEquals(field.code, "too_small");
});

Deno.test("contrato - discriminador errado aponta o campo action", async () => {
  const parsed = await parseJsonBody(
    postBody(JSON.stringify({ action: "x" })),
    RequestSchema,
    "req-action",
  );
  assertEquals(parsed.ok, false);
  if (parsed.ok) return;
  assertEquals(parsed.status, VALIDATION_STATUS);
  assertEquals(parsed.body.code, VALIDATION_FAILED);
  assertEquals(
    parsed.body.fields.some((f) => f.field === "action"),
    true,
  );
});

Deno.test("contrato - corpo que nao e JSON vira 400 INVALID_JSON no campo body", async () => {
  const parsed = await parseJsonBody(postBody("isto nao e json {"), RequestSchema, "req-json");
  assertEquals(parsed.ok, false);
  if (parsed.ok) return;
  assertEquals(parsed.status, INVALID_JSON_STATUS);
  assertEquals(parsed.status, 400);
  assertEquals(parsed.body.code, INVALID_JSON);
  assertEquals(parsed.body.fields.length, 1);
  assertEquals(parsed.body.fields[0].field, "body");
});

Deno.test("contrato - corpo de erro tem exatamente as chaves do envelope", async () => {
  const parsed = await parseJsonBody(
    postBody(JSON.stringify({ action: "remove-bg" })),
    RequestSchema,
    "req-envelope",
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
});
