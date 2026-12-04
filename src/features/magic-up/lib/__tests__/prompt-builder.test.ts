import { describe, it, expect } from "vitest";
import { buildSmartPrompt } from "../prompt-builder";
import type { DbProduct } from "@/features/mockup";

const baseProduct = {
  name: "Caneca Térmica",
  colors: [],
  materials: [],
  engraving_type: null,
  shape_type: null,
} as unknown as DbProduct;

describe("buildSmartPrompt", () => {
  it("usa o template premium por padrão", () => {
    expect(buildSmartPrompt(baseProduct, "desconhecido", "")).toContain(
      'Professional product photography of "Caneca Térmica"',
    );
  });

  it("usa materials como material físico", () => {
    const product = { ...baseProduct, materials: ["aço inox"] } as unknown as DbProduct;
    expect(buildSmartPrompt(product, "ecommerce", "")).toContain("material: aço inox");
  });

  it("usa engraving_type como técnica de personalização, não como material", () => {
    const product = { ...baseProduct, engraving_type: "laser" } as unknown as DbProduct;
    const prompt = buildSmartPrompt(product, "ecommerce", "");
    expect(prompt).toContain("customization: laser");
    expect(prompt).not.toContain("material: laser");
  });

  it("concatena cores, forma e texto livre", () => {
    const product = {
      ...baseProduct,
      colors: ["preto", "branco"],
      shape_type: "cilíndrica",
    } as unknown as DbProduct;
    const prompt = buildSmartPrompt(product, "social", "fundo colorido");
    expect(prompt).toContain("product colors: preto, branco");
    expect(prompt).toContain("cilíndrica shape");
    expect(prompt).toContain(". fundo colorido");
  });
});
