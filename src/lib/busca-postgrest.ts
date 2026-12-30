/**
 * Escapa `%`, `_`, `\` e `,` para uso dentro de um filtro `or(...)` do PostgREST.
 *
 * Sem isso, buscar "Caneca, azul" no DAM faz o PostgREST ler a virgula como
 * separador de outra condicao e a consulta inteira falha — a pessoa ve erro ou
 * lista vazia com o termo que digitou. `%` e `_` sao curingas do LIKE.
 */
export function escapeLike(term: string): string {
  return term.replace(/[\\%_,]/g, (c) => `\\${c}`);
}
