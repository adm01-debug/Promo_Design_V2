import { ErroAviso } from "@/lib/mensagem-erro";

/**
 * Geração de PDF é síncrona (jsPDF) e não tem como ser interrompida no meio.
 * Passando disso, assumimos que travou e devolvemos o controle para a tela em
 * vez de deixar o botão "Exportando" girando para sempre.
 */
export const PDF_TIMEOUT_MS = 120_000;

export const PDF_TIMEOUT_INSTRUCAO = "Reduza o período ou exporte em CSV.";

export function mensagemPrazo(ms: number, instrucao = PDF_TIMEOUT_INSTRUCAO): string {
  return `A geração do PDF passou do limite de ${Math.round(ms / 1000)} segundos e foi interrompida. ${instrucao}`;
}

/**
 * O timer roda na thread principal — a mesma do jsPDF. Enquanto o navegador
 * estiver ocupado, o prazo espera; quando a thread volta, o aviso sai. Para um
 * travamento que nunca cede, o navegador encerra a aba: nenhum timer ou worker
 * dentro da página consegue falar depois disso.
 */
function disparaPrazo(ms: number, aoEstourar: (aviso: string) => void): { cancelar: () => void } {
  const id = setTimeout(() => aoEstourar(mensagemPrazo(ms)), ms);
  return { cancelar: () => clearTimeout(id) };
}

/**
 * Corre a tarefa guardando o prazo. `aoEstourar` recebe o aviso quando o
 * limite vence; quem chama decide onde mostrar (toast, alerta da tela).
 */
export function comPrazo<T>(
  task: () => T,
  ms: number,
  aoEstourar: (aviso: string) => void,
): {
  resultado: Promise<T>;
  cancelar: () => void;
} {
  const prazo = disparaPrazo(ms, aoEstourar);
  const resultado = Promise.resolve().then(task);
  return { resultado, cancelar: prazo.cancelar };
}

/** Atalho para quem pode esperar: rejeita com o texto do prazo e cancela quando a tarefa termina. */
export async function withDeadline<T>(
  task: () => T,
  ms: number,
  instrucao = PDF_TIMEOUT_INSTRUCAO,
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      Promise.resolve().then(task),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new ErroAviso(mensagemPrazo(ms, instrucao))), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}
