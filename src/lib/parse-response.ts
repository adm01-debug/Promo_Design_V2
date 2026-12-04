import type { ZodType } from "zod";

/**
 * Erro de resposta fora do contrato. Tratado nos hooks como qualquer erro de
 * rede: a mutation falha em vez de devolver dado malformado para a UI.
 */
export class ResponseShapeError extends Error {
  constructor(
    readonly source: string,
    readonly detail: string,
  ) {
    super(`Resposta inesperada de ${source}: ${detail}`);
    this.name = "ResponseShapeError";
  }
}

/**
 * Valida a resposta de uma RPC/edge function em runtime. Use sempre que o
 * retorno for `Json` no banco — o tipo gerado mente sobre o conteudo real.
 */
export function parseResponse<T>(schema: ZodType<T>, data: unknown, source: string): T {
  const parsed = schema.safeParse(data);
  if (!parsed.success) {
    throw new ResponseShapeError(
      source,
      parsed.error.issues.map((i) => `${i.path.join(".") || "(raiz)"}: ${i.message}`).join("; "),
    );
  }
  return parsed.data;
}
