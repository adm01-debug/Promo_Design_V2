/** Erro escrito pelo próprio sistema, já em português, para mostrar à pessoa. */
export class ErroAviso extends Error {
  constructor(mensagem: string) {
    super(mensagem);
    this.name = "ErroAviso";
  }
}

const SEM_CONEXAO = /failed to fetch|networkerror|load failed|network request failed/i;

interface DetalheErro {
  message?: string;
  status?: number;
  code?: string;
}

/**
 * Traduz uma falha em uma frase que a pessoa entende e pode agir.
 * O texto original continua indo para o log, nunca para a tela.
 */
export function mensagemErro(erro: unknown, acao: string): string {
  if (erro instanceof ErroAviso) return erro.message;

  if (erro instanceof Error) {
    if (SEM_CONEXAO.test(erro.message)) {
      return "Sem conexão. Confira a internet e tente novamente.";
    }
    const { status, code } = erro as Error & DetalheErro;
    if (status === 403 || code === "42501") {
      return "Você não tem permissão para " + acao + ".";
    }
    if (code === "23505") {
      if (erro.message.includes("uq_service_orders_item_do_pedido")) {
        return "Este item do pedido já tem outra O.S. ativa. Cancele a outra antes.";
      }
      return "Já existe um registro com esses dados.";
    }
  }

  return "Não foi possível " + acao + ". Tente novamente.";
}
