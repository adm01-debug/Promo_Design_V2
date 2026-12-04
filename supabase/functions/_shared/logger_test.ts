import { assertEquals, assertStringIncludes } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { buildLogEntry, normalizeContext } from "./logger.ts";

Deno.test("buildLogEntry inclui campos obrigatorios do ADR-0007", () => {
  const entry = buildLogEntry("info", "req-1", "asset-ocr started");
  assertEquals(entry.level, "info");
  assertEquals(entry.message, "asset-ocr started");
  assertEquals(entry.requestId, "req-1");
  assertEquals(typeof entry.timestamp, "string");
  // ISO-8601 parseavel
  assertEquals(Number.isNaN(Date.parse(entry.timestamp)), false);
});

Deno.test("buildLogEntry omite requestId quando ausente", () => {
  const entry = buildLogEntry("warn", undefined, "sem contexto");
  assertEquals("requestId" in entry, false);
  assertEquals(entry.context, undefined);
});

Deno.test("buildLogEntry embrulha contexto primitivo em value", () => {
  const entry = buildLogEntry("error", "req-2", "falhou", "timeout");
  assertEquals(entry.context, { value: "timeout" });
});

Deno.test("normalizeContext serializa Error e bigint", () => {
  const normalized = normalizeContext({ err: new Error("boom"), n: 10n }) as Record<
    string,
    unknown
  >;
  assertStringIncludes(JSON.stringify(normalized), "boom");
  assertStringIncludes(JSON.stringify(normalized), '"10"');
});

Deno.test("buildLogEntry produz JSON de uma linha", () => {
  const line = JSON.stringify(buildLogEntry("debug", "r3", "multilinha\nquebrado"));
  assertEquals(line.includes("\n"), false);
  assertStringIncludes(line, '"level":"debug"');
});
