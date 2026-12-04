import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import ProgressiveImage from "../ProgressiveImage";

describe("ProgressiveImage", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renderiza a imagem com o alt informado e lazy por padrao", () => {
    render(<ProgressiveImage src="https://cdn/img.webp" alt="Caneca" />);
    const img = screen.getByAltText("Caneca") as HTMLImageElement;
    expect(img.getAttribute("src")).toBe("https://cdn/img.webp");
    expect(img.getAttribute("loading")).toBe("lazy");
  });

  it("respeita loading eager", () => {
    render(<ProgressiveImage src="https://cdn/img.webp" alt="Caneca" loading="eager" />);
    expect(screen.getByAltText("Caneca").getAttribute("loading")).toBe("eager");
  });

  it("remove o blur de entrada quando a imagem carrega", () => {
    render(<ProgressiveImage src="https://cdn/img.webp" alt="Caneca" />);
    const img = screen.getByAltText("Caneca");
    // Sem LQIP decodificado no jsdom a entrada e o fade de opacity-0.
    expect(img.className).toContain("opacity-0");
    fireEvent.load(img);
    expect(img.className).toContain("blur-0");
    expect(img.className).toContain("opacity-100");
  });

  it("nao quebra quando a imagem de origem falha ao decodificar", () => {
    render(<ProgressiveImage src="https://cdn/sem-cors.webp" alt="Caneca" />);
    expect(() => fireEvent.error(screen.getByAltText("Caneca"))).not.toThrow();
    expect(screen.getByAltText("Caneca")).toBeTruthy();
  });
});
