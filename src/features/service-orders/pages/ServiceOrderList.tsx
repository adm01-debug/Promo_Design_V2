import { useRef, useState } from "react";
import { useEffect, useMemo } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  FileText,
  Plus,
  Trash2,
  Eye,
  Pencil,
  MoreHorizontal,
  Package,
  Calendar,
  ArrowUpDown,
  Download,
  X,
  Copy,
  Clock,
  ArrowRight,
  XCircle,
} from "lucide-react";
import { ResultsPagination } from "@/components/ResultsPagination";
import { Button } from "@/components/ui/button";
import EmptyState from "@/components/EmptyState";
import ErrorState from "@/components/ErrorState";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import { cn } from "@/lib/utils";
import { format as formatDate } from "date-fns";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  useServiceOrders,
  STATUS_CONFIG,
  getNextStatuses,
  type OsStatus,
  type StoredServiceOrder,
  generateBatchPdf,
  getLogoDataUrl,
} from "@/features/service-orders";
import { toast } from "sonner";
import PdfProgressOverlay, { type PdfProgress } from "@/components/PdfProgressOverlay";
import { formatDateBr, formatNumberBr } from "@/lib/format";
import {
  buildServiceOrderListParams,
  parseServiceOrderListParams,
  hasActiveFilters as hasActiveFiltersFn,
  toDateRangeIso,
} from "@/features/service-orders/lib/list-url-state";
import { isOverdue } from "@/features/service-orders/lib/dashboard-metrics";
import { SearchField } from "@/components/SearchField";
import { Skeleton } from "@/components/ui/skeleton";
import { mensagemErro } from "@/lib/mensagem-erro";
import { FilterChip } from "@/components/FilterChip";
import { Label } from "@/components/ui/label";
import { PageTitle } from "../../../components/PageHeader";
import { plural } from "@/lib/plural";

const PAGE_SIZE = 20;

const STATUS_FILTERS: { value: OsStatus | "all"; label: string }[] = [
  { value: "all", label: "Todas" },
  { value: "aberta", label: "Abertas" },
  { value: "aprovada", label: "Aprovadas" },
  { value: "em_producao", label: "Em produção" },
  { value: "pronta", label: "Prontas" },
  { value: "entregue", label: "Entregues" },
  { value: "concluida", label: "Concluídas" },
  { value: "cancelada", label: "Canceladas" },
];

const ServiceOrderList = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  // Hydrate every filter from URL so deep links restore the exact view.
  const initial = useMemo(() => parseServiceOrderListParams(searchParams), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [search, setSearch] = useState(initial.search);
  const [statusFilter, setStatusFilter] = useState<OsStatus | "all">(initial.statusFilter);
  const [sortDesc, setSortDesc] = useState(initial.sortDesc);
  const [page, setPage] = useState(initial.page);

  const irParaPagina = (p: number) => {
    setPage(p);
    window.scrollTo({ top: 0 });
  };
  const [productQuery, setProductQuery] = useState(initial.productQuery);
  const [dateFrom, setDateFrom] = useState<Date | undefined>(initial.dateFrom);
  const [dateTo, setDateTo] = useState<Date | undefined>(initial.dateTo);
  const [exporting, setExporting] = useState(false);
  const [pdfProgress, setPdfProgress] = useState<PdfProgress | null>(null);
  // Cancelamento do PDF: o overlay fecha na hora; o laço para no próximo passo.
  const pdfAbortRef = useRef<AbortController | null>(null);

  const cancelExportPdf = () => {
    pdfAbortRef.current?.abort();
    pdfAbortRef.current = null;
    setExporting(false);
    setPdfProgress(null);
    toast.info("Geração cancelada");
  };
  const [cancelTarget, setCancelTarget] = useState<StoredServiceOrder | null>(null);

  // Convert local Date -> inclusive day range ISO bounds for the query.
  const { dateFromIso, dateToIso } = useMemo(
    () => toDateRangeIso(dateFrom, dateTo),
    [dateFrom, dateTo],
  );

  // Persist all filters in the URL so refresh/back-button restore the view.
  // We compare against `window.location.search` (not the React Router
  // `searchParams` value) and omit it from deps so a `setSearchParams` call
  // can't re-trigger this effect through identity changes — preventing loops.
  useEffect(() => {
    const next = buildServiceOrderListParams({
      search,
      statusFilter,
      sortDesc,
      page,
      productQuery,
      dateFrom,
      dateTo,
    });
    const desired = next.toString();
    const current = window.location.search.replace(/^\?/, "");
    if (desired === current) return;
    setSearchParams(next, { replace: true });
  }, [search, statusFilter, sortDesc, page, productQuery, dateFrom, dateTo, setSearchParams]);

  const {
    orders: paginated,
    total,
    totalPages,
    isLoading,
    isError,
    isFetching,
    refetch,
    updateStatus,
    deleteOrder,
    addOrder,
  } = useServiceOrders({
    page,
    pageSize: PAGE_SIZE,
    search,
    status: statusFilter,
    sortAsc: !sortDesc,
    productQuery,
    dateFrom: dateFromIso,
    dateTo: dateToIso,
  });

  // Also fetch total unfiltered count for display
  const {
    total: allTotal,
    isLoading: loadingTotal,
    isError: totalError,
    refetch: refetchTotal,
  } = useServiceOrders({ pageSize: 1 });

  // Dataset completo com os mesmos filtros da tela, para o PDF nao truncar em
  // uma unica pagina nem ignorar produto/periodo.
  const {
    orders: allFilteredOrders,
    isLoading: loadingAllFiltered,
    refetch: refetchAllFiltered,
  } = useServiceOrders({
    fetchAll: true,
    search,
    status: statusFilter,
    sortAsc: !sortDesc,
    productQuery,
    dateFrom: dateFromIso,
    dateTo: dateToIso,
  });

  /** Falha sem nada guardado para mostrar: vem antes do estado vazio. */
  const semLista = isError && paginated.length === 0;
  const semTotal = totalError && allTotal === 0;

  // As três consultas caem juntas; refazer só a da lista deixaria o contador e o PDF sem dados.
  const handleRetry = () => {
    void refetch();
    void refetchTotal();
    void refetchAllFiltered();
  };

  const handleChangeStatus = async (id: string, status: OsStatus) => {
    setCancelTarget(null);
    try {
      await updateStatus(id, status);
      toast.success(`Status atualizado para "${STATUS_CONFIG[status].label}"`);
    } catch (err) {
      toast.error(mensagemErro(err, "mudar a situação"));
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteOrder(id);
      toast.success("Ordem de Serviço excluída");
    } catch {
      toast.error("Não foi possível excluir a OS. Tente novamente.");
    }
  };

  const handleDuplicate = async (order: StoredServiceOrder) => {
    try {
      const {
        id: _id,
        osNumber,
        createdAt: _ca,
        updatedAt: _ua,
        status: _st,
        lockVersion: _lv,
        deletedAt: _da,
        ...clonedData
      } = order;
      const newOrder = await addOrder({
        ...clonedData,
        osNumber: `${osNumber}-COPY`,
        observations: `Cópia da OS ${osNumber}. ${clonedData.observations || ""}`,
      });
      toast.success(`OS ${osNumber} duplicada com sucesso!`);
      navigate(`/mockup/service-order?edit=${newOrder.id}`);
    } catch {
      toast.error("Não foi possível duplicar a OS. Tente novamente.");
    }
  };

  const handleExportPdf = async () => {
    setExporting(true);
    const controller = new AbortController();
    pdfAbortRef.current = controller;
    setPdfProgress({ stage: "Buscando OSs", current: 0, total: 0, percent: 0 });
    try {
      const data = allFilteredOrders;
      if (!data || data.length === 0) {
        toast.warning("Nenhuma OS para exportar com os filtros atuais");
        return;
      }
      setPdfProgress({
        stage: "Preparando dados",
        current: data.length,
        total: data.length,
        percent: 3,
      });
      const orders = data.map((row) => ({
        id: row.id,
        osNumber: row.osNumber,
        status: row.status as OsStatus,
        date: row.date,
        deliveryDate: row.deliveryDate ?? "",
        clientName: row.clientName,
        clientCompany: row.clientCompany ?? "",
        clientPhone: row.clientPhone ?? "",
        clientEmail: row.clientEmail ?? "",
        productName: row.productName,
        productSku: row.productSku ?? "",
        productMaterial: row.productMaterial ?? "",
        productColors: row.productColors ?? "",
        technique: row.technique,
        areaName: row.areaName ?? "",
        areaWidth: row.areaWidth ?? "",
        areaHeight: row.areaHeight ?? "",
        areaShape: row.areaShape ?? "",
        artColors: row.artColors ?? "",
        artDpi: row.artDpi ?? "",
        artFile: row.artFile ?? "",
        artFileDataUrl: row.artFileDataUrl ?? "",
        quantity: String(row.quantity),
        observations: row.observations ?? "",
        mockupImageUrl: row.mockupImageUrl ?? "",
        identificacaoCaixa: row.identificacaoCaixa ?? "",
        materialEvento: row.materialEvento ?? false,
        aprovarPrimeiraPeca: row.aprovarPrimeiraPeca ?? false,
        qtdCompra: row.qtdCompra ?? "",
        qtdLiberada: row.qtdLiberada ?? "",
        fazParteKit: row.fazParteKit ?? false,
        gravacaoDetalhe: row.gravacaoDetalhe ?? "",
        artAssetId: row.artAssetId ?? null,
        lockVersion: row.lockVersion ?? 1,
        deletedAt: row.deletedAt,
        createdAt: row.createdAt,
        updatedAt: row.updatedAt,
      }));
      const logo = await getLogoDataUrl().catch(() => undefined);
      const doc = await generateBatchPdf(
        orders,
        { status: statusFilter, search },
        logo,
        (p) => setPdfProgress(p),
        controller.signal,
      );
      const today = new Date().toISOString().slice(0, 10).replace(/-/g, "");
      doc.save(`ordens-servico-${today}.pdf`);
      toast.success(`PDF gerado com ${orders.length} ${orders.length === 1 ? "OS" : "OSs"}`);
    } catch (err) {
      if (!controller.signal.aborted) toast.error(mensagemErro(err, "gerar o PDF"));
    } finally {
      if (pdfAbortRef.current === controller) pdfAbortRef.current = null;
      setExporting(false);
      setPdfProgress(null);
    }
  };

  // Reset page when filters change
  const handleSearch = (v: string) => {
    setSearch(v);
    setPage(1);
  };
  const handleFilterChange = (v: OsStatus | "all") => {
    setStatusFilter(v);
    setPage(1);
  };
  const handleProductChange = (v: string) => {
    setProductQuery(v);
    setPage(1);
  };
  const handleDateFromChange = (d: Date | undefined) => {
    setDateFrom(d);
    setPage(1);
  };
  const handleDateToChange = (d: Date | undefined) => {
    setDateTo(d);
    setPage(1);
  };
  /** True whenever any filter (basic or advanced) is active. */
  const hasActiveFilters = hasActiveFiltersFn({
    search,
    statusFilter,
    sortDesc,
    page,
    productQuery,
    dateFrom,
    dateTo,
  });
  /** Single "Clear filters" entry point — wipes URL params and resets state. */
  const clearAllFilters = () => {
    setSearch("");
    setStatusFilter("all");
    setSortDesc(true);
    setPage(1);
    setProductQuery("");
    setDateFrom(undefined);
    setDateTo(undefined);
    setSearchParams(new URLSearchParams(), { replace: true });
  };

  return (
    <div className="bg-background">
      {/* Header */}
      <div className="lg:sticky lg:top-0 z-sticky bg-card/80 backdrop-blur-xl border-b border-border px-4 md:px-6 py-2">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
          <div>
            <PageTitle>Ordens de Serviço</PageTitle>
            <p className="text-xs text-muted-foreground">
              {isLoading || loadingTotal
                ? "Carregando ordens…"
                : semLista || semTotal
                  ? "Total indisponível"
                  : `${total} de ${plural(allTotal, "ordem", "ordens")}`}
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              className="gap-2"
              onClick={handleExportPdf}
              disabled={exporting || total === 0 || loadingAllFiltered}
            >
              <Download className="w-4.5 h-4.5" />
              Exportar PDF
            </Button>
            <Button size="sm" className="gap-2" onClick={() => navigate("/mockup/service-order")}>
              <Plus className="w-4.5 h-4.5" /> Nova OS
            </Button>
          </div>
        </div>

        <div className="flex flex-col xl:flex-row gap-3">
          <SearchField
            value={search}
            onValueChange={(v) => handleSearch(v)}
            label="Buscar"
            placeholder="Buscar por nº, cliente ou produto…"
            size="sm"
            className="flex-1"
          />
          <div className="flex items-center gap-2">
            <div className="flex w-0 flex-1 gap-2 overflow-x-auto xl:w-auto xl:flex-none xl:overflow-visible">
              {STATUS_FILTERS.map((f) => (
                <FilterChip
                  key={f.value}
                  active={statusFilter === f.value}
                  className="shrink-0"
                  onClick={() => handleFilterChange(f.value)}
                >
                  {f.label}
                </FilterChip>
              ))}
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="shrink-0"
              aria-label={sortDesc ? "Ordenar por data crescente" : "Ordenar por data decrescente"}
              onClick={() => setSortDesc(!sortDesc)}
            >
              <ArrowUpDown className="w-4 h-4 shrink-0" />
            </Button>
          </div>
        </div>

        {/* Advanced filters: product + creation date range — all URL-synced */}
        <div className="flex flex-wrap items-center gap-2 mt-2">
          <div className="flex items-center gap-2">
            <Label htmlFor="lista-produto" className="text-xs text-muted-foreground">
              Produto
            </Label>
            <div className="relative">
              <Package className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-muted-foreground" />
              <Input
                id="lista-produto"
                value={productQuery}
                onChange={(e) => handleProductChange(e.target.value)}
                placeholder="Nome ou SKU…"
                className="h-9 w-full pl-7 lg:w-[200px]"
              />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Label htmlFor="lista-criada-de" className="text-xs text-muted-foreground">
              Criada de
            </Label>
            <Popover>
              <PopoverTrigger asChild id="lista-criada-de">
                <Button
                  variant="outline"
                  size="xs"
                  className={cn(
                    "w-full justify-start text-left font-normal lg:w-[160px]",
                    !dateFrom && "text-muted-foreground",
                  )}
                >
                  <Calendar className="w-4.5 h-4.5 " />
                  {dateFrom ? formatDate(dateFrom, "dd/MM/yyyy") : "Selecionar"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <CalendarComponent
                  mode="single"
                  selected={dateFrom}
                  onSelect={handleDateFromChange}
                  autoFocus
                  className="p-3 pointer-events-auto"
                />
              </PopoverContent>
            </Popover>
          </div>
          <div className="flex items-center gap-2">
            <Label htmlFor="lista-criada-at" className="text-xs text-muted-foreground">
              Criada até
            </Label>
            <Popover>
              <PopoverTrigger asChild id="lista-criada-at">
                <Button
                  variant="outline"
                  size="xs"
                  className={cn(
                    "w-full justify-start text-left font-normal lg:w-[160px]",
                    !dateTo && "text-muted-foreground",
                  )}
                >
                  <Calendar className="w-4.5 h-4.5 " />
                  {dateTo ? formatDate(dateTo, "dd/MM/yyyy") : "Selecionar"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <CalendarComponent
                  mode="single"
                  selected={dateTo}
                  onSelect={handleDateToChange}
                  autoFocus
                  className="p-3 pointer-events-auto"
                />
              </PopoverContent>
            </Popover>
          </div>
          {hasActiveFilters && (
            <Button
              variant="ghost"
              size="xs"
              className="gap-1 text-muted-foreground ml-auto"
              onClick={clearAllFilters}
              title="Remove todos os filtros e limpa a URL"
            >
              <X className="w-4.5 h-4.5" /> Limpar filtros
            </Button>
          )}
        </div>
      </div>

      {/* List */}
      <div className="px-4 md:px-6 pt-3 pb-6 md:pb-20">
        {isLoading ? (
          <div className="space-y-2" role="status" aria-busy="true">
            <span className="sr-only">Carregando</span>
            {Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} className="h-16 rounded-lg" />
            ))}
          </div>
        ) : semLista ? (
          <ErrorState
            size="page"
            title="Não foi possível carregar as ordens de serviço"
            onRetry={handleRetry}
            retrying={isFetching}
          />
        ) : paginated.length === 0 ? (
          allTotal === 0 && !(hasActiveFilters && (loadingTotal || semTotal)) ? (
            <EmptyState
              icon={FileText}
              title="Nenhuma ordem de serviço criada ainda"
              description="Preencha uma OS do zero ou comece por um mockup."
              actionLabel="Nova OS"
              actionPath="/mockup/service-order"
              secondaryLabel="Criar a partir de um mockup"
              secondaryPath="/mockup/new"
            />
          ) : (
            <EmptyState
              icon={FileText}
              title="Nenhuma OS com esses filtros"
              actionLabel="Limpar filtros"
              onAction={clearAllFilters}
            />
          )
        ) : (
          <>
            <div className="space-y-2">
              <AnimatePresence>
                {paginated.map((order) => {
                  const cfg = STATUS_CONFIG[order.status] ?? STATUS_CONFIG.aberta;
                  const nextStatuses = getNextStatuses(order.status);
                  return (
                    <motion.div
                      key={order.id}
                      layout
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="group relative bg-card border border-border rounded-xl px-4 py-2 hover:border-primary/30 transition-colors"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                            <Link
                              to={`/mockup/service-order?edit=${order.id}`}
                              className="font-mono text-sm text-foreground after:absolute after:inset-0 after:rounded-xl hover:underline focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring"
                            >
                              {order.osNumber}
                            </Link>
                            <Badge
                              variant="outline"
                              className={`${cfg.bg} ${cfg.color} border-0 text-caption whitespace-nowrap inline-flex items-center`}
                            >
                              {cfg.icon && (
                                <cfg.icon className=" h-4 w-4 shrink-0" aria-hidden="true" />
                              )}
                              {cfg.label}
                            </Badge>
                          </div>
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                            {isOverdue(order) ? (
                              <span className="inline-flex items-center gap-1 text-xs font-medium text-destructive">
                                <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
                                Atrasada · {formatDateBr(order.deliveryDate)}
                              </span>
                            ) : order.deliveryDate ? (
                              <span className="text-xs text-muted-foreground">
                                Entrega:{" "}
                                <span className="font-medium text-foreground">
                                  {formatDateBr(order.deliveryDate)}
                                </span>
                              </span>
                            ) : null}
                            {order.quantity && (
                              <span>Qtd: {formatNumberBr(Number(order.quantity))}</span>
                            )}
                            <span className="inline-flex items-center gap-1">
                              <Calendar className="h-4 w-4 shrink-0" aria-hidden="true" />
                              {new Date(order.createdAt).toLocaleDateString("pt-BR")}
                            </span>
                          </div>
                          <div className="flex min-w-0 items-center gap-3 text-sm">
                            <span
                              className="flex min-w-0 items-center gap-2"
                              title={order.productName || "Sem produto"}
                            >
                              <Package
                                className="h-4 w-4 shrink-0 text-muted-foreground"
                                aria-hidden="true"
                              />
                              <span className="truncate text-sm text-foreground">
                                {order.productName || "Sem produto"}
                              </span>
                            </span>
                            {order.clientName && (
                              <span
                                className="flex min-w-0 items-center gap-2"
                                title={`${order.clientName}${order.clientCompany ? ` • ${order.clientCompany}` : ""}`}
                              >
                                <FileText
                                  className="h-4 w-4 shrink-0 text-muted-foreground"
                                  aria-hidden="true"
                                />
                                <span className="truncate text-sm text-muted-foreground">
                                  {order.clientName}
                                  {order.clientCompany && ` • ${order.clientCompany}`}
                                </span>
                              </span>
                            )}
                            {order.technique && (
                              <span className="hidden shrink-0 text-sm text-muted-foreground md:inline">
                                {order.technique}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="relative z-10 flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            onClick={() => navigate(`/mockup/service-order?edit=${order.id}`)}
                            aria-label={`Editar OS ${order.osNumber}`}
                          >
                            <Pencil className="w-4.5 h-4.5" />
                          </Button>

                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                aria-label={`Ações da OS ${order.osNumber}`}
                              >
                                <MoreHorizontal className="w-4.5 h-4.5" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
                              <DropdownMenuItem
                                onClick={() => navigate(`/mockup/service-order?edit=${order.id}`)}
                              >
                                <Eye className="w-4.5 h-4.5 " /> Visualizar / Editar
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => handleDuplicate(order)}>
                                <Copy className="w-4.5 h-4.5 " /> Duplicar OS
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              {nextStatuses.length > 0 ? (
                                <>
                                  {nextStatuses.map((s) => (
                                    <DropdownMenuItem
                                      key={s}
                                      onClick={() =>
                                        s === "cancelada"
                                          ? setCancelTarget(order)
                                          : handleChangeStatus(order.id, s)
                                      }
                                    >
                                      {s === "cancelada" ? (
                                        <XCircle className="w-4.5 h-4.5 text-destructive" />
                                      ) : (
                                        <ArrowRight
                                          className={`w-4.5 h-4.5 ${STATUS_CONFIG[s].color}`}
                                        />
                                      )}
                                      {s === "cancelada"
                                        ? "Cancelar OS"
                                        : `Mudar para ${STATUS_CONFIG[s].label}`}
                                    </DropdownMenuItem>
                                  ))}
                                  <DropdownMenuSeparator />
                                </>
                              ) : (
                                <DropdownMenuItem
                                  disabled
                                  className="text-muted-foreground text-xs"
                                >
                                  Sem transições disponíveis
                                </DropdownMenuItem>
                              )}
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <DropdownMenuItem
                                    onSelect={(e) => e.preventDefault()}
                                    className="text-destructive"
                                  >
                                    <Trash2 className="w-4.5 h-4.5 " /> Excluir
                                  </DropdownMenuItem>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>
                                      Excluir OS {order.osNumber}?
                                    </AlertDialogTitle>
                                    <AlertDialogDescription>
                                      Esta ação não pode ser desfeita.
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                    <AlertDialogAction
                                      variant="destructive"
                                      onClick={() => handleDelete(order.id)}
                                    >
                                      Excluir
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <ResultsPagination
                className="mt-6"
                page={page}
                pageSize={PAGE_SIZE}
                total={total}
                totalPages={totalPages}
                onPageChange={irParaPagina}
                itemNoun="ordem"
                itemNounPlural="ordens"
              />
            )}
          </>
        )}
      </div>

      <PdfProgressOverlay
        open={!!pdfProgress}
        title="Gerando PDF consolidado…"
        progress={pdfProgress}
        onCancel={exporting ? cancelExportPdf : undefined}
      />

      <AlertDialog
        open={!!cancelTarget}
        onOpenChange={(aberto) => !aberto && setCancelTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancelar {cancelTarget?.osNumber}?</AlertDialogTitle>
            <AlertDialogDescription>
              A ordem sai da produção. Você ainda poderá consultá-la na lista.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Voltar</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => cancelTarget && handleChangeStatus(cancelTarget.id, "cancelada")}
            >
              Cancelar OS
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default ServiceOrderList;
