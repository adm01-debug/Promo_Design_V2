/**
 * integration-dispatcher — drena `integration_queue` e roteia cada evento para
 * o sistema que de fato executa o trabalho.
 *
 * Nao existe ERP generico (decisao do dono, 2026-11-23):
 *   design.created / design.updated      -> Promo Champions (CRM dos vendedores)
 *   os.closed / os.completed             -> Fast Gravacoes (personalizacao)
 *
 * Cada destino tem URL e credencial proprias no env da function. Destino sem
 * configuracao e simplesmente ignorado (self-disable por destino), de forma
 * que ligar um sistema novo nao exige mexer no codigo nem derrubar os outros.
 *
 * O roteamento vem de `event.destination`, gravado pela trigger no banco —
 * a edge function nao decide negocio, so entrega.
 *
 * Auth: Bearer SUPABASE_SECRET_KEY (ou SUPABASE_SERVICE_ROLE_KEY) ou x-cron-secret == CRON_SECRET.
 */
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { corsPreflight } from "../_shared/cors.ts";
import { resolveOutboundVersion } from "../_shared/contract-version.ts";
import { jsonWith, logWith, requestIdFrom } from "../_shared/request-id.ts";
import { parseValue } from "../_shared/validation.ts";
import {
  DESTINATIONS,
  type Destination,
  type DestinationConfig,
  type QueuedEvent,
  QueuedEventSchema,
} from "./contracts.ts";
import { deliverToChampions } from "./adapters/champions.ts";
import { deliverToFastGravacoes } from "./adapters/fast_gravacoes.ts";
import { deliverToSupply } from "./adapters/supply.ts";

const BATCH_LIMIT = 25;

/** Env por destino: URL e credencial. Vazio = destino desligado. */
function destinationConfig(destination: Destination): DestinationConfig {
  switch (destination) {
    case "champions":
      return {
        url: Deno.env.get("CHAMPIONS_WEBHOOK_URL") ?? "",
        secret: Deno.env.get("CHAMPIONS_WEBHOOK_SECRET") ?? "",
      };
    case "fast_gravacoes":
      return {
        url: Deno.env.get("FAST_GRAVACOES_API_URL") ?? "",
        secret: Deno.env.get("FAST_GRAVACOES_API_KEY") ?? "",
        // O `erp-api` do Fast Gravacoes e publicado com verify_jwt = true no
        // config.toml de la: o gateway exige um JWT valido do projeto deles
        // antes de rodar o handler (que entao aceita o x-api-key). Sem este
        // JWT publico todo POST /jobs morre em 401 antes do codigo.
        anonKey: Deno.env.get("FAST_GRAVACOES_ANON_KEY") ?? "",
      };
    case "supply":
      return {
        url: Deno.env.get("SUPPLY_WEBHOOK_URL") ?? "",
        secret: Deno.env.get("SUPPLY_WEBHOOK_SECRET") ?? "",
        // E343: tarefas-inbox (kit promo-tarefas) e o destino da O.S. externa.
        kitUrl: Deno.env.get("SUPPLY_TAREFAS_INBOX_URL") ?? "",
        kitSecret: Deno.env.get("SUPPLY_TAREFAS_INBOX_SECRET") ?? "",
      };
  }
}

/** O Supply tem duas portas; basta uma cadastrada para drenar a fila dele. */
function configurado(c: {
  url: string;
  secret: string;
  kitUrl?: string;
  kitSecret?: string;
}): boolean {
  return Boolean((c.url && c.secret) || (c.kitUrl && c.kitSecret));
}

async function deliverOne(
  ev: QueuedEvent,
  fetchImpl: typeof fetch,
): Promise<{ outcome: "delivered" | "skipped" | "retry"; reason?: string }> {
  const config = destinationConfig(ev.destination);
  if (!configurado(config)) {
    return { outcome: "retry", reason: `destino ${ev.destination} sem configuracao` };
  }
  // INTEGRATION_CONTRACT_VERSION: v1 (padrao, corpo inalterado) | v2 (declara
  // `contract_version` dentro do corpo assinado de cada destino).
  const ctx = {
    fetchImpl,
    config,
    contractVersion: resolveOutboundVersion(Deno.env.get("INTEGRATION_CONTRACT_VERSION")),
  };
  switch (ev.destination) {
    case "champions":
      return await deliverToChampions(ev, ctx);
    case "fast_gravacoes":
      return await deliverToFastGravacoes(ev, ctx);
    case "supply":
      return await deliverToSupply(ev, ctx);
  }
}

serve(async (req) => {
  if (req.method === "OPTIONS") return corsPreflight(req);
  const requestId = requestIdFrom(req);
  const json = jsonWith(req, requestId);
  const log = logWith(requestId);

  const bearer = req.headers.get("Authorization") || "";
  const serviceRole =
    (Deno.env.get("SUPABASE_SECRET_KEY") ?? Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")) || "";
  const cronHeader = req.headers.get("x-cron-secret") || "";
  const cronSecret = Deno.env.get("CRON_SECRET") || "";
  const authorized =
    (serviceRole !== "" && bearer === `Bearer ${serviceRole}`) ||
    (cronSecret !== "" && cronHeader === cronSecret);
  if (!authorized) {
    return json({ error: "Unauthorized", requestId }, 401);
  }

  const admin = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SECRET_KEY") ?? Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  const summary: Record<string, { delivered: number; failed: number; skipped: number }> = {};
  for (const d of DESTINATIONS) summary[d] = { delivered: 0, failed: 0, skipped: 0 };

  for (const destination of DESTINATIONS) {
    const config = destinationConfig(destination);
    // Destino nao configurado: nao drenar, senao os eventos entram em backoff
    // e queimam tentativas enquanto ninguem pode entrega-los.
    if (!configurado(config)) continue;

    const { data: events, error } = await admin.rpc("dequeue_integration_events", {
      _destination: destination,
      _limit: BATCH_LIMIT,
    });
    if (error) {
      log.error(`dequeue_integration_events(${destination}) error:`, error.message);
      continue;
    }

    for (const row of (events ?? []) as unknown[]) {
      // Linha torta nao derruba o lote: marca so ela como failed, com os campos
      // reprovados no motivo, e segue para a proxima.
      const parsed = parseValue(row, QueuedEventSchema, requestId);
      if (!parsed.ok) {
        const rawId = (row as { event_id?: unknown } | null)?.event_id;
        const reason = `linha invalida da fila: ${parsed.body.message}`;
        log.error(`[${typeof rawId === "string" ? rawId : "sem event_id"}] ${reason}`);
        // Sem event_id utilizavel nao da para enderecar a linha no banco; o
        // backoff do proprio dequeue a devolve, e o log fica como evidencia.
        if (typeof rawId === "string" && rawId !== "") {
          // Fora de try, uma falha aqui (PostgREST fora do ar) derrubava o
          // `serve` e os destinos seguintes do lote junto.
          try {
            await admin.rpc("mark_integration_failed", { _event_id: rawId, _error: reason });
          } catch (err) {
            log.error(`[${rawId}] falha ao marcar linha invalida: ${String(err)}`);
          }
        }
        summary[destination].failed += 1;
        continue;
      }
      const ev = parsed.data;
      try {
        const result = await deliverOne(ev, fetch);
        if (result.outcome === "delivered") {
          await admin.rpc("mark_integration_delivered", { _event_id: ev.event_id });
          summary[destination].delivered += 1;
        } else if (result.outcome === "skipped") {
          await admin.rpc("mark_integration_skipped", {
            _event_id: ev.event_id,
            _reason: result.reason ?? "skipped",
          });
          summary[destination].skipped += 1;
        } else {
          await admin.rpc("mark_integration_failed", {
            _event_id: ev.event_id,
            _error: result.reason ?? "delivery failed",
          });
          summary[destination].failed += 1;
        }
      } catch (err) {
        log.error(`[${ev.event_id}] dispatch failed:`, err);
        await admin.rpc("mark_integration_failed", {
          _event_id: ev.event_id,
          _error: err instanceof Error ? err.message : String(err),
        });
        summary[destination].failed += 1;
      }
    }
  }

  return json({ ok: true, summary, requestId });
});
