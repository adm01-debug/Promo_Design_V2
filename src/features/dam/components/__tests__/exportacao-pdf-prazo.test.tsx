import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { cleanup, render, screen, waitFor, fireEvent } from "@testing-library/react";

/**
 * Item 12 do E492 — a geração do PDF é síncrona (jsPDF) e, antes desta
 * correção, um travamento deixava o botão "Exportando" girando sem fim e sem
 * nenhuma mensagem. Agora a geração tem prazo e, estourando, a tela avisa.
 */

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    warning: vi.fn(),
    loading: vi.fn(() => "id"),
  },
}));

import { toast } from "sonner";
import { LibraryExportMenu, PDF_TIMEOUT_MS } from "../LibraryExportMenu";

const asset = {
  id: "a1",
  organization_id: "org-1",
  name: "Caneca azul.png",
  asset_type: "art",
  created_at: "2026-01-01T00:00:00Z",
  updated_at: "2026-01-01T00:00:00Z",
} as never;

const props = {
  assets: [asset],
  clients: [],
  total: 1,
  filtersSummary: { search: "", tags: [] } as never,
  organizationId: "org-1",
  filters: {} as never,
};

describe("Exportação de PDF tem prazo", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
    cleanup();
    vi.clearAllMocks();
  });

  it("mostra aviso de tempo esgotado e devolve o botão", async () => {
    render(<LibraryExportMenu {...props} />);

    // O menu do Radix não abre no jsdom (PointerEvent ausente); o clique no
    // botão já basta para exercitar o fluxo da página atual.
    fireEvent.click(screen.getByRole("button", { name: /exportar/i }));
    expect(toast.error).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(PDF_TIMEOUT_MS + 10);

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith(
        expect.stringContaining("passou do limite"),
      );
    });
    await waitFor(() => {
      expect(screen.getByRole("button", { name: /exportar/i })).not.toBeDisabled();
    });
  });
});