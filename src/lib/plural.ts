/**
 * Devolve o número em pt-BR seguido da palavra certa, no singular ou plural.
 * Ex.: plural(1, "arquivo", "arquivos") => "1 arquivo".
 */
export function plural(n: number, um: string, varios: string): string {
  return `${n.toLocaleString("pt-BR")} ${n === 1 ? um : varios}`;
}
