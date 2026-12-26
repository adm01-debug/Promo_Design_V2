import { useMemo } from "react";
import { format } from "date-fns";
import {
  ListTodo,
  CheckCircle2,
  XCircle,
  Clock,
  AlertCircle,
  RotateCcw,
  Layers,
  ImageIcon,
  Loader2,
  ExternalLink,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import EmptyState from "@/components/EmptyState";
import ErrorState from "@/components/ErrorState";
import { FilterChip } from "@/components/FilterChip";
import { StatCard } from "@/components/StatCard";
import { useMagicUpJobs, type MagicUpJob } from "@/features/magic-up";
import { Skeleton } from "@/components/ui/skeleton";
import { PageTitle } from "../../../components/PageHeader";
import { useUrlFilters } from "@/hooks/use-url-filters";

type StatusFilter = "all" | MagicUpJob["status"];

const FILTROS_DE_JOBS = { situacao: "all" };

const STATUS_FILTERS: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "Todos" },
  { value: "queued", label: "Na fila" },
  { value: "processing", label: "Processando" },
  { value: "done", label: "Concluídos" },
  { value: "failed", label: "Falhas" },
  { value: "cancelled", label: "Cancelados" },
];

function StatusBadge({ status }: { status: MagicUpJob["status"] }) {
  const config: Record<
    MagicUpJob["status"],
    { label: string; className: string; Icon: typeof Clock }
  > = {
    queued: {
      label: "Na fila",
      className: "bg-warning/10 text-warning border-warning/30",
      Icon: Clock,
    },
    processing: {
      label: "Processando",
      className: "bg-info/10 text-info border-info/30",
      Icon: Loader2,
    },
    done: {
      label: "Concluído",
      className: "bg-success/10 text-success border-success/30",
      Icon: CheckCircle2,
    },
    failed: {
      label: "Falhou",
      className: "bg-destructive/10 text-destructive border-destructive/30",
      Icon: XCircle,
    },
    cancelled: {
      label: "Cancelado",
      className: "bg-muted text-muted-foreground border-border",
      Icon: RotateCcw,
    },
  };
  const { label, className, Icon } = config[status];
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 .5 rounded-full border font-medium ${className}`}
    >
      <Icon className={`w-4 h-4 ${status === "processing" ? "animate-spin" : ""}`} />
      {label}
    </span>
  );
}

const isFinal = (job: MagicUpJob) => ["done", "failed", "cancelled"].includes(job.status);

const MagicUpJobs = () => {
  const { jobs, isLoading, isError, refetch, styleLabels, cancelJob } = useMagicUpJobs();
  const [filtros, mudarFiltros] = useUrlFilters(FILTROS_DE_JOBS);
  const statusFilter = (filtros.situacao || "all") as StatusFilter;
  const setStatusFilter = (v: StatusFilter) => mudarFiltros({ situacao: v });

  const counts = useMemo(() => {
    const c: Record<MagicUpJob["status"], number> = {
      queued: 0,
      processing: 0,
      done: 0,
      failed: 0,
      cancelled: 0,
    };
    for (const j of jobs) c[j.status] += 1;
    return c;
  }, [jobs]);

  const filtered = useMemo(
    () => (statusFilter === "all" ? jobs : jobs.filter((j) => j.status === statusFilter)),
    [jobs, statusFilter],
  );

  return (
    <div className="h-[calc(100dvh-var(--app-topbar))] flex flex-col">
      <div className="h-12 bg-surface-1 border-b border-border flex items-center justify-between px-4 md:px-6 shrink-0">
        <div className="flex items-center gap-2">
          <ListTodo className="w-4 h-4 text-primary" />
          <PageTitle>Fila de Jobs</PageTitle>
          <span className="text-muted-foreground bg-surface-2 px-2 .5 rounded">
            {isError ? "—" : `${filtered.length} de ${jobs.length}`}
          </span>
        </div>
      </div>

      {/* Resumo + filtros */}
      <div className="px-4 py-3 border-b border-border">
        <div className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-5">
          {(Object.keys(counts) as MagicUpJob["status"][]).map((s) => (
            <StatCard
              key={s}
              inline
              value={isError ? "—" : counts[s]}
              label={STATUS_FILTERS.find((f) => f.value === s)?.label ?? s}
              active={statusFilter === s}
              onClick={() => setStatusFilter(statusFilter === s ? "all" : s)}
            />
          ))}
        </div>
        <div className="flex gap-2 flex-wrap">
          {STATUS_FILTERS.map((f) => (
            <FilterChip
              key={f.value}
              active={statusFilter === f.value}
              onClick={() => setStatusFilter(f.value)}
            >
              {f.label}
            </FilterChip>
          ))}
        </div>
      </div>

      {/* Lista */}
      <div className="flex-1 overflow-auto p-4">
        {isLoading && jobs.length === 0 ? (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4" role="status" aria-busy="true">
            <span className="sr-only">Carregando</span>
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-28 rounded-lg" />
            ))}
          </div>
        ) : isError ? (
          <ErrorState
            size="page"
            title="Não foi possível carregar a fila"
            onRetry={() => void refetch()}
          />
        ) : filtered.length === 0 ? (
          jobs.length === 0 ? (
            <EmptyState
              icon={Layers}
              title="Nenhuma geração na fila"
              description={'Use "Gerar" ou "Gerar lote" no gerador para criar jobs em lote.'}
              actionLabel="Gerar imagem"
              actionPath="/magicup/generate"
            />
          ) : (
            <EmptyState
              icon={Layers}
              title="Nenhuma geração neste filtro"
              actionLabel="Limpar filtros"
              onAction={() => setStatusFilter("all")}
            />
          )
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            {filtered.map((job) => (
              <div
                key={job.id}
                className="rounded-lg border border-border bg-card p-4 flex gap-4 min-w-0"
              >
                <div className="w-20 h-20 shrink-0 rounded-lg overflow-hidden bg-surface-2 border border-border flex items-center justify-center">
                  {job.result_image_url && job.result_image_url !== "/placeholder.svg" ? (
                    <a
                      href={job.result_image_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Abrir a imagem pronta do estilo ${styleLabels[job.style] ?? job.style}`}
                      className="relative block w-full h-full group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <img
                        src={job.result_image_url}
                        alt={`Imagem pronta do estilo ${styleLabels[job.style] ?? job.style}`}
                        loading="lazy"
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute inset-0 flex items-center justify-center bg-black/50 text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 [@media(hover:none)]:opacity-100">
                        <ExternalLink className="w-4 h-4" aria-hidden />
                      </span>
                    </a>
                  ) : (
                    <ImageIcon className="w-6 h-6 text-muted-foreground" aria-hidden />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <StatusBadge status={job.status} />
                      <span className="text-xs font-semibold text-foreground">
                        {styleLabels[job.style] ?? job.style}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {isFinal(job) && job.completed_at
                          ? format(new Date(job.completed_at), "dd/MM/yyyy HH:mm")
                          : `Pedido em ${format(new Date(job.created_at), "dd/MM/yyyy HH:mm")}`}
                      </span>
                    </div>
                    {!isFinal(job) && (
                      <Button
                        variant="ghost"
                        size="xs"
                        className="text-muted-foreground shrink-0"
                        disabled={cancelJob.isPending}
                        onClick={() => cancelJob.mutate(job.id)}
                      >
                        <XCircle className="w-4.5 h-4.5" /> Cancelar
                      </Button>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{job.prompt}</p>
                  {(job.product_name || job.product_sku) && (
                    <p className="text-caption leading-[18px] text-muted-foreground mt-0.5">
                      {[job.product_name, job.product_sku].filter(Boolean).join(" · ")}
                    </p>
                  )}
                  {job.error_message && (
                    <p className="text-caption leading-[18px] text-destructive mt-1 flex items-center gap-1">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      {job.error_message}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default MagicUpJobs;
