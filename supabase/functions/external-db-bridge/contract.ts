/**
 * Contrato do bridge de banco externo (ARCHITECTURE.md §4–5).
 *
 * Fonte unica do formato request/response, importada tanto pela function
 * quanto pelo teste de contrato — antes o schema vivia so dentro do teste.
 */
import { z } from "https://esm.sh/zod@3.23.8";

export const BRIDGE_ACTIONS = ["sync_order", "fetch_inventory", "update_status"] as const;
export const BRIDGE_TABLES = ["catalog_products", "service_orders", "audit_logs"] as const;

export const BRIDGE_ERROR_CODES = [
  "INVALID_PAYLOAD",
  "ACTION_NOT_ALLOWED",
  "NOT_FOUND",
  "UNAUTHORIZED",
  "INTERNAL",
] as const;

export type BridgeErrorCode = (typeof BRIDGE_ERROR_CODES)[number];

export const BridgeRequestSchema = z.object({
  action: z.enum(BRIDGE_ACTIONS),
  table: z.enum(BRIDGE_TABLES),
  params: z.object({
    id: z.string().uuid().optional(),
    filter: z.record(z.string(), z.unknown()).optional(),
    data: z.record(z.string(), z.unknown()).optional(),
  }),
});

export const BridgeSuccessSchema = z.object({
  success: z.literal(true),
  action: z.enum(BRIDGE_ACTIONS),
  table: z.enum(BRIDGE_TABLES),
  data: z.array(z.unknown()).or(z.record(z.string(), z.unknown())),
  metadata: z.object({ execution_time_ms: z.number().nonnegative() }),
});

export const BridgeErrorSchema = z.object({
  success: z.literal(false),
  error: z.object({ code: z.enum(BRIDGE_ERROR_CODES), message: z.string() }),
});

export const BridgeResponseSchema = z.discriminatedUnion("success", [
  BridgeSuccessSchema,
  BridgeErrorSchema,
]);

export type BridgeAction = (typeof BRIDGE_ACTIONS)[number];
export type BridgeTable = (typeof BRIDGE_TABLES)[number];
export type BridgeRequest = z.infer<typeof BridgeRequestSchema>;
export type BridgeResponse = z.infer<typeof BridgeResponseSchema>;

/**
 * Regras por acao. `write` exige `params.data`; as demais so leitura.
 * Tabela nao listada aqui para a acao = combinacao invalida.
 */
export const ACTION_RULES: Record<BridgeAction, { tables: BridgeTable[]; write: boolean }> = {
  sync_order: { tables: ["service_orders"], write: true },
  fetch_inventory: { tables: ["catalog_products"], write: false },
  update_status: { tables: ["service_orders", "audit_logs"], write: true },
};

/** Valida a combinacao acao × tabela × params depois do parse do schema. */
export function validateRequestShape(req: BridgeRequest): BridgeErrorCode | null {
  const rule = ACTION_RULES[req.action];
  if (!rule.tables.includes(req.table)) return "ACTION_NOT_ALLOWED";
  if (rule.write && !req.params.data) return "INVALID_PAYLOAD";
  if (rule.write && req.action !== "sync_order" && !req.params.id) return "INVALID_PAYLOAD";
  return null;
}
