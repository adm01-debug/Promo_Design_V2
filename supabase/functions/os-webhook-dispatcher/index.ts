/**
 * os-webhook-dispatcher — drains the durable os_webhook_queue and forwards
 * each event to the ERP endpoint with an HMAC-SHA256 signature, idempotent
 * per event_id.
 *
 * Triggered by (a) pg_cron → net.http_post, or (b) a minute-level Supabase
 * cron integration. Each invocation claims a bounded batch and delivers it.
 * Failures are re-queued by the SQL layer with exponential backoff; rows that
 * exhaust the budget become dead-lettered for admin review.
 *
 * Secrets live ONLY in the function environment (Dashboard → Edge Functions →
 * os-webhook-dispatcher → Secrets): ERP_WEBHOOK_URL and ERP_WEBHOOK_SECRET.
 * When unset the function self-disables (idempotent no-op) so the feature can
 * be rolled out without breaking the pipeline — but it records WHY in
 * os_webhook_queue.last_error, otherwise the rows sit at attempts=0 with an
 * empty error and look untouched instead of blocked by configuration.
 */
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { corsPreflight } from "../_shared/cors.ts";
import { jsonWith, logWith, requestIdFrom } from "../_shared/request-id.ts";
import { sanitizeDbError } from "../_shared/db-error.ts";
import { CircuitBreaker } from "../_shared/circuit-breaker.ts";
import {
  blockedReason,
  deliverEvent,
  ERP_BREAKER_OPTIONS,
  eventsNeedingBlockedReason,
  QueuedOsEventSchema,
} from "./lib.ts";
import { parseValue } from "../_shared/validation.ts";
import { resolveOutboundVersion } from "../_shared/contract-version.ts";

const BATCH_LIMIT = 25;

/**
 * Writes the configuration reason into the pending events that were never
 * attempted. Best-effort: never throws, so a transient DB error cannot break
 * the cron. Status and attempts are left untouched, so the events stay
 * retryable and are delivered as soon as the secrets exist.
 */
async function annotateBlocked(
  admin: ReturnType<typeof createClient>,
  reason: string,
  requestId: string,
): Promise<number> {
  const log = logWith(requestId);
  try {
    const { data, error } = await admin
      .from("os_webhook_queue")
      .select("event_id, last_error")
      .eq("status", "pending")
      .eq("attempts", 0);
    if (error) {
      log.error("annotateBlocked read error:", error);
      return 0;
    }
    const eventIds = eventsNeedingBlockedReason(data ?? [], reason);
    if (eventIds.length === 0) return 0;

    const { error: writeError } = await admin
      .from("os_webhook_queue")
      .update({ last_error: reason })
      .in("event_id", eventIds);
    if (writeError) {
      log.error("annotateBlocked write error:", writeError);
      return 0;
    }
    return eventIds.length;
  } catch (err) {
    log.error("annotateBlocked failed:", err);
    return 0;
  }
}

serve(async (req) => {
  if (req.method === "OPTIONS") return corsPreflight(req);
  const requestId = requestIdFrom(req);
  const json = jsonWith(req, requestId);
  const log = logWith(requestId);

  // Only internal callers (cron, service-role) may drain the queue.
  const auth = req.headers.get("Authorization") || "";
  const expected =
    (Deno.env.get("SUPABASE_SECRET_KEY") ?? Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")) || "";
  const cronSecret = req.headers.get("x-cron-secret") || "";
  const expectedCron = Deno.env.get("CRON_SECRET") || "";
  if (auth !== `Bearer ${expected}` && !(expectedCron && cronSecret === expectedCron)) {
    return json({ error: "Unauthorized", requestId }, 401);
  }

  const url = Deno.env.get("ERP_WEBHOOK_URL") || "";
  const secret = Deno.env.get("ERP_WEBHOOK_SECRET") || "";

  const admin = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SECRET_KEY") ?? Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  const disabledReason = blockedReason(url, secret);
  if (disabledReason) {
    // Feature not configured yet — self-disable without failing the cron, but
    // leave the reason on record so the queue panel is not silent about it.
    const blocked = await annotateBlocked(admin, disabledReason, requestId);
    return json({
      ok: true,
      disabled: true,
      delivered: 0,
      blocked,
      reason: disabledReason,
      requestId,
    });
  }

  const { data: events, error } = await admin.rpc("dequeue_os_webhooks", {
    _limit: BATCH_LIMIT,
  });
  if (error) {
    log.error("dequeue_os_webhooks error:", error);
    return json(sanitizeDbError(error, requestId), 500);
  }

  let delivered = 0;
  let failed = 0;
  // Um breaker por invocacao: abriu, o resto do lote volta para a fila sem
  // consumir tentativa, preservando o backoff do ERP.
  const breaker = new CircuitBreaker(ERP_BREAKER_OPTIONS);
  for (const row of (events ?? []) as unknown[]) {
    // A linha vinda do RPC e dado externo: valida antes de assinar e enviar.
    // Linha invalida vira falha isolada e o lote continua.
    const parsedRow = parseValue(row, QueuedOsEventSchema, requestId);
    if (!parsedRow.ok) {
      const invalidos = parsedRow.body.fields.map((f) => f.field).join(", ");
      const reason = `Linha invalida na fila os_webhook_queue (campos: ${invalidos})`;
      const rawId = (row as { event_id?: unknown } | null)?.event_id;
      log.error("linha invalida de dequeue_os_webhooks:", reason);
      if (typeof rawId === "string" && rawId !== "") {
        try {
          await admin.rpc("mark_os_webhook_failed", { _event_id: rawId, _error: reason });
        } catch (err) {
          log.error(`[${rawId}] mark_os_webhook_failed falhou:`, err);
        }
      }
      failed += 1;
      continue;
    }
    const ev = parsedRow.data;
    try {
      // OS_WEBHOOK_CONTRACT_VERSION: v1 (padrao, corpo inalterado) | v2
      // (declara `contract_version` dentro do corpo assinado).
      const ok = await deliverEvent(
        ev,
        url,
        secret,
        fetch,
        breaker,
        resolveOutboundVersion(Deno.env.get("OS_WEBHOOK_CONTRACT_VERSION")),
      );
      if (ok) {
        await admin.rpc("mark_os_webhook_delivered", { _event_id: ev.event_id });
        delivered += 1;
      } else {
        await admin.rpc("mark_os_webhook_failed", {
          _event_id: ev.event_id,
          _error: "non-2xx response",
        });
        failed += 1;
      }
    } catch (err) {
      log.error(`[${ev.event_id}] dispatch failed:`, err);
      await admin.rpc("mark_os_webhook_failed", {
        _event_id: ev.event_id,
        _error: err instanceof Error ? err.message : String(err),
      });
      failed += 1;
    }
  }

  return json({ ok: true, delivered, failed, requestId });
});
