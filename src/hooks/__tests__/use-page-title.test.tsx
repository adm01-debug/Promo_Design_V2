import { describe, it, expect, afterEach } from "vitest";
import { renderHook } from "@testing-library/react";
import { usePageTitle } from "../use-page-title";

const robots = () => document.head.querySelector('meta[name="robots"]');

describe("usePageTitle", () => {
  afterEach(() => {
    document.head.querySelectorAll('meta[name="robots"]').forEach((m) => m.remove());
  });

  it("põe o nome na aba", () => {
    renderHook(() => usePageTitle("Ordens"));
    expect(document.title).toBe("Ordens · Promo Design");
  });

  it("rota por token não pode ser achada: põe noindex e tira ao sair", () => {
    const { unmount } = renderHook(() => usePageTitle("Aprovação do mockup", true));
    expect(robots()?.getAttribute("content")).toContain("noindex");
    unmount();
    expect(robots()).toBeNull();
  });

  it("tela interna não recebe noindex", () => {
    renderHook(() => usePageTitle("Clientes"));
    expect(robots()).toBeNull();
  });
});
