import { describe, it, expect } from "vitest";
import { MOCKUP_VIEWS, resolveApprovalViews } from "../mockup-views";

const placementsFor = (...ids: string[]) =>
  Object.fromEntries(ids.map((id) => [id, { x: 10, y: 20, scale: 0.5 }]));

describe("resolveApprovalViews", () => {
  it("devolve as faces aprovadas no editor_state, na ordem canonica", () => {
    const views = resolveApprovalViews(placementsFor("front", "back"), ["back", "front"]);
    expect(views.map((v) => v.id)).toEqual(["front", "back"]);
  });

  it("sem approvedViews, cai para as faces que tem placement salvo", () => {
    const views = resolveApprovalViews(placementsFor("front"), undefined);
    expect(views.map((v) => v.id)).toEqual(["front"]);
  });

  it("editor_state antigo (sem placements) sempre rende ao menos a face frontal", () => {
    expect(resolveApprovalViews(null, undefined)).toEqual([MOCKUP_VIEWS[0]]);
    expect(resolveApprovalViews({}, [])).toEqual([MOCKUP_VIEWS[0]]);
  });

  it("approvedViews corrompido nao quebra a renderizacao", () => {
    expect(resolveApprovalViews(placementsFor("front"), "front")).toEqual([MOCKUP_VIEWS[0]]);
    expect(resolveApprovalViews(placementsFor("front"), [42, null])).toEqual([MOCKUP_VIEWS[0]]);
  });
});
