import { describe, expect, it, vi, beforeEach } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";

import { rowToDraft, rowToDraftCompleto, useMockupDraft } from "../use-mockup-drafts";

/**
 * E006: um rascunho salvo abria vazio, porque o editor lia `editorState` da
 * lista e a lista nao baixa `editor_state`. Aqui a prova e que o rascunho
 * completo chega com o conteudo que o editor precisa para reabrir a arte.
 */

const linhaDoBanco = {
  id: "rasc-1",
  name: "Cartaz",
  product_name: "Caneca",
  product_sku: "CN-001",
  thumbnail_url: null,
  created_at: "2026-12-30T00:00:00Z",
  updated_at: "2026-12-30T00:00:00Z",
  is_template: false,
  editor_state: { logoPreview: "data:image/png;base64,AAA", placement: { x: 12, y: 34 } },
};

const mockMaybeSingle = vi.fn();

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: () => ({
      select: () => ({
        eq: () => ({ maybeSingle: mockMaybeSingle }),
      }),
    }),
  },
}));

vi.mock("@/hooks/use-auth", () => ({ useAuth: () => ({ user: { id: "u1" } }) }));

const criarWrapper = () => {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={qc}>{children}</QueryClientProvider>
  );
};

describe("abrir um rascunho salvo", () => {
  beforeEach(() => {
    mockMaybeSingle.mockReset();
  });

  it("a linha completa entrega o editor_state para o editor reabrir a arte", () => {
    const completo = rowToDraftCompleto(linhaDoBanco);
    expect(completo.editorState).toEqual({
      logoPreview: "data:image/png;base64,AAA",
      placement: { x: 12, y: 34 },
    });
  });

  it("a lista continua sem editor_state, para nao baixar o logo inteiro", () => {
    const resumo = rowToDraft(linhaDoBanco);
    expect("editorState" in resumo).toBe(false);
    expect(resumo.isTemplate).toBe(false);
  });

  it("useMockupDraft busca o rascunho inteiro pelo id", async () => {
    mockMaybeSingle.mockResolvedValue({ data: linhaDoBanco, error: null });
    const { result } = renderHook(() => useMockupDraft("rasc-1"), {
      wrapper: criarWrapper(),
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.editorState).toMatchObject({
      logoPreview: "data:image/png;base64,AAA",
    });
  });

  it("rascunho que nao existe devolve nulo e o editor nao grava nada", async () => {
    mockMaybeSingle.mockResolvedValue({ data: null, error: null });
    const { result } = renderHook(() => useMockupDraft("sumiu"), {
      wrapper: criarWrapper(),
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toBeNull();
  });

  it("falha na leitura vira erro, nunca rascunho vazio", async () => {
    mockMaybeSingle.mockResolvedValue({ data: null, error: new Error("sem rede") });
    const { result } = renderHook(() => useMockupDraft("rasc-1"), {
      wrapper: criarWrapper(),
    });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.data).toBeUndefined();
  });
});
