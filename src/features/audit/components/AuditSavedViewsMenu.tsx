import { useMemo, useState } from "react";
import { Bookmark, BookmarkPlus, Check, RefreshCw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import {
  useAuditSavedViews,
  useCreateAuditSavedView,
  useDeleteAuditSavedView,
  useUpdateAuditSavedView,
  type AuditSavedView,
  type AuditSavedViewFilters,
} from "../hooks/use-audit-views";
import type { AuditFilterState } from "./AuditFilters";
import { Spinner } from "@/components/ui/spinner";
import { ConfirmDialog } from "@/components/ConfirmDialog";

const MAX_VIEWS = 50;

function toFiltersPayload(
  s: AuditFilterState,
  page: number,
  pageSize: number,
): AuditSavedViewFilters {
  return {
    from: s.from?.toISOString(),
    to: s.to?.toISOString(),
    actions: s.actions.length ? s.actions : undefined,
    tableName: s.tableName,
    userId: s.userId,
    recordIdQuery: s.recordIdQuery || undefined,
    valueKey: s.valueKey || undefined,
    valueQuery: s.valueQuery || undefined,
    ipQuery: s.ipQuery || undefined,
    userAgentQuery: s.userAgentQuery || undefined,
    page: page > 0 ? page : undefined,
    pageSize: pageSize,
  };
}

function fromFiltersPayload(f: AuditSavedViewFilters): AuditFilterState {
  const parseDate = (s?: string) => {
    if (!s) return undefined;
    const d = new Date(s);
    return Number.isNaN(d.getTime()) ? undefined : d;
  };
  return {
    from: parseDate(f.from),
    to: parseDate(f.to),
    actions: (f.actions ?? []).filter(
      (a): a is "INSERT" | "UPDATE" | "DELETE" =>
        a === "INSERT" || a === "UPDATE" || a === "DELETE",
    ),
    tableName: f.tableName,
    userId: f.userId,
    recordIdQuery: f.recordIdQuery ?? "",
    valueKey: f.valueKey ?? "",
    valueQuery: f.valueQuery ?? "",
    ipQuery: f.ipQuery ?? "",
    userAgentQuery: f.userAgentQuery ?? "",
  };
}

function filtersEqual(a: AuditSavedViewFilters, b: AuditSavedViewFilters): boolean {
  // Compare only filter shape (ignore page/pageSize) so the active-view
  // indicator stays stable while the user paginates.
  const strip = ({ page: _p, pageSize: _ps, ...rest }: AuditSavedViewFilters) => rest;
  return JSON.stringify(strip(a)) === JSON.stringify(strip(b));
}

/**
 * Decide se salvar os filtros atuais cria uma vista nova ou sobrescreve a
 * vista ativa (quando os filtros atuais ja batem com ela).
 */
export function resolveSaveAction(
  views: AuditSavedView[],
  activeView: AuditSavedView | null,
  name: string,
):
  | { kind: "update"; view: AuditSavedView }
  | { kind: "create" }
  | { kind: "name_taken" }
  | { kind: "limit" } {
  const trimmed = name.trim();
  const sameName = views.find((v) => v.name.toLowerCase() === trimmed.toLowerCase());
  if (sameName && sameName.id !== activeView?.id) return { kind: "name_taken" };
  if (activeView) return { kind: "update", view: activeView };
  if (views.length >= MAX_VIEWS) return { kind: "limit" };
  return { kind: "create" };
}

export function hasActiveFilters(s: AuditFilterState): boolean {
  return (
    !!s.from ||
    !!s.to ||
    s.actions.length > 0 ||
    !!s.tableName ||
    !!s.userId ||
    s.recordIdQuery.length > 0 ||
    s.valueKey.length > 0 ||
    s.valueQuery.length > 0 ||
    s.ipQuery.length > 0 ||
    s.userAgentQuery.length > 0
  );
}

interface Props {
  organizationId: string;
  currentFilters: AuditFilterState;
  currentPage: number;
  currentPageSize: number;
  onApply: (s: AuditFilterState, opts?: { page?: number; pageSize?: number }) => void;
}

export function AuditSavedViewsMenu({
  organizationId,
  currentFilters,
  currentPage,
  currentPageSize,
  onApply,
}: Props) {
  const { data: views = [], isLoading } = useAuditSavedViews(organizationId);
  const create = useCreateAuditSavedView();
  const remove = useDeleteAuditSavedView();
  const update = useUpdateAuditSavedView();

  const [saveOpen, setSaveOpen] = useState(false);
  const [name, setName] = useState("");
  const [confirmDelete, setConfirmDelete] = useState<AuditSavedView | null>(null);

  const currentPayload = useMemo(
    () => toFiltersPayload(currentFilters, currentPage, currentPageSize),
    [currentFilters, currentPage, currentPageSize],
  );
  const activeView = useMemo(
    () => views.find((v) => filtersEqual(v.filters ?? {}, currentPayload)),
    [views, currentPayload],
  );

  const canSave = hasActiveFilters(currentFilters);
  // Ja existe vista com exatamente estes filtros: salvar sobrescreve em vez de
  // criar duplicata (o nome e o que muda).
  const saveTarget = activeView ?? null;
  const isSaving = create.isPending || update.isPending;

  const handleSave = async () => {
    const trimmed = name.trim();
    if (!trimmed) {
      toast.error("Dê um nome para a vista");
      return;
    }
    const action = resolveSaveAction(views, saveTarget, trimmed);
    if (action.kind === "limit") {
      toast.error("Limite atingido", { description: `Você já tem ${MAX_VIEWS} vistas salvas.` });
      return;
    }
    if (action.kind === "name_taken") {
      toast.error("Já existe uma vista com esse nome");
      return;
    }
    try {
      if (action.kind === "update") {
        await update.mutateAsync({
          id: action.view.id,
          patch: { name: trimmed, filters: currentPayload },
        });
        toast.success("Vista atualizada", { description: trimmed });
      } else {
        await create.mutateAsync({
          organization_id: organizationId,
          name: trimmed,
          filters: currentPayload,
        });
        toast.success("Vista salva", { description: trimmed });
      }
      setName("");
      setSaveOpen(false);
    } catch {
      toast.error(
        "Não foi possível " +
          (action.kind === "update" ? "atualizar a vista" : "salvar a vista") +
          ". Tente novamente.",
      );
    }
  };

  // Preferência pessoal (nome + filtros do próprio usuário): pode ser removida por
  // quem criou, com confirmação. O que é registro de trabalho continua sem excluir.
  const handleDelete = async () => {
    const alvo = confirmDelete;
    if (!alvo) return;
    try {
      await remove.mutateAsync(alvo.id);
      toast.success("Vista removida", { description: alvo.name });
    } catch {
      toast.error("Não foi possível remover a vista. Tente novamente.");
    } finally {
      setConfirmDelete(null);
    }
  };

  return (
    <>
      <ConfirmDialog
        open={!!confirmDelete}
        onOpenChange={(aberto) => {
          if (!aberto) setConfirmDelete(null);
        }}
        title={`Remover a vista ${confirmDelete?.name ?? ""}?`}
        description="Os filtros salvos por você nesta vista deixam de aparecer. O log de auditoria não é afetado."
        confirmLabel="Remover"
        variant="destructive"
        loading={remove.isPending}
        onConfirm={() => void handleDelete()}
      />
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm" data-testid="audit-views-button">
            <Bookmark className="h-4 w-4 shrink-0" />
            {activeView ? activeView.name : "Vistas"}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-64">
          <DropdownMenuLabel>Vistas salvas</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onSelect={(e) => {
              e.preventDefault();
              setSaveOpen(true);
            }}
            disabled={!canSave}
            data-testid="audit-views-save-current"
          >
            {saveTarget ? (
              <RefreshCw className="h-4 w-4 shrink-0" />
            ) : (
              <BookmarkPlus className="h-4 w-4 shrink-0" />
            )}
            {saveTarget ? "Atualizar vista ativa…" : "Salvar filtros atuais…"}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          {isLoading ? (
            <div className="py-3 text-center text-muted-foreground">
              <Spinner size="sm" className="mx-auto" />
            </div>
          ) : views.length === 0 ? (
            <div className="px-2 py-3 text-xs text-muted-foreground text-center">
              Nenhuma vista salva ainda.
            </div>
          ) : (
            views.map((v) => {
              const isActive = activeView?.id === v.id;
              return (
                <DropdownMenuItem
                  key={v.id}
                  onSelect={(e) => {
                    e.preventDefault();
                    const f = v.filters ?? {};
                    onApply(fromFiltersPayload(f), {
                      page: typeof f.page === "number" ? f.page : 0,
                      pageSize: typeof f.pageSize === "number" ? f.pageSize : undefined,
                    });
                  }}
                  data-testid={`audit-view-${v.id}`}
                  className="flex items-center justify-between gap-2"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    {isActive ? (
                      <Check className="h-4.5 w-4.5 shrink-0 text-primary" />
                    ) : (
                      <span className="w-4.5" />
                    )}
                    <span className="truncate">{v.name}</span>
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setConfirmDelete(v);
                    }}
                    className="rounded p-1 hover:bg-muted text-muted-foreground hover:text-destructive transition-colors"
                    aria-label={`Remover vista ${v.name}`}
                    title="Remover vista"
                    data-testid={`audit-view-remove-${v.id}`}
                  >
                    <Trash2 className="h-4.5 w-4.5" />
                  </Button>
                </DropdownMenuItem>
              );
            })
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={saveOpen} onOpenChange={setSaveOpen}>
        <DialogContent size="sm" data-testid="audit-views-save-dialog">
          <DialogHeader>
            <DialogTitle>{saveTarget ? "Atualizar vista" : "Salvar vista"}</DialogTitle>
            <DialogDescription>
              {saveTarget
                ? "Estes filtros já correspondem a uma vista salva. Salvar sobrescreve o nome e os filtros dela."
                : "Reaplique os filtros atuais a qualquer momento com um clique."}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="audit-view-name">Nome</Label>
            <Input
              id="audit-view-name"
              data-testid="audit-views-save-name"
              value={name || saveTarget?.name || ""}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !isSaving) handleSave();
              }}
              placeholder="Ex.: DELETEs em service_orders"
              maxLength={120}
              autoFocus
            />
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setSaveOpen(false)} disabled={isSaving}>
              Cancelar
            </Button>
            <Button onClick={handleSave} disabled={isSaving} data-testid="audit-views-save-submit">
              {saveTarget ? "Atualizar" : "Salvar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
