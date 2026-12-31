/**
 * Adapter Fast Gravacoes (personalizacao/producao).
 *
 * Destino: `erp-api` POST /jobs  (ja existe e funciona; insere em `jobs`
 * com status 'queue').
 * Auth: header `x-api-key` validado contra `erp_api_keys.key_hash`.
 *
 * Duas armadilhas reais medidas no repo de destino:
 *  1. `techniques.id` e TEXT e `jobs.technique_id` tem FK para ela: enviar um
 *     id que nao existe em producao viola a FK (23503) e o erp-api devolvia
 *     500, o que prendia o evento em retry para sempre. A producao do Fast
 *     Gravacoes usa ids curtos (`laser`, `sublimacao`, `tampografia`...), nao
 *     os slugs da migration antiga. O mapa `integration_technique_map` foi
 *     corrigido para esses ids (migration 20261125180000) e o erp-api passou
 *     a responder 400 em dado invalido (Fast_Gravacoes_V2#280). Desde
 *     20261206210000 (RB-059) o mapa e 1:1 e usa tambem ids especificos
 *     (`fiber-laser`, `laser-co2`...) que o Fast precisa ter cadastrado antes.
 *  2. `quantity` exige numero positivo; OS sem quantidade nao vira job.
 *  3. O `erp-api` e publicado com `verify_jwt = true`: o gateway do projeto do
 *     Fast Gravacoes responde 401 `UNAUTHORIZED_NO_AUTH_HEADER` antes do
 *     handler quando a chamada nao leva JWT — mesmo com x-api-key correta.
 *     Por isso o adapter manda tambem `Authorization: Bearer <anon key do
 *     destino>` (env FAST_GRAVACOES_ANON_KEY) e, se o gateway ainda barrar,
 *     devolve 'skipped' com a instrucao exata em vez de retry infinito.
 */
import { OUTBOUND_CONTRACT_VERSION, outboundBody } from "../../_shared/contract-version.ts";
import type { AdapterContext, AdapterResult, OsPayload, QueuedEvent } from "../contracts.ts";
import { cleanText, positiveNumber, postJson, toIsoDate } from "../lib.ts";

export async function deliverToFastGravacoes(
  ev: QueuedEvent,
  ctx: AdapterContext,
): Promise<AdapterResult> {
  const p = ev.payload as unknown as OsPayload;

  const techniqueId = cleanText(p.fg_technique_id);
  if (!techniqueId) {
    // Tecnica da OS sem correspondencia no Fast Gravacoes: nao e falha de
    // rede, e lacuna de cadastro. Vira 'skipped' com motivo para o admin
    // popular integration_technique_map.
    return {
      outcome: "skipped",
      reason: `tecnica sem mapeamento: "${p.technique ?? ""}"`,
    };
  }

  const quantity = positiveNumber(p.quantity);
  if (!quantity) {
    return { outcome: "skipped", reason: "quantity ausente ou nao positiva" };
  }

  const osNumber = cleanText(p.os_number);
  const product = cleanText(p.product_name);
  if (!osNumber || !product) {
    return { outcome: "skipped", reason: "os_number/product_name ausentes" };
  }

  // Prioridade: a O.S. nao tem coluna de prioridade (conferido em producao,
  // 30/12/2026). Antes era literal "high" para toda O.S., o que destruia a
  // ordenacao da fila de gravacao. Sai a prioridade que a O.S. declarar e,
  // quando ela nao declara nada, nenhuma: o Fast aplica o padrao dele em vez
  // de receber uma urgencia inventada aqui.
  const priority = cleanText(p.priority) ?? undefined;

  // Arte e mockup: a O.S. ja os carrega desde 20270104100000/20270108100000,
  // mas este adapter montava o corpo com lista fixa e os descartava -- o Fast
  // recebia a O.S. sem como buscar a arte. `art_path` e o caminho no bucket
  // privado `assets` (o Fast assina com o SDK); `art_url` cobre o arquivo de
  // texto e o data URL. Mockup e `mockup_url`, que ja e URL assinada publica.
  const artPath = cleanText(p.art_path);
  const artUrl = cleanText(p.art_url);
  const mockupUrl = cleanText(p.mockup_url);
  const cores = Array.isArray(p.cores)
    ? (p.cores as unknown[]).map((c) => (typeof c === "string" ? c.trim() : "")).filter(Boolean)
    : [];

  const version = ctx.contractVersion ?? OUTBOUND_CONTRACT_VERSION;
  const body = JSON.stringify(
    outboundBody(
      {
        order_number: osNumber,
        client: cleanText(p.client_company) ?? cleanText(p.client_name) ?? "Cliente",
        product,
        quantity,
        technique_id: techniqueId,
        priority,
        scheduled_date: toIsoDate(p.delivery_date),
        // Chave de idempotencia: o erp-api devolve o job existente em vez de
        // duplicar quando o Promo Design reenvia o mesmo evento.
        external_ref: ev.entity_id,
        // Campos opcionais: so viajam quando existem. Mandar "" faria o Fast
        // guardar vazio e nao conseguir distinguir "sem arte" de "arte vazia".
        ...(artPath ? { art_path: artPath } : {}),
        ...(artUrl ? { art_url: artUrl } : {}),
        ...(mockupUrl ? { mockup_url: mockupUrl } : {}),
        ...(cores.length ? { cores } : {}),
        ...(cleanText(p.pedido_numero) ? { pedido_numero: cleanText(p.pedido_numero) } : {}),
        notes: [
          cleanText(p.product_sku) ? `SKU ${cleanText(p.product_sku)}` : null,
          cleanText(p.product_material) ? `Material ${cleanText(p.product_material)}` : null,
          cleanText(p.observations),
          `Promo Design ${ev.event}`,
        ]
          .filter(Boolean)
          .join(" | "),
      },
      version,
    ),
  );

  const headers: Record<string, string> = {
    "x-api-key": ctx.config.secret,
    // O corpo nao muda: so declara qual contrato o Promo Design esta falando.
    "X-Contract-Version": version,
  };
  // O `erp-api` roda com verify_jwt = true: o gateway do projeto deles recusa
  // qualquer chamada sem `Authorization: Bearer <jwt>` valido, mesmo com
  // x-api-key correto. O JWT publico do destino e so a porta de entrada; quem
  // autoriza continua sendo a x-api-key validada dentro do handler.
  const gatewayJwt = cleanText(ctx.config.anonKey);
  if (gatewayJwt) headers["Authorization"] = `Bearer ${gatewayJwt}`;

  const res = await postJson(
    `${ctx.config.url.replace(/\/+$/, "")}/jobs`,
    body,
    headers,
    ctx.fetchImpl,
  );

  if (res.ok) return { outcome: "delivered", status: res.status };
  // 409/23505 = job ja existe para essa OS: idempotencia satisfeita.
  if (res.status === 409) return { outcome: "delivered", status: 409 };
  // 401 do gateway (antes do handler): falta FAST_GRAVACOES_ANON_KEY no env.
  // Nao e falha do destino nem do evento — e configuracao incompleta, entao
  // nao queima tentativa nem vira dead-letter.
  if (res.status === 401 && res.body.includes("UNAUTHORIZED_NO_AUTH_HEADER")) {
    return {
      outcome: "skipped",
      status: 401,
      reason: "gateway JWT: definir FAST_GRAVACOES_ANON_KEY no env da function",
    };
  }
  return {
    outcome: "retry",
    status: res.status,
    reason: `erp-api ${res.status}: ${res.body}`,
  };
}
