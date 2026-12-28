/**
 * mockup-approval — lógica pura testável.
 *
 * Schemas zod + helpers para o fluxo de aprovação do cliente. O index.ts
 * apenas encaixa HTTP/Deno; aqui fica o que dá para testar sem rede.
 */
import { z } from "https://esm.sh/zod@3.23.8";
import { contractError, VALIDATION_FAILED, type ContractErrorBody } from "../_shared/validation.ts";

export const TOKEN_RE = /^[0-9a-f]{48}$/;

export const CreateSchema = z.object({
  action: z.literal("create"),
  mockup_id: z.string().uuid(),
  client_name: z.string().max(200).optional(),
  valid_days: z.number().int().min(1).max(90).optional(),
});

export const DecideSchema = z.object({
  token: z.string().regex(TOKEN_RE),
  status: z.enum(["approved", "rejected"]),
  note: z.string().max(1000).optional(),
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

/**
 * `action` no corpo decide o schema do POST: com `action` e create, sem e decisao.
 *
 * Antes o index tentava os dois schemas em sequencia; a decisao vinha primeiro,
 * entao um payload `{ action: "create", token, status }` era tratado como
 * decisao. Agora o `action` manda, e cada ramo reprova citando os campos certos.
 */
export function isCreatePayload(body: unknown): boolean {
  // So `action: "create"` vai para o ramo de criacao. Checar a mera PRESENCA da
  // chave mandava para la qualquer corpo com `action` (ex.: um cliente antigo
  // que manda `{ action: "decide", token, status }`), e o CreateSchema, que
  // exige `action: z.literal("create")`, respondia 422 — enquanto antes o
  // DecideSchema aceitava o mesmo corpo e registrava a decisao.
  return (
    typeof body === "object" &&
    body !== null &&
    (body as Record<string, unknown>).action === "create"
  );
}

interface Consulta {
  eq(coluna: string, valor: string): Consulta;
  maybeSingle(): PromiseLike<{
    data: Record<string, unknown> | null;
    error: { message: string } | null;
  }>;
}

export interface BancoDeLeitura {
  from(tabela: string): { select(colunas: string): unknown };
}

async function umaLinha(
  banco: BancoDeLeitura,
  tabela: string,
  colunas: string,
  filtros: Record<string, string>,
) {
  let consulta = banco.from(tabela).select(colunas) as Consulta;
  for (const [coluna, valor] of Object.entries(filtros)) consulta = consulta.eq(coluna, valor);
  const { data, error } = await consulta.maybeSingle();
  if (error) throw new Error(`${tabela}: ${error.message}`);
  return data;
}

/** Só o dono do rascunho, enquanto fizer parte da organização, cria link dele. */
export async function podeCompartilharRascunho(
  banco: BancoDeLeitura,
  rascunhoId: string,
  usuarioId: string,
): Promise<boolean> {
  const rascunho = await umaLinha(banco, "mockup_drafts", "organization_id", {
    id: rascunhoId,
    user_id: usuarioId,
  });
  if (typeof rascunho?.organization_id !== "string") return false;
  const membro = await umaLinha(banco, "organization_members", "user_id", {
    organization_id: rascunho.organization_id,
    user_id: usuarioId,
  });
  return membro !== null;
}

export type ApprovalStatus = "pending" | "approved" | "rejected" | "expired";
