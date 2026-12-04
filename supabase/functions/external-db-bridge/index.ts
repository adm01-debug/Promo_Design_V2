import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "npm:@supabase/supabase-js@2.112.4";
import { corsPreflight } from "../_shared/cors.ts";
import { jsonHeadersWithRequestId, resolveRequestId } from "../_shared/request-id.ts";
import { createLogger } from "../_shared/logger.ts";
import { sanitizeDbError } from "../_shared/db-error.ts";
import {
  BridgeRequestSchema,
  BridgeResponseSchema,
  type BridgeAction,
  type BridgeErrorCode,
  type BridgeResponse,
  type BridgeTable,
  validateRequestShape,
} from "./contract.ts";

serve(async (req) => {
  if (req.method === "OPTIONS") return corsPreflight(req);

  const requestId = resolveRequestId(req);
  const logger = createLogger(requestId);
  const startedAt = Date.now();

  const respond = (body: BridgeResponse, status: number) => {
    // Contrato de resposta (BACKEND_AUDIT §4.4): nunca devolver fora do schema.
    const checked = BridgeResponseSchema.safeParse(body);
    if (!checked.success) {
      logger.error("response does not match the bridge contract", { body });
      return new Response(
        JSON.stringify({ success: false, error: { code: "INTERNAL", message: "Bridge failed" } }),
        { status: 500, headers: jsonHeadersWithRequestId(req, requestId) },
      );
    }
    return new Response(JSON.stringify(checked.data), {
      status,
      headers: jsonHeadersWithRequestId(req, requestId),
    });
  };

  const succeed = (
    action: BridgeAction,
    table: BridgeTable,
    data: Record<string, unknown>[],
    status: number,
  ) =>
    respond(
      {
        success: true,
        action,
        table,
        data,
        metadata: { execution_time_ms: Date.now() - startedAt },
      },
      status,
    );

  const fail = (code: BridgeErrorCode, message: string, status: number) => {
    logger.warn("bridge request rejected", { code, status });
    return respond({ success: false, error: { code, message } }, status);
  };

  // O bridge é chamado por sistemas externos: exige JWT válido, nunca anon.
  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return fail("UNAUTHORIZED", "Missing bearer token", 401);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  if (!supabaseUrl || !anonKey) {
    logger.error("missing supabase env");
    return fail("INTERNAL", "Bridge misconfigured", 500);
  }

  // Client no escopo do usuário: toda leitura/escrita passa pela RLS.
  const client = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
  });

  const { data: userData, error: userErr } = await client.auth.getUser();
  if (userErr || !userData.user) {
    return fail("UNAUTHORIZED", "Invalid session", 401);
  }

  let payload: unknown;
  try {
    payload = await req.json();
  } catch {
    return fail("INVALID_PAYLOAD", "Body must be valid JSON", 400);
  }

  const parsed = BridgeRequestSchema.safeParse(payload);
  if (!parsed.success) {
    logger.warn("invalid payload", { issues: parsed.error.flatten().fieldErrors });
    return fail("INVALID_PAYLOAD", "Payload does not match the bridge contract", 400);
  }

  const shapeError = validateRequestShape(parsed.data);
  if (shapeError) {
    return fail(
      shapeError,
      `Action ${parsed.data.action} not allowed for ${parsed.data.table}`,
      400,
    );
  }

  const { action, table, params } = parsed.data;

  try {
    if (action === "fetch_inventory") {
      let query = client.from(table).select("*").limit(500);
      if (params.id) query = query.eq("id", params.id);
      for (const [column, value] of Object.entries(params.filter ?? {})) {
        if (!/^[a-z_][a-z0-9_]*$/i.test(column)) {
          return fail("INVALID_PAYLOAD", `Invalid filter column: ${column}`, 400);
        }
        query = query.eq(column, value as never);
      }
      const { data, error } = await query;
      if (error) {
        logger.error("fetch_inventory failed", { error });
        sanitizeDbError(error, requestId); // loga o detalhe, nunca devolve
        return respond(
          { success: false, error: { code: "INTERNAL", message: "Database operation failed" } },
          500,
        );
      }
      logger.info("fetch_inventory ok", { table, rows: data?.length ?? 0 });
      return succeed(action, table, (data ?? []) as Record<string, unknown>[], 200);
    }

    // sync_order / update_status: escrita sempre filtrada por id.
    if (!params.id) {
      return fail("INVALID_PAYLOAD", "params.id is required for write actions", 400);
    }
    const { data, error } = await client
      .from(table)
      .update(params.data as never)
      .eq("id", params.id)
      .select();

    if (error) {
      logger.error("write failed", { action, table, error });
      sanitizeDbError(error, requestId); // loga o detalhe, nunca devolve
      return respond(
        { success: false, error: { code: "INTERNAL", message: "Database operation failed" } },
        500,
      );
    }
    if (!data || data.length === 0) {
      return fail("NOT_FOUND", `No ${table} row with id ${params.id}`, 404);
    }

    logger.info("write ok", { action, table, id: params.id });
    return succeed(action, table, data as Record<string, unknown>[], 200);
  } catch (e) {
    logger.error("bridge fatal", { error: e });
    return respond({ success: false, error: { code: "INTERNAL", message: "Bridge failed" } }, 500);
  }
});
