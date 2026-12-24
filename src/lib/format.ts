/**
 * Formatação no padrão brasileiro.
 *
 * Ponto único para data, número, tamanho de arquivo e telefone: antes cada tela
 * calculava do seu jeito e a mesma informação aparecia em formatos diferentes
 * (2026-12-29 ao lado de 23/12/2026, 3000 sem separador, 1.5 MB com ponto).
 */

/**
 * dd/mm/aaaa a partir de uma data ISO.
 *
 * Lê os 10 primeiros caracteres e **não** passa por `Date`: converter para um
 * fuso desloca o dia quando o horário é meia-noite UTC (2026-12-29T00:00:00Z
 * vira 28/12 em São Paulo).
 */
export function formatDateBr(iso?: string | null): string {
  if (!iso) return "—";
  const onlyDate = iso.slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(onlyDate)) return iso;
  const [ano, mes, dia] = onlyDate.split("-");
  return `${dia}/${mes}/${ano}`;
}

/** Número com separador de milhar brasileiro e a quantidade pedida de casas. */
export function formatNumberBr(n: number | null | undefined, casas = 0): string {
  if (n === null || n === undefined || !Number.isFinite(n)) return "—";
  return n.toLocaleString("pt-BR", {
    minimumFractionDigits: casas,
    maximumFractionDigits: casas,
  });
}

/** "1,5 MB", "340 KB", "0 B" — uma casa decimal abaixo de 10 por unidade. */
export function formatBytes(bytes?: number | null): string {
  if (bytes === null || bytes === undefined || !Number.isFinite(bytes) || bytes < 0) return "—";
  if (bytes === 0) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  const value = bytes / 1024 ** i;
  const casas = i === 0 || value >= 10 ? 0 : 1;
  return `${formatNumberBr(value, casas)} ${units[i]}`;
}

/**
 * Telefone brasileiro: 10 dígitos viram (11) 3456-7890 e 11 viram
 * (11) 98765-4321. O que não bater vira telefone fica como foi digitado, para
 * não destruir número com DDI ou ramal.
 */
export function maskPhone(v: string): string {
  const numeros = v.replace(/\D/g, "");
  if (numeros.length === 10) return numeros.replace(/(\d{2})(\d{4})(\d{4})/, "($1) $2-$3");
  if (numeros.length === 11) return numeros.replace(/(\d{2})(\d{5})(\d{4})/, "($1) $2-$3");
  return v;
}

/**
 * Mascara para usar no `onChange` de campo de telefone: só aplica quando o que
 * foi digitado é um número nacional de até 11 dígitos. Começando com `+` (DDI)
 * o texto fica como veio, porque a máscara embaralharia o código do país.
 */
export function maskPhoneInput(v: string): string {
  const digitos = v.replace(/\D/g, "");
  if (v.trim().startsWith("+") || digitos.length > 11) return v;
  return maskPhone(v);
}

/** Data e hora de um carimbo ISO: dd/mm/aaaa hh:mm, no fuso de Brasília. */
export function formatDateTimeBr(iso?: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const dia = d.toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
  const hora = d.toLocaleTimeString("pt-BR", {
    timeZone: "America/Sao_Paulo",
    hour: "2-digit",
    minute: "2-digit",
  });
  return `${dia} ${hora}`;
}
