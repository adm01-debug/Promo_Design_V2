/**
 * Codigos de "falta para o Supply" devolvidos por
 * `integration_os_externa_faltas` (migration 20270115100000) e a mensagem
 * para o usuario. Espelha a guarda SQL: o que esta aqui e o que a migration
 * recusa antes de enfileirar.
 */
export const MOTIVOS_FALTA_SUPPLY: Record<string, string> = {
  arquivo_final:
    "Arquivo final anexado (anexe o arquivo; só o nome ou a prévia do editor não serve)",
  mockup: "Mockup aprovado",
  cores_da_arte: "Cores da arte",
  item_do_pedido: "Item do pedido (vinculo com o Champions)",
  produto: "Nome do produto",
  quantidade: "Quantidade maior que zero",
  prazo_entrega: "Prazo de entrega",
  os_number: "Numero da O.S.",
  tecnica: "Tecnica de personalizacao",
};

/** Mensagem legivel para um codigo de falta; codigo desconhecido aparece cru. */
export function rotuloFalta(codigo: string): string {
  return MOTIVOS_FALTA_SUPPLY[codigo] ?? codigo;
}

export interface EnvioResumo {
  status: "pending" | "delivered" | "skipped" | "failed" | "dead" | null;
  faltas: string[];
  last_error?: string | null;
  /** false: a O.S. nao vale mais para o Supply (cancelada, excluida, reaberta). */
  apta?: boolean;
}

/**
 * O que o painel mostra: status em portugues, se pode reenviar e o motivo.
 * Com falta de dado nao ha botao: a O.S. segue sozinha quando for completada.
 */
export function resumoEnvio(envio: EnvioResumo): {
  statusTexto: string;
  podeReenviar: boolean;
  motivo: string | null;
} {
  const faltas = envio.faltas ?? [];
  const erro = envio.last_error ?? null;
  switch (envio.status) {
    case "delivered":
      return { statusTexto: "Entregue ao Supply", podeReenviar: false, motivo: null };
    case "pending":
      return { statusTexto: "Na fila do Supply", podeReenviar: false, motivo: erro };
    case "failed":
      return {
        statusTexto: "Falha no envio; será tentado de novo",
        podeReenviar: true,
        motivo: erro,
      };
    case "dead":
      return {
        statusTexto: "Falha no envio; tentativas esgotadas",
        podeReenviar: true,
        motivo: erro,
      };
    case "skipped":
      if (envio.apta === false)
        return { statusTexto: "Não enviada ao Supply", podeReenviar: false, motivo: erro };
      return faltas.length
        ? { statusTexto: "Não enviada: falta preencher", podeReenviar: false, motivo: null }
        : { statusTexto: "Não enviada ao Supply", podeReenviar: true, motivo: erro };
    default:
      return {
        statusTexto: faltas.length ? "Não enviada ao Supply" : "Sem envio ao Supply",
        podeReenviar: false,
        motivo: null,
      };
  }
}
