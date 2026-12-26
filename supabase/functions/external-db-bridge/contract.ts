/**
 * Contrato do bridge de banco externo (ARCHITECTURE.md §4–5).
 *
 * Fonte unica do formato request/response, importada tanto pela function
 * quanto pelo teste de contrato — antes o schema vivia so dentro do teste.
 */
import { z } from "https://esm.sh/zod@3.23.8";
import {
  INVALID_JSON_STATUS,
  VALIDATION_STATUS,
  type ContractFieldError,
} from "../_shared/validation.ts";

export const BRIDGE_ACTIONS = ["sync_order", "fetch_inventory", "update_status"] as const;
export const BRIDGE_TABLES = ["catalog_products", "service_orders", "audit_logs"] as const;

export const BRIDGE_ERROR_CODES = [
  "INVALID_PAYLOAD",
  // Versao de contrato que o bridge nao atende. Separado de INVALID_PAYLOAD
  // para o emissor distinguir "corpo errado" de "versao errada" pelo codigo.
  "UNSUPPORTED_CONTRACT_VERSION",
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

/** Mesma forma de `ContractFieldError` (../_shared/validation.ts), em zod. */
export const BridgeFieldErrorSchema = z.object({
  field: z.string(),
  code: z.string(),
  message: z.string(),
});

export const BridgeErrorSchema = z.object({
  success: z.literal(false),
  error: z.object({
    code: z.enum(BRIDGE_ERROR_CODES),
    message: z.string(),
    // Opcional: respostas sem detalhe de campo (401/404/500) seguem validas.
    fields: z.array(BridgeFieldErrorSchema).optional(),
  }),
  // Mesmos tres campos do formato unico de `_shared/validation.ts`, repetidos no
  // topo do corpo para que UM leitor sirva as 13 edges de chave em ingles. O
  // envelope `{ success, error }` acima nao muda: quem ja integra segue lendo
  // `error.code`. So as recusas de validacao (422/400) trazem este trio.
  code: z.enum(BRIDGE_ERROR_CODES).optional(),
  message: z.string().optional(),
  fields: z.array(BridgeFieldErrorSchema).optional(),
});

export const BridgeResponseSchema = z.discriminatedUnion("success", [
  BridgeSuccessSchema,
  BridgeErrorSchema,
]);

export type BridgeAction = (typeof BRIDGE_ACTIONS)[number];
export type BridgeTable = (typeof BRIDGE_TABLES)[number];
export type BridgeRequest = z.infer<typeof BridgeRequestSchema>;
export type BridgeResponse = z.infer<typeof BridgeResponseSchema>;

/** Resposta de recusa do bridge, com o status HTTP que a acompanha. */
export interface BridgeFailure {
  status: number;
  body: BridgeResponse;
}

/**
 * Payload que nao bate com o contrato: 422 (era 400) no envelope do bridge,
 * com `error.fields` dizendo QUAL campo reprovou.
 */
export function bridgeInvalidPayload(
  message: string,
  fields: readonly ContractFieldError[],
  code: BridgeErrorCode = "INVALID_PAYLOAD",
): BridgeFailure {
  return {
    status: VALIDATION_STATUS,
    body: {
      success: false,
      error: { code, message, fields: [...fields] },
      code,
      message,
      fields: [...fields],
    },
  };
}

/** Corpo que nem JSON e: continua 400 (erro de sintaxe, nao de contrato). */
export function bridgeInvalidJson(): BridgeFailure {
  return {
    status: INVALID_JSON_STATUS,
    body: {
      success: false,
      error: {
        code: "INVALID_PAYLOAD",
        message: "Body must be valid JSON",
        fields: [{ field: "body", code: "invalid_json", message: "Corpo nao e um JSON valido" }],
      },
      code: "INVALID_PAYLOAD",
      message: "Body must be valid JSON",
      fields: [{ field: "body", code: "invalid_json", message: "Corpo nao e um JSON valido" }],
    },
  };
}

/**
 * Regras por acao. `write` exige `params.data`; as demais so leitura.
 * Tabela nao listada aqui para a acao = combinacao invalida.
 */
export const ACTION_RULES: Record<BridgeAction, { tables: BridgeTable[]; write: boolean }> = {
  sync_order: { tables: ["service_orders"], write: true },
  fetch_inventory: { tables: ["catalog_products"], write: false },
  update_status: { tables: ["service_orders", "audit_logs"], write: true },
};

/**
 * Qual campo obrigatorio da acao faltou, para o `fields` do erro 422. Espelha
 * as regras de `validateRequestShape`; so faz sentido quando ela devolveu
 * `INVALID_PAYLOAD`.
 */
export function missingShapeField(req: BridgeRequest): "params.data" | "params.id" {
  const rule = ACTION_RULES[req.action];
  return rule.write && !req.params.data ? "params.data" : "params.id";
}

/** Valida a combinacao acao × tabela × params depois do parse do schema. */
export function validateRequestShape(req: BridgeRequest): BridgeErrorCode | null {
  const rule = ACTION_RULES[req.action];
  if (!rule.tables.includes(req.table)) return "ACTION_NOT_ALLOWED";
  if (rule.write && !req.params.data) return "INVALID_PAYLOAD";
  if (rule.write && req.action !== "sync_order" && !req.params.id) return "INVALID_PAYLOAD";
  return null;
}
