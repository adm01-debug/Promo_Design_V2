import { describe, it, expect } from "vitest";
import { parseRoles } from "../MfaPolicyPanel";

describe("parseRoles (mfa_required_roles da organizacao)", () => {
  it("retorna array vazio para nulo, undefined ou tipo inesperado", () => {
    expect(parseRoles(null)).toEqual([]);
    expect(parseRoles(undefined)).toEqual([]);
    expect(parseRoles("owner")).toEqual([]);
    expect(parseRoles({ 0: "owner" })).toEqual([]);
  });

  it("descarta valores que nao sao papeis conhecidos", () => {
    expect(parseRoles(["owner", "hacker", 42, null])).toEqual(["owner"]);
  });

  it("preserva papeis validos na ordem recebida", () => {
    expect(parseRoles(["designer", "owner", "admin"])).toEqual(["designer", "owner", "admin"]);
  });

  it("aceita todos os papeis do enum app_role", () => {
    const all = ["owner", "admin", "designer", "approver", "viewer"];
    expect(parseRoles(all)).toEqual(all);
  });
});
