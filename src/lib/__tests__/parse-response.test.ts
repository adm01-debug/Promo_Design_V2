import { describe, it, expect } from "vitest";
import { z } from "zod";
import { parseResponse, ResponseShapeError } from "../parse-response";

const schema = z.object({
  ok: z.boolean(),
  event_id: z.string(),
  status: z.string(),
});

describe("parseResponse", () => {
  it("devolve o dado quando a resposta esta no contrato, descartando extras", () => {
    const data = { ok: true, event_id: "e1", status: "pending", extra: 1 };
    expect(parseResponse(schema, data, "rpc_x")).toEqual({
      ok: true,
      event_id: "e1",
      status: "pending",
    });
  });

  it("rejeita resposta malformada com erro identificavel", () => {
    expect(() => parseResponse(schema, { ok: "sim" }, "rpc_x")).toThrow(ResponseShapeError);
    expect(() => parseResponse(schema, { ok: "sim" }, "rpc_x")).toThrow(/rpc_x/);
  });

  it("rejeita null (RPC que nao retornou nada)", () => {
    expect(() => parseResponse(schema, null, "rpc_x")).toThrow(ResponseShapeError);
  });
});
