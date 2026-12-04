import { describe, expect, it } from "vitest";
import { resolveSaveAction } from "../AuditSavedViewsMenu";
import type { AuditSavedView } from "../../hooks/use-audit-views";

const view = (id: string, name: string): AuditSavedView => ({
  id,
  organization_id: "org-1",
  user_id: "user-1",
  name,
  filters: {},
  created_at: "2026-01-01T00:00:00Z",
  updated_at: "2026-01-01T00:00:00Z",
});

describe("resolveSaveAction", () => {
  const a = view("a", "Deletes em OS");
  const b = view("b", "Inserts em assets");

  it("sobrescreve a vista ativa em vez de criar duplicata", () => {
    expect(resolveSaveAction([a, b], a, "Deletes em OS")).toEqual({ kind: "update", view: a });
  });

  it("permite renomear a propria vista ativa", () => {
    expect(resolveSaveAction([a, b], a, "Outro nome")).toEqual({ kind: "update", view: a });
  });

  it("rejeita nome de outra vista", () => {
    expect(resolveSaveAction([a, b], a, "inserTS em ASSETS")).toEqual({ kind: "name_taken" });
  });

  it("cria vista nova quando nao ha vista ativa", () => {
    expect(resolveSaveAction([a, b], null, "Nova")).toEqual({ kind: "create" });
  });

  it("bloqueia criacao acima do limite, mas ainda atualiza a ativa", () => {
    const many = Array.from({ length: 50 }, (_, i) => view(`v${i}`, `Vista ${i}`));
    expect(resolveSaveAction(many, null, "Excedente")).toEqual({ kind: "limit" });
    expect(resolveSaveAction(many, many[0], "Vista 0")).toEqual({ kind: "update", view: many[0] });
  });
});
