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

/**
 * Corre a tarefa guardando o prazo. Devolve o cancelamento: quem estoura o
 * prazo NUNCA chega a cancelar — a promessa fica pendente e quem manda no
 * botão é o aviso do worker, que roda fora da thread congelada.
 */
export function comPrazo<T>(task: () => T, ms: number, instrucao = PDF_TIMEOUT_INSTRUCAO): {
  resultado: Promise<T>;
  cancelar: () => void;
} {
  const prazo = disparaPrazo(ms, instrucao);
  const resultado = Promise.resolve().then(task);
  return { resultado, cancelar: prazo.cancelar };
}

/** Atalho para quem pode esperar: cancela o prazo quando a tarefa termina. */
export async function withDeadline<T>(task: () => T, ms: number, instrucao = PDF_TIMEOUT_INSTRUCAO): Promise<T> {
  const { resultado, cancelar } = comPrazo(task, ms, instrucao);
  try {
    return await resultado;
  } finally {
    cancelar();
  }
}
