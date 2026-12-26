import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Palette, Plus, Pencil, Trash2, Check, X, Brush } from "lucide-react";
import { Button } from "@/components/ui/button";
import EmptyState from "@/components/EmptyState";
import ErrorState from "@/components/ErrorState";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { ErrorLogger } from "@/lib/error-logger";
import { useMagicUpStyles, STYLE_SLUG_RE, type MagicUpStyle } from "@/features/magic-up";
import { DEFAULT_STYLE_OPTIONS } from "@/features/magic-up";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import { PageTitle } from "../../../components/PageHeader";

const MagicUpStyles = () => {
  const navigate = useNavigate();
  const { styles, isLoading, isError, refetch, create, update, remove } = useMagicUpStyles();

  const [editing, setEditing] = useState<MagicUpStyle | null>(null);
  const [form, setForm] = useState({ slug: "", name: "", emoji: "🎨", prompt: "" });
  const [confirmDelete, setConfirmDelete] = useState<MagicUpStyle | null>(null);
  const [showSystem, setShowSystem] = useState(false);
  const slugRef = useRef<HTMLInputElement | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const deleteTriggerRefs = useRef(new Map<string, HTMLButtonElement>());

  const closeDelete = () => {
    setConfirmDelete(null);
    // Restaura o foco no botão que abriu o modal.
    const trigger = confirmDelete ? deleteTriggerRefs.current.get(confirmDelete.id) : null;
    if (trigger) requestAnimationFrame(() => trigger.focus());
  };

  const resetForm = () => setForm({ slug: "", name: "", emoji: "🎨", prompt: "" });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.slug || !form.name || !form.prompt) {
      toast.error("Preencha identificador, nome e prompt");
      return;
    }
    try {
      await create.mutateAsync(form);
      toast.success("Estilo criado com sucesso");
      resetForm();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Erro ao criar estilo";
      ErrorLogger.error("magic_up_style_create_failed", { message: msg });
      toast.error(msg);
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    try {
      await update.mutateAsync({
        id: editing.id,
        patch: { slug: form.slug, name: form.name, emoji: form.emoji, prompt: form.prompt },
      });
      toast.success("Estilo atualizado");
      setEditing(null);
      resetForm();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Erro ao atualizar estilo";
      ErrorLogger.error("magic_up_style_update_failed", { message: msg });
      toast.error(msg);
    }
  };

  const startEdit = (style: MagicUpStyle) => {
    setEditing(style);
    setForm({ slug: style.slug, name: style.name, emoji: style.emoji, prompt: style.prompt });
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

  const handleDelete = async () => {
    if (!confirmDelete) return;
    try {
      await remove.mutateAsync(confirmDelete.id);
      toast.success("Estilo excluído");
      closeDelete();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Erro ao excluir estilo";
      ErrorLogger.error("magic_up_style_delete_failed", { message: msg });
      toast.error(msg);
    }
  };

  const slugError =
    form.slug && !STYLE_SLUG_RE.test(form.slug)
      ? "Use só letras minúsculas, números e hífen (até 40 caracteres). Ex.: black-friday"
      : null;

  const formReady = Boolean(form.slug && form.name && form.prompt.trim().length >= 3 && !slugError);

  return (
    <div className="h-[calc(100dvh-var(--app-topbar))] flex flex-col">
      <div className="h-12 bg-surface-1 border-b border-border flex items-center justify-between px-4 md:px-6 shrink-0">
        <div className="flex items-center gap-2">
          <Palette className="w-4 h-4 text-primary" />
          <PageTitle>Estilos</PageTitle>
          <span className="text-muted-foreground bg-surface-2 px-2 .5 rounded">
            {styles.length}
          </span>
        </div>
      </div>

      <div className="relative flex-1 overflow-y-auto p-4 space-y-6">
        {/* Form de criação / edição */}
        <form
          ref={formRef}
          onSubmit={editing ? handleUpdate : handleCreate}
          className="rounded-xl border border-border bg-card p-4 space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-section font-semibold text-foreground">
              {editing ? `Editando "${editing.name}"` : "Novo estilo da marca"}
            </h2>
            <div className="flex items-center gap-2 shrink-0">
              {editing && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setEditing(null);
                    resetForm();
                  }}
                >
                  <X className="w-4.5 h-4.5" /> Cancelar
                </Button>
              )}
              <Button
                type="submit"
                size="sm"
                className="gap-2"
                disabled={!formReady || create.isPending || update.isPending}
              >
                {create.isPending || update.isPending ? (
                  <Spinner size="sm" className=".5 .5" />
                ) : editing ? (
                  <Check className="w-4.5 h-4.5" />
                ) : (
                  <Plus className="w-4.5 h-4.5" />
                )}
                {editing ? "Salvar alterações" : "Criar estilo"}
              </Button>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 xl:grid-cols-[180px_180px_80px_1fr]">
            <div className="space-y-2">
              <Label htmlFor="style-slug">Identificador</Label>
              <Input
                id="style-slug"
                ref={slugRef}
                placeholder="Ex.: black-friday"
                value={form.slug}
                onChange={(e) => setForm({ ...form, slug: e.target.value })}
                disabled={Boolean(editing)}
                aria-invalid={Boolean(slugError)}
                aria-describedby={slugError ? "style-slug-error" : undefined}
              />
              {slugError && (
                <p id="style-slug-error" className="text-caption text-destructive">
                  {slugError}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="style-name">Nome</Label>
              <Input
                id="style-name"
                placeholder="Ex.: Black Friday"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="style-emoji">Emoji</Label>
              <Input
                id="style-emoji"
                placeholder="🎨"
                value={form.emoji}
                maxLength={4}
                onChange={(e) => setForm({ ...form, emoji: e.target.value })}
              />
            </div>
          </div>
          <div className="space-y-2 md:col-span-3 xl:col-span-1">
            <Label htmlFor="style-prompt">
              Prompt (em inglês — instrução para o gerador de imagem)
            </Label>
            <Textarea
              id="style-prompt"
              rows={3}
              className={cn("resize-y", form.prompt ? "h-24" : "h-10 min-h-10")}
              placeholder="Ex.: black friday themed product photography, red and black accents, lightning bolt graphics, sales energy"
              value={form.prompt}
              onChange={(e) => setForm({ ...form, prompt: e.target.value })}
              aria-invalid={Boolean(form.prompt && form.prompt.trim().length < 3)}
              aria-describedby={
                form.prompt && form.prompt.trim().length < 3 ? "style-prompt-error" : undefined
              }
            />
            {form.prompt && form.prompt.trim().length < 3 && (
              <p id="style-prompt-error" className="text-caption text-destructive">
                Mínimo de 3 caracteres
              </p>
            )}
          </div>
        </form>

        {/* Lista de estilos da org */}
        {isLoading ? (
          <div
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
            role="status"
            aria-busy="true"
          >
            <span className="sr-only">Carregando</span>
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-36 rounded-lg" />
            ))}
          </div>
        ) : isError ? (
          <ErrorState title="Não foi possível carregar os estilos" onRetry={() => void refetch()} />
        ) : styles.length === 0 ? (
          <EmptyState
            icon={Palette}
            title="Nenhum estilo personalizado ainda"
            description="Preencha o formulário acima para criar o primeiro estilo da sua marca."
            actionLabel="Novo estilo"
            onAction={() => slugRef.current?.focus()}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {styles.map((style, i) => (
              <motion.div
                key={style.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.03 }}
                className="rounded-xl border border-border bg-card hover:border-primary/30 transition-colors p-4 flex flex-col gap-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Brush aria-hidden className="h-5 w-5 shrink-0 text-muted-foreground" />
                    <div className="min-w-0">
                      <h3
                        className="text-sm font-semibold text-foreground line-clamp-2"
                        title={style.name}
                      >
                        {style.name}
                      </h3>
                      <p className="text-caption text-muted-foreground">/{style.slug}</p>
                    </div>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      title="Editar"
                      onClick={() => startEdit(style)}
                    >
                      <Pencil className="w-4.5 h-4.5" />
                      <span className="sr-only">Editar {style.name}</span>
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                      title="Excluir"
                      ref={(node) => {
                        if (node) deleteTriggerRefs.current.set(style.id, node);
                        else deleteTriggerRefs.current.delete(style.id);
                      }}
                      onClick={() => setConfirmDelete(style)}
                    >
                      <Trash2 className="w-4.5 h-4.5" />
                      <span className="sr-only">Excluir {style.name}</span>
                    </Button>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed line-clamp-3">
                  {style.prompt}
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-auto w-full gap-2 text-xs"
                  onClick={() => navigate("/magicup/generate", { state: { prompt: style.prompt } })}
                >
                  Usar no gerador
                </Button>
              </motion.div>
            ))}
          </div>
        )}

        {/* Estilos de sistema (fallback) */}
        <div className="rounded-xl border border-border bg-card overflow-hidden">
          <Button
            variant="ghost"
            aria-expanded={showSystem}
            aria-controls="magicup-system-styles"
            type="button"
            onClick={() => setShowSystem(!showSystem)}
            className="w-full px-4 py-3 text-left flex items-center justify-between text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors"
          >
            Estilos padrão do sistema ({DEFAULT_STYLE_OPTIONS.length})
            <span className="text-caption">{showSystem ? "Ocultar" : "Ver"}</span>
          </Button>
          {showSystem && (
            <div
              id="magicup-system-styles"
              className="px-4 pb-4 grid grid-cols-2 md:grid-cols-4 gap-2"
            >
              {DEFAULT_STYLE_OPTIONS.map((s) => (
                <div
                  key={s.id}
                  className="rounded-lg bg-surface-2 border border-border p-2 text-center"
                >
                  <span className="block text-xs text-muted-foreground mt-1">{s.label}</span>
                  <span className="block text-caption text-muted-foreground">/{s.id}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={!!confirmDelete}
        onOpenChange={(aberto) => {
          if (!aberto) closeDelete();
        }}
        variant="destructive"
        title={confirmDelete ? "Excluir o estilo “{confirmDelete.name}”?" : "Excluir estilo?"}
        description="Gerações já feitas permanecem no histórico."
        confirmLabel="Excluir"
        onConfirm={() => void handleDelete()}
        loading={remove.isPending}
      />
    </div>
  );
};

export default MagicUpStyles;
