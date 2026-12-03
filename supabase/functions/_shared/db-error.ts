/**
 * Mensagens de erro do Postgres expõem nome de tabela, coluna, constraint e as
 * vezes o proprio SQL. O detalhe fica no log (correlacionado pelo requestId) e o
 * cliente recebe so um codigo estavel + mensagem generica.
 */
export type DbErrorLike = {
  message?: string;
  code?: string;
  details?: string;
  hint?: string;
};

export type SanitizedDbError = {
  error: string;
  code: string;
  requestId: string;
};

export const DB_ERROR_MESSAGE = "Falha ao executar a operacao no banco";

export function sanitizeDbError(error: DbErrorLike, requestId: string): SanitizedDbError {
  const code = error.code ?? "unknown";
  const detalhe = [error.message, error.details, error.hint].filter(Boolean).join(" | ");
  console.error(`[${requestId}] db_error code=${code} ${detalhe}`);
  return { error: DB_ERROR_MESSAGE, code, requestId };
}
