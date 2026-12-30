import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";

/**
 * Item 12 do E492 — a geração do PDF é síncrona (jsPDF): se travar, não há como
 * interromper no meio. Antes desta correção o botão ficava "Exportando" para
 * sempre e a pessoa não recebia aviso nenhum. Agora a geração tem prazo e,
 * estourando, a tela avisa e devolve o botão.
 *
 * O menu do Radix não abre no jsdom (PointerEvent ausente), então o prazo é
 * exercitado pela mesma função que o menu usa — `withDeadline`.
 */

const toastErro = vi.fn();
vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: (...a: unknown[]) => toastErro(...a),
    warning: vi.fn(),
    loading: vi.fn(() => "id"),
  },
}));

import { withDeadline } from "../LibraryExportMenu";
import { mensagemErro } from "@/lib/mensagem-erro";

describe("Prazo da geração de PDF", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    cleanup();
    vi.clearAllMocks();
  });

  it("devolve o controle e avisa quando a geração passa do prazo", async () => {
    const trava = new Promise<void>(() => {});
    const promessa = withDeadline(() => trava, 50);
    promessa.catch(() => {});

    await vi.advanceTimersByTimeAsync(60);

    await expect(promessa).rejects.toThrow(/passou do limite/);
    // O aviso chega na tela em português, não como "Não foi possível...".
    await expect(promessa).rejects.toSatisfy((e: unknown) =>
      mensagemErro(e, "gerar o PDF").includes("passou do limite"),
    );
  });

  it("entrega o resultado normalmente quando termina dentro do prazo", async () => {
    await expect(withDeadline(() => 42, 50)).resolves.toBe(42);
  });
});
