import { assert, assertEquals, assertMatch } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { jsonHeadersWithRequestId, resolveRequestId } from "./request-id.ts";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

Deno.test("resolveRequestId reaproveita o header x-request-id", () => {
  const req = new Request("https://example.test/", { headers: { "x-request-id": "abc-123" } });
  assertEquals(resolveRequestId(req), "abc-123");
});

Deno.test("resolveRequestId gera UUID quando o header nao existe", () => {
  const id = resolveRequestId(new Request("https://example.test/"));
  assertMatch(id, UUID_RE);
});

Deno.test("resolveRequestId ignora header vazio", () => {
  const req = new Request("https://example.test/", { headers: { "x-request-id": "   " } });
  assertMatch(resolveRequestId(req), UUID_RE);
});

Deno.test("jsonHeadersWithRequestId devolve content-type e x-request-id", () => {
  const req = new Request("https://example.test/", { headers: { origin: "https://app.test" } });
  const headers = jsonHeadersWithRequestId(req, "rid-1");
  assertEquals(headers["Content-Type"], "application/json");
  assertEquals(headers["x-request-id"], "rid-1");
  assert(headers["Access-Control-Allow-Origin"] !== undefined);
});
