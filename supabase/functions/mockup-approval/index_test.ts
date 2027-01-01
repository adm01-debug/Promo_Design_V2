/** Unit tests for the mockup-approval edge logic. */
import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";

import {
  CreateSchema,
  DecideSchema,
  eventNameDaDecisao,
  eventoDaDecisao,
  isCreatePayload,
  isValidToken,
  payloadDaDecisao,
  podeCompartilharRascunho,
  registrarDecisao,
  tokenValidationError,
} from "./lib.ts";
import { parseJsonBody } from "../_shared/validation.ts";

Deno.test("isValidToken accepts a 48-char lowercase hex token", () => {
  assertEquals(isValidToken("a".repeat(48)), true);
});

Deno.test("isValidToken rejects malformed tokens", () => {
  assertEquals(isValidToken(""), false);
  assertEquals(isValidToken("a".repeat(47)), false);
  assertEquals(isValidToken("A".repeat(48)), false); // uppercase not allowed
  assertEquals(isValidToken("z".repeat(48)), false); // not hex
});

Deno.test("DecideSchema validates a decision payload", () => {
  const ok = DecideSchema.safeParse({ token: "a".repeat(48), status: "approved" });
  assertEquals(ok.success, true);
  const okNote = DecideSchema.safeParse({
    token: "a".repeat(48),
    status: "rejected",
    note: "ajustar cor",
  });
  assertEquals(okNote.success, true);
});

Deno.test("DecideSchema rejects bad status or token", () => {
  const bad = DecideSchema.safeParse({ token: "a".repeat(48), status: "maybe" });
  assertEquals(bad.success, false);
  const badTok = DecideSchema.safeParse({ token: "short", status: "approved" });
  assertEquals(badTok.success, false);
  const tooLong = DecideSchema.safeParse({
    token: "a".repeat(48),
    status: "approved",
    note: "x".repeat(1001),
  });
  assertEquals(tooLong.success, false);
});

Deno.test("CreateSchema validates create payload", () => {
  const ok = CreateSchema.safeParse({
    action: "create",
    mockup_id: "11111111-1111-4111-8111-111111111111",
  });
  assertEquals(ok.success, true);
  const withOpts = CreateSchema.safeParse({
    action: "create",
    mockup_id: "11111111-1111-4111-8111-111111111111",
    client_name: "ACME",
    valid_days: 14,
  });
  assertEquals(withOpts.success, true);
  const badDays = CreateSchema.safeParse({
    action: "create",
    mockup_id: "11111111-1111-4111-8111-111111111111",
    valid_days: 200,
  });
  assertEquals(badDays.success, false);
  const notUuid = CreateSchema.safeParse({ action: "create", mockup_id: "nope" });
  assertEquals(notUuid.success, false);
});

// --- quem pode criar link de um rascunho ---

function bancoDeTeste(tabelas: Record<string, Record<string, unknown>[]>) {
  return {
    from: (tabela: string) => ({
      select: () => {
        let linhas = tabelas[tabela] ?? [];
        const consulta = {
          eq(coluna: string, valor: string) {
            linhas = linhas.filter((l) => l[coluna] === valor);
            return consulta;
          },
          maybeSingle: () => Promise.resolve({ data: linhas[0] ?? null, error: null }),
        };
        return consulta;
      },
    }),
  };
}

Deno.test("só o dono do rascunho que segue na organização cria link", async () => {
  const banco = bancoDeTeste({
    mockup_drafts: [
      { id: "r1", user_id: "dona", organization_id: "org-a" },
      { id: "r2", user_id: "saiu", organization_id: "org-a" },
      { id: "r3", user_id: "dona", organization_id: null },
    ],
    organization_members: [
      { organization_id: "org-a", user_id: "dona" },
      { organization_id: "org-a", user_id: "colega" },
      { organization_id: "org-b", user_id: "saiu" },
    ],
  });
  assertEquals(await podeCompartilharRascunho(banco, "r1", "dona"), true);
  assertEquals(await podeCompartilharRascunho(banco, "r1", "colega"), false);
  assertEquals(await podeCompartilharRascunho(banco, "r2", "saiu"), false);
  assertEquals(await podeCompartilharRascunho(banco, "r3", "dona"), false);
  assertEquals(await podeCompartilharRascunho(banco, "nao-existe", "dona"), false);
});

// --- contrato de erro de validacao (envelope unico) ---

const REQUEST_ID = "req-mockup-approval-test";
const VALID_TOKEN = "a".repeat(48);
const VALID_UUID = "11111111-1111-4111-8111-111111111111";

function postBody(body: string): Request {
  return new Request("http://localhost/mockup-approval", { method: "POST", body });
}

Deno.test("contrato: decisao valida passa pelo parseJsonBody", async () => {
  const parsed = await parseJsonBody(
    postBody(JSON.stringify({ token: VALID_TOKEN, status: "approved" })),
    DecideSchema,
    REQUEST_ID,
  );
  assertEquals(parsed.ok, true);
  if (!parsed.ok) return;
  assertEquals(parsed.data.token, VALID_TOKEN);
  assertEquals(parsed.data.status, "approved");
});

Deno.test("contrato: campo obrigatorio ausente vira 422 citando o campo", async () => {
  const parsed = await parseJsonBody(
    postBody(JSON.stringify({ status: "approved" })),
    DecideSchema,
    REQUEST_ID,
  );
  assertEquals(parsed.ok, false);
  if (parsed.ok) return;
  assertEquals(parsed.status, 422);
  assertEquals(parsed.body.code, "VALIDATION_FAILED");
  assertEquals(parsed.body.fields.map((f) => f.field).includes("token"), true);
});

Deno.test("contrato: tipo incorreto vira 422 com code invalid_type no campo certo", async () => {
  const parsed = await parseJsonBody(
    postBody(JSON.stringify({ action: "create", mockup_id: VALID_UUID, valid_days: "14" })),
    CreateSchema,
    REQUEST_ID,
  );
  assertEquals(parsed.ok, false);
  if (parsed.ok) return;
  assertEquals(parsed.status, 422);
  const field = parsed.body.fields.find((f) => f.field === "valid_days");
  assertEquals(field?.code, "invalid_type");
});

Deno.test("contrato: valor abaixo do minimo vira 422 com too_small", async () => {
  const parsed = await parseJsonBody(
    postBody(JSON.stringify({ action: "create", mockup_id: VALID_UUID, valid_days: 0 })),
    CreateSchema,
    REQUEST_ID,
  );
  assertEquals(parsed.ok, false);
  if (parsed.ok) return;
  assertEquals(parsed.status, 422);
  const field = parsed.body.fields.find((f) => f.field === "valid_days");
  assertEquals(field?.code, "too_small");
});

Deno.test("contrato: corpo que nao e JSON vira 400 INVALID_JSON no field body", async () => {
  const parsed = await parseJsonBody(postBody("isto nao e json"), DecideSchema, REQUEST_ID);
  assertEquals(parsed.ok, false);
  if (parsed.ok) return;
  assertEquals(parsed.status, 400);
  assertEquals(parsed.body.code, "INVALID_JSON");
  assertEquals(parsed.body.fields[0].field, "body");
});

Deno.test("contrato: corpo de erro tem exatamente as chaves do envelope", async () => {
  const parsed = await parseJsonBody(postBody("{}"), DecideSchema, REQUEST_ID);
  assertEquals(parsed.ok, false);
  if (parsed.ok) return;
  assertEquals(Object.keys(parsed.body).sort(), [
    "code",
    "error",
    "fields",
    "message",
    "requestId",
  ]);
  assertEquals(typeof parsed.body.error, "string");
  assertEquals(parsed.body.error, parsed.body.message);
  assertEquals(parsed.body.requestId, REQUEST_ID);
});

Deno.test("contrato: token malformado no link vira 422 com field token", () => {
  const body = tokenValidationError(REQUEST_ID);
  assertEquals(body.code, "VALIDATION_FAILED");
  assertEquals(body.fields.length, 1);
  assertEquals(body.fields[0].field, "token");
  assertEquals(body.error, body.message);
  assertEquals(Object.keys(body).sort(), ["code", "error", "fields", "message", "requestId"]);
});

// --- despacho do POST: `action` escolhe o schema (logica nova do index.ts) ---

Deno.test("isCreatePayload: payload com action vai para o ramo de create", () => {
  assertEquals(isCreatePayload({ action: "create", mockup_id: VALID_UUID }), true);
  // Mesmo com token/status presentes: antes o ramo de decisao vinha primeiro e
  // engolia este payload; agora `action` manda.
  assertEquals(isCreatePayload({ action: "create", token: VALID_TOKEN, status: "approved" }), true);
});

Deno.test("isCreatePayload: decisao do cliente nao cai no ramo de create", () => {
  assertEquals(isCreatePayload({ token: VALID_TOKEN, status: "approved" }), false);
  assertEquals(isCreatePayload({ token: VALID_TOKEN, status: "rejected", note: "nao" }), false);
});

Deno.test("isCreatePayload: corpo que nao e objeto cai no ramo de decisao (422 do schema)", () => {
  assertEquals(isCreatePayload(null), false);
  assertEquals(isCreatePayload("create"), false);
  assertEquals(isCreatePayload(7), false);
  assertEquals(isCreatePayload([]), false);
  assertEquals(isCreatePayload({}), false);
});

Deno.test("contrato: token malformado no link traz texto legivel em error", () => {
  const body = tokenValidationError(REQUEST_ID);
  assertEquals(body.error, "Link inválido");
  assertEquals(body.fields[0].code, "invalid_string");
});

// --- Regressao: `action` com outro valor nao pode cair no ramo de criacao ----

Deno.test("decisao com action diferente de create continua indo para o ramo publico", () => {
  // Um cliente antigo manda `{ action: "decide", token, status }`. Antes da PR
  // 392 o DecideSchema aceitava (ignora chave extra) e a decisao era gravada.
  // Rotear pela mera PRESENCA de `action` mandava isso para o CreateSchema e
  // respondia 422 — decisao do cliente perdida.
  const TOKEN_OK = "a".repeat(48);
  const MOCKUP_ID = "3f2504e0-4f89-11d3-9a0c-0305e82c3301";
  for (const acao of ["decide", "", "aprovar", null, 42]) {
    assertEquals(
      isCreatePayload({ action: acao, token: TOKEN_OK, status: "approved" }),
      false,
      `action=${JSON.stringify(acao)} nao e criacao`,
    );
  }
  assertEquals(isCreatePayload({ action: "create", mockup_id: MOCKUP_ID }), true);
  assertEquals(isCreatePayload({ token: TOKEN_OK, status: "approved" }), false);
});

Deno.test("o corpo do cliente antigo segue valido no DecideSchema", () => {
  const r = DecideSchema.safeParse({
    action: "decide",
    token: "a".repeat(48),
    status: "approved",
  });
  assertEquals(r.success, true);
});

// ---- E644: decisao do cliente vira evento para o CRM -----------------------

const LINHA_DECIDIDA = {
  status: "approved",
  design_id: "11111111-1111-4111-8111-111111111111",
  seller_email: "vendedor@promobrindes.com.br",
  name: "Caneca do cliente",
  product_name: "Caneca",
  product_sku: "XZ-001",
  thumbnail_url: "https://exemplo/preview.png",
  decided_at: "2026-12-31T16:00:00+00:00",
  decision_note: null,
};

Deno.test("registrarDecisao: linha devolvida pela RPC e o que se publica", async () => {
  const r = await registrarDecisao(
    { rpc: () => Promise.resolve({ data: [LINHA_DECIDIDA], error: null }) },
    { token: "a".repeat(48), status: "approved" },
  );
  assertEquals(r.registrada, true);
  assertEquals(r.linha?.design_id, LINHA_DECIDIDA.design_id);
});

Deno.test("registrarDecisao: linha sem design_id (decisao arquivada) nao publica", async () => {
  const r = await registrarDecisao(
    {
      rpc: () =>
        Promise.resolve({
          data: [{ status: null, design_id: null, seller_email: null, decided_at: null }],
          error: null,
        }),
    },
    { token: "a".repeat(48), status: "approved" },
  );
  assertEquals(r.registrada, false);
  assertEquals(r.linha, null);
});

Deno.test("registrarDecisao: zero linhas = link ja respondido, nada a publicar", async () => {
  const r = await registrarDecisao(
    { rpc: () => Promise.resolve({ data: [], error: null }) },
    { token: "a".repeat(48), status: "approved" },
  );
  assertEquals(r.registrada, false);
  assertEquals(r.linha, null);
});

Deno.test("registrarDecisao: erro da RPC sobe com o nome da funcao", async () => {
  let mensagem = "";
  try {
    await registrarDecisao(
      { rpc: () => Promise.resolve({ data: null, error: { message: "boom" } }) },
      { token: "a".repeat(48), status: "rejected" },
    );
  } catch (err) {
    mensagem = err instanceof Error ? err.message : String(err);
  }
  assertEquals(mensagem, "decide_approval: boom");
});

Deno.test("eventoDaDecisao: recusa linha sem status decidido ou sem design", () => {
  assertEquals(eventoDaDecisao({ ...LINHA_DECIDIDA, status: "pending" }), null);
  assertEquals(eventoDaDecisao({ ...LINHA_DECIDIDA, design_id: null }), null);
});

Deno.test("eventoDaDecisao: leva id do design e e-mail do vendedor", () => {
  const ev = eventoDaDecisao(LINHA_DECIDIDA);
  assertEquals(ev?.status, "approved");
  assertEquals(ev?.mockupId, LINHA_DECIDIDA.design_id);
  assertEquals(ev?.sellerEmail, LINHA_DECIDIDA.seller_email);
});

Deno.test("payloadDaDecisao: contrato do Champions com a decisao embutida", () => {
  const ev = eventoDaDecisao({
    ...LINHA_DECIDIDA,
    status: "rejected",
    decision_note: "cor errada",
  });
  const p = payloadDaDecisao(ev!);
  assertEquals(p.design_id, LINHA_DECIDIDA.design_id);
  assertEquals(p.owner_email, LINHA_DECIDIDA.seller_email);
  // O adapter do Champions le `seller_email`; o evento tem que trazer esse nome.
  assertEquals(p.seller_email, LINHA_DECIDIDA.seller_email);
  assertEquals(p.approval, {
    status: "rejected",
    decided_at: LINHA_DECIDIDA.decided_at,
    note: "cor errada",
  });
  assertEquals(p.name, LINHA_DECIDIDA.name);
});

Deno.test("eventNameDaDecisao: approved/rejected viram o evento combinado", () => {
  assertEquals(eventNameDaDecisao("approved"), "design.approved");
  assertEquals(eventNameDaDecisao("rejected"), "design.rejected");
});
