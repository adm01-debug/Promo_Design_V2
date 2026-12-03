import { assertEquals, assertStringIncludes } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { DB_ERROR_MESSAGE, sanitizeDbError } from "./db-error.ts";

function capturarConsole<T>(fn: () => T): { resultado: T; logs: string[] } {
  const logs: string[] = [];
  const original = console.error;
  console.error = (...args: unknown[]) => logs.push(args.map(String).join(" "));
  try {
    return { resultado: fn(), logs };
  } finally {
    console.error = original;
  }
}

Deno.test("sanitizeDbError nao devolve a mensagem crua do Postgres", () => {
  const { resultado } = capturarConsole(() =>
    sanitizeDbError(
      {
        message: 'relation "organization_members" does not exist',
        code: "42P01",
        details: "internal detail",
      },
      "req-1",
    ),
  );
  assertEquals(resultado.error, DB_ERROR_MESSAGE);
  assertEquals(resultado.code, "42P01");
  assertEquals(resultado.requestId, "req-1");
  assertEquals(JSON.stringify(resultado).includes("organization_members"), false);
});

Deno.test("sanitizeDbError manda o detalhe para o log com o requestId", () => {
  const { logs } = capturarConsole(() =>
    sanitizeDbError({ message: "permission denied for table audit_log", code: "42501" }, "req-2"),
  );
  assertEquals(logs.length, 1);
  assertStringIncludes(logs[0], "req-2");
  assertStringIncludes(logs[0], "42501");
  assertStringIncludes(logs[0], "permission denied for table audit_log");
});

Deno.test("sanitizeDbError usa codigo unknown quando nao ha codigo", () => {
  const { resultado } = capturarConsole(() => sanitizeDbError({ message: "boom" }, "req-3"));
  assertEquals(resultado.code, "unknown");
});
