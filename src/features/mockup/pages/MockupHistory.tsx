import { motion } from "framer-motion";
import { History, Eye, Package, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import EmptyState from "@/components/EmptyState";
import ErrorState from "@/components/ErrorState";
import { useState, useMemo } from "react";
import { useMockupDrafts } from "../hooks/use-mockup-drafts";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Link, useNavigate } from "react-router-dom";
import { SearchField } from "@/components/SearchField";
import { Skeleton } from "@/components/ui/skeleton";

const MockupHistory = () => {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const { drafts, isLoading, isError, refetch } = useMockupDrafts();

  const filteredDrafts = useMemo(() => {
    return drafts.filter(
      (d) =>
        d.name.toLowerCase().includes(search.toLowerCase()) ||
        d.productName?.toLowerCase().includes(search.toLowerCase()) ||
        d.productSku?.toLowerCase().includes(search.toLowerCase()),
    );
  }, [drafts, search]);

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-display text-title-sm font-semibold md:text-title md:font-semibold text-foreground flex items-center gap-2">
            <History className="w-5 h-5 text-primary" /> Histórico de Mockups
          </h1>
          <p className="text-sm text-muted-foreground">Mockups salvos e rascunhos recentes</p>
        </div>
      </div>

      {/* Search & filters */}
      <div className="flex gap-3 mb-6">
        <SearchField
          value={search}
          onValueChange={(v) => setSearch(v)}
          label="Buscar"
          placeholder="Buscar por produto, SKU ou nome..."
          className="flex-1"
        />
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4" role="status" aria-busy="true">
          <span className="sr-only">Carregando</span>
          <Skeleton key={i} className="aspect-video rounded-lg" />
          <Skeleton key={i} className="aspect-video rounded-lg" />
          <Skeleton key={i} className="aspect-video rounded-lg" />
          <Skeleton key={i} className="aspect-video rounded-lg" />
          <Skeleton key={i} className="aspect-video rounded-lg" />
          <Skeleton key={i} className="aspect-video rounded-lg" />
          <Skeleton key={i} className="aspect-video rounded-lg" />
          <Skeleton key={i} className="aspect-video rounded-lg" />
        </div>
          <p className="text-sm text-muted-foreground">Carregando seu histórico...</p>
        </div>
      ) : isError && drafts.length === 0 ? (
        <ErrorState
          size="page"
          title="Não foi possível carregar seus mockups"
          onRetry={() => void refetch()}
        />
      ) : filteredDrafts.length === 0 ? (
        <div className="rounded-lg border-2 border-dashed border-border">
          {search ? (
            <EmptyState
              icon={Package}
              title="Nenhum mockup com essa busca"
              actionLabel="Limpar filtros"
              onAction={() => setSearch("")}
            />
          ) : (
            <EmptyState
              icon={Package}
              title="Nenhum mockup gerado"
              description="Os mockups que você salvar aparecem aqui."
              actionLabel="Criar mockup"
              actionPath="/mockup/new"
            />
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredDrafts.map((m) => (
            <motion.div
              key={m.id}
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              className="group relative rounded-xl border border-border bg-card overflow-hidden hover:border-primary/40 transition-[color,background-color,border-color,box-shadow,transform,opacity] shadow-card hover:shadow-elevated"
            >
              <div className="aspect-video bg-muted/30 relative flex items-center justify-center overflow-hidden">
                {m.thumbnailUrl ? (
                  <img
                    src={m.thumbnailUrl}
                    alt={m.name}
                    className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-200"
                  />
                ) : (
                  <Package className="w-10 h-10 text-muted-foreground" />
                )}
                <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-black/40 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 [@media(hover:none)]:hidden">
                  <Button
                    variant="secondary"
                    size="xs"
                    className="pointer-events-auto gap-1"
                    onClick={() => navigate(`/mockup/new?draft=${m.id}`)}
                  >
                    <Eye className="w-4.5 h-4.5" /> Editar
                  </Button>
                </div>
              </div>
              <div className="p-4">
                <h3 className="text-sm font-semibold text-foreground line-clamp-2 min-h-10">
                  <Link
                    to={`/mockup/new?draft=${m.id}`}
                    className="after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring"
                    title={m.name}
                  >
                    {m.name}
                  </Link>
                </h3>
                {m.productName && (
                  <p
                    className="text-xs text-muted-foreground mt-1 truncate"
                    title={m.productName ?? undefined}
                  >
                    {m.productName}
                  </p>
                )}
                <div className="flex items-center gap-2 mt-2 text-caption text-muted-foreground">
                  <Clock className="w-4 h-4 shrink-0" />
                  {formatDistanceToNow(new Date(m.updatedAt), { addSuffix: true, locale: ptBR })}
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
};

export default MockupHistory;
