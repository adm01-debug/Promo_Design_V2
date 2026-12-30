import { describe, expect, it } from "vitest";

import { escapeLike } from "../busca-postgrest";

/**
 * A busca do DAM e do catalogo monta `q.or(\`name.ilike.%${termo}%,...\`)`.
 * Sem escape, o PostgREST quebra a virgula como separador de condicao e a
 * consulta falha com o termo que a pessoa digitou.
 */
describe("escapeLike", () => {
  it("a virgula nao pode chegar crua ao filtro or(...)", () => {
    expect(escapeLike("Caneca, azul")).toBe("Caneca\\, azul");
  });

  it("escapa os curingas do LIKE para nao buscar tudo", () => {
    expect(escapeLike("100%")).toBe("100\\%");
    expect(escapeLike("art_v2")).toBe("art\\_v2");
  });

  it("preserva termo comum sem alterar", () => {
    expect(escapeLike("garrafa termica")).toBe("garrafa termica");
  });
});
