import { AlertTriangle, CheckCircle2, Clock3, RefreshCw, Send } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import ErrorState from "@/components/ErrorState";
import { StatCard } from "@/components/StatCard";
import { OsWebhookQueueTable } from "./OsWebhookQueueTable";
import {
  useOsWebhookQueue,
  type OsWebhookEventName,
  type OsWebhookStatus,
} from "../hooks/use-os-webhook-queue";
import { useRequeueOsWebhook } from "../hooks/use-requeue-os-webhook";
import { useUrlFilters } from "@/hooks/use-url-filters";

type StatusFilter = OsWebhookStatus | "all";
type EventFilter = OsWebhookEventName | "all";

const FILTROS_DA_FILA_OS = { situacao: "all", evento: "all" };

/**
 * Fila de webhooks das ordens de servico para o ERP (os_webhook_queue).
 * Aposentada: desde 20261231110000 o trigger parou de alimenta-la e o envio
 * de OS acontece pelo integration_queue (aba "Champions, Supply e Fast
 * Gravações"). As linhas que restarem sao legado; nao ha mais pendencia nova.
 */
export function OsWebhookQueueTab() {
  const [filtros, mudarFiltros] = useUrlFilters(FILTROS_DA_FILA_OS);
  const statusFilter = (filtros.situacao || "all") as StatusFilter;
  const eventFilter = (filtros.evento || "all") as EventFilter;
  const setStatusFilter = (value: StatusFilter) => mudarFiltros({ situacao: value });
  const setEventFilter = (value: EventFilter) => mudarFiltros({ evento: value });

  const { data, isLoading, isError, refetch, isFetching } = useOsWebhookQueue({
    status: statusFilter,
    event: eventFilter,
  });
  const requeue = useRequeueOsWebhook();
  const events = data?.events ?? [];
  const stuck = data?.stuck ?? 0;

  const summary = [
    { label: "Pendentes", value: data?.pending ?? 0, icon: Clock3 },
    { label: "Aguardando retentativa", value: data?.waitingRetry ?? 0, icon: Send },
    { label: "Entregues", value: data?.delivered ?? 0, icon: CheckCircle2 },
    { label: "Descartados ou com falha", value: data?.dropped ?? 0, icon: AlertTriangle },
  ];

  return (
    <div className="space-y-4">
      {stuck > 0 && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <AlertTitle>Fila aposentada — há evento antigo sem envio</AlertTitle>
          <AlertDescription>
            {stuck === 1
              ? "1 evento antigo ficou nesta fila sem ser enviado."
              : `${stuck} eventos antigos ficaram nesta fila sem ser enviados.`}{" "}
            A entrega de ordens de serviço acontece na aba "Champions, Supply e Fast Gravações". Use
            "Reenviar" para entregar o evento por lá.
          </AlertDescription>
          <details className="mt-2 text-caption">
            <summary>Detalhe técnico</summary>
            <p className="mt-1 break-words font-mono">
              os_webhook_queue não recebe mais evento desde 20261231110000; o reenvio usa o
              integration_queue (destino fast_gravacoes)
            </p>
          </details>
        </Alert>
      )}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {summary.map((item, i) => (
          <StatCard
            key={item.label}
            index={i}
            icon={item.icon}
            value={isLoading ? "—" : isError ? "—" : item.value}
            label={item.label}
            inline
          />
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <label className="text-sm font-medium" htmlFor="filtro-situacao">
            Situação
          </label>
          <Select
            value={statusFilter}
            onValueChange={(value) => setStatusFilter(value as StatusFilter)}
          >
            <SelectTrigger id="filtro-situacao" className="w-[180px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas</SelectItem>
              <SelectItem value="pending">Pendente</SelectItem>
              <SelectItem value="delivered">Entregue</SelectItem>
              <SelectItem value="failed">Falhou</SelectItem>
              <SelectItem value="dead">Descartado</SelectItem>
            </SelectContent>
          </Select>

          <label className="text-sm font-medium" htmlFor="filtro-evento">
            Evento
          </label>
          <Select
            value={eventFilter}
            onValueChange={(value) => setEventFilter(value as EventFilter)}
          >
            <SelectTrigger id="filtro-evento" className="w-[200px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos</SelectItem>
              <SelectItem value="os.created">OS criada</SelectItem>
              <SelectItem value="os.updated">OS alterada</SelectItem>
              <SelectItem value="os.status_changed">Status alterado</SelectItem>
              <SelectItem value="os.deleted">OS excluída</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <Button type="button" variant="outline" onClick={() => refetch()} disabled={isFetching}>
          <RefreshCw className=" h-4 w-4" aria-hidden="true" />
          Atualizar
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="space-y-3 p-4" aria-busy="true" aria-live="polite">
              <span className="sr-only">Carregando a fila de integracao</span>
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-full" />
            </div>
          ) : isError ? (
            <div className="p-4">
              <ErrorState title="Não foi possível carregar a fila" onRetry={() => void refetch()} />
            </div>
          ) : (
            <OsWebhookQueueTable
              events={events}
              requeueingId={requeue.isPending ? (requeue.variables ?? null) : null}
              onRequeue={(eventId) => requeue.mutate(eventId)}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
