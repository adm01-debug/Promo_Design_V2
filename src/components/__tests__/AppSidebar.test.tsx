import { describe, expect, it, vi, beforeEach } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { TooltipProvider } from "@/components/ui/tooltip";

import AppSidebar from "../AppSidebar";

/**
 * E009: o botao Sair da conta tinha, por engano, o clique do "Reiniciar tour":
 * apagava o registro do tour e mandava para "/" antes da pessoa confirmar.
 */

const signOut = vi.fn();

vi.mock("@/hooks/use-auth", () => ({
  useAuth: () => ({
    user: { id: "u1", email: "designer@promo.com.br" },
    signOut,
  }),
}));

vi.mock("@/hooks/use-organization", () => ({
  useOrganizations: () => ({
    organizations: [],
    currentOrg: null,
    can: () => false,
  }),
}));

vi.mock("@/features/service-orders/hooks/use-service-orders", () => ({
  useContadorOsAbertas: () => 0,
}));

vi.mock("../NotificationPanel", () => ({ default: () => null }));
vi.mock("../ThemeToggle", () => ({ default: () => null }));

describe("Sair da conta", () => {
  beforeEach(() => {
    signOut.mockReset();
    localStorage.clear();
  });

  const montar = () =>
    render(
      <MemoryRouter initialEntries={["/clients"]}>
        <TooltipProvider>
          <AppSidebar />
        </TooltipProvider>
      </MemoryRouter>,
    );

  it("clicar em Sair apenas pede confirmacao, sem sair da pagina nem apagar o tour", async () => {
    localStorage.setItem("promo-tour-completed", "1");
    montar();

    fireEvent.click(screen.getByRole("button", { name: /sair da conta/i }));

    expect(await screen.findByText("Deseja sair?")).toBeTruthy();
    expect(signOut).not.toHaveBeenCalled();
    // O registro do tour continua: era ele que o clique errado apagava.
    expect(localStorage.getItem("promo-tour-completed")).toBe("1");
  });

  it("confirmar encerra a sessao uma unica vez", async () => {
    montar();

    fireEvent.click(screen.getByRole("button", { name: /sair da conta/i }));
    const confirmar = await screen.findByRole("button", { name: /^Sair$/i });
    fireEvent.click(confirmar);

    await waitFor(() => expect(signOut).toHaveBeenCalledTimes(1));
    cleanup();
  });
});
