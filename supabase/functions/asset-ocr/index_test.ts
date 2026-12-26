import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import {
  INVALID_JSON,
  INVALID_JSON_STATUS,
  parseJsonBody,
  VALIDATION_FAILED,
  VALIDATION_STATUS,
} from "../_shared/validation.ts";
import { BodySchema } from "./index.ts";

const REQUEST_ID = "req-asset-ocr-test";

const MOCK_HEADERS = {
  "Content-Type": "application/json",
  Authorization: "Bearer mock-token",
};

/** Request POST com corpo cru (string), sem rede. */
function requestWithBody(body: string): Request {
  return new Request("http://localhost/asset-ocr", {
    method: "POST",
    headers: MOCK_HEADERS,
    body,
  });
}

function parse(body: unknown) {
  return parseJsonBody(
    requestWithBody(typeof body === "string" ? body : JSON.stringify(body)),
    BodySchema,
    REQUEST_ID,
  );
}

const VALID_PAYLOAD = {
  assetId: "3f6d9d2e-9c7b-4b4a-8b0e-2a1f0c5d7e11",
  filePath: "org/asset.png",
  mimeType: "image/png",
};

Deno.test("asset-ocr: payload valido passa", async () => {
  const result = await parse(VALID_PAYLOAD);
  assertEquals(result.ok, true);
  if (result.ok) {
    assertEquals(result.data, VALID_PAYLOAD);
  }
});

Deno.test("asset-ocr: campo obrigatorio ausente -> 422 VALIDATION_FAILED", async () => {
  const result = await parse({ filePath: "org/asset.png", mimeType: "image/png" });
  assertEquals(result.ok, false);
  if (!result.ok) {
    assertEquals(result.status, VALIDATION_STATUS);
    assertEquals(result.body.code, VALIDATION_FAILED);
    assertEquals(
      result.body.fields.some((f) => f.field === "assetId"),
      true,
    );
  }
});

Deno.test("asset-ocr: tipo incorreto -> 422 invalid_type no campo certo", async () => {
  const result = await parse({ ...VALID_PAYLOAD, filePath: 123 });
  assertEquals(result.ok, false);
  if (!result.ok) {
    assertEquals(result.status, VALIDATION_STATUS);
    assertEquals(result.body.code, VALIDATION_FAILED);
    const field = result.body.fields.find((f) => f.field === "filePath");
    assertEquals(field?.code, "invalid_type");
  }
});

Deno.test("asset-ocr: valor vazio -> 422 too_small", async () => {
  const result = await parse({ ...VALID_PAYLOAD, filePath: "", mimeType: "" });
  assertEquals(result.ok, false);
  if (!result.ok) {
    assertEquals(result.status, VALIDATION_STATUS);
    const filePath = result.body.fields.find((f) => f.field === "filePath");
    const mimeType = result.body.fields.find((f) => f.field === "mimeType");
    assertEquals(filePath?.code, "too_small");
    assertEquals(mimeType?.code, "too_small");
  }
});

Deno.test("asset-ocr: corpo que nao e JSON -> 400 INVALID_JSON no campo body", async () => {
  const result = await parse("isto nao e json {");
  assertEquals(result.ok, false);
  if (!result.ok) {
    assertEquals(result.status, INVALID_JSON_STATUS);
    assertEquals(result.body.code, INVALID_JSON);
    assertEquals(result.body.fields.length, 1);
    assertEquals(result.body.fields[0].field, "body");
  }
});

Deno.test("asset-ocr: envelope de erro tem exatamente as chaves do contrato", async () => {
  for (const body of [{}, "isto nao e json {"]) {
    const result = await parse(body);
    assertEquals(result.ok, false);
    if (!result.ok) {
      assertEquals(Object.keys(result.body).sort(), [
        "code",
        "error",
        "fields",
        "message",
        "requestId",
      ]);
      assertEquals(typeof result.body.error, "string");
      assertEquals(result.body.error, result.body.message);
      assertEquals(result.body.requestId, REQUEST_ID);
    }
  }
});

Deno.test("asset-ocr: assetId que nao e uuid -> 422 invalid_string", async () => {
  const result = await parse({ ...VALID_PAYLOAD, assetId: "not-a-uuid" });
  assertEquals(result.ok, false);
  if (!result.ok) {
    assertEquals(result.status, VALIDATION_STATUS);
    const field = result.body.fields.find((f) => f.field === "assetId");
    assertEquals(field?.code, "invalid_string");
  }
});
