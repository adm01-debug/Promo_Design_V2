import { describe, expect, it, vi, beforeEach } from "vitest";

import { gravarRascunho } from "../use-mockup-drafts";

/** A foto do produto é o que o cliente vê no link de aprovação: gravar sem ela não pode apagá-la. */

const linha = { id: "rasc-1", name: "Rascunho", editor_state: {} };
const update = vi.fn();

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: () => ({
      update: (dados: unknown) => {
        update(dados);
        return { eq: () => ({ select: () => ({ single: async () => ({ data: linha }) }) }) };
      },
    }),
  },
}));

const contexto = { userId: "u1", organizationId: null };

describe("gravar um rascunho que já existe", () => {
  beforeEach(() => update.mockReset());

  it("manda a foto do produto quando ela é informada", async () => {
    await gravarRascunho(
      { id: "rasc-1", name: "Rascunho", thumbnailUrl: "https://x/caneca.png" },
      contexto,
    );
    expect(update.mock.calls[0][0]).toMatchObject({ thumbnail_url: "https://x/caneca.png" });
  });

  it("sem foto informada, não toca na que está gravada", async () => {
    await gravarRascunho({ id: "rasc-1", name: "Rascunho" }, contexto);
    expect(update.mock.calls[0][0]).not.toHaveProperty("thumbnail_url");
  });
});
