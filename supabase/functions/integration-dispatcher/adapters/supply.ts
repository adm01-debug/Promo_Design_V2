/**
 * Adapter Promo Supply (compras).
 *
 * Dois formatos, escolhidos pelo formato do que esta na fila:
 *
 *  1. Kit `promo-tarefas` -> `tarefas-inbox` do Supply (E343, O.S. EXTERNA).
 *     A linha da fila traz o envelope montado no banco por
 *     `integration_os_externa_payload`: { evento_id, tipo: "os.fechada",
 *     versao: 1, origem: "Promo_Design_V2", ocorrido_em, correlacao_id, ids,
 *     dados }. Aqui ele e validado (EnvelopeSchema + contrato os.fechada@1 do
 *     kit), a quantidade efetiva de compra e resolvida (R91/R100: 2% a mais,
 *     3% para vidro/porcelana, arredondado para cima; peca lisa usa a
 *     quantidade liberada pela triagem) e o corpo sai assinado como o kit
 *     confere: `x-timestamp` + `x-webhook-signature: sha256=<hex>` sobre
 *     `${ts}.${corpo}`. O `evento_id` e o da fila (idempotencia em
 *     `tarefa_inbox.evento_id`).
 *
 *  2. Formato antigo `receive-os-sync` (sem `tipo` no payload): O.S. INTERNA
 *     ou linha legada. Envelope {event, correlation_key, payload} com HMAC
 *     hex do corpo em `x-webhook-signature: sha256=<hex>`. Preservado byte a
 *     byte para nao quebrar quem ainda le a fila nesse formato.
 *
 * Config: `SUPPLY_TAREFAS_INBOX_URL`/`SUPPLY_TAREFAS_INBOX_SECRET` para o kit.
 * Sem os dois, o envelope NAO vai para a porta antiga (formato que ela nao
 * entende): fica `skipped` com o motivo, reenviavel depois do cadastro.
 * Segredos so no env da function.
 */
import { OUTBOUND_CONTRACT_VERSION, outboundBody } from "../../_shared/contract-version.ts";
import { cabecalhosAssinados } from "../../_shared/promo-tarefas/assinatura.ts";
import { EnvelopeSchema } from "../../_shared/promo-tarefas/eventos.ts";
import { validarContrato } from "../../_shared/promo-tarefas/contrato.ts";
import { lerModoEnvelope, normalizarIds } from "../../_shared/promo-tarefas/envelope.ts";
import type { AdapterContext, AdapterResult, OsPayload, QueuedEvent } from "../contracts.ts";
import { cleanText, positiveNumber, postJson, signBody, toIsoDate } from "../lib.ts";

// ---------------------------------------------------------------------------
// Quantidade de compra (R91/R100): 2% a mais, 3% vidro/porcelana, sempre para
// cima; tambem na gravacao externa. Peca lisa usa a quantidade liberada pela
// triagem. Mesma regra do trigger `quantidade_a_comprar` do Supply.
// ---------------------------------------------------------------------------
function lerEnvSeguro(nome: string): string | undefined {
  try {
    return Deno.env.get(nome);
  } catch {
    return undefined;
  }
}

export const ACRESCIMO_PADRAO_PCT = 2;
export const ACRESCIMO_VIDRO_PORCELANA_PCT = 3;

export function grupoMaterial(material: unknown): "vidro" | "outro" {
  const m = (typeof material === "string" ? material : "").toLowerCase();
  return m.includes("vidro") || m.includes("porcelana") ? "vidro" : "outro";
}

export function grupoProducao(detalhe: unknown): "gravacao_externa" | "fabricado_personalizado" {
  const d = (typeof detalhe === "string" ? detalhe : "").toLowerCase();
  return d.includes("peça lisa") || d.includes("peca lisa")
    ? "gravacao_externa"
    : "fabricado_personalizado";
}

/** Quantidade liberada pela triagem (texto livre "100" ou "100 peças"). */
export function quantidadeLiberada(value: unknown): number | undefined {
  if (typeof value === "number")
    return Number.isFinite(value) && value > 0 ? Math.floor(value) : undefined;
  if (typeof value !== "string") return undefined;
  // "1.000 pecas" e mil, nao um.
  const m = value.trim().match(/^(\d{1,3}(?:\.\d{3})+|\d+)/);
  if (!m) return undefined;
  const n = Number(m[1].replace(/\./g, ""));
  return n > 0 ? n : undefined;
}

export function quantidadeDeCompra(opts: {
  pedida: number;
  liberada?: number;
  grupo: string;
}): number {
  if (opts.grupo === "gravacao_externa" && opts.liberada && opts.liberada > 0) return opts.liberada;
  const pct = opts.grupo === "vidro" ? ACRESCIMO_VIDRO_PORCELANA_PCT : ACRESCIMO_PADRAO_PCT;
  // Conta em inteiros: 100 -> 102 exato, 101 -> 104.
  return Math.ceil((opts.pedida * (100 + pct)) / 100);
}

const FALTA_PT: Record<string, string> = {
  arte_url: "arte final obrigatoria (arte_url min 1)",
  mockup_url: "mockup obrigatorio (mockup_url min 1)",
  cores: "cores da arte obrigatorias (cores min 1)",
  design_os_id: "design_os_id ausente",
  champions_pedido_id: "vinculo com o pedido do Champions ausente",
  champions_item_id: "vinculo com o item do Champions ausente",
  os_id: "os_id ausente",
  os_number: "os_number ausente",
  produto: "product_name ausente",
  product_name: "produto ausente",
  quantity: "quantity ausente ou nao positiva",
  quantidade: "quantidade ausente ou nao positiva",
  execucao: "execucao ausente",
  prazo_entrega: "prazo de entrega ausente",
};

function motivoDasFaltas(campos: string[]): string {
  const nomes = campos.map((c) => FALTA_PT[c] ?? `campo obrigatorio ausente: ${c}`);
  return nomes.join("; ");
}

function ehEnvelopeDoKit(p: unknown): p is Record<string, unknown> {
  return (
    !!p &&
    typeof p === "object" &&
    !Array.isArray(p) &&
    typeof (p as Record<string, unknown>).tipo === "string"
  );
}

export async function deliverToSupply(
  ev: QueuedEvent,
  ctx: AdapterContext,
): Promise<AdapterResult> {
  if (ehEnvelopeDoKit(ev.payload)) return deliverKit(ev, ctx);
  return deliverLegado(ev, ctx);
}

async function deliverKit(ev: QueuedEvent, ctx: AdapterContext): Promise<AdapterResult> {
  const bruto = ev.payload as Record<string, unknown>;
  if (bruto.tipo !== "os.fechada") {
    return {
      outcome: "skipped",
      reason: `supply tarefas-inbox: tipo ${String(bruto.tipo)} nao tratado`,
    };
  }

  const parsed = EnvelopeSchema.safeParse({ ...bruto, evento_id: ev.event_id });
  if (!parsed.success) {
    const campos = [...new Set(parsed.error.issues.map((i) => i.path.join(".") || "envelope"))];
    return {
      outcome: "skipped",
      reason: `supply tarefas-inbox: envelope invalido (${motivoDasFaltas(campos)})`,
    };
  }
  const envelope = parsed.data;
  const ids = normalizarIds(envelope.ids);
  // Mesma conferencia do recebedor `tarefas-inbox` (modo contrato `exigir`):
  // os.fechada@1 exige ids (design_os_id, champions_pedido_id,
  // champions_item_id) e dados (arte_url, mockup_url, cores min 1).
  const generico = validarContrato(envelope.tipo, envelope.versao ?? 1, {
    ids,
    dados: envelope.dados,
  });
  if (!generico.ok) {
    const campos = [...new Set(generico.falhas.map((c) => c.campo))];
    return { outcome: "skipped", reason: `supply tarefas-inbox: ${motivoDasFaltas(campos)}` };
  }
  // Envelope v2 e degrau de migracao: em `v2` cobra correlacao_id, versao
  // explicita, ocorrido_em e ids. Nasce em v1 (como o recebedor em modo padrao).
  const modoEnvelope = lerModoEnvelope(lerEnvSeguro("PROMO_EVENTOS_ENVELOPE"));
  if (modoEnvelope === "v2") {
    if (!envelope.correlacao_id || !envelope.ocorrido_em || envelope.ids === undefined) {
      return {
        outcome: "skipped",
        reason: "supply tarefas-inbox: envelope v2 exige correlacao_id, ocorrido_em e ids",
      };
    }
  }

  const d = envelope.dados as Record<string, unknown>;
  const pedida = positiveNumber(d.qtd_pedida);
  if (!pedida) return { outcome: "skipped", reason: motivoDasFaltas(["quantidade"]) };
  const grupoMat = d.grupo_material === "vidro" ? "vidro" : grupoMaterial(d.produto_material);
  const liberada = quantidadeLiberada(d.qtd_liberada);
  // A triagem so libera peca lisa: quantidade liberada preenchida ja diz qual e.
  const grupoProd =
    d.grupo_producao === "gravacao_externa" || liberada
      ? "gravacao_externa"
      : grupoProducao(d.gravacao_detalhe);
  const quantidade = quantidadeDeCompra({
    pedida,
    liberada,
    grupo: grupoProd === "gravacao_externa" ? "gravacao_externa" : grupoMat,
  });

  const corpo = JSON.stringify({
    ...envelope,
    ids,
    dados: {
      ...d,
      quantidade_compra: quantidade,
      acrescimo_percentual:
        grupoProd === "gravacao_externa" && liberada && liberada > 0
          ? 0
          : grupoMat === "vidro"
            ? 3
            : 2,
      grupo_material: grupoMat,
      grupo_producao: grupoProd,
    },
  });

  const { kitUrl, kitSecret } = ctx.config;
  if (!kitUrl || !kitSecret) {
    return {
      outcome: "skipped",
      reason: "supply tarefas-inbox nao cadastrado; reenviar depois do cadastro",
    };
  }
  const headers = await cabecalhosAssinados(kitSecret, corpo);
  const res = await postJson(
    kitUrl.replace(/\/+$/, ""),
    corpo,
    {
      ...headers,
      "x-evento-contrato": `${envelope.tipo}@${envelope.versao}`,
      "x-correlation-key": envelope.correlacao_id ?? cleanText(d.os) ?? "",
    },
    ctx.fetchImpl,
  );

  if (res.ok) return { outcome: "delivered", status: res.status };
  if (res.status === 409) return { outcome: "delivered", status: 409 };
  if (res.status === 422) {
    return { outcome: "skipped", status: 422, reason: `supply tarefas-inbox 422: ${res.body}` };
  }
  return {
    outcome: "retry",
    status: res.status,
    reason: `supply tarefas-inbox ${res.status}: ${res.body}`,
  };
}

async function deliverLegado(ev: QueuedEvent, ctx: AdapterContext): Promise<AdapterResult> {
  const p = ev.payload as unknown as OsPayload;

  const osNumber = cleanText(p.os_number);
  if (!osNumber) return { outcome: "skipped", reason: "os_number ausente" };

  const produto = cleanText(p.product_name);
  if (!produto) return { outcome: "skipped", reason: "product_name ausente" };

  const quantidade = positiveNumber(p.quantity);
  if (!quantidade) return { outcome: "skipped", reason: "quantity ausente ou nao positiva" };

  // Sem o item, o Supply não reconhece a compra que o Champions já pediu e compraria de novo.
  const championsPedidoId = cleanText(p.champions_pedido_id);
  const championsItemId = cleanText(p.champions_item_id);
  if (!championsPedidoId || !championsItemId) {
    return {
      outcome: "skipped",
      reason: "O.S. sem item do pedido: a compra poderia sair em dobro",
    };
  }

  const version = ctx.contractVersion ?? OUTBOUND_CONTRACT_VERSION;
  const body = JSON.stringify(
    outboundBody(
      {
        event: ev.event,
        correlation_key: osNumber,
        payload: {
          os_id: p.os_id,
          os_number: osNumber,
          champions_pedido_id: championsPedidoId,
          champions_item_id: championsItemId,
          produto,
          produto_sku: cleanText(p.product_sku) ?? null,
          quantidade,
          unidade: "un",
          tecnica: cleanText(p.technique) ?? null,
          material: cleanText(p.product_material) ?? null,
          empresa: cleanText(p.client_company) ?? cleanText(p.client_name) ?? null,
          prazo_entrega: toIsoDate(p.delivery_date) ?? null,
          observacoes: cleanText(p.observations) ?? null,
          // Onde a peca e gravada. O receptor usa isto nas regras R-17/R-18:
          // `externa` (fabricado/gravadora) abre compra no Supply; `interna`
          // so passa pela gravacao do Fast. Ausente = nao informado.
          execucao: p.execucao === "interna" || p.execucao === "externa" ? p.execucao : null,
          // Usado pelo receptor para resolver tenant_id (service_role nao dispara
          // fill_tenant_id_from_profile). Nao cria usuario nem vendedor: e so o
          // dono da OS, quando conhecido.
          solicitante_email: cleanText(p.owner_email) ?? cleanText(p.client_email) ?? null,
          source: "promo_design",
        },
      },
      version,
    ),
  );

  const signature = await signBody(body, ctx.config.secret);
  const res = await postJson(
    ctx.config.url.replace(/\/+$/, ""),
    body,
    {
      "x-webhook-signature": `sha256=${signature}`,
      "x-webhook-event": ev.event,
      "x-correlation-key": osNumber,
      // O corpo nao muda: a assinatura HMAC cobre o body, nao o header.
      "X-Contract-Version": version,
    },
    ctx.fetchImpl,
  );

  if (res.ok) return { outcome: "delivered", status: res.status };
  if (res.status === 409) return { outcome: "delivered", status: 409 };
  // 422 = payload recusado pelo destino (ex.: nenhum tenant cadastrado la).
  // Nao adianta retentar o mesmo dado: vira skipped e aparece na fila como
  // lacuna de cadastro, sem queimar tentativa nem virar dead-letter.
  if (res.status === 422) {
    return { outcome: "skipped", status: 422, reason: `supply 422: ${res.body}` };
  }
  return {
    outcome: "retry",
    status: res.status,
    reason: `supply ${res.status}: ${res.body}`,
  };
}
