/**
 * Contrato do `eventos-despachante` — gatilho de cron, não webhook de payload.
 *
 * Este endpoint NÃO lê corpo nenhum: a autenticação é o header `x-cron-secret`
 * e a carga vem da outbox no banco. Os testes abaixo fixam exatamente isso —
 * corpo ausente, corpo vazio, corpo que nem JSON é e corpo com campos errados
 * levam todos à mesma resposta — para que ninguém assuma que existe um schema
 * de entrada aqui (é por isso que a function consta como exceção documentada
 * em contratos_inventario_test.ts).
 *
 * Mora na raiz de `supabase/functions/` porque a pasta `eventos-despachante/` é
 * destino travado no `.promo-tarefas.lock` e não aceita arquivo novo.
 *
 * Quem valida o ENVELOPE entregue aos destinos é o kit, no `eventos-inbox` da
 * ponta receptora (ver eventos-inbox-contrato_test.ts).
 */
import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import {
  criarHandlerDespachante,
  type EntregaReservada,
  type FilaDeSaida,
} from "./_shared/promo-tarefas/eventos.ts";

const CRON = "segredo-cron-de-teste";

/** Fila vazia: nenhum teste toca banco nem rede. */
const filaVazia: FilaDeSaida = {
  reservarLote: (_limite: number) => Promise.resolve([] as EntregaReservada[]),
  finalizar: () => Promise.resolve(null),
};

function handler() {
  return criarHandlerDespachante({
    segredoCron: CRON,
    fila: filaVazia,
    segredoDe: () => undefined,
    fetch: () => {
      throw new Error("nenhum destino deveria ser chamado com a fila vazia");
    },
  });
}

async function postar(
  body: BodyInit | null,
  headers: Record<string, string> = { "x-cron-secret": CRON },
) {
  const res = await handler()(
    new Request("https://edge.test/eventos-despachante", { method: "POST", headers, body }),
  );
  return { status: res.status, body: await res.json() };
}

Deno.test("eventos-despachante: sem corpo, com segredo do cron -> 200", async () => {
  const { status, body } = await postar(null);
  assertEquals(status, 200);
  assertEquals(body, { ok: true, entregues: 0, falhas: 0, mortos: 0, detalhes: [] });
});

Deno.test("eventos-despachante: o corpo nao faz parte do contrato", async () => {
  // Mesma resposta para corpo vazio, lixo nao-JSON e JSON com campos inventados:
  // o endpoint nem le o corpo.
  const esperado = { ok: true, entregues: 0, falhas: 0, mortos: 0, detalhes: [] };
  for (const corpo of ["", "isto-nao-e-json", JSON.stringify({ campo: 1, outro: null })]) {
    const { status, body } = await postar(corpo);
    assertEquals(status, 200);
    assertEquals(body, esperado);
  }
});

Deno.test("eventos-despachante: sem o segredo do cron -> 401 antes de tudo", async () => {
  assertEquals((await postar(null, {})).status, 401);
  assertEquals((await postar(null, { "x-cron-secret": "errado" })).body, {
    erro: "nao_autorizado",
  });
});

Deno.test("eventos-despachante: metodo diferente de POST -> 405", async () => {
  const res = await handler()(
    new Request("https://edge.test/eventos-despachante", {
      method: "GET",
      headers: { "x-cron-secret": CRON },
    }),
  );
  assertEquals(res.status, 405);
  assertEquals(await res.json(), { erro: "metodo_nao_permitido" });
});

Deno.test("eventos-despachante: sem segredo configurado -> 500, nao 401", async () => {
  const semSegredo = criarHandlerDespachante({
    segredoCron: undefined,
    fila: filaVazia,
    segredoDe: () => undefined,
  });
  const res = await semSegredo(
    new Request("https://edge.test/eventos-despachante", { method: "POST" }),
  );
  assertEquals(res.status, 500);
  assertEquals(await res.json(), { erro: "sem_segredo" });
});
