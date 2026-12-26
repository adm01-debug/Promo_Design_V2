import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { format, formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  ScrollText,
  Download,
  Eye,
  Copy,
  ExternalLink,
  Bell,
  Keyboard,
  SearchX,
  Inbox,
} from "lucide-react";
import { useOrganizations, useOrgMembers } from "@/hooks/use-organization";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import EmptyState from "@/components/EmptyState";
import ErrorState from "@/components/ErrorState";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { toast } from "sonner";
import {
  type AuditAction,
  type AuditEntry,
  useAuditDistinctTables,
  useAuditLog,
} from "../hooks/use-audit-log";
import { AuditFilters } from "../components/AuditFilters";
import { AuditDiffDialog } from "../components/AuditDiffDialog";
import { AuditAlertsManager } from "../components/AuditAlertsManager";
import { AuditSavedViewsMenu, hasActiveFilters } from "../components/AuditSavedViewsMenu";
import { AuditTableSkeleton } from "../components/AuditTableSkeleton";
import { ResultsPagination } from "@/components/ResultsPagination";
import { cn } from "@/lib/utils";
import { useAuditFilters } from "../hooks/use-audit-filters";
import { useAuditShortcuts } from "../hooks/use-audit-shortcuts";
import { useAuditExport } from "../hooks/use-audit-export";
import { Spinner } from "@/components/ui/spinner";
import { PageTitle } from "../../../components/PageHeader";
import PageContainer from "../../../components/PageContainer";
import { actionLabel, tableLabel } from "../lib/audit-labels";

const ACTION_VARIANT: Record<AuditAction, "default" | "secondary" | "destructive"> = {
  INSERT: "default",
  UPDATE: "secondary",
  DELETE: "destructive",
};

/** Resumo curto do que mudou: os nomes dos campos alterados, em texto. */
const resumoAlteracoes = (e: { old_values: unknown; new_values: unknown }): string | null => {
  const asObj = (v: unknown) =>
    v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null;
  const antes = asObj(e.old_values);
  const depois = asObj(e.new_values);
  if (!antes && !depois) return null;
  const campos = Array.from(new Set([...Object.keys(antes ?? {}), ...Object.keys(depois ?? {})]));
  const alterados = campos.filter(
    (k) => JSON.stringify(antes?.[k] ?? null) !== JSON.stringify(depois?.[k] ?? null),
  );
  if (alterados.length === 0) return null;
  const visiveis = alterados.slice(0, 3);
  return `${visiveis.join(", ")}${alterados.length > visiveis.length ? ` +${alterados.length - visiveis.length}` : ""}`;
};

const AuditLogPage = () => {
  const { currentOrgId } = useOrganizations();
  const { user } = useAuth();
  const { members } = useOrgMembers(currentOrgId);
  const { data: tables = [] } = useAuditDistinctTables(currentOrgId);

  const {
    filterState,
    setFilters,
    page,
    setPage,
    irParaPagina,
    pageSize,
    setPageSize,
    hasAnyFilter,
    pageSizeOptions,
  } = useAuditFilters();

  const [selected, setSelected] = useState<AuditEntry | null>(null);
  const [alertsOpen, setAlertsOpen] = useState(false);

  useAuditShortcuts({
    currentOrgId,
    hasAnyFilter,
    setFilters,
    setAlertsOpen,
  });

  const memberOpts = useMemo(
    () =>
      members.map((m) => ({ user_id: m.user_id, label: `${m.user_id.slice(0, 8)}… (${m.role})` })),
    [members],
  );

  const userLabelMap = useMemo(() => {
    const m = new Map<string, string>();
    for (const opt of memberOpts) m.set(opt.user_id, opt.label);
    return m;
  }, [memberOpts]);

  const userLabel = (uid: string | null | undefined) => {
    if (!uid) return "— (sistema)";
    return userLabelMap.get(uid) ?? `${uid.slice(0, 8)}…`;
  };

  const queryFilters = {
    organizationId: currentOrgId,
    from: filterState.from?.toISOString(),
    to: filterState.to?.toISOString(),
    actions: filterState.actions,
    tableName: filterState.tableName,
    userId: filterState.userId,
    recordIdQuery: filterState.recordIdQuery,
    valueKey: filterState.valueKey,
    valueQuery: filterState.valueQuery,
    ipQuery: filterState.ipQuery,
    userAgentQuery: filterState.userAgentQuery,
    page,
    pageSize,
  };

  const { exporting, handleExport } = useAuditExport({
    currentOrgId,
    queryFilters,
    userLabel,
  });

  const {
    data,
    isLoading,
    isFetching,
    isError: logError,
    refetch: refetchLog,
  } = useAuditLog(queryFilters);
  const [loadedPage, setLoadedPage] = useState<number>(page);
  useEffect(() => {
    if (!isFetching) setLoadedPage(page);
  }, [isFetching, page]);
  const isPaginating = isFetching && !isLoading && loadedPage !== page;

  const filtersKey = useMemo(
    () => JSON.stringify({ ...filterState, pageSize }),
    [filterState, pageSize],
  );
  const [appliedFiltersKey, setAppliedFiltersKey] = useState(filtersKey);
  const [isApplyingFilters, setIsApplyingFilters] = useState(false);
  useEffect(() => {
    if (filtersKey === appliedFiltersKey) return;
    const t = window.setTimeout(() => setIsApplyingFilters(true), 120);
    return () => window.clearTimeout(t);
  }, [filtersKey, appliedFiltersKey]);
  useEffect(() => {
    if (!isFetching && filtersKey !== appliedFiltersKey) {
      setAppliedFiltersKey(filtersKey);
      setIsApplyingFilters(false);
    }
  }, [isFetching, filtersKey, appliedFiltersKey]);

  const rawRows = useMemo(() => data?.rows ?? [], [data?.rows]);
  const serverTotal = data?.count ?? 0;

  const needsClientValueFilter =
    filterState.valueQuery.trim().length > 0 && filterState.valueKey.trim().length === 0;
  const rows = useMemo(() => {
    if (!needsClientValueFilter) return rawRows;
    const term = filterState.valueQuery.trim().toLowerCase();
    return rawRows.filter((r) => {
      const oldStr = r.old_values ? JSON.stringify(r.old_values).toLowerCase() : "";
      const newStr = r.new_values ? JSON.stringify(r.new_values).toLowerCase() : "";
      return oldStr.includes(term) || newStr.includes(term);
    });
  }, [rawRows, needsClientValueFilter, filterState.valueQuery]);
  const total = needsClientValueFilter ? rows.length : serverTotal;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  useEffect(() => {
    if (page > 0 && page >= totalPages) setPage(Math.max(0, totalPages - 1));
  }, [page, totalPages, setPage]);

  const copyId = async (id: string) => {
    try {
      await navigator.clipboard.writeText(id);
      toast("ID copiado", { description: id });
    } catch {
      /* noop */
    }
  };

  return (
    <PageContainer variant="largo">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <PageTitle>
            <ScrollText className="w-5 h-5" /> Auditoria
          </PageTitle>
          <p className="text-sm text-muted-foreground">
            Consulte todas as ações da sua organização com filtros avançados.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Tooltip>
            <TooltipTrigger asChild>
              <Badge
                variant="outline"
                className="hidden md:inline-flex items-center gap-1 px-2 font-mono text-caption cursor-help"
                aria-label="Atalhos de teclado disponíveis nesta tela"
              >
                <Keyboard className="h-4 w-4 shrink-0" /> Atalhos
              </Badge>
            </TooltipTrigger>
            <TooltipContent className="text-xs">
              <div className="space-y-1">
                <div>
                  <kbd className="font-mono">/</kbd> focar busca por ID
                </div>
                <div>
                  <kbd className="font-mono">Esc</kbd> limpar filtros
                </div>
                <div>
                  <kbd className="font-mono">g</kbd> depois <kbd className="font-mono">a</kbd> abrir
                  Alertas
                </div>
              </div>
            </TooltipContent>
          </Tooltip>
          {currentOrgId && (
            <AuditSavedViewsMenu
              organizationId={currentOrgId}
              currentFilters={filterState}
              currentPage={page}
              currentPageSize={pageSize}
              onApply={(s, opts) => {
                setFilters(s);
                if (opts?.pageSize) setPageSize(opts.pageSize);
                if (typeof opts?.page === "number" && opts.page > 0) {
                  const nextPage = opts.page;
                  setTimeout(() => setPage(nextPage), 0);
                }
              }}
            />
          )}
          <Button
            onClick={() => setAlertsOpen(true)}
            disabled={!currentOrgId}
            variant="outline"
            size="sm"
            data-testid="audit-alerts-button"
          >
            <Bell className="h-4 w-4 shrink-0" />
            Alertas
          </Button>
          <Button
            onClick={handleExport}
            disabled={exporting || !currentOrgId || total === 0}
            loading={exporting}
            variant="outline"
            size="sm"
            data-testid="audit-export-button"
          >
            <Download className="h-4 w-4 shrink-0" />
            {exporting ? "Exportando…" : "Exportar CSV"}
          </Button>
        </div>
      </div>

      <Card>
        <CardContent className="p-4 space-y-3">
          <AuditFilters
            state={filterState}
            onChange={setFilters}
            tables={tables}
            members={memberOpts}
          />

          <div className="flex items-center gap-3">
            <div className="flex-1">
              <ResultsPagination
                page={page + 1}
                pageSize={pageSize}
                total={total}
                totalPages={totalPages}
                onPageChange={(p) => irParaPagina(p - 1)}
                itemNoun="evento"
                pageSizeOptions={pageSizeOptions}
                onPageSizeChange={setPageSize}
              />
            </div>
            {isLoading && rows.length > 0 && (
              <span
                className="inline-flex items-center gap-2 text-xs text-muted-foreground"
                aria-live="polite"
                data-testid="audit-page-loading"
              >
                <Spinner size="sm" />
                Atualizando…
              </span>
            )}
          </div>

          {!currentOrgId ? (
            <div className="py-12 flex flex-col items-center justify-center text-center gap-2 text-muted-foreground">
              <Inbox className="h-10 w-10 opacity-40" />
              <p className="text-sm">Selecione uma organização para ver a trilha de auditoria.</p>
            </div>
          ) : (isLoading && rows.length === 0) || isPaginating || isApplyingFilters ? (
            <div className="animate-fade-in">
              <AuditTableSkeleton rows={Math.min(pageSize, 8)} />
            </div>
          ) : logError && rows.length === 0 ? (
            <ErrorState
              size="page"
              title="N\u00e3o foi poss\u00edvel carregar a auditoria"
              onRetry={() => void refetchLog()}
            />
          ) : rows.length === 0 && !hasActiveFilters(filterState) ? (
            <EmptyState
              icon={SearchX}
              title="Nenhum evento registrado ainda"
              description="As a\u00e7\u00f5es da equipe aparecem aqui."
            />
          ) : rows.length === 0 ? (
            <EmptyState
              icon={SearchX}
              title={hasAnyFilter ? "Nenhum evento com esses filtros" : "Nenhum evento registrado"}
              description={
                hasAnyFilter
                  ? "Ajuste ou limpe os filtros acima para ver mais eventos."
                  : "As ações da equipe aparecem aqui."
              }
              actionLabel="Limpar filtros"
              onAction={() =>
                setFilters({
                  actions: [],
                  recordIdQuery: "",
                  valueKey: "",
                  valueQuery: "",
                  ipQuery: "",
                  userAgentQuery: "",
                  from: undefined,
                  to: undefined,
                  tableName: undefined,
                  userId: undefined,
                })
              }
            />
          ) : (
            <div
              className={cn(
                "transition-opacity animate-fade-in",
                isLoading && "opacity-60 pointer-events-none",
              )}
              aria-busy={isLoading}
            >
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Quando</TableHead>
                    <TableHead>Usuário</TableHead>
                    <TableHead>Ação</TableHead>
                    <TableHead>Tabela</TableHead>
                    <TableHead>Registro</TableHead>
                    <TableHead className="text-right">Detalhes</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((e) => (
                    <TableRow key={e.id}>
                      <TableCell>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <span className="text-sm">
                              {format(new Date(e.created_at), "dd/MM/yyyy HH:mm:ss")}
                            </span>
                          </TooltipTrigger>
                          <TooltipContent>
                            {formatDistanceToNow(new Date(e.created_at), {
                              addSuffix: true,
                              locale: ptBR,
                            })}
                          </TooltipContent>
                        </Tooltip>
                      </TableCell>
                      <TableCell className="font-mono text-xs">{userLabel(e.user_id)}</TableCell>
                      <TableCell>
                        <Badge variant={ACTION_VARIANT[e.action]} title={e.action}>
                          {actionLabel(e.action)}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs" title={e.table_name}>
                        {tableLabel(e.table_name)}
                      </TableCell>
                      <TableCell>
                        {e.record_id ? (
                          <Button
                            variant="ghost"
                            size="xs"
                            aria-label="Copiar ID do registro"
                            onClick={() => e.record_id && copyId(e.record_id)}
                            className="font-mono text-xs text-muted-foreground hover:text-foreground inline-flex min-h-6 items-center gap-1 coarse:min-h-11"
                            title="Copiar ID"
                          >
                            {e.record_id.slice(0, 8)}… <Copy className="h-4 w-4 shrink-0" />
                          </Button>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="inline-flex items-center gap-1">
                          {(() => {
                            const resumo = resumoAlteracoes(e);
                            return resumo ? (
                              <span
                                className="mr-2 hidden max-w-40 truncate text-caption text-muted-foreground sm:inline"
                                title={`Campos alterados: ${resumo}`}
                              >
                                {resumo}
                              </span>
                            ) : null;
                          })()}
                          <Button size="sm" variant="ghost" asChild>
                            <Link to={`/audit/event/${e.id}`}>
                              <Eye className="h-4 w-4 shrink-0" /> Ver
                            </Link>
                          </Button>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                asChild
                                size="icon"
                                variant="ghost"
                                aria-label="Abrir página completa"
                              >
                                <Link to={`/audit/event/${e.id}`}>
                                  <ExternalLink className="h-4 w-4 shrink-0" />
                                </Link>
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>Abrir página completa</TooltipContent>
                          </Tooltip>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <AuditDiffDialog
        entry={selected}
        userLabel={selected ? userLabel(selected.user_id) : undefined}
        onClose={() => setSelected(null)}
      />

      {currentOrgId && (
        <AuditAlertsManager
          open={alertsOpen}
          onOpenChange={setAlertsOpen}
          organizationId={currentOrgId}
          currentUserId={user?.id}
          tables={tables}
          members={memberOpts}
          prefill={filterState}
        />
      )}
    </PageContainer>
  );
};

export default AuditLogPage;
