import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Plus, Copy, Wand2, Pencil, Trash2, Check, X, BookOpen } from "lucide-react";
import ErrorState from "@/components/ErrorState";
import { Button } from "@/components/ui/button";
import EmptyState from "@/components/EmptyState";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { ErrorLogger } from "@/lib/error-logger";
import { SAMPLE_PROMPTS, PROMPT_CATEGORIES } from "@/features/magic-up";
import {
  useMagicUpPrompts,
  type MagicUpPrompt,
} from "@/features/magic-up/hooks/use-magic-up-prompts";
import { FilterChip } from "@/components/FilterChip";
import { SearchField } from "@/components/SearchField";
import { Skeleton } from "@/components/ui/skeleton";
import { PageTitle } from "../../../components/PageHeader";
import PageContainer from "../../../components/PageContainer";
import { useUrlFilters } from "@/hooks/use-url-filters";

const EMPTY_FORM = { category: PROMPT_CATEGORIES[0] as string, title: "", prompt: "", tags: "" };

const FILTROS_DE_PROMPTS = { q: "", cat: "Todos" };

const MagicUpPrompts = () => {
  const navigate = useNavigate();
  const { prompts, isLoading, isError, refetch, create, update, remove } = useMagicUpPrompts();

  const [filtros, mudarFiltros] = useUrlFilters(FILTROS_DE_PROMPTS);
  const search = filtros.q;
  const category = filtros.cat;
  const setSearch = (v: string) => mudarFiltros({ q: v });
  const setCategory = (v: string) => mudarFiltros({ cat: v });
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<MagicUpPrompt | null>(null);
  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [confirmDelete, setConfirmDelete] = useState<MagicUpPrompt | null>(null);
  const deleteTriggerRefs = useRef(new Map<string, HTMLButtonElement>());
  const formRef = useRef<HTMLFormElement>(null);

  const closeDelete = () => {
    setConfirmDelete(null);
    const trigger = confirmDelete ? deleteTriggerRefs.current.get(confirmDelete.id) : null;
    if (trigger) requestAnimationFrame(() => trigger.focus());
  };

  const resetForm = () => {
    setForm({ ...EMPTY_FORM });
    setEditing(null);
  };

  /** Templates de fábrica + prompts da organização, no mesmo formato de card. */
  const allPrompts = [
    ...prompts.map((p) => ({ ...p, isCustom: true as const })),
    ...SAMPLE_PROMPTS.map((p) => ({
      id: p.id,
      title: p.title,
      category: p.category,
      prompt: p.prompt,
      tags: p.tags,
      isCustom: false as const,
    })),
  ];

  const categories = Array.from(
    new Set([
      ...PROMPT_CATEGORIES,
      ...prompts
        .map((p) => p.category)
        .filter((c) => !(PROMPT_CATEGORIES as readonly string[]).includes(c)),
    ]),
  );

  const term = search.trim().toLowerCase();
  const filtered = allPrompts.filter((p) => {
    const matchCategory = category === "Todos" || p.category === category;
    const matchSearch =
      !term ||
      p.title.toLowerCase().includes(term) ||
      p.prompt.toLowerCase().includes(term) ||
      p.tags.some((t) => t.toLowerCase().includes(term));
    return matchCategory && matchSearch;
  });

  const applyPrompt = (prompt: string) => {
    navigate("/magicup/generate", { state: { prompt } });
  };

  const startEdit = (p: MagicUpPrompt) => {
    setEditing(p);
    setForm({
      category: p.category,
      title: p.title,
      prompt: p.prompt,
      tags: p.tags.join(", "),
    });
    setShowForm(true);
    requestAnimationFrame(() => {
      formRef.current?.scrollIntoView({
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
        block: "start",
      });
      formRef.current
        ?.querySelector<HTMLElement>("input:not([disabled]),textarea")
        ?.focus({ preventScroll: true });
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const input = {
      category: form.category,
      title: form.title,
      prompt: form.prompt,
      tags: form.tags.split(","),
    };
    try {
      if (editing) {
        await update.mutateAsync({ id: editing.id, patch: input });
        toast.success("Prompt atualizado");
      } else {
        await create.mutateAsync(input);
        toast.success("Prompt criado com sucesso");
      }
      resetForm();
      setShowForm(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Erro ao salvar prompt";
      ErrorLogger.error("magic_up_prompt_save_failed", { message: msg });
      toast.error(msg);
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    try {
      await remove.mutateAsync(confirmDelete.id);
      toast.success("Prompt excluído");
      closeDelete();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Erro ao excluir prompt";
      ErrorLogger.error("magic_up_prompt_delete_failed", { message: msg });
      toast.error(msg);
    }
  };

  const formReady =
    form.title.trim().length >= 3 &&
    form.prompt.trim().length >= 3 &&
    form.category.trim().length > 0;
  const saving = create.isPending || update.isPending;

  return (
    <PageContainer variant="largo">
      <div className="flex items-center justify-between mb-6">
        <div>
          <PageTitle>Banco de Prompts</PageTitle>
          <p className="text-sm text-muted-foreground">
            Templates da organização + {SAMPLE_PROMPTS.length} de fábrica para geração de imagens
            {isLoading ? " • carregando os da organização..." : ""}
          </p>
        </div>
        <Button
          variant={showForm ? "ghost" : "default"}
          size="sm"
          className="gap-2"
          onClick={() => {
            if (showForm) {
              resetForm();
              setShowForm(false);
            } else {
              setShowForm(true);
            }
          }}
        >
          {showForm ? <X className="w-4.5 h-4.5" /> : <Plus className="w-4.5 h-4.5" />}
          {showForm ? "Cancelar" : "Novo Prompt"}
        </Button>
      </div>

      {showForm && (
        <form
          ref={formRef}
          onSubmit={handleSubmit}
          className="rounded-xl border border-border bg-card p-4 space-y-3 mb-6"
        >
          <h2 className="text-section font-semibold text-foreground">
            {editing ? `Editando "${editing.title}"` : "Novo prompt da organização"}
          </h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-[1fr_180px_1fr]">
            <div className="space-y-2">
              <Label htmlFor="prompt-title">Título</Label>
              <Input
                id="prompt-title"
                placeholder="ex.: Kit Corporativo em Escritório"
                maxLength={80}
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="prompt-category">Categoria</Label>
              <Input
                id="prompt-category"
                list="prompt-category-options"
                placeholder="ex.: Brindes"
                maxLength={40}
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              />
              <datalist id="prompt-category-options">
                {categories.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>
            <div className="space-y-2">
              <Label htmlFor="prompt-tags">Tags (separadas por vírgula, até 5)</Label>
              <Input
                id="prompt-tags"
                placeholder="ex.: brindes, kit, corporativo"
                value={form.tags}
                onChange={(e) => setForm({ ...form, tags: e.target.value })}
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="prompt-body">
              Prompt (em inglês — instrução para o gerador de imagem)
            </Label>
            <Textarea
              id="prompt-body"
              rows={3}
              maxLength={2000}
              placeholder="ex.: {product} on a clean studio surface, soft diffused light, {logo} printed, {technique} finish"
              value={form.prompt}
              onChange={(e) => setForm({ ...form, prompt: e.target.value })}
            />
            <p className="text-caption leading-[18px] text-muted-foreground">
              Use {"{product}"}, {"{logo}"} e {"{technique}"} como marcadores preenchidos na
              geração.
            </p>
          </div>
          <Button
            loading={saving}
            type="submit"
            size="sm"
            className="gap-2"
            disabled={!formReady || saving}
          >
            {editing ? <Check className="w-4.5 h-4.5" /> : <Plus className="w-4.5 h-4.5" />}
            {editing ? "Salvar alterações" : "Criar prompt"}
          </Button>
        </form>
      )}

      {/* Search */}
      <div className="flex gap-3 mb-4">
        <SearchField
          value={search}
          onValueChange={(v) => setSearch(v)}
          label="Buscar"
          placeholder="Buscar prompts..."
          className="flex-1"
        />
      </div>

      {/* Categories */}
      <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
        <FilterChip active={category === "Todos"} onClick={() => setCategory("Todos")}>
          Todos
        </FilterChip>
        {categories.map((cat) => (
          <FilterChip key={cat} active={category === cat} onClick={() => setCategory(cat)}>
            {cat}
          </FilterChip>
        ))}
      </div>

      {isError && (
        <div className="mb-4">
          <ErrorState
            title="Não foi possível carregar os prompts da organização"
            description="Os modelos de fábrica continuam disponíveis."
            onRetry={() => void refetch()}
          />
        </div>
      )}

      {isLoading && prompts.length === 0 ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4" role="status" aria-busy="true">
          <span className="sr-only">Carregando</span>
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-36 rounded-lg" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="Nenhum prompt encontrado"
          description="Ajuste a busca ou a categoria, ou crie um prompt da sua organização."
          actionLabel={showForm ? undefined : "Novo prompt"}
          onAction={() => {
            setShowForm(true);
            // O botão some ao abrir o formulário: leva o foco para o primeiro campo.
            requestAnimationFrame(() => document.getElementById("prompt-title")?.focus());
          }}
          secondaryLabel="Limpar filtros"
          onSecondary={() => {
            setSearch("");
            setCategory("Todos");
          }}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filtered.map((p, i) => (
            <motion.div
              key={p.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.03 }}
              className="p-4 rounded-xl border border-border bg-card hover:border-primary/30 transition-colors flex flex-col"
            >
              <div className="flex items-start justify-between mb-2 gap-2">
                <div className="min-w-0">
                  <span className="uppercase text-primary bg-primary/10 px-2 .5 rounded">
                    {p.category}
                  </span>
                  <h3
                    className="text-sm font-semibold text-foreground mt-2 line-clamp-2"
                    title={p.title}
                  >
                    {p.title}
                  </h3>
                </div>
                {p.isCustom && (
                  <div className="flex gap-1 shrink-0">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      title="Editar"
                      onClick={() => startEdit(p as MagicUpPrompt)}
                    >
                      <Pencil className="w-4.5 h-4.5" />
                      <span className="sr-only">Editar {p.title}</span>
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                      title="Excluir"
                      ref={(node) => {
                        if (node) deleteTriggerRefs.current.set(p.id, node);
                        else deleteTriggerRefs.current.delete(p.id);
                      }}
                      onClick={() => setConfirmDelete(p as MagicUpPrompt)}
                    >
                      <Trash2 className="w-4.5 h-4.5" />
                      <span className="sr-only">Excluir {p.title}</span>
                    </Button>
                  </div>
                )}
              </div>
              <p className="text-xs text-muted-foreground mb-3 leading-relaxed line-clamp-3">
                {p.prompt}
              </p>
              <div className="flex gap-2 mt-auto">
                <Button
                  size="xs"
                  variant="outline"
                  className="gap-1"
                  onClick={() => applyPrompt(p.prompt)}
                >
                  <Wand2 className="w-4 h-4 shrink-0" /> Usar
                </Button>
                <Button
                  variant="ghost"
                  size="xs"
                  className="gap-1"
                  onClick={() => {
                    void navigator.clipboard.writeText(p.prompt);
                    toast.success("Prompt copiado");
                  }}
                >
                  <Copy className="w-4 h-4 shrink-0" /> Copiar
                </Button>
              </div>
              {p.tags.length > 0 && (
                <div className="flex gap-1 mt-3 flex-wrap">
                  {p.tags.map((tag) => (
                    <span key={tag} className="px-2 .5 rounded bg-surface-2 text-muted-foreground">
                      #{tag}
                    </span>
                  ))}
                </div>
              )}
            </motion.div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={!!confirmDelete}
        onOpenChange={(aberto) => {
          if (!aberto) closeDelete();
        }}
        variant="destructive"
        title={confirmDelete ? "Excluir o prompt “{confirmDelete.title}”?" : "Excluir prompt?"}
        description="Gerações já feitas permanecem no histórico."
        confirmLabel="Excluir"
        onConfirm={() => void handleDelete()}
        loading={remove.isPending}
      />
    </PageContainer>
  );
};

export default MagicUpPrompts;
