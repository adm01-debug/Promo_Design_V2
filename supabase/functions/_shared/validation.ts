/**
 * Formato unico de erro de contrato das edge functions.
 *
 * Antes cada function inventava o seu: `{ error: "Payload inválido" }`,
 * `{ error: parsed.error.flatten() }` (objeto, que o front descarta porque
 * `src/lib/functions-client.ts` so mostra `body.error` quando e string) e
 * `{ success: false, error: { code, message } }` no external-db-bridge. O
 * cliente nao tinha como saber QUAL campo reprovou.
 *
 * Aqui o corpo e sempre o mesmo:
 *   {
 *     error:     "Dados invalidos em: prompt, quantity",  // string legivel (legado)
 *     code:      "VALIDATION_FAILED",
 *     message:   "Dados invalidos em: prompt, quantity",  // igual a `error`
 *     fields:    [{ field, code, message }],
 *     requestId: "..."
 *   }
 *
 * `error` continua string de proposito: e o campo que o front ja le para
 * mostrar ao usuario. `code`/`message`/`fields` sao o contrato novo.
 *
 * Status: 422 para payload que nao bate com o schema, 400 so para corpo que
 * nem JSON e (erro de sintaxe, nao de semantica).
 */
import type { ZodError, ZodIssue, ZodType } from "https://esm.sh/zod@3.23.8";

/** Payload semanticamente invalido (nao bate com o schema). */
export const VALIDATION_FAILED = "VALIDATION_FAILED";
/** Corpo que nem JSON e. */
export const INVALID_JSON = "INVALID_JSON";
/** Versao de contrato que a function nao atende mais (ou ainda). */
export const UNSUPPORTED_CONTRACT_VERSION = "UNSUPPORTED_CONTRACT_VERSION";

export const VALIDATION_STATUS = 422;
export const INVALID_JSON_STATUS = 400;

export interface ContractFieldError {
  /** Caminho do campo (`params.id`, `stylePrompts.minimal`) ou `body`. */
  field: string;
  /** Codigo da issue do zod (`invalid_type`, `too_small`, ...). */
  code: string;
  message: string;
}

export interface ContractErrorBody {
  error: string;
  code: string;
  message: string;
  fields: ContractFieldError[];
  requestId: string;
}

/** Issues do zod -> lista de campos do contrato, na ordem em que o zod reportou. */
export function fieldsFromZod(error: ZodError): ContractFieldError[] {
  return error.issues.map((issue: ZodIssue) => ({
    field: issue.path.length > 0 ? issue.path.join(".") : "body",
    code: String(issue.code),
    message: issue.message,
  }));
}

/** Mensagem curta em pt-BR citando ate 3 campos (o resto vira "+N"). */
export function summarize(fields: readonly ContractFieldError[]): string {
  const names = [...new Set(fields.map((f) => f.field))];
  if (names.length === 0) return "Dados invalidos no corpo da requisicao";
  const shown = names.slice(0, 3).join(", ");
  const rest = names.length - 3;
  return rest > 0
    ? `Dados invalidos em: ${shown} (+${rest} campo${rest > 1 ? "s" : ""})`
    : `Dados invalidos em: ${shown}`;
}

/** Monta o corpo unico. `message` e `error` carregam o mesmo texto. */
export function contractError(
  code: string,
  message: string,
  fields: readonly ContractFieldError[],
  requestId: string,
): ContractErrorBody {
  return { error: message, code, message, fields: [...fields], requestId };
}

/** Corpo 422 a partir de um `ZodError`. */
export function validationError(error: ZodError, requestId: string): ContractErrorBody {
  const fields = fieldsFromZod(error);
  return contractError(VALIDATION_FAILED, summarize(fields), fields, requestId);
}

/** Corpo 400 para corpo que nao e JSON. */
export function invalidJsonError(requestId: string): ContractErrorBody {
  return contractError(
    INVALID_JSON,
    "Corpo da requisicao invalido: JSON esperado",
    [{ field: "body", code: "invalid_json", message: "Corpo nao e um JSON valido" }],
    requestId,
  );
}

export type ParsedBody<T> =
  { ok: true; data: T } | { ok: false; status: number; body: ContractErrorBody };

/**
 * Le o corpo como JSON e valida contra o schema.
 *
 * Corpo ausente conta como `{}` (o schema decide se faltou campo obrigatorio);
 * corpo presente e malformado vira 400/INVALID_JSON — antes
 * `await req.json().catch(() => ({}))` escondia o erro de sintaxe e o cliente
 * recebia "campo obrigatorio ausente" sem saber que o JSON estava quebrado.
 */
export async function parseJsonBody<T>(
  req: Request,
  schema: ZodType<T>,
  requestId: string,
): Promise<ParsedBody<T>> {
  let raw: unknown;
  try {
    const text = await req.text();
    raw = text.trim() === "" ? {} : JSON.parse(text);
  } catch {
    return { ok: false, status: INVALID_JSON_STATUS, body: invalidJsonError(requestId) };
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, status: VALIDATION_STATUS, body: validationError(parsed.error, requestId) };
  }
  return { ok: true, data: parsed.data };
}

/**
 * Valida um objeto ja em memoria (linha vinda de RPC, payload de fila).
 * Mesma forma de erro, sem HTTP.
 */
export function parseValue<T>(
  value: unknown,
  schema: ZodType<T>,
  requestId: string,
): ParsedBody<T> {
  const parsed = schema.safeParse(value);
  if (!parsed.success) {
    return { ok: false, status: VALIDATION_STATUS, body: validationError(parsed.error, requestId) };
  }
  return { ok: true, data: parsed.data };
}

/**
 * As tres informacoes que TODA recusa de validacao carrega, qualquer que seja o
 * nome das chaves no corpo: codigo, mensagem e lista de campos.
 */
export interface ReadContractError {
  code: string;
  message: string;
  fields: ContractFieldError[];
}

/**
 * Le o 422 de qualquer endpoint deste projeto com um leitor so. As tres formas
 * em uso, todas com os MESMOS tres dados:
 *
 * 1. `{ error, code, message, fields }`      — as 12 functions deste modulo;
 * 2. `{ success:false, error:{...}, code, message, fields }` — `external-db-bridge`
 *    (envelope publicado preservado, trio repetido no topo);
 * 3. `{ erro, codigo, mensagem, campos }`    — `eventos-inbox`, cujo validador e o
 *    kit `promo-tarefas` (copia travada por hash, `.promo-tarefas.lock`): as
 *    mesmas chaves em PT-BR, 1 para 1.
 *
 * Devolve null para corpo que nao e recusa de validacao. O que distingue: alem
 * do codigo, a LISTA de campos. Sem ela o corpo e outro tipo de erro (um 500,
 * um 503 de servico nao configurado) que tambem carrega `code`, e tratar isso
 * como recusa de validacao faria o chamador culpar o payload do usuario.
 */
export function readContractError(body: unknown): ReadContractError | null {
  if (!body || typeof body !== "object") return null;
  const b = body as Record<string, unknown>;
  const code = typeof b.code === "string" ? b.code : typeof b.codigo === "string" ? b.codigo : null;
  if (!code) return null;
  const lista = Array.isArray(b.fields) ? b.fields : Array.isArray(b.campos) ? b.campos : null;
  if (lista === null) return null;
  const message =
    typeof b.message === "string" ? b.message : typeof b.mensagem === "string" ? b.mensagem : code;
  const brutos = lista;
  const fields = brutos.flatMap((item): ContractFieldError[] => {
    if (!item || typeof item !== "object") return [];
    const f = item as Record<string, unknown>;
    const field =
      typeof f.field === "string" ? f.field : typeof f.campo === "string" ? f.campo : null;
    if (!field) return [];
    const codigoDoCampo =
      typeof f.code === "string" ? f.code : typeof f.motivo === "string" ? f.motivo : "invalid";
    const texto =
      typeof f.message === "string"
        ? f.message
        : typeof f.mensagem === "string"
          ? f.mensagem
          : codigoDoCampo;
    return [{ field, code: codigoDoCampo, message: texto }];
  });
  return { code, message, fields };
}
