import { describe, expect, it } from "vitest";
import { normalizeTags, PROMPT_TAG_LIMIT } from "@/features/magic-up/hooks/use-magic-up-prompts";

describe("normalizeTags", () => {
  it("descarta vazios e apara espacos", () => {
    expect(normalizeTags([" brindes ", "", "   ", "kit"])).toEqual(["brindes", "kit"]);
  });

  it("remove o # que o usuario digita", () => {
    expect(normalizeTags("#premium,#studio")).toEqual(["premium", "studio"]);
  });

  it("deduplica ignorando caixa", () => {
    expect(normalizeTags(["Kit", "kit", "KIT"])).toEqual(["kit"]);
  });

  it("limita a quantidade de tags", () => {
    const tags = normalizeTags(["a", "b", "c", "d", "e", "f", "g"]);
    expect(tags).toHaveLength(PROMPT_TAG_LIMIT);
    expect(tags).toEqual(["a", "b", "c", "d", "e"]);
  });

  it("corta tag maior que o limite da coluna", () => {
    const [tag] = normalizeTags(["x".repeat(40)]);
    expect(tag).toHaveLength(24);
  });

  it("aceita string separada por virgula", () => {
    expect(normalizeTags("brindes, kit ,corporativo")).toEqual(["brindes", "kit", "corporativo"]);
  });

  it("devolve lista vazia para entrada vazia", () => {
    expect(normalizeTags(undefined)).toEqual([]);
    expect(normalizeTags("")).toEqual([]);
  });
});
