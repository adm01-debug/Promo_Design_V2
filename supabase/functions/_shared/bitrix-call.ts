/**
 * Bitrix24 REST call wiring: composes the generic circuit breaker and retry
 * policy from `./circuit-breaker.ts` with the Bitrix24 webhook protocol.
 *
 * Kept separate from the generic breaker so hosts that do not talk to Bitrix24
 * (most of this repo) never import Bitrix-specific code.
 */

import {
  CircuitBreaker,
  CircuitBreakerRequestError,
  isRetryableError,
  type RetryOptions,
  retryWithBackoff,
} from "./circuit-breaker.ts";

export interface BitrixCallOptions {
  /** Bitrix webhook base URL (e.g. https://portal.bitrix24.com/rest/1/xxxx/). */
  webhookBase: string;
  /** Bitrix REST method, e.g. "crm.lead.add". */
  method: string;
  /** JSON payload (Bitrix POSTs are form-encoded but accept JSON too). */
  payload?: Record<string, unknown>;
  /** Per-request timeout in ms. */
  timeoutMs?: number;
  /** Retry overrides. */
  retry?: Partial<RetryOptions>;
  /** Circuit breaker instance. Callers should reuse the same one. */
  breaker: CircuitBreaker;
  /** Injected fetch for tests. */
  fetchImpl?: typeof fetch;
}

/**
 * Execute a Bitrix24 REST call guarded by the circuit breaker and retry
 * policy. Throws `CircuitBreakerOpenError` if the breaker is open, or
 * `CircuitBreakerRequestError` after retries are exhausted.
 */
export async function bitrixCall<T = unknown>(opts: BitrixCallOptions): Promise<T> {
  const {
    webhookBase,
    method,
    payload,
    timeoutMs = 15_000,
    retry,
    breaker,
    fetchImpl = fetch,
  } = opts;

  const url = `${webhookBase.replace(/\/+$/, "")}/${method}.json`;

  return await retryWithBackoff(async () => {
    breaker.assertCanRequest();

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetchImpl(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payload ? JSON.stringify(payload) : "{}",
        signal: controller.signal,
      });

      if (!res.ok) {
        let body: unknown = null;
        try {
          body = await res.json();
        } catch {
          /* body may be empty */
        }
        const err = new CircuitBreakerRequestError(res.status, body);
        if (isRetryableError(err)) breaker.recordFailure();
        // Non-retryable errors don't count against the breaker: they're
        // deterministic client mistakes, not signs of Bitrix being sick.
        throw err;
      }

      const data = (await res.json()) as T;
      breaker.recordSuccess();
      return data;
    } catch (err) {
      if (!(err instanceof CircuitBreakerRequestError) && isRetryableError(err)) {
        breaker.recordFailure();
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }, retry);
<<<<<<< HEAD
}
=======
}
>>>>>>> 1c314a78 (chore(design): isola o circuit breaker do bitrix e remove o codigo morto)
