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

/** O que a decisão do cliente publica para o CRM (E644). */
export interface DecisaoParaPublicar {
  status: "approved" | "rejected";
  mockupId: string;
  /** E-mail do vendedor; `null` quando o rascunho não tem dono legível. */
  sellerEmail: string | null;
  name: string;
  productName: string | null;
  productSku: string | null;
  thumbnailUrl: string | null;
  decidedAt: string;
  note: string | null;
}

export interface ResultadoDecisao {
  /** `false` = link já respondido, expirado ou inexistente: nada a publicar. */
  registrada: boolean;
  /** Linha devolvida por `decide_approval` (null quando não registrou). */
  linha: Record<string, unknown> | null;
}

/**
 * Chama a RPC de decisão e devolve o que é preciso para publicar no CRM.
 *
 * Antes o retorno era só `boolean`, então o evento para o Champions precisaria
 * de uma segunda leitura do rascunho, por outra fonte e em outro instante: o
 * e-mail do vendedor podia ser lido depois de um dono trocado, e uma decisão
 * registrada sem a segunda chamada ficava sem evento para sempre. A RPC agora
 * `returns table(...)` e entrega tudo na mesma transação.
 */
export async function registrarDecisao(
  sb: {
    rpc(
      fn: string,
      args: Record<string, unknown>,
    ): PromiseLike<{ data: unknown; error: { message: string } | null }>;
  },
  entrada: { token: string; status: "approved" | "rejected"; note?: string | null },
): Promise<ResultadoDecisao> {
  const { data, error } = await sb.rpc("decide_approval", {
    _token: entrada.token,
    _status: entrada.status,
    _note: entrada.note ?? null,
  });
  if (error) throw new Error(`decide_approval: ${error.message}`);
  const linha = Array.isArray(data) ? (data[0] as Record<string, unknown> | undefined) : null;
  // Zero linhas = nada gravado. A RPC pode devolver UMA linha de colunas vazias
  // quando o gatilho arquivou a decisao no lugar de anula-la: nesse caso nao ha
  // design_id e tambem nao ha o que publicar.
  if (!linha || !(typeof linha.design_id === "string" && linha.design_id.trim() !== "")) {
    return { registrada: false, linha: null };
  }
  return { registrada: true, linha };
}

function texto(v: unknown): string | null {
  return typeof v === "string" && v.trim() !== "" ? v : null;
}

/**
 * Monta o que vai para o barramento (`integration_enqueue`).
 *
 * Contrato da E644, combinado com o Champions: `design.approved` /
 * `design.rejected` com o id do design e o e-mail do vendedor; o vínculo com
 * orçamento fica no lado do CRM (o Design não guarda id de orçamento nem de
 * vendedor). Ficar com o `status` do banco e não com o do pedido impede que uma
 * corrida (dois cliques, retry) publique o resultado contrário ao registrado.
 */
export function eventoDaDecisao(linha: Record<string, unknown>): DecisaoParaPublicar | null {
  const status = linha.status;
  if (status !== "approved" && status !== "rejected") return null;
  const designId = texto(linha.design_id);
  if (!designId) return null;
  return {
    status,
    mockupId: designId,
    sellerEmail: texto(linha.seller_email),
    name: texto(linha.name) ?? "",
    productName: texto(linha.product_name),
    productSku: texto(linha.product_sku),
    thumbnailUrl: texto(linha.thumbnail_url),
    decidedAt: texto(linha.decided_at) ?? new Date().toISOString(),
    note: texto(linha.decision_note),
  };
}

/**
 * Payload do evento no formato que o adapter do Champions assina.
 *
 * `name` é obrigatório no contrato do destino: rascunho sem nome não vira
 * evento (o adapter descartaria com `skipped` e o CRM nunca saberia da
 * decisão), por isso aqui a ausência é motivo para não publicar.
 */
export function payloadDaDecisao(ev: DecisaoParaPublicar): Record<string, unknown> {
  return {
    design_id: ev.mockupId,
    name: ev.name,
    product_name: ev.productName,
    product_sku: ev.productSku,
    thumbnail_url: ev.thumbnailUrl,
    // O CRM (Champions) le `seller_email`; `owner_email` fica para quem ja o lia.
    seller_email: ev.sellerEmail,
    owner_email: ev.sellerEmail,
    updated_at: ev.decidedAt,
    approval: { status: ev.status, decided_at: ev.decidedAt, note: ev.note },
  };
}

export function eventNameDaDecisao(status: "approved" | "rejected"): string {
  return status === "approved" ? "design.approved" : "design.rejected";
}
