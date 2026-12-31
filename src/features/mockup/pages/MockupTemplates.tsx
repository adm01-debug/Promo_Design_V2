import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { LayoutTemplate, Clock, Copy, Archive, Package, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import EmptyState from "@/components/EmptyState";
import ErrorState from "@/components/ErrorState";
import { useNavigate } from "react-router-dom";
import { useMockupDrafts } from "@/features/mockup";
import { gravarRascunho } from "@/features/mockup/hooks/use-mockup-drafts";
import { useAuth } from "@/hooks/use-auth";
import { useOrganizations } from "@/hooks/use-organization";
import { toast } from "sonner";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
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
import { SearchField } from "@/components/SearchField";
import { Skeleton } from "@/components/ui/skeleton";
import { PageTitle } from "../../../components/PageHeader";
import PageContainer from "../../../components/PageContainer";
import { useUrlFilters } from "@/hooks/use-url-filters";

/** Templates de mockup salvos — reuso de configurações/arte pronta. */
const FILTRO_DE_BUSCA_MOCKUPTEMPLATES = { q: "" };

const MockupTemplates = () => {
  const navigate = useNavigate();
  const { drafts, isLoading, isError, refetch, deleteDraft } = useMockupDrafts();
  const { user } = useAuth();
  const { currentOrgId } = useOrganizations();
  const [filtros, mudarFiltros] = useUrlFilters(FILTRO_DE_BUSCA_MOCKUPTEMPLATES);
  const search = filtros.q;
  const setSearch = (v: string) => mudarFiltros({ q: v });
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const templates = useMemo(() => {
    return drafts
      .filter((d) => d.isTemplate)
      .filter((d) => {
        const q = search.toLowerCase();
        return (
          d.name.toLowerCase().includes(q) ||
          d.productName?.toLowerCase().includes(q) ||
          d.productSku?.toLowerCase().includes(q)
        );
      });
  }, [drafts, search]);

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await deleteDraft(deleteId);
      toast.success("Modelo arquivado!");
    } catch {
      toast.error("Não foi possível arquivar o modelo. Tente novamente.");
    }
    setDeleteId(null);
  };

  const handleUse = (id: string) => navigate(`/mockup/new?draft=${id}`);

  const [clonando, setClonando] = useState<string | null>(null);
  const { fetchDraft } = useMockupDrafts();

  const handleClone = async (id: string) => {
    const src = drafts.find((d) => d.id === id);
<<<<<<< HEAD
    if (!src) return;
    if (!user) {
      toast.error("Entre para duplicar um modelo.");
      return;
    }
    try {
      await gravarRascunho(
        {
          name: `${src.name} (cópia)`,
          productName: src.productName,
          productSku: src.productSku,
          thumbnailUrl: src.thumbnailUrl,
          editorState: src.editorState ?? undefined,
          // A cópia do modelo nasce rascunho comum: sem isso o `editorState`
          // clonado carrega o selo de template e a biblioteca junta duplicatas.
          isTemplate: false,
        },
        { userId: user.id, organizationId: currentOrgId },
      );
=======
    if (!src || clonando) return;
    setClonando(id);
    try {
      // A lista nao traz `editor_state`: sem buscar o modelo completo, a copia
      // nascia sem logo nem posicoes.
      const completo = await fetchDraft(id);
      await saveDraft({
        name: `${src.name} (cópia)`,
        productName: src.productName,
        productSku: src.productSku,
        thumbnailUrl: src.thumbnailUrl,
        editorState: completo?.editorState ?? undefined,
        // A cópia do modelo nasce rascunho comum: sem isso o `editorState`
        // clonado carrega o selo de template e a biblioteca junta duplicatas.
        isTemplate: false,
      });
>>>>>>> 42e2b3d2b (fix(mockup): rascunho salvo abre com a arte e nao grava por cima)
      toast.success("Cópia criada em seus rascunhos.");
      navigate("/mockup/drafts");
    } catch {
      toast.error("Não foi possível duplicar o modelo. Tente novamente.");
    } finally {
      setClonando(null);
    }
  };

  return (
    <PageContainer variant="largo">
      <div className="flex items-center justify-between mb-6">
        <div>
          <PageTitle>
            <LayoutTemplate className="w-5 h-5 text-primary" /> Templates
          </PageTitle>
          <p className="text-sm text-muted-foreground">
            Reuse configurações e artes prontas para novos pedidos
          </p>
        </div>
      </div>

      <div className="flex gap-3 mb-6">
        <SearchField
          value={search}
          onValueChange={(v) => setSearch(v)}
          label="Buscar"
          placeholder="Buscar por produto, SKU ou nome…"
          className="flex-1"
        />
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
      ) : templates.length === 0 ? (
        <div className="rounded-lg border-2 border-dashed border-border">
          {search ? (
            <EmptyState
              icon={LayoutTemplate}
              title="Nenhum modelo com essa busca"
              actionLabel="Limpar filtros"
              onAction={() => setSearch("")}
            />
          ) : (
            <EmptyState
              icon={LayoutTemplate}
              title="Nenhum modelo salvo"
              description="No Studio, use o botão Salvar como modelo para transformar um mockup pronto em modelo."
              actionLabel="Criar mockup"
              actionPath="/mockup/new"
            />
          )}
        </div>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-4">
          <AnimatePresence>
            {templates.map((t) => (
              <motion.div
                key={t.id}
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="rounded-xl border border-border bg-card overflow-hidden group hover:border-primary/40 transition-[color,background-color,border-color,box-shadow,transform,opacity] cursor-pointer shadow-card hover:shadow-elevated"
                onClick={() => handleUse(t.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    handleUse(t.id);
                  }
                }}
              >
                <div className="aspect-video bg-muted/30 relative flex items-center justify-center overflow-hidden">
                  {t.thumbnailUrl ? (
                    <img
                      src={t.thumbnailUrl}
                      alt={t.name}
                      className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-200"
                    />
                  ) : (
                    <Package className="w-10 h-10 text-muted-foreground" />
                  )}
                  <div className="absolute top-2 left-2 flex items-center gap-1 bg-black/60 text-white font-medium px-2 .5 rounded-md">
                    <LayoutTemplate className="w-4 h-4 shrink-0" /> Template
                  </div>
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity [@media(hover:none)]:hidden" />
                </div>
                <div className="p-3">
                  <h2
                    className="text-sm font-semibold text-foreground line-clamp-2 min-h-10"
                    title={t.name}
                  >
                    {t.name}
                  </h2>
                  {t.productName && (
                    <p
                      className="text-xs text-muted-foreground mt-1 truncate"
                      title={t.productName ?? undefined}
                    >
                      {t.productName}
                    </p>
                  )}
                  <div className="flex items-center gap-2 mt-2 text-caption text-muted-foreground">
                    <Clock className="w-4 h-4 shrink-0" />
                    {formatDistanceToNow(new Date(t.updatedAt), { addSuffix: true, locale: ptBR })}
                  </div>
                  <div className="flex gap-1 mt-2">
                    <Button
                      variant="ghost"
                      size="xs"
                      className="gap-1"
                      disabled={clonando === t.id}
                      onClick={(e) => {
                        e.stopPropagation();
                        void handleClone(t.id);
                      }}
                    >
                      <Copy className="w-4 h-4 shrink-0" />{" "}
                      {clonando === t.id ? "Duplicando…" : "Duplicar"}
                    </Button>
                    <Button
                      variant="ghost"
                      size="xs"
                      className="gap-1"
                      onClick={(e) => {
                        e.stopPropagation();
                        setDeleteId(t.id);
                      }}
                    >
                      <Archive className="w-4 h-4 shrink-0" /> Arquivar
                    </Button>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      <div className="mt-8 rounded-xl border border-border bg-card p-4">
        <h2 className="text-section font-semibold text-muted-foreground uppercase mb-2">
          <Check className="w-4.5 h-4.5 inline-block text-primary" />
          Dica
        </h2>
        <p className="text-sm text-foreground">
          No Studio, use o botão <span className="font-semibold">Salvar como modelo</span> (na barra
          superior, etapa Canvas) para transformar um mockup pronto em modelo reutilizável.
        </p>
      </div>

      <AlertDialog open={!!deleteId} onOpenChange={(o) => !o && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Arquivar o modelo "{templates.find((t) => t.id === deleteId)?.name}"?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Ele sai da lista, e os rascunhos criados a partir dele não mudam. Nada é apagado: o
              dono ou um administrador pode devolver em Arquivados.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>Arquivar</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </PageContainer>
  );
};

export default MockupTemplates;
