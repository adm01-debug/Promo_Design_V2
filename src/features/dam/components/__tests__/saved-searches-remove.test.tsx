import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { cleanup, render, screen, waitFor, fireEvent } from "@testing-library/react";

/**
 * Tarefa 211 / PM-E144 — regra do dono: guardar tudo; nada de exportar, baixar
 * ou copiar em massa. Mas preferência **pessoal** (critérios de busca salvos
 * pelo próprio usuário) continua podendo ser removida por quem criou, com
 * confirmação. Nenhum arquivo da biblioteca é afetado.
 *
 * O menu abre por botão (Radix + PointerEvent, que o jsdom não implementa),
 * então o fluxo é exercitado pela confirmação renderizada pela própria tela.
 */

const estado = {
  remove: vi.fn(),
  items: [
    {
      id: "s1",
      organization_id: "org-1",
      user_id: "user-1",
      name: "Logos do cliente Acme",
      filters: {
        _v: 1,
        search: "acme",
        assetTypes: [],
        clientId: "all",
        tags: [],
        tagsMode: "all",
        includeArchived: false,
        sort: "created_desc",
      },
      is_pinned: false,
      created_at: "2026-01-01T00:00:00Z",
      updated_at: "2026-01-01T00:00:00Z",
    },
  ] as Array<Record<string, unknown>>,
};

vi.mock("@/hooks/use-organization", () => ({
  useOrganizations: () => ({ currentOrgId: "org-1" }),
}));

vi.mock("@/hooks/use-auth", () => ({
  useAuth: () => ({ user: { id: "user-1" } }),
}));

vi.mock("../../hooks/use-saved-searches", async (importOriginal) => {
  const real = await importOriginal<typeof import("../../hooks/use-saved-searches")>();
  return {
    ...real,
    useSavedSearches: () => ({
      items: estado.items,
      isLoading: false,
      create: { mutateAsync: vi.fn(), isPending: false },
      update: { mutateAsync: vi.fn(), isPending: false },
      remove: { mutateAsync: estado.remove, isPending: false },
    }),
  };
});

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
  Toaster: () => null,
}));

// O menu Radix não abre no jsdom (precisa de PointerEvent); o conteúdo é
// renderizado direto para exercitar itens e diálogos da tela.
vi.mock("@/components/ui/dropdown-menu", () => {
  const Pass = ({ children }: { children?: React.ReactNode }) => <>{children}</>;
  return {
    DropdownMenu: Pass,
    DropdownMenuTrigger: Pass,
    DropdownMenuContent: Pass,
    DropdownMenuItem: ({
      children,
      onSelect,
      ...rest
    }: {
      children?: React.ReactNode;
      onSelect?: (e: Event) => void;
    }) => (
      <button type="button" onClick={() => onSelect?.(new Event("select"))} {...rest}>
        {children}
      </button>
    ),
    DropdownMenuLabel: Pass,
    DropdownMenuSeparator: () => null,
  };
});

import { SavedSearchesMenu } from "../SavedSearchesMenu";

const filtrosAtuais = {
  _v: 1 as const,
  search: "",
  assetTypes: [] as [],
  clientId: "all",
  tags: [] as string[],
  tagsMode: "all" as const,
  includeArchived: false,
  sort: "created_desc",
};

// Radix abre o menu por botão (precisa de PointerEvent, ausente no jsdom); o
// botão de remover e o diálogo de confirmação são o que esta tela adicionou.
const renderizar = () =>
  render(<SavedSearchesMenu currentFilters={filtrosAtuais} onApply={vi.fn()} />);

const abrirConfirmacao = () => {
  const botao = document.querySelector<HTMLButtonElement>('[data-testid="saved-search-remove-s1"]');
  expect(botao).not.toBeNull();
  fireEvent.click(botao!);
};

afterEach(() => cleanup());
beforeEach(() => {
  estado.remove = vi.fn().mockResolvedValue(undefined);
});

describe("SavedSearchesMenu — remover a própria busca salva", () => {
  it("não remove nada sem passar pela confirmação", async () => {
    renderizar();
    abrirConfirmacao();
    expect(await screen.findByText(/Remover a busca Logos do cliente Acme\?/)).toBeTruthy();
    expect(estado.remove).not.toHaveBeenCalled();
  });

  it("remove a busca somente depois de confirmar", async () => {
    renderizar();
    abrirConfirmacao();
    fireEvent.click(await screen.findByRole("button", { name: /^remover$/i }));
    await waitFor(() => expect(estado.remove).toHaveBeenCalledWith("s1"));
  });

  it("não oferece exportar filtros (JSON) nem baixar a lista", () => {
    renderizar();
    expect(screen.queryByText(/exportar filtros/i)).toBeNull();
    expect(screen.queryByText(/exportar/i)).toBeNull();
  });
});
