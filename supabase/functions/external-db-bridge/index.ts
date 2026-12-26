import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "npm:@supabase/supabase-js@2.112.4";
import { corsPreflight } from "../_shared/cors.ts";
import { jsonHeadersWithRequestId, resolveRequestId } from "../_shared/request-id.ts";
import { createLogger } from "../_shared/logger.ts";
import { sanitizeDbError } from "../_shared/db-error.ts";
import { fieldsFromZod } from "../_shared/validation.ts";
import {
  contractVersionHeaders,
  DEFAULT_CONTRACT_VERSION,
  resolveContractVersion,
  type ContractVersion,
} from "../_shared/contract-version.ts";
import {
  BridgeRequestSchema,
  BridgeResponseSchema,
  bridgeInvalidJson,
  bridgeInvalidPayload,
  type BridgeAction,
  type BridgeErrorCode,
  type BridgeFailure,
  type BridgeResponse,
  type BridgeTable,
  missingShapeField,
  validateRequestShape,
} from "./contract.ts";

serve(async (req) => {
  if (req.method === "OPTIONS") return corsPreflight(req);

  const requestId = resolveRequestId(req);
  const logger = createLogger(requestId);
  const startedAt = Date.now();
  // Versao de contrato atendida; ecoada no header de toda resposta.
  let contractVersion: ContractVersion = DEFAULT_CONTRACT_VERSION;

  const respond = (body: BridgeResponse, status: number) => {
    // Contrato de resposta (BACKEND_AUDIT §4.4): nunca devolver fora do schema.
    const checked = BridgeResponseSchema.safeParse(body);
    if (!checked.success) {
      logger.error("response does not match the bridge contract", { body });
      return new Response(
        JSON.stringify({ success: false, error: { code: "INTERNAL", message: "Bridge failed" } }),
        {
          status: 500,
          headers: {
            ...jsonHeadersWithRequestId(req, requestId),
            ...contractVersionHeaders(contractVersion),
          },
        },
      );
    }
    return new Response(JSON.stringify(checked.data), {
      status,
      headers: {
        ...jsonHeadersWithRequestId(req, requestId),
        ...contractVersionHeaders(contractVersion),
      },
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

  const failPayload = ({ status, body }: BridgeFailure, detail?: Record<string, unknown>) => {
    logger.warn("bridge payload rejected", { status, ...detail });
    return respond(body, status);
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
    return failPayload(bridgeInvalidJson());
  }

  // Versao pedida: header `x-contract-version`, senao `contract_version` no corpo.
  const version = resolveContractVersion(req, requestId, payload);
  if (!version.ok) {
    return failPayload(
      bridgeInvalidPayload(
        version.body.message,
        version.body.fields,
        "UNSUPPORTED_CONTRACT_VERSION",
      ),
    );
  }
  contractVersion = version.version;

  const parsed = BridgeRequestSchema.safeParse(payload);
  if (!parsed.success) {
    return failPayload(
      bridgeInvalidPayload(
        "Payload does not match the bridge contract",
        fieldsFromZod(parsed.error),
      ),
      { issues: parsed.error.flatten().fieldErrors },
    );
  }

  const shapeError = validateRequestShape(parsed.data);
  if (shapeError === "INVALID_PAYLOAD") {
    // Combinacao acao x tabela e valida; falta campo obrigatorio da acao.
    // Apontar `params` com a mensagem de "not allowed" mentia sobre a causa.
    const missing = missingShapeField(parsed.data);
    const message = `${missing} is required for ${parsed.data.action}`;
    return failPayload(
      bridgeInvalidPayload(message, [{ field: missing, code: "custom", message }]),
    );
  }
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
          return failPayload(
            bridgeInvalidPayload(`Invalid filter column: ${column}`, [
              {
                field: `params.filter.${column}`,
                code: "custom",
                message: "Nome de coluna invalido",
              },
            ]),
          );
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
      return failPayload(
        bridgeInvalidPayload("params.id is required for write actions", [
          { field: "params.id", code: "custom", message: "params.id e obrigatorio na escrita" },
        ]),
      );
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
