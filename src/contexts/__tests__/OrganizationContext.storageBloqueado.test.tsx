import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { OrganizationProvider, useOrganizationContext } from "../OrganizationContext";

/**
 * Navegador com armazenamento bloqueado (modo privado, politica de cookies)
 * lanca em `localStorage.getItem`. A leitura da organizacao escolhida nao tinha
 * try/catch e derrubava o provedor: a pessoa via pagina branca, inclusive na
 * pagina publica de aprovacao de mockup que vai para o cliente final.
 */

vi.mock("@/hooks/use-auth", () => ({
  useAuth: () => ({ user: null }),
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { from: () => ({ select: () => ({ eq: async () => ({ data: [], error: null }) }) }) },
}));

function Sonda() {
  const { currentOrgId } = useOrganizationContext();
  return <span>org:{currentOrgId ?? "nenhuma"}</span>;
}

describe("OrganizationProvider com localStorage bloqueado", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("monta a tela em vez de estourar, e segue sem organizacao escolhida", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new DOMException("The operation is insecure.", "SecurityError");
    });

    render(
      <QueryClientProvider client={new QueryClient()}>
        <OrganizationProvider>
          <Sonda />
        </OrganizationProvider>
      </QueryClientProvider>,
    );

    expect(screen.getByText("org:nenhuma")).toBeInTheDocument();
  });
});
