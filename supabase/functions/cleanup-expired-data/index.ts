import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { getCorsHeaders, corsPreflight } from "../_shared/cors.ts";
import { sanitizeDbError } from "../_shared/db-error.ts";

import { createLogger } from "../_shared/logger.ts";
serve(async (req) => {
  if (req.method === "OPTIONS") return corsPreflight(req);
  const corsHeaders = getCorsHeaders(req);

  const requestId = crypto.randomUUID();

  const logger = createLogger(requestId);
  logger.info("cleanup-expired-data started");

  try {
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
    const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    // Guard: require service-role Bearer (cron passes anon; we accept via internal secret header too)
    const authHeader = req.headers.get("Authorization") || "";
    const cronSecret = req.headers.get("x-cron-secret") || "";
    const expectedSecret = Deno.env.get("CRON_SECRET") || "";

    const isServiceRole = authHeader === `Bearer ${SERVICE_ROLE}`;
    const isCronCall = expectedSecret.length > 0 && cronSecret === expectedSecret;

    if (!isServiceRole && !isCronCall) {
      logger.warn("Unauthorized cleanup attempt");
      return new Response(JSON.stringify({ error: "Unauthorized", requestId }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const admin = createClient(SUPABASE_URL, SERVICE_ROLE);

    const body = await req.json().catch(() => ({}));
    const auditDays = Number(body.audit_retention_days ?? 180);
    const notifDays = Number(body.notifications_read_retention_days ?? 90);
    const statusDays = Number(body.status_audit_retention_days ?? 365);

    const started = Date.now();
    const { data, error } = await admin.rpc("cleanup_expired_data", {
      _audit_retention_days: auditDays,
      _notifications_read_retention_days: notifDays,
      _status_audit_retention_days: statusDays,
      // 'cron': a edge e chamada agendada. O CHECK de maintenance_runs aceita
      // cron|manual|snapshot_*|cron_per_org*|manual_*; 'edge_function' aborta com 23514.
      _source: "cron",
      _triggered_by: null,
    });

    if (error) {
      logger.error("cleanup_expired_data error:", { detail: error });
      return new Response(JSON.stringify(sanitizeDbError(error, requestId)), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const durationMs = Date.now() - started;
    logger.info("cleanup completed", { durationMs, data });

    return new Response(JSON.stringify({ ok: true, result: data, durationMs, requestId }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    logger.error("fatal:", { detail: e });
    return new Response(JSON.stringify({ error: "Erro interno", requestId }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
