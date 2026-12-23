/**
 * Unit tests for bitrixCall — the Bitrix REST call helper.
 *
 * Fake fetch + fake sleep keep these deterministic: no real network.
 */
<<<<<<< HEAD
import { assertEquals, assertRejects } from "https://deno.land/std@0.224.0/assert/mod.ts";
=======
import {
  assertEquals,
  assertRejects,
} from "https://deno.land/std@0.224.0/assert/mod.ts";
>>>>>>> 1c314a78 (chore(design): isola o circuit breaker do bitrix e remove o codigo morto)

import { bitrixCall } from "./bitrix-call.ts";
import { CircuitBreaker, CircuitBreakerOpenError } from "./circuit-breaker.ts";

// -- bitrixCall integration ------------------------------------------

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

Deno.test("bitrixCall returns parsed JSON on success", async () => {
  const breaker = new CircuitBreaker();
  const fakeFetch: typeof fetch = async () => jsonResponse(200, { result: { id: 42 } });
  const data = await bitrixCall<{ result: { id: number } }>({
    webhookBase: "https://portal.bitrix24.com/rest/1/tok/",
    method: "crm.lead.add",
    breaker,
    fetchImpl: fakeFetch,
    retry: { maxAttempts: 1, baseDelayMs: 1, maxDelayMs: 1, sleep: async () => {} },
  });
  assertEquals(data.result.id, 42);
});

Deno.test("bitrixCall records failures against the breaker on retryable errors", async () => {
  const breaker = new CircuitBreaker({ failureThreshold: 2, cooldownMs: 10_000 });
  const fakeFetch: typeof fetch = async () => jsonResponse(503, { error: "boom" });
  await assertRejects(() =>
    bitrixCall({
      webhookBase: "https://portal.bitrix24.com/rest/1/tok/",
      method: "crm.lead.add",
      breaker,
      fetchImpl: fakeFetch,
      retry: { maxAttempts: 2, baseDelayMs: 1, maxDelayMs: 1, sleep: async () => {}, rng: () => 0 },
    }),
  );
  // 2 attempts × 1 retryable failure each = 2 breaker failures → open
  assertEquals(breaker.getState(), "open");
});

Deno.test("bitrixCall does NOT count non-retryable 4xx against the breaker", async () => {
  const breaker = new CircuitBreaker({ failureThreshold: 1, cooldownMs: 10_000 });
  const fakeFetch: typeof fetch = async () => jsonResponse(400, { error: "bad" });
  await assertRejects(() =>
    bitrixCall({
      webhookBase: "https://portal.bitrix24.com/rest/1/tok/",
      method: "crm.lead.add",
      breaker,
      fetchImpl: fakeFetch,
      retry: { maxAttempts: 1, baseDelayMs: 1, maxDelayMs: 1, sleep: async () => {} },
    }),
  );
  assertEquals(breaker.getState(), "closed");
});

Deno.test("bitrixCall short-circuits when breaker is open", async () => {
  const breaker = new CircuitBreaker({ failureThreshold: 1, cooldownMs: 10_000 });
  breaker.recordFailure(); // force open
  let fetchCalls = 0;
  const fakeFetch: typeof fetch = async () => {
    fetchCalls++;
    return jsonResponse(200, {});
  };
  await assertRejects(
    () =>
      bitrixCall({
        webhookBase: "https://portal.bitrix24.com/rest/1/tok/",
        method: "crm.lead.add",
        breaker,
        fetchImpl: fakeFetch,
        retry: { maxAttempts: 3, baseDelayMs: 1, maxDelayMs: 1, sleep: async () => {} },
      }),
    CircuitBreakerOpenError,
  );
  assertEquals(fetchCalls, 0); // fetch was never invoked
});
