import { assertEquals, assert } from "https://deno.land/std@0.224.0/assert/mod.ts";
import {
  CONTRACT_VERSIONS,
  contractVersionHeaders,
  DEFAULT_CONTRACT_VERSION,
  isContractVersion,
  OUTBOUND_CONTRACT_VERSION,
  outboundBody,
  resolveContractVersion,
  resolveOutboundVersion,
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

Deno.test("saida v1: corpo identico ao de hoje, sem campo novo", () => {
  const carga = { event: "os.closed", os_id: "1" };
  const corpo = outboundBody(carga, "v1");
  assertEquals(JSON.stringify(corpo), JSON.stringify(carga));
  assertEquals("contract_version" in corpo, false);
});

Deno.test("saida v2: acrescenta contract_version no fim, sem mexer no resto", () => {
  const carga = { event: "os.closed", os_id: "1" };
  const corpo = outboundBody(carga, "v2") as Record<string, unknown>;
  assertEquals(Object.keys(corpo), ["event", "os_id", "contract_version"]);
  assertEquals(corpo.contract_version, "v2");
  // Nao muta a carga original (o mesmo evento pode ir para dois destinos).
  assertEquals("contract_version" in carga, false);
});

Deno.test("saida: versao vinda do ambiente cai no padrao quando nao reconhecida", () => {
  assertEquals(resolveOutboundVersion(undefined), OUTBOUND_CONTRACT_VERSION);
  assertEquals(resolveOutboundVersion(null), OUTBOUND_CONTRACT_VERSION);
  assertEquals(resolveOutboundVersion("v9"), OUTBOUND_CONTRACT_VERSION);
  assertEquals(resolveOutboundVersion("v2"), "v2");
  assertEquals(resolveOutboundVersion("v1"), "v1");
});

// --- Sunset com data invalida nao pode virar cabecalho quebrado -------------

Deno.test("prazo de descontinuacao mal escrito sai sem a data, nao como Invalid Date", () => {
  const quebrado = contractVersionHeaders("v1", { v1: "nao e data" });
  assertEquals(quebrado.Deprecation, "true");
  assertEquals("Sunset" in quebrado, false);

  const certo = contractVersionHeaders("v1", { v1: "2027-06-30T00:00:00Z" });
  assertEquals(certo.Deprecation, "true");
  assertEquals(certo.Sunset, new Date("2027-06-30T00:00:00Z").toUTCString());
});
