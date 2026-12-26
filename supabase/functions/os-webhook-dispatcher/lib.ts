/**
 * Pure delivery logic for the os-webhook-dispatcher — no serve(), no
 * network topology, so it is importable from Deno unit tests without
 * starting an HTTP listener. index.ts wires it into the edge runtime.
 */

import { z } from "https://esm.sh/zod@3.23.8";
import { CircuitBreaker } from "../_shared/circuit-breaker.ts";
import {
  type ContractVersion,
  OUTBOUND_CONTRACT_VERSION,
  outboundBody,
} from "../_shared/contract-version.ts";

export interface QueuedOsEvent {
  event_id: string;
  os_id: string;
  event: string;
  payload: Record<string, unknown>;
  attempts: number;
}

/**
 * Contrato da linha devolvida por `dequeue_os_webhooks`. Antes o index.ts so
 * fazia um cast (`as QueuedOsEvent[]`), entao uma linha malformada era
 * assinada e enviada ao ERP — ou derrubava o lote inteiro no primeiro acesso a
 * um campo ausente. Espelha a interface acima.
 */
export const QueuedOsEventSchema = z.object({
  event_id: z.string().uuid(),
  os_id: z.string().uuid(),
  event: z.string().min(1),
  payload: z.record(z.unknown()),
  attempts: z.number().int().min(0),
});

export const POST_TIMEOUT_MS = 15_000;

/**
 * Breaker do endpoint do ERP: depois de 5 entregas seguidas com falha o
 * dispatcher para de tentar por 30s em vez de esgotar as tentativas de todos
 * os eventos da fila durante uma queda do ERP.
 */
export const ERP_BREAKER_OPTIONS = {
  failureThreshold: 5,
  cooldownMs: 30_000,
  successThreshold: 2,
};

/** Minimal shape read from os_webhook_queue to decide what to annotate. */
export interface QueueRowForReason {
  event_id: string;
  last_error: string | null;
}

/**
 * Why the ERP delivery is blocked when the endpoint is not configured. Returns
 * null when both variables exist (the normal path). The message is written to
 * last_error so the queue panel and the audit trail show the reason instead of
 * a blank line next to attempts=0.
 */
export function blockedReason(url: string, secret: string): string | null {
  const missing: string[] = [];
  if (!url) missing.push("ERP_WEBHOOK_URL");
  if (!secret) missing.push("ERP_WEBHOOK_SECRET");
  if (missing.length === 0) return null;
  return (
    `Nao entregue ao ERP: ${missing.join(" e ")} ausente(s) na configuracao do ` +
    `os-webhook-dispatcher. O evento fica na fila e e enviado automaticamente ` +
    `assim que a credencial existir.`
  );
}

/**
 * Pending events that never got an attempt and do not carry the current reason
 * yet. Rows already annotated with the same message are skipped, so the
 * minute-level cron does not rewrite them on every run.
 */
export function eventsNeedingBlockedReason<T extends QueueRowForReason>(
  rows: readonly T[],
  reason: string,
): string[] {
  return rows.filter((row) => row.last_error !== reason).map((row) => row.event_id);
}

/** Sign the exact request body so the ERP can verify authenticity. */
export function signBody(body: string, secret: string): Promise<string> {
  const key = new TextEncoder().encode(secret);
  const data = new TextEncoder().encode(body);
  return crypto.subtle
    .importKey("raw", key, { name: "HMAC", hash: "SHA-256" }, false, ["sign"])
    .then((k) => crypto.subtle.sign("HMAC", k, data))
    .then((sig) => {
      const bytes = new Uint8Array(sig);
      return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
    });
}

/**
 * Deliver one event. Returns true when the ERP accepted (2xx).
 * Exported with injectable fetch for deterministic unit tests.
 */
export async function deliverEvent(
  event: QueuedOsEvent,
  url: string,
  secret: string,
  fetchImpl: typeof fetch = fetch,
  breaker: CircuitBreaker = new CircuitBreaker(ERP_BREAKER_OPTIONS),
  version: ContractVersion = OUTBOUND_CONTRACT_VERSION,
): Promise<boolean> {
  breaker.assertCanRequest();
  const body = JSON.stringify(
    outboundBody(
      {
        event_id: event.event_id,
        event: event.event,
        os_id: event.os_id,
        payload: event.payload,
        attempts: event.attempts,
      },
      version,
    ),
  );

  const signature = await signBody(body, secret);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), POST_TIMEOUT_MS);
  try {
    const res = await fetchImpl(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Webhook-Signature": `sha256=${signature}`,
        "X-Webhook-Event-Id": event.event_id,
        // Declara a versao entregue. Em v1 (padrao) o corpo e byte a byte o
        // de sempre; so a v2 acrescenta `contract_version` dentro da assinatura.
        "X-Contract-Version": version,
      },
      body,
      signal: controller.signal,
    });
    if (res.ok) breaker.recordSuccess();
    else breaker.recordFailure();
    return res.ok;
  } catch (err) {
    breaker.recordFailure();
    throw err;
  } finally {
    clearTimeout(timer);
  }
}
