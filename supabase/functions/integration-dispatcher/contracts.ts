/**
 * Contratos do integration-dispatcher.
 *
 * Nao existe "ERP" generico: cada destino tem seu proprio contrato e cada
 * adapter traduz o evento interno do Promo Design para o formato que aquele
 * sistema aceita. Manter os contratos aqui (e nao espalhados nos adapters)
 * deixa a divergencia com os repos de destino visivel em um unico lugar.
 */
import { z } from "https://esm.sh/zod@3.23.8";
import type { ContractVersion } from "../_shared/contract-version.ts";

export const DESTINATIONS = ["champions", "fast_gravacoes", "supply"] as const;
export type Destination = (typeof DESTINATIONS)[number];

export interface QueuedEvent {
  event_id: string;
  entity: "service_order" | "design";
  entity_id: string;
  event: string;
  destination: Destination;
  payload: Record<string, unknown>;
  attempts: number;
}

/**
 * Espelho em zod da interface acima. A linha de `dequeue_integration_events` e
 * dado de banco, nao contrato garantido: antes o index.ts fazia
 * `as QueuedEvent[]` e uma linha torta (destino novo que o codigo nao conhece,
 * `payload` nulo, `attempts` ausente) so estourava la dentro do adapter — ou
 * passava batido e virava POST com `undefined` no corpo.
 */
export const QueuedEventSchema = z.object({
  event_id: z.string().uuid(),
  entity: z.enum(["service_order", "design"]),
  entity_id: z.string().uuid(),
  event: z.string().min(1),
  destination: z.enum(DESTINATIONS),
  payload: z.record(z.unknown()),
  attempts: z.number().int().gte(0),
});

/** O que um adapter devolve para o dispatcher. */
export interface AdapterResult {
  /** delivered = aceito pelo destino; skipped = nao se aplica; retry = falhou */
  outcome: "delivered" | "skipped" | "retry";
  reason?: string;
  status?: number;
}

export interface AdapterContext {
  fetchImpl: typeof fetch;
  /** Config do destino (URL + credencial), resolvida do env da function. */
  config: DestinationConfig;
  /**
   * Versao do contrato de saida. Ausente = v1 (padrao): corpo byte a byte o de
   * hoje. v2 declara `contract_version` dentro do corpo assinado.
   */
  contractVersion?: ContractVersion;
}

export interface DestinationConfig {
  url: string;
  secret: string;
  /**
   * JWT publico do projeto do destino (anon/publishable), so usado quando a
   * function do outro lado e publicada com `verify_jwt = true` no gateway.
   * O gateway do Supabase exige `Authorization: Bearer <jwt>` e responde
   * `401 UNAUTHORIZED_NO_AUTH_HEADER` antes de qualquer codigo rodar — a
   * credencial real do destino continua sendo `secret` (x-api-key/HMAC).
   */
  anonKey?: string;
  /**
   * Destino do kit `promo-tarefas` (tarefas-inbox do Supply, E343). Ausente =
   * usa `url`/`secret` (SUPPLY_WEBHOOK_URL/SECRET).
   */
  kitUrl?: string;
  kitSecret?: string;
}

/** Snapshot de OS que chega em `payload` para os eventos os.closed/os.completed. */
export interface OsPayload extends Record<string, unknown> {
  os_id: string;
  os_number: string;
  status: string;
  client_name: string | null;
  client_company: string | null;
  client_email: string | null;
  client_phone: string | null;
  product_name: string | null;
  product_sku: string | null;
  product_material: string | null;
  technique: string | null;
  fg_technique_id: string | null;
  quantity: number | null;
  delivery_date: string | null;
  observations: string | null;
  /**
   * Onde a peca e gravada: `interna` (Fast Gravacoes) ou `externa`
   * (fabricado/gravadora de terceiro, compra liberada pelo Supply).
   * `null` em OS anterior a coluna — o destino trata ausencia como "nao
   * informado" e nao infere producao propria.
   */
  execucao: "interna" | "externa" | null;
  /** Pedido e item do Champions. Ausentes na O.S. aberta à mão ou anterior às colunas. */
  champions_pedido_id?: string | null;
  champions_item_id?: string | null;
  /**
   * Arte aprovada. `art_path` e o caminho no bucket privado `assets` (o
   * consumidor assina); `art_url` cobre `art_file` (texto) e o data URL.
   * `art_asset_id` e o id no acervo.
   */
  art_asset_id?: string | null;
  art_path?: string | null;
  art_url?: string | null;
  /** Mockup aprovado pelo cliente. */
  mockup_url?: string | null;
  /** Cores da arte, uma por item. Vazio quando a O.S. nao informa. */
  cores?: string[] | null;
  /** Numero do pedido como as pessoas falam. */
  pedido_numero?: string | null;
  /**
   * Prioridade declarada pela O.S. Nao existe coluna de prioridade hoje
   * (30/12/2026), entao normalmente vem ausente e o destino aplica o padrao
   * dele. Era `"high"` fixo no adapter ate a E292.
   */
  priority?: string | null;
  owner_email: string | null;
}

/** Snapshot de design que chega em `payload` para design.created/design.updated. */
export interface DesignPayload extends Record<string, unknown> {
  design_id: string;
  name: string;
  product_name: string | null;
  product_sku: string | null;
  thumbnail_url: string | null;
  owner_email: string | null;
  updated_at: string | null;
  /**
   * Decisao do cliente no link de aprovacao (E644). Ausente nos eventos
   * design.created/design.updated, que falam do rascunho e nao da aprovacao.
   * Sem estes tres campos o CRM receberia "design.approved" sem conseguir
   * dizer ao vendedor o que foi decidido nem quando.
   */
  approval?: {
    status: "approved" | "rejected";
    decided_at: string | null;
    note: string | null;
  } | null;
}
