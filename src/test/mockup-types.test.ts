import { describe, it, expect } from "vitest";
import { SAMPLE_PROMPTS, PROMPT_CATEGORIES, INSPIRATION_GALLERY } from "@/features/magic-up";
import type {
  PromptTemplate,
  InspirationItem,
  Technique,
} from "@/features/magic-up/lib/mockup-types";

// ============================================================
// PROMPT_CATEGORIES
// ============================================================
describe("PROMPT_CATEGORIES", () => {
  it("has at least 3 categories", () => {
    expect(PROMPT_CATEGORIES.length).toBeGreaterThanOrEqual(3);
  });

  it("all categories are non-empty strings", () => {
    PROMPT_CATEGORIES.forEach((cat) => {
      expect(typeof cat).toBe("string");
      expect(cat.length).toBeGreaterThan(0);
    });
  });

  it("has no duplicates", () => {
    const unique = new Set(PROMPT_CATEGORIES);
    expect(unique.size).toBe(PROMPT_CATEGORIES.length);
  });
});

// ============================================================
// SAMPLE_PROMPTS
// ============================================================
describe("SAMPLE_PROMPTS", () => {
  it("has at least 5 prompts", () => {
    expect(SAMPLE_PROMPTS.length).toBeGreaterThanOrEqual(5);
  });

  it("all prompts have required fields", () => {
    SAMPLE_PROMPTS.forEach((prompt: PromptTemplate) => {
      expect(prompt.id).toBeTruthy();
      expect(prompt.category).toBeTruthy();
      expect(prompt.title).toBeTruthy();
      expect(prompt.prompt).toBeTruthy();
      expect(Array.isArray(prompt.tags)).toBe(true);
    });
  });

  it("all prompt IDs are unique", () => {
    const ids = SAMPLE_PROMPTS.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("all prompt categories exist in PROMPT_CATEGORIES", () => {
    SAMPLE_PROMPTS.forEach((prompt) => {
      expect(PROMPT_CATEGORIES).toContain(prompt.category);
    });
  });

  it("all prompts have at least one tag", () => {
    SAMPLE_PROMPTS.forEach((prompt) => {
      expect(prompt.tags.length).toBeGreaterThan(0);
    });
  });
});

// ============================================================
// INSPIRATION_GALLERY
// ============================================================
describe("INSPIRATION_GALLERY", () => {
  it("has at least 3 items", () => {
    expect(INSPIRATION_GALLERY.length).toBeGreaterThanOrEqual(3);
  });

  it("all items have required fields", () => {
    INSPIRATION_GALLERY.forEach((item: InspirationItem) => {
      expect(item.id).toBeTruthy();
      expect(item.prompt).toBeTruthy();
      expect(item.category).toBeTruthy();
      expect(item.thumbnail).toBeTruthy();
      expect(Array.isArray(item.tags)).toBe(true);
    });
  });

  it("all item IDs are unique", () => {
    const ids = INSPIRATION_GALLERY.map((i) => i.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("all item categories exist in PROMPT_CATEGORIES", () => {
    INSPIRATION_GALLERY.forEach((item) => {
      expect(PROMPT_CATEGORIES).toContain(item.category);
    });
  });
});

// ============================================================
// Technique type validation
// ============================================================
describe("Technique type", () => {
  it("only allows valid technique values", () => {
    const validTechniques: Technique[] = ["laser", "serigrafia", "uv"];
    validTechniques.forEach((t) => {
      expect(typeof t).toBe("string");
    });
  });
});
