/**
 * Codigos de "falta para o Supply" devolvidos por
 * `integration_os_externa_faltas` (migration 20270111100000) e a mensagem
 * para o usuario. Espelha a guarda SQL: o que esta aqui e o que a migration
 * recusa antes de enfileirar.
 */
export const MOTIVOS_FALTA_SUPPLY: Record<string, string> = {
  arquivo_final: "Arte final anexada (PDF, AI, CDR ou imagem do arquivo final)",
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
  status: "pending" | "delivered" | "skipped" | "failed" | null;
  faltas: string[];
}

/**
 * O que o painel mostra: status em portugues, se pode reenviar e o motivo
 * da recusa (as faltas tem prioridade sobre o last_error tecnico).
 */
export function resumoEnvio(envio: EnvioResumo): {
  statusTexto: string;
  podeReenviar: boolean;
  motivo: string | null;
} {
  const faltas = envio.faltas ?? [];
  const status = envio.status;
  if (!status) {
    return {
      statusTexto: envio.faltas?.length ? "Não enviada ao Supply" : "Sem envio ao Supply",
      podeReenviar: false,
      motivo: null,
    };
  }
  if (status === "delivered") {
    return { statusTexto: "Entregue ao Supply", podeReenviar: false, motivo: null };
  }
  if (status === "pending") {
    return { statusTexto: "Na fila do Supply", podeReenviar: false, motivo: null };
  }
  if (status === "skipped") {
    return {
      statusTexto: "Não enviada: falta preencher",
      podeReenviar: true,
      motivo: faltas.length
        ? faltas.map(rotuloFalta).join("; ")
        : "O Supply recusou a O.S.; confira os dados e reenvie.",
    };
  }
  return { statusTexto: "Falha no envio; sera tentado de novo", podeReenviar: true, motivo: null };
}