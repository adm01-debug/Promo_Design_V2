import { describe, expect, it } from "vitest";

import { rowToDraft } from "../use-mockup-drafts";

/**
 * A lista de rascunhos (PR #420) passou a trazer colunas explicitas para nao
 * baixar o editor_state com o logo em base64. O selo de modelo passou a ser
 * calculado sobre `null` e a tela Templates dizia "Nenhum modelo salvo".
 */
const base = {
  id: "1",
  name: "Cartaz",
  product_name: null,
  product_sku: null,
  thumbnail_url: null,
  created_at: "2026-12-30T00:00:00Z",
  updated_at: "2026-12-30T00:00:00Z",
};

describe("selo de modelo na lista", () => {
  it("rascunho marcado como modelo aparece em Templates", () => {
    expect(rowToDraft({ ...base, is_template: true }).isTemplate).toBe(true);
  });

  it("rascunho comum nao aparece em Templates", () => {
    expect(rowToDraft({ ...base, is_template: false }).isTemplate).toBe(false);
  });
});
