import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FolderOpen, Clock, Trash2, Edit3, Package, Star, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import EmptyState from "@/components/EmptyState";
import ErrorState from "@/components/ErrorState";
import { Link, useNavigate } from "react-router-dom";
import { useMockupDrafts } from "@/features/mockup";
import { toast } from "sonner";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import { formatDateTimeBr } from "@/lib/format";
import { StatCard } from "@/components/StatCard";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { PageTitle } from "../../../components/PageHeader";
import PageContainer from "../../../components/PageContainer";

const MockupDrafts = () => {
  const { drafts, isLoading, isError, refetch, deleteDraft, setTemplate, isSettingTemplate } =
    useMockupDrafts();
  const navigate = useNavigate();
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [busca, setBusca] = useState("");
  const termo = busca.trim().toLowerCase();
  const draftsVisiveis = termo
    ? drafts.filter(
        (d) =>
          d.name.toLowerCase().includes(termo) ||
          (d.productName ?? "").toLowerCase().includes(termo),
      )
    : drafts;
  const templates = drafts.filter((d) => d.isTemplate).length;
  const newest = drafts.reduce<(typeof drafts)[number] | null>((acc, d) => {
    const at = new Date(d.updatedAt).getTime();
    if (Number.isNaN(at)) return acc;
    return !acc || at > new Date(acc.updatedAt).getTime() ? d : acc;
  }, null);
  const lastSaved = newest
    ? formatDistanceToNow(new Date(newest.updatedAt), { locale: ptBR, addSuffix: true })
    : null;

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await deleteDraft(deleteId);
      toast.success("Rascunho excluído!");
    } catch {
      toast.error("Não foi possível excluir o rascunho. Tente novamente.");
    }
    setDeleteId(null);
  };

  const handleToggleTemplate = async (d: (typeof drafts)[number]) => {
    try {
      await setTemplate(d.id, !d.isTemplate);
      toast.success(d.isTemplate ? "Removido dos templates." : "Promovido a template!");
    } catch {
      toast.error("Não foi possível atualizar o modelo. Tente novamente.");
    }
  };

  return (
    <PageContainer variant="largo">
      <div className="flex items-center justify-between mb-6">
        <div>
          <PageTitle>Rascunhos</PageTitle>
          <p className="text-sm text-muted-foreground">
            {isError && drafts.length === 0
              ? "—"
              : `${drafts.length} ${drafts.length === 1 ? "rascunho salvo" : "rascunhos salvos"}`}{" "}
            {isError && drafts.length === 0 ? "" : "na nuvem"}
          </p>
        </div>
        <Button asChild className="text-sm">
          <Link to="/mockup/new">Novo Mockup</Link>
        </Button>
      </div>

      {isLoading ? (
        <div
          className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-4"
          role="status"
          aria-busy="true"
        >
          <span className="sr-only">Carregando</span>
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="aspect-video rounded-lg" />
          ))}
        </div>
      ) : isError && drafts.length === 0 ? (
        <ErrorState
          size="page"
          title="Não foi possível carregar seus mockups"
          onRetry={() => void refetch()}
        />
      ) : drafts.length === 0 ? (
        <div className="rounded-lg border-2 border-dashed border-border">
          <EmptyState
            icon={FolderOpen}
            title="Nenhum rascunho"
            description="Seus mockups serão salvos automaticamente aqui."
            actionLabel="Criar mockup"
            actionPath="/mockup/new"
          />
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            <StatCard
              inline
              label="Rascunhos salvos"
              value={isLoading ? <Skeleton className="h-8 w-12" /> : drafts.length}
            />
            <StatCard
              inline
              label="Templates"
              value={isLoading ? <Skeleton className="h-8 w-12" /> : templates}
            />
            <StatCard inline label="Último salvo" value={lastSaved} />
          </div>
          <div className="relative max-w-sm">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              type="search"
              className="pl-9"
              placeholder="Buscar rascunho por nome ou produto"
              aria-label="Buscar rascunho por nome ou produto"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
            />
          </div>
          {draftsVisiveis.length === 0 ? (
            <div className="rounded-lg border-2 border-dashed border-border">
              <EmptyState
                icon={Search}
                title="Nenhum rascunho encontrado"
                description={`Nenhum rascunho corresponde a "${busca.trim()}". Limpe a busca para ver todos.`}
                actionLabel="Limpar busca"
                onAction={() => setBusca("")}
              />
            </div>
          ) : (
            <div className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-4">
              <AnimatePresence>
                {draftsVisiveis.map((draft) => (
                  <motion.div
                    key={draft.id}
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="rounded-xl border border-border bg-card overflow-hidden group hover:border-primary/40 transition-colors"
                  >
                    <div className="aspect-video bg-muted/30 relative flex items-center justify-center overflow-hidden">
                      {draft.thumbnailUrl ? (
                        <img
                          src={draft.thumbnailUrl}
                          alt={draft.name}
                          className="w-full h-full object-contain"
                        />
                      ) : (
                        <Package className="w-8 h-8 text-muted-foreground" />
                      )}
                      {draft.isTemplate && (
                        <span className="absolute top-2 left-2 flex items-center gap-1 bg-black/60 text-white font-medium px-2 .5 rounded-md">
                          <Star className="w-4 h-4 shrink-0" /> Template
                        </span>
                      )}
                    </div>
                    <div className="p-4">
                      <h2
                        className="text-sm font-semibold text-foreground line-clamp-2 min-h-10"
                        title={draft.name}
                      >
                        {draft.name}
                      </h2>
                      {draft.productName && (
                        <p
                          className="text-caption text-muted-foreground line-clamp-2 truncate"
                          title={draft.productName}
                        >
                          {draft.productName}
                        </p>
                      )}
                      <div className="flex items-center gap-1 mt-1 text-xs text-muted-foreground">
                        <Clock className="w-4 h-4 shrink-0" />
                        <span title={formatDateTimeBr(draft.updatedAt)}>
                          {formatDistanceToNow(new Date(draft.updatedAt), {
                            addSuffix: true,
                            locale: ptBR,
                          })}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-1 mt-2 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity">
                        <Button
                          variant="ghost"
                          size="xs"
                          className="gap-1"
                          onClick={() => navigate(`/mockup/new?draft=${draft.id}`)}
                        >
                          <Edit3 className="w-4 h-4 shrink-0" /> Editar
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label="Usar como modelo"
                          title={
                            draft.isTemplate ? "Deixar de usar como modelo" : "Usar como modelo"
                          }
                          disabled={isSettingTemplate}
                          onClick={() => void handleToggleTemplate(draft)}
                          aria-pressed={draft.isTemplate}
                        >
                          <Star
                            className={`w-4 h-4 ${draft.isTemplate ? "fill-primary text-primary" : ""}`}
                          />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                          aria-label={`Excluir rascunho ${draft.name}`}
                          title="Excluir rascunho"
                          onClick={() => setDeleteId(draft.id)}
                        >
                          <Trash2 className="w-4 h-4 shrink-0" />
                        </Button>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </div>
      )}

      <AlertDialog open={!!deleteId} onOpenChange={(o) => !o && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Excluir o rascunho "{drafts.find((d) => d.id === deleteId)?.name}"?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Confirma a exclusão deste rascunho seu? Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={handleDelete}>
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </PageContainer>
  );
};

export default MockupDrafts;
