import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AuditFilters, type AuditFilterState } from "../AuditFilters";

const vazio: AuditFilterState = {
  actions: [],
  recordIdQuery: "",
  valueKey: "",
  valueQuery: "",
  ipQuery: "",
  userAgentQuery: "",
};

const renderizar = (state: AuditFilterState) =>
  render(<AuditFilters state={state} onChange={vi.fn()} tables={[]} members={[]} />);

describe("AuditFilters — filtros tecnicos", () => {
  it("comeca fechado e abre no botao Mais filtros", async () => {
    renderizar(vazio);
    expect(screen.queryByTestId("audit-record-id-input")).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: /mais filtros/i }));

    expect(screen.getByTestId("audit-record-id-input")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("IP contém (ex: 192.168)")).toBeInTheDocument();
  });

  it("abre sozinho quando um filtro tecnico ja vem preenchido", () => {
    renderizar({ ...vazio, ipQuery: "192.168" });
    expect(screen.getByTestId("audit-record-id-input")).toBeInTheDocument();
  });
});
