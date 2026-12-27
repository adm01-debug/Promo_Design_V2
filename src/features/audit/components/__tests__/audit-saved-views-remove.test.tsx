import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { cleanup, render, screen, waitFor, fireEvent } from "@testing-library/react";

/**
 * Tarefa 211 / PM-E144: vista salva é preferência pessoal (nome + filtros do
 * próprio usuário), não registro de trabalho. Por isso continua removível por
 * quem criou, mas só depois de confirmação — o log de auditoria não é tocado.
 */

const estado = { remove: vi.fn() };

vi.mock("../../hooks/use-audit-views", () => ({
  useAuditSavedViews: () => ({
    data: [
      {
        id: "v1",
        organization_id: "org-1",
        user_id: "user-1",
        name: "Deletes em OS",
        filters: { actions: ["DELETE"], tableName: "service_orders" },
        created_at: "2026-01-01T00:00:00Z",
        updated_at: "2026-01-01T00:00:00Z",
      },
    ],
    isLoading: false,
  }),
  useCreateAuditSavedView: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useUpdateAuditSavedView: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useDeleteAuditSavedView: () => ({ mutateAsync: estado.remove, isPending: false }),
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

// O menu Radix não abre no jsdom (precisa de PointerEvent); o conteúdo é
// renderizado direto para exercitar os itens e o diálogo de confirmação.
vi.mock("@/components/ui/dropdown-menu", () => {
  const Pass = ({ children }: { children?: React.ReactNode }) => <>{children}</>;
  return {
    DropdownMenu: Pass,
    DropdownMenuTrigger: Pass,
    DropdownMenuContent: Pass,
    DropdownMenuItem: ({ children, ...rest }: { children?: React.ReactNode }) => (
      <div {...rest}>{children}</div>
    ),
    DropdownMenuLabel: Pass,
    DropdownMenuSeparator: () => null,
  };
});

import { AuditSavedViewsMenu } from "../AuditSavedViewsMenu";

const filtrosVazios = {
  actions: [],
  recordIdQuery: "",
  valueKey: "",
  valueQuery: "",
  ipQuery: "",
  userAgentQuery: "",
};

const renderizar = () =>
  render(
    <AuditSavedViewsMenu
      organizationId="org-1"
      currentFilters={filtrosVazios}
      currentPage={0}
      currentPageSize={50}
      onApply={vi.fn()}
    />,
  );

afterEach(() => cleanup());
beforeEach(() => {
  estado.remove = vi.fn().mockResolvedValue(undefined);
});

describe("AuditSavedViewsMenu — remover a própria vista", () => {
  it("pede confirmação antes de remover e não remove ao cancelar", async () => {
    renderizar();
    fireEvent.click(screen.getByTestId("audit-view-remove-v1"));

    expect(await screen.findByText(/Remover a vista Deletes em OS\?/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /cancelar/i }));
    expect(estado.remove).not.toHaveBeenCalled();
  });

  it("remove a vista somente depois de confirmar", async () => {
    renderizar();
    fireEvent.click(screen.getByTestId("audit-view-remove-v1"));
    fireEvent.click(await screen.findByRole("button", { name: /^remover$/i }));

    await waitFor(() => expect(estado.remove).toHaveBeenCalledWith("v1"));
  });
});
