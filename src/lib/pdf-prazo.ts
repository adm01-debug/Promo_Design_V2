/**
 * Geração de PDF é síncrona (jsPDF) e não tem como ser interrompida no meio.
 * Passando disso, assumimos que travou e devolvemos o controle para a tela em
 * vez de deixar o botão "Exportando" girando para sempre.
 */
export const PDF_TIMEOUT_MS = 120_000;

export const PDF_TIMEOUT_INSTRUCAO = "Reduza o período ou exporte em CSV.";

/** Disparado no window quando a geração estoura o prazo (o botão continua preso). */
export const AVISO_PDF = "promo:aviso-pdf";

/**
 * A geração síncrona trava a thread principal: `setTimeout` e `Promise.race`
 * só rodam quando ela volta livre, e nunca voltam. Por isso o prazo é um Web
 * Worker — ele roda noutra thread e avisa mesmo com a tela congelada.
 */
function disparaPrazo(ms: number, instrucao: string): { cancelar: () => void } {
  const aviso = `A geração do PDF passou do limite de ${Math.round(ms / 1000)} segundos e foi interrompida. ${instrucao}`;
  if (typeof Worker === "undefined") {
    const id = setTimeout(() => window.dispatchEvent(new CustomEvent(AVISO_PDF, { detail: aviso })), ms);
    return { cancelar: () => clearTimeout(id) };
  }
  const fonte = `self.onmessage = () => setTimeout(() => self.postMessage(1), ${ms});`;
  const worker = new Worker(URL.createObjectURL(new Blob([fonte], { type: "text/javascript" })));
  worker.onmessage = () => {
    worker.terminate();
    window.dispatchEvent(new CustomEvent(AVISO_PDF, { detail: aviso }));
  };
  worker.postMessage(0);
  return { cancelar: () => worker.terminate() };
}

/** Promise de uma tarefa síncrona que nunca pode ser cancelada de fato. */
export async function withDeadline<T>(task: () => T, ms: number, instrucao = PDF_TIMEOUT_INSTRUCAO): Promise<T> {
  const prazo = disparaPrazo(ms, instrucao);
  try {
    return await Promise.resolve().then(task);
  } finally {
    prazo.cancelar();
  }
}
