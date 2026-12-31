import { ErroAviso } from "@/lib/mensagem-erro";

/**
 * Geração de PDF é síncrona (jsPDF) e não tem como ser interrompida no meio.
 * Passando disso, assumimos que travou e devolvemos o controle para a tela em
 * vez de deixar o botão "Exportando" girando para sempre.
 */
export const PDF_TIMEOUT_MS = 120_000;

export const PDF_TIMEOUT_INSTRUCAO = "Reduza o período ou exporte em CSV.";

/** Promise de uma tarefa síncrona que nunca pode ser cancelada de fato. */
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
        timer = setTimeout(
          () =>
            reject(
              new ErroAviso(
                `A geração do PDF passou do limite de ${Math.round(ms / 1000)} segundos e foi encerrada. ${instrucao}`,
              ),
            ),
          ms,
        );
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}
