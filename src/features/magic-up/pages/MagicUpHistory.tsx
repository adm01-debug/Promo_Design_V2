import { useState, useMemo, useEffect, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  History,
  Heart,
  Eye,
  Trash2,
  Calendar,
  X,
  SlidersHorizontal,
  TrendingUp,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import EmptyState from "@/components/EmptyState";
import { Skeleton } from "@/components/ui/skeleton";
import ErrorState from "@/components/ErrorState";
import { format } from "date-fns";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { useMagicUpHistory, type MagicUpHistoryItem } from "@/features/magic-up";
import DownloadMenu from "@/features/magic-up/components/DownloadMenu";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import {
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  CartesianGrid,
} from "recharts";
import MagicUpHistoryDetail from "@/features/magic-up/components/MagicUpHistoryDetail";
import { chartTick, chartTooltip } from "@/lib/chart-theme";
import { SearchField } from "@/components/SearchField";
import { CHART_COLORS } from "@/lib/chart-colors";
import { StatCard } from "@/components/StatCard";
import { Label } from "@/components/ui/label";
import { PageTitle } from "../../../components/PageHeader";

const MagicUpHistory = () => {
  const { items, isLoading, isError, refetch, toggleFavorite, deleteItem } = useMagicUpHistory();
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState(() => searchParams.get("q") ?? "");
  const [filterFavorites, setFilterFavorites] = useState<boolean>(
    () => searchParams.get("fav") === "1",
  );
  const [filterProduct, setFilterProduct] = useState<string | null>(
    () => searchParams.get("product") ?? null,
  );
  const [dateFrom, setDateFrom] = useState<Date | undefined>(() => {
    const v = searchParams.get("from");
    if (!v) return undefined;
    const d = new Date(`${v}T00:00:00`);
    return isNaN(d.getTime()) ? undefined : d;
  });
  const [dateTo, setDateTo] = useState<Date | undefined>(() => {
    const v = searchParams.get("to");
    if (!v) return undefined;
    const d = new Date(`${v}T00:00:00`);
    return isNaN(d.getTime()) ? undefined : d;
  });
  // Open the filters panel automatically when the URL already has product/date filters.
  const [showFilters, setShowFilters] = useState(
    () =>
      searchParams.get("filters") === "1" ||
      !!(searchParams.get("product") || searchParams.get("from") || searchParams.get("to")),
  );
  const [selectedItem, setSelectedItem] = useState<MagicUpHistoryItem | null>(null);

  // Keep URL in sync with all filter state.
  //
  // We deliberately build the *desired* params from state alone (no `searchParams`
  // in the deps) and compare against the live `window.location.search`. This avoids
  // a feedback loop where a `setSearchParams` call would yield a new `searchParams`
  // identity and re-trigger the effect even when the serialized value is identical.
  useEffect(() => {
    const next = new URLSearchParams();
    if (filterFavorites) next.set("fav", "1");
    const q = search.trim();
    if (q) next.set("q", q);
    if (filterProduct) next.set("product", filterProduct);
    if (dateFrom) next.set("from", format(dateFrom, "yyyy-MM-dd"));
    if (dateTo) next.set("to", format(dateTo, "yyyy-MM-dd"));
    // Persist panel open state only when no other filter implies it,
    // so links like ?filters=1 reopen the panel even when empty.
    if (showFilters && !filterProduct && !dateFrom && !dateTo) next.set("filters", "1");
    const desired = next.toString();
    const current = window.location.search.replace(/^\?/, "");
    if (desired === current) return;
    setSearchParams(next, { replace: true });
  }, [filterFavorites, search, filterProduct, dateFrom, dateTo, showFilters, setSearchParams]);

  // Hidrata o estado a partir da URL quando ela muda externamente (back/forward,
  // links compartilhados). Compara campo a campo para só atualizar o que mudou —
  // evita re-renders desnecessários e loop com o effect inverso (state → URL),
  // que já tem guarda baseada em string (`desired === current`).
  useEffect(() => {
    const urlFav = searchParams.get("fav") === "1";
    const urlSearch = searchParams.get("q") ?? "";
    const urlProduct = searchParams.get("product");
    const urlFromRaw = searchParams.get("from");
    const urlToRaw = searchParams.get("to");
    const urlFilters = searchParams.get("filters") === "1";

    if (urlFav !== filterFavorites) setFilterFavorites(urlFav);
    if (urlSearch !== search) setSearch(urlSearch);
    if ((urlProduct ?? null) !== (filterProduct ?? null)) setFilterProduct(urlProduct);

    const parseDate = (v: string | null): Date | undefined => {
      if (!v) return undefined;
      const d = new Date(`${v}T00:00:00`);
      return isNaN(d.getTime()) ? undefined : d;
    };
    const nextFrom = parseDate(urlFromRaw);
    const nextTo = parseDate(urlToRaw);
    const sameDate = (a?: Date, b?: Date) =>
      (!a && !b) || (!!a && !!b && a.getTime() === b.getTime());
    if (!sameDate(nextFrom, dateFrom)) setDateFrom(nextFrom);
    if (!sameDate(nextTo, dateTo)) setDateTo(nextTo);

    const shouldShow = urlFilters || !!(urlProduct || urlFromRaw || urlToRaw);
    if (shouldShow && !showFilters) setShowFilters(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const clearFavoritesFilter = useCallback(() => setFilterFavorites(false), []);

  const productNames = useMemo(
    () => Array.from(new Set(items.flatMap((i) => (i.productName ? [i.productName] : [])))).sort(),
    [items],
  );

  const filtered = useMemo(
    () =>
      items.filter((item) => {
        if (filterFavorites && !item.favorite) return false;
        if (filterProduct && item.productName !== filterProduct) return false;
        if (search) {
          const q = search.toLowerCase();
          if (
            !item.prompt.toLowerCase().includes(q) &&
            !item.productName?.toLowerCase().includes(q) &&
            !item.productSku?.toLowerCase().includes(q)
          )
            return false;
        }
        if (dateFrom && new Date(item.createdAt) < dateFrom) return false;
        if (dateTo) {
          const end = new Date(dateTo);
          end.setHours(23, 59, 59);
          if (new Date(item.createdAt) > end) return false;
        }
        return true;
      }),
    [items, search, filterFavorites, filterProduct, dateFrom, dateTo],
  );

  const [confirmDelete, setConfirmDelete] = useState<MagicUpHistoryItem | null>(null);
  const handleDelete = (id: string) => {
    const alvo = items.find((i) => i.id === id) ?? null;
    setConfirmDelete(alvo);
  };
  const confirmarExclusao = () => {
    const alvo = confirmDelete;
    setConfirmDelete(null);
    if (!alvo) return;
    deleteItem(alvo.id);
    if (selectedItem?.id === alvo.id) setSelectedItem(null);
  };
  /** Resets every filter and clears all related URL params in one shot. */
  const clearFilters = () => {
    setFilterFavorites(false);
    setFilterProduct(null);
    setDateFrom(undefined);
    setDateTo(undefined);
    setSearch("");
    // Wipe any leftover query params (fav, q, product, from, to) immediately —
    // the sync effect would do it, but doing it here keeps the URL change atomic
    // with the click and avoids a 1-frame stale URL.
    setSearchParams(new URLSearchParams(), { replace: true });
  };
  const hasActiveFilters = !!(filterFavorites || filterProduct || dateFrom || dateTo || search);

  const styleChartData = useMemo(() => {
    const map: Record<string, number> = {};
    items.forEach((i) => {
      const s = i.style || "Padrão";
      map[s] = (map[s] || 0) + 1;
    });
    return Object.entries(map).map(([name, value]) => ({ name, value }));
  }, [items]);

  const dailyChartData = useMemo(() => {
    const map: Record<string, number> = {};
    const now = new Date();
    for (let d = 13; d >= 0; d--) {
      const date = new Date(now);
      date.setDate(now.getDate() - d);
      map[format(date, "dd/MM")] = 0;
    }
    items.forEach((i) => {
      const key = format(new Date(i.createdAt), "dd/MM");
      if (key in map) map[key]++;
    });
    return Object.entries(map).map(([day, count]) => ({ day, count }));
  }, [items]);

  const favCount = items.filter((i) => i.favorite).length;

  return (
    <>
      <ConfirmDialog
        open={!!confirmDelete}
        onOpenChange={(aberto) => {
          if (!aberto) setConfirmDelete(null);
        }}
        title={
          confirmDelete
            ? `Excluir a imagem de ${confirmDelete.productName ?? "sem produto"}?`
            : "Excluir esta imagem?"
        }
        description={
          confirmDelete
            ? `${confirmDelete.productName ?? "Sem produto"}, gerada em ${format(new Date(confirmDelete.createdAt), "dd/MM/yyyy")}. Não dá para desfazer.`
            : ""
        }
        confirmLabel="Excluir"
        variant="destructive"
        onConfirm={confirmarExclusao}
      />
      <div className="h-[calc(100dvh-var(--app-topbar))] flex flex-col">
        <div className="h-12 bg-surface-1 border-b border-border flex items-center justify-between px-4 md:px-6 shrink-0">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-primary" />
            <PageTitle>Histórico</PageTitle>
            <span className="text-muted-foreground bg-surface-2 px-2 .5 rounded">
              {filtered.length} de {items.length}
            </span>
          </div>
          {hasActiveFilters && (
            <Button
              variant="ghost"
              size="sm"
              className="text-xs gap-1 text-muted-foreground"
              onClick={clearFilters}
            >
              <X className="w-4 h-4 shrink-0" /> Limpar filtros
            </Button>
          )}
        </div>

        {/* Analytics */}
        {items.length > 0 && (
          <div className="px-4 py-2 border-b border-border">
            <div className="mb-2 grid grid-cols-3 gap-3">
              <StatCard
                index={0}
                value={isLoading ? <Skeleton className="h-8 w-12" /> : items.length}
                label="Total geradas"
                inline
              />
              <StatCard
                index={1}
                value={isLoading ? <Skeleton className="h-8 w-12" /> : favCount}
                label="Favoritas"
                inline
              />
              <StatCard
                index={2}
                value={isLoading ? <Skeleton className="h-8 w-12" /> : productNames.length}
                label="Produtos"
                inline
              />
            </div>
            <div
              className={`hidden md:grid gap-3 ${styleChartData.length > 1 ? "md:grid-cols-2" : ""}`}
            >
              <div className="rounded-lg border border-border bg-card px-3 py-2">
                <h3 className="text-section font-semibold text-muted-foreground uppercase mb-2 flex items-center gap-2">
                  <TrendingUp className="w-4.5 h-4.5 text-primary" /> Gerações (14 dias)
                </h3>
                <ResponsiveContainer width="100%" height={64}>
                  <AreaChart data={dailyChartData}>
                    <defs>
                      <linearGradient id="magicGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="hsl(var(--border))"
                      vertical={false}
                    />
                    <XAxis dataKey="day" tick={chartTick} axisLine={false} tickLine={false} />
                    <YAxis
                      allowDecimals={false}
                      tick={chartTick}
                      axisLine={false}
                      tickLine={false}
                      width={20}
                    />
                    <Tooltip {...chartTooltip} />
                    <Area
                      type="monotone"
                      dataKey="count"
                      name="Gerações"
                      stroke="hsl(var(--primary))"
                      fill="url(#magicGrad)"
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
              {styleChartData.length > 0 && (
                <div className="rounded-lg border border-border bg-card px-3 py-2">
                  <h3 className="text-section font-semibold text-muted-foreground uppercase mb-2">
                    Por Estilo
                  </h3>
                  <div className="flex items-center gap-4">
                    <div className="h-16 w-16 shrink-0">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={styleChartData}
                            cx="50%"
                            cy="50%"
                            innerRadius={16}
                            outerRadius={28}
                            paddingAngle={3}
                            dataKey="value"
                            stroke="none"
                          >
                            {styleChartData.map((_, i) => (
                              <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                            ))}
                          </Pie>
                          <Tooltip {...chartTooltip} />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="flex flex-wrap gap-x-3 gap-y-1">
                      {styleChartData.map((d, i) => (
                        <span
                          key={d.name}
                          className="flex items-center gap-1 text-xs text-muted-foreground"
                        >
                          <span
                            className="w-2 h-2 rounded-full"
                            style={{ background: CHART_COLORS[i % CHART_COLORS.length] }}
                          />
                          {d.name}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Filters */}
        <div className="px-4 py-2 border-b border-border space-y-2 shrink-0">
          <div className="flex gap-3">
            <SearchField
              value={search}
              onValueChange={(v) => setSearch(v)}
              label="Buscar"
              placeholder="Buscar por prompt, produto ou SKU…"
              size="sm"
              className="flex-1"
            />
            <div className="flex items-center gap-1">
              <Button
                variant={filterFavorites ? "default" : "outline"}
                size="sm"
                className="gap-2 text-xs"
                aria-pressed={filterFavorites}
                onClick={() => setFilterFavorites((v) => !v)}
              >
                <Heart className={`w-4.5 h-4.5 ${filterFavorites ? "fill-current" : ""}`} />{" "}
                Favoritos
              </Button>
              {filterFavorites && (
                <Button
                  variant="ghost"
                  size="xs"
                  className="p-0 text-muted-foreground hover:text-foreground"
                  onClick={clearFavoritesFilter}
                  title='Limpar filtro "Somente favoritos"'
                  aria-label='Limpar filtro "Somente favoritos"'
                >
                  <X className="w-4.5 h-4.5" />
                </Button>
              )}
            </div>
            <Button
              variant={showFilters ? "default" : "outline"}
              size="sm"
              className="gap-2 text-xs"
              onClick={() => setShowFilters(!showFilters)}
            >
              <SlidersHorizontal className="w-4.5 h-4.5" /> Filtros
            </Button>
          </div>
          <AnimatePresence>
            {showFilters && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden"
              >
                <div className="flex gap-3 flex-wrap pt-1">
                  <div>
                    <Label
                      htmlFor="historico-produto"
                      className="text-caption text-muted-foreground uppercase block mb-1"
                    >
                      Produto
                    </Label>
                    <Select
                      value={filterProduct || "todos"}
                      onValueChange={(v) => setFilterProduct(v === "todos" ? null : v)}
                    >
                      <SelectTrigger
                        className="min-w-[180px]"
                        aria-label="Filtrar por produto"
                        id="historico-produto"
                      >
                        <SelectValue placeholder="Todos os produtos" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="todos">Todos os produtos</SelectItem>
                        {productNames.map((name) => (
                          <SelectItem key={name} value={name}>
                            {name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label
                      htmlFor="historico-data-in-cio"
                      className="text-caption text-muted-foreground uppercase block mb-1"
                    >
                      Data início
                    </Label>
                    <Popover>
                      <PopoverTrigger asChild id="historico-data-in-cio">
                        <Button
                          variant="outline"
                          size="sm"
                          className={cn(
                            "w-[160px] justify-start text-left text-xs font-normal",
                            !dateFrom && "text-muted-foreground",
                          )}
                        >
                          <Calendar className="w-4.5 h-4.5 " />
                          {dateFrom ? format(dateFrom, "dd/MM/yyyy") : "Selecionar"}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <CalendarComponent
                          mode="single"
                          selected={dateFrom}
                          onSelect={setDateFrom}
                          autoFocus
                          className={cn("p-3 pointer-events-auto")}
                        />
                      </PopoverContent>
                    </Popover>
                  </div>
                  <div>
                    <Label
                      htmlFor="historico-data-fim"
                      className="text-caption text-muted-foreground uppercase block mb-1"
                    >
                      Data fim
                    </Label>
                    <Popover>
                      <PopoverTrigger asChild id="historico-data-fim">
                        <Button
                          variant="outline"
                          size="sm"
                          className={cn(
                            "w-[160px] justify-start text-left text-xs font-normal",
                            !dateTo && "text-muted-foreground",
                          )}
                        >
                          <Calendar className="w-4.5 h-4.5 " />
                          {dateTo ? format(dateTo, "dd/MM/yyyy") : "Selecionar"}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <CalendarComponent
                          mode="single"
                          selected={dateTo}
                          onSelect={setDateTo}
                          autoFocus
                          className={cn("p-3 pointer-events-auto")}
                        />
                      </PopoverContent>
                    </Popover>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Content */}
        <div className="flex-1 flex overflow-hidden">
          <div className="flex-1 overflow-auto p-4">
            {isError ? (
              <ErrorState
                size="page"
                title="Não foi possível carregar o histórico"
                onRetry={() => void refetch()}
              />
            ) : isLoading && items.length === 0 ? (
              <div
                className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-4"
                role="status"
                aria-busy="true"
              >
                <span className="sr-only">Carregando</span>
                {Array.from({ length: 8 }).map((_, i) => (
                  <Skeleton key={i} className="aspect-square rounded-lg" />
                ))}
              </div>
            ) : filtered.length === 0 ? (
              items.length === 0 ? (
                <EmptyState
                  icon={History}
                  title="Nenhuma geração ainda"
                  description="Suas imagens geradas com IA aparecerão aqui."
                  actionLabel="Gerar imagem"
                  actionPath="/magicup/generate"
                />
              ) : (
                <EmptyState
                  icon={History}
                  title="Nenhuma imagem com esses filtros"
                  actionLabel="Limpar filtros"
                  onAction={clearFilters}
                />
              )
            ) : (
              <div className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-4">
                {filtered.map((item, i) => (
                  <motion.div
                    key={item.id}
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: i * 0.03 }}
                    className={`rounded-xl border overflow-hidden group relative transition-[color,background-color,border-color,box-shadow,transform,opacity] ${selectedItem?.id === item.id ? "border-primary shadow-elevated bg-card" : "border-border bg-card hover:border-primary/40"}`}
                    role="button"
                    tabIndex={0}
                    aria-label={`Ver detalhes da imagem ${item.productName ?? item.style ?? ""}`.trim()}
                    onClick={() => setSelectedItem(item)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setSelectedItem(item);
                      }
                    }}
                  >
                    <div className="aspect-square bg-surface-2 relative flex items-center justify-center">
                      <img
                        src={item.imageUrl}
                        alt={`Imagem gerada${item.productName ? ` para ${item.productName}` : ""}${item.style ? ` no estilo ${item.style}` : ""}`}
                        className="w-full h-full object-cover"
                        loading="lazy"
                      />
                      <div className="absolute inset-0 z-10 flex items-center justify-center gap-2 bg-black/40 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 [@media(hover:none)]:bg-black/10 [@media(hover:none)]:opacity-100">
                        <Button
                          variant="ghost"
                          size="xs"
                          className="text-white p-0"
                          aria-label="Ver detalhes"
                          onClick={() => setSelectedItem(item)}
                        >
                          <Eye className="w-4 h-4 shrink-0" />
                        </Button>
                        <span>
                          <DownloadMenu imageUrl={item.imageUrl} fileName={`magicup-${item.id}`} />
                        </span>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          className={`p-0 ${item.favorite ? "text-accent" : "text-white"}`}
                          onClick={() => toggleFavorite(item.id)}
                        >
                          <Heart className={`w-4 h-4 ${item.favorite ? "fill-current" : ""}`} />
                        </Button>
                        <Button
                          aria-label="Excluir imagem"
                          title="Excluir imagem"
                          variant="ghost"
                          size="xs"
                          className="text-white p-0 hover:text-destructive"
                          onClick={() => handleDelete(item.id)}
                        >
                          <Trash2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                        </Button>
                      </div>
                      <div className="pointer-events-none absolute top-2 left-2 z-10 flex gap-1">
                        {item.favorite && (
                          <span className="inline-flex items-center gap-1 rounded-sm bg-background/90 px-2 py-0.5 text-xs font-medium text-foreground">
                            <Heart className="h-4 w-4 fill-accent text-accent" aria-hidden="true" />
                            Favorito
                          </span>
                        )}
                        {item.style && (
                          <span className="inline-flex items-center gap-1 rounded-sm bg-background/90 px-2 py-0.5 text-xs font-medium text-foreground">
                            {item.style}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="p-3">
                      {item.productName && (
                        <p
                          className="text-caption text-primary mb-1 line-clamp-2"
                          title={item.productName}
                        >
                          {item.productName}
                        </p>
                      )}
                      <p className="text-xs text-muted-foreground line-clamp-2">{item.prompt}</p>
                      <p className="text-caption text-muted-foreground mt-2 ">
                        {format(new Date(item.createdAt), "dd/MM/yyyy HH:mm")}
                      </p>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
          <AnimatePresence>
            {selectedItem && (
              <MagicUpHistoryDetail
                item={selectedItem}
                onClose={() => setSelectedItem(null)}
                onToggleFavorite={toggleFavorite}
                onDelete={handleDelete}
              />
            )}
          </AnimatePresence>
        </div>
      </div>
    </>
  );
};

export default MagicUpHistory;
