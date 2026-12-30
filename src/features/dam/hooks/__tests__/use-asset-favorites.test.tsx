import { describe, it, expect, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useAssetFavorites } from "../use-asset-favorites";

const ORG = "org-teste";

describe("useAssetFavorites", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("marca, desmarca e responde isFavorite", () => {
    const { result } = renderHook(() => useAssetFavorites(ORG));

    expect(result.current.isFavorite("a1")).toBe(false);

    act(() => {
      expect(result.current.toggleFavorite("a1")).toBe(true);
    });
    expect(result.current.isFavorite("a1")).toBe(true);

    act(() => {
      expect(result.current.toggleFavorite("a1")).toBe(false);
    });
    expect(result.current.isFavorite("a1")).toBe(false);
  });

  it("guarda por organizacao: favorito de uma nao vaza para outra", () => {
    const { result, rerender } = renderHook(({ org }) => useAssetFavorites(org), {
      initialProps: { org: ORG },
    });
    act(() => {
      result.current.toggleFavorite("a1");
    });

    rerender({ org: "outra-org" });
    expect(result.current.isFavorite("a1")).toBe(false);
    expect(localStorage.getItem("dam-favorites:outra-org")).toBeNull();

    rerender({ org: ORG });
    expect(result.current.isFavorite("a1")).toBe(true);
  });

  it("sem organizacao nao grava nada em vez de gravar chave vazia", () => {
    const { result } = renderHook(() => useAssetFavorites(null));
    act(() => {
      result.current.toggleFavorite("a1");
    });
    expect(localStorage.getItem("dam-favorites:null")).toBeNull();
  });

  it("descarta conteudo corrompido no armazenamento e segue vazio", () => {
    localStorage.setItem(`dam-favorites:${ORG}`, "{nao-e-json");
    const { result } = renderHook(() => useAssetFavorites(ORG));
    expect(result.current.favorites.size).toBe(0);
    expect(result.current.isFavorite("a1")).toBe(false);
  });
});
