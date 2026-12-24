import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Search,
  Plus,
  Copy,
  Wand2,
  Pencil,
  Trash2,
  Loader2,
  AlertCircle,
  Check,
  X,
  BookOpen,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import EmptyState from "@/components/EmptyState";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { ErrorLogger } from "@/lib/error-logger";
import { SAMPLE_PROMPTS, PROMPT_CATEGORIES } from "@/features/magic-up";
import {
  useMagicUpPrompts,
  type MagicUpPrompt,
} from "@/features/magic-up/hooks/use-magic-up-prompts";

const EMPTY_FORM = { category: PROMPT_CATEGORIES[0] as string, title: "", prompt: "", tags: "" };

const MagicUpPrompts = () => {
  const navigate = useNavigate();
  const { prompts, isLoading, isError, error, create, update, remove } = useMagicUpPrompts();

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("Todos");
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<MagicUpPrompt | null>(null);
  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [confirmDelete, setConfirmDelete] = useState<MagicUpPrompt | null>(null);
  const deleteCancelRef = useRef<HTMLButtonElement | null>(null);
  const deleteTriggerRefs = useRef(new Map<string, HTMLButtonElement>());

  useEffect(() => {
    if (!confirmDelete) return;
    deleteCancelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setConfirmDelete(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [confirmDelete]);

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
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-display font-bold text-foreground">Banco de Prompts</h1>
          <p className="text-sm text-muted-foreground">
            Templates da organização + {SAMPLE_PROMPTS.length} de fábrica para geração de imagens
            {isLoading ? " • carregando os da organização..." : ""}
          </p>
        </div>
        <Button
          variant={showForm ? "ghost" : "outline"}
          size="sm"
          className="gap-1.5"
          onClick={() => {
            if (showForm) {
              resetForm();
              setShowForm(false);
            } else {
              setShowForm(true);
            }
          }}
        >
          {showForm ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
          {showForm ? "Cancelar" : "Novo Prompt"}
        </Button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="rounded-xl border border-border bg-card p-4 space-y-3 max-w-2xl mb-6"
        >
          <h2 className="text-xs font-semibold text-foreground">
            {editing ? `Editando "${editing.title}"` : "Novo prompt da organização"}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="prompt-title">Título</Label>
              <Input
                id="prompt-title"
                placeholder="ex.: Kit Corporativo em Escritório"
                maxLength={80}
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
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
          </div>
          <div className="space-y-1.5">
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
          <div className="space-y-1.5">
            <Label htmlFor="prompt-tags">Tags (separadas por vírgula, até 5)</Label>
            <Input
              id="prompt-tags"
              placeholder="ex.: brindes, kit, corporativo"
              value={form.tags}
              onChange={(e) => setForm({ ...form, tags: e.target.value })}
            />
          </div>
          <Button type="submit" size="sm" className="gap-1.5" disabled={!formReady || saving}>
            {saving ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : editing ? (
              <Check className="w-3.5 h-3.5" />
            ) : (
              <Plus className="w-3.5 h-3.5" />
            )}
            {editing ? "Salvar alterações" : "Criar prompt"}
          </Button>
        </form>
      )}

      {/* Search */}
      <div className="flex gap-3 mb-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Buscar prompts..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-lg bg-surface-2 border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary"
          />
        </div>
      </div>

      {/* Categories */}
      <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
        <button
          onClick={() => setCategory("Todos")}
          className={`px-3 py-1.5 rounded-full text-xs whitespace-nowrap transition-colors ${
            category === "Todos"
              ? "bg-primary/20 text-primary border border-primary/40"
              : "bg-surface-2 text-muted-foreground border border-border hover:text-foreground"
          }`}
        >
          Todos
        </button>
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setCategory(cat)}
            className={`px-3 py-1.5 rounded-full text-xs whitespace-nowrap transition-colors ${
              category === cat
                ? "bg-primary/20 text-primary border border-primary/40"
                : "bg-surface-2 text-muted-foreground border border-border hover:text-foreground"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {isError && (
        <div className="mb-4 flex items-center gap-2 text-xs text-destructive" role="alert">
          <AlertCircle className="w-4 h-4" />
          {error instanceof Error
            ? error.message
            : "Não foi possível carregar os prompts da organização."}{" "}
          Os templates de fábrica continuam disponíveis.
        </div>
      )}

      {filtered.length === 0 ? (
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
                  <span className="text-caption font-mono uppercase text-primary bg-primary/10 px-2 py-0.5 rounded">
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
                      size="icon"
                      className="h-7 w-7"
                      title="Editar"
                      onClick={() => startEdit(p as MagicUpPrompt)}
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span className="sr-only">Editar {p.title}</span>
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-red-500 hover:text-red-600 hover:bg-red-500/10"
                      title="Excluir"
                      ref={(node) => {
                        if (node) deleteTriggerRefs.current.set(p.id, node);
                        else deleteTriggerRefs.current.delete(p.id);
                      }}
                      onClick={() => setConfirmDelete(p as MagicUpPrompt)}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span className="sr-only">Excluir {p.title}</span>
                    </Button>
                  </div>
                )}
              </div>
              <p className="text-xs text-muted-foreground mb-3 font-mono leading-relaxed line-clamp-3">
                {p.prompt}
              </p>
              <div className="flex gap-2 mt-auto">
                <Button
                  size="sm"
                  className="h-7 text-xs gap-1 bg-gradient-primary text-primary-foreground"
                  onClick={() => applyPrompt(p.prompt)}
                >
                  <Wand2 className="w-3 h-3" /> Usar
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 text-xs gap-1"
                  onClick={() => {
                    void navigator.clipboard.writeText(p.prompt);
                    toast.success("Prompt copiado");
                  }}
                >
                  <Copy className="w-3 h-3" /> Copiar
                </Button>
              </div>
              {p.tags.length > 0 && (
                <div className="flex gap-1 mt-3 flex-wrap">
                  {p.tags.map((tag) => (
                    <span
                      key={tag}
                      className="text-caption px-1.5 py-0.5 rounded bg-surface-2 text-muted-foreground"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}
            </motion.div>
          ))}
        </div>
      )}

      {confirmDelete && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-prompt-delete-title"
          aria-describedby="confirm-prompt-delete-desc"
        >
          <div className="rounded-xl border border-border bg-card p-5 max-w-sm w-full shadow-lg">
            <div className="flex items-start gap-3 mb-3">
              <AlertCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
              <div>
                <h3
                  id="confirm-prompt-delete-title"
                  className="text-sm font-semibold text-foreground"
                >
                  Excluir prompt?
                </h3>
                <p id="confirm-prompt-delete-desc" className="text-xs text-muted-foreground mt-1">
                  "{confirmDelete.title}" será removido do banco de prompts da organização. Gerações
                  já feitas permanecem no histórico.
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" ref={deleteCancelRef} onClick={closeDelete}>
                Cancelar
              </Button>
              <Button
                variant="destructive"
                size="sm"
                className="gap-1.5"
                onClick={handleDelete}
                disabled={remove.isPending}
              >
                {remove.isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Excluir
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MagicUpPrompts;
