import { describe, expect, it } from "vitest";
import { sumPending } from "../use-maintenance-data";

describe("sumPending", () => {
  it("soma os tres grupos de registros elegiveis", () => {
    expect(
      sumPending({
        audit_log_older_180d: 10,
        notifications_read_older_90d: 4,
        status_audit_older_365d: 1,
      }),
    ).toBe(15);
  });

  it("trata campos ausentes como zero", () => {
    expect(sumPending({ audit_log_older_180d: 3 })).toBe(3);
    expect(sumPending({})).toBe(0);
    expect(sumPending(undefined)).toBe(0);
  });
});
