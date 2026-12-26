/**
 * brand-share — lógica pura testável.
 *
 * Schemas zod + helpers para o fluxo de compartilhar o manual de marca.
 * O index.ts apenas encaixa HTTP/Deno; aqui fica o que dá para testar sem rede.
 */
import { z } from "https://esm.sh/zod@3.23.8";
import { contractError, VALIDATION_FAILED, type ContractErrorBody } from "../_shared/validation.ts";

export const TOKEN_RE = /^[0-9a-f]{48}$/;

export const CreateSchema = z.object({
  action: z.literal("create"),
  brand_guideline_id: z.string().uuid(),
  organization_id: z.string().uuid(),
  valid_days: z.number().int().min(1).max(90).optional(),
});

export function isValidToken(token: string): boolean {
  return TOKEN_RE.test(token);
}

/**
 * 422 para token de link malformado.
 *
 * Token fora do `TOKEN_RE` e validacao de campo como qualquer outra, entao sai
 * no envelope unico (`code` VALIDATION_FAILED, `fields[].field === "token"`) em
 * vez do antigo `{ error: "Link invalido" }` com 400.
 *
 * `error`/`message` mantem o texto legado "Link inválido": e o campo que o front
 * mostra ao cliente na pagina publica, e "Dados invalidos em: token" (o resumo
 * automatico) nao diz nada a quem abriu um link quebrado.
 */
export function tokenValidationError(requestId: string): ContractErrorBody {
  const fields = [
    { field: "token", code: "invalid_string", message: "Token de compartilhamento inválido" },
  ];
  return contractError(VALIDATION_FAILED, "Link inválido", fields, requestId);
}

export function parseJwtSub(jwt: string): string | null {
  try {
    const payload = JSON.parse(atob(jwt.split(".")[1] ?? ""));
    if (payload?.sub && typeof payload.sub === "string") return payload.sub;
    return null;
  } catch {
    return null;
  }
}

export type BrandShareStatus = "active" | "revoked" | "expired";
