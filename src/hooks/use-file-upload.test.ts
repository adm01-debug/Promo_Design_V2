import { describe, it, expect } from "vitest";
import { artStoragePathFromValue, isInlineArt } from "@/hooks/use-file-upload";

describe("artStoragePathFromValue", () => {
  it("mantem o caminho puro do Storage", () => {
    expect(artStoragePathFromValue("user-1/art-files/1700000000000.png")).toBe(
      "user-1/art-files/1700000000000.png",
    );
  });

  it("extrai o caminho de URL assinada antiga, sem token", () => {
    const signed =
      "https://proj.supabase.co/storage/v1/object/sign/art-uploads/user-1/art-files/1700000000000.png?token=abc.def";
    expect(artStoragePathFromValue(signed)).toBe("user-1/art-files/1700000000000.png");
  });

  it("decodifica caracteres escaped do caminho", () => {
    const signed =
      "https://proj.supabase.co/storage/v1/object/sign/art-uploads/user-1/art-files/arte%20final.png?token=x";
    expect(artStoragePathFromValue(signed)).toBe("user-1/art-files/arte final.png");
  });

  it("ignora base64 e URLs de fora do bucket", () => {
    expect(artStoragePathFromValue("data:image/png;base64,abc")).toBeNull();
    expect(artStoragePathFromValue("https://cdn.exemplo.com/arte.png")).toBeNull();
    expect(artStoragePathFromValue("")).toBeNull();
  });
});

describe("isInlineArt", () => {
  it("distingue base64 de caminho/URL", () => {
    expect(isInlineArt("data:image/png;base64,abc")).toBe(true);
    expect(isInlineArt("user-1/art-files/x.png")).toBe(false);
    expect(isInlineArt("https://proj.supabase.co/x.png")).toBe(false);
  });
});
