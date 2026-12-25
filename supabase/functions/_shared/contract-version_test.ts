import { assertEquals, assert } from "https://deno.land/std@0.224.0/assert/mod.ts";
import {
  CONTRACT_VERSIONS,
  contractVersionHeaders,
  DEFAULT_CONTRACT_VERSION,
  isContractVersion,
  OUTBOUND_CONTRACT_VERSION,
  resolveContractVersion,
} from "./contract-version.ts";
import { UNSUPPORTED_CONTRACT_VERSION, VALIDATION_STATUS } from "./validation.ts";

const RID = "rid-ver";
const req = (headers: Record<string, string> = {}) =>
  new Request("https://edge.test/fn", { method: "POST", headers });

Deno.test("sem header e sem corpo: assume v1 (emissores de hoje nao quebram)", () => {
  const r = resolveContractVersion(req(), RID);
  assert(r.ok);
  assertEquals(r.version, "v1");
  assertEquals(r.source, "default");
  assertEquals(DEFAULT_CONTRACT_VERSION, "v1");
});

Deno.test("header x-contract-version manda", () => {
  const r = resolveContractVersion(req({ "x-contract-version": "v2" }), RID);
  assert(r.ok);
  assertEquals(r.version, "v2");
  assertEquals(r.source, "header");
});

Deno.test("sem header, le contract_version do corpo", () => {
  const r = resolveContractVersion(req(), RID, { contract_version: "v2" });
  assert(r.ok);
  assertEquals(r.version, "v2");
  assertEquals(r.source, "body");
});

Deno.test("header tem precedencia sobre o corpo", () => {
  const r = resolveContractVersion(req({ "x-contract-version": "v1" }), RID, {
    contract_version: "v2",
  });
  assert(r.ok);
  assertEquals(r.version, "v1");
});

Deno.test(
  "versao desconhecida -> 422 UNSUPPORTED_CONTRACT_VERSION no campo contract_version",
  () => {
    const r = resolveContractVersion(req({ "x-contract-version": "v9" }), RID);
    assert(!r.ok);
    assertEquals(r.status, VALIDATION_STATUS);
    assertEquals(r.body.code, UNSUPPORTED_CONTRACT_VERSION);
    assertEquals(r.body.fields[0].field, "contract_version");
    assert(r.body.message.includes("v9"));
  },
);

Deno.test("header vazio nao e versao invalida: cai no padrao", () => {
  const r = resolveContractVersion(req({ "x-contract-version": "  " }), RID);
  assert(r.ok);
  assertEquals(r.version, "v1");
});

Deno.test("v1 e v2 sao aceitas; qualquer outra nao", () => {
  assertEquals([...CONTRACT_VERSIONS], ["v1", "v2"]);
  assert(isContractVersion("v1"));
  assert(isContractVersion("v2"));
  assert(!isContractVersion("v3"));
  assert(!isContractVersion(1));
});

Deno.test("resposta sempre ecoa a versao atendida", () => {
  assertEquals(contractVersionHeaders("v1"), { "X-Contract-Version": "v1" });
  assertEquals(contractVersionHeaders("v2"), { "X-Contract-Version": "v2" });
});

Deno.test("versao em descontinuacao ganha Deprecation + Sunset, sem quebrar", () => {
  const h = contractVersionHeaders("v1", { v1: "2027-06-30T00:00:00Z" });
  assertEquals(h["X-Contract-Version"], "v1");
  assertEquals(h.Deprecation, "true");
  assertEquals(h.Sunset, new Date("2027-06-30T00:00:00Z").toUTCString());
});

Deno.test("versao fora da lista de descontinuacao nao ganha Sunset", () => {
  const h = contractVersionHeaders("v2", { v1: "2027-06-30T00:00:00Z" });
  assertEquals(h.Sunset, undefined);
  assertEquals(h.Deprecation, undefined);
});

Deno.test("entrega de saida declara a versao do corpo que assina", () => {
  assertEquals(OUTBOUND_CONTRACT_VERSION, "v1");
  assert(isContractVersion(OUTBOUND_CONTRACT_VERSION));
});
