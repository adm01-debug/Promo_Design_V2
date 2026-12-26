import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import ErrorState from "@/components/ErrorState";

describe("ErrorState", () => {
  it("avisa o leitor de tela com o título e o texto padrão", () => {
    render(<ErrorState title="Não foi possível carregar" />);
    const alerta = screen.getByRole("alert");
    expect(alerta).toHaveTextContent("Não foi possível carregar");
    expect(alerta).toHaveTextContent("Verifique sua conexão e tente novamente.");
  });

  it("chama onRetry ao clicar em Tentar novamente", () => {
    const onRetry = vi.fn();
    render(<ErrorState title="Falhou" onRetry={onRetry} />);
    fireEvent.click(screen.getByRole("button", { name: "Tentar novamente" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("desliga o botão enquanto tenta de novo", () => {
    render(<ErrorState title="Falhou" onRetry={vi.fn()} retrying />);
    expect(screen.getByRole("button", { name: "Tentar novamente" })).toBeDisabled();
  });

  it("não mostra botão sem onRetry", () => {
    render(<ErrorState title="Falhou" />);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
