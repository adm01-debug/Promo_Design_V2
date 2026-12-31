import { afterEach, describe, expect, it, vi } from "vitest";
import { comPrazo, mensagemPrazo, PDF_TIMEOUT_MS, withDeadline } from "../pdf-prazo";

/**
 * A tela do guia da marca trocava o erro do prazo por um texto fixo
 * ("Não foi possível gerar o PDF. Tente novamente."): quem via a tela nunca
 * sabia que a geração tinha estourado o limite. Agora o aviso sai do prazo.
 */
describe("prazo do PDF", () => {
  afterEach(() => vi.useRealTimers());

  it("avisa com o texto do limite e libera quem chamou", () => {
    vi.useFakeTimers();
    const aoEstourar = vi.fn();
    comPrazo(() => "pdf", PDF_TIMEOUT_MS, aoEstourar);
    vi.advanceTimersByTime(PDF_TIMEOUT_MS - 1);
    expect(aoEstourar).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(aoEstourar).toHaveBeenCalledWith(mensagemPrazo(PDF_TIMEOUT_MS));
    expect(mensagemPrazo(PDF_TIMEOUT_MS)).toMatch(/passou do limite de 120 segundos/);
  });

  it("não avisa quando o PDF sai antes do prazo", async () => {
    vi.useFakeTimers();
    const aoEstourar = vi.fn();
    const { resultado, cancelar } = comPrazo(() => "pdf", 1000, aoEstourar);
    await expect(resultado).resolves.toBe("pdf");
    cancelar();
    vi.advanceTimersByTime(5000);
    expect(aoEstourar).not.toHaveBeenCalled();
  });

  it("withDeadline continua rejeitando com o texto do prazo", async () => {
    vi.useFakeTimers();
    const trava = () => new Promise<string>(() => undefined);
    const falha = expect(withDeadline(trava, 1000)).rejects.toThrow(/passou do limite/);
    await vi.advanceTimersByTimeAsync(1000);
    await falha;
  });
});
