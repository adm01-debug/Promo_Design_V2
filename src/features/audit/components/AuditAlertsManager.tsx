import { useState } from "react";
import { Bell, Plus } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import {
  useAuditAlertRules,
  useUpdateAuditAlertRule,
  type AuditAlertRule,
} from "../hooks/use-audit-alerts";
import { AuditAlertRuleForm } from "./AuditAlertRuleForm";
import type { AuditFilterState } from "./AuditFilters";
import { Spinner } from "@/components/ui/spinner";
import { mensagemErro } from "@/lib/mensagem-erro";
import { plural } from "@/lib/plural";

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  organizationId: string;
  currentUserId: string | undefined;
  tables: string[];
  members: { user_id: string; label: string }[];
  prefill?: Partial<AuditFilterState>;
}

export function AuditAlertsManager({
  open,
  onOpenChange,
  organizationId,
  currentUserId,
  tables,
  members,
  prefill,
}: Props) {
  const { data: rules = [], isLoading } = useAuditAlertRules(organizationId);
  const update = useUpdateAuditAlertRule();
  const [formOpen, setFormOpen] = useState(false);

  // Só anuncia "a partir dos filtros" quando há filtro de verdade — `prefill` pode vir como
  // `{}` e o estado padrão (página 1, sem aba) também ocupa espaço.
  const aplicarFiltros = Object.entries(prefill ?? {}).some(([k, v]) => {
    if (v === undefined || v === null || v === "") return false;
    if (Array.isArray(v)) return v.length > 0;
    return !(k === "page" && String(v) === "1");
  });
  const ownRules = rules.filter((r) => r.user_id === currentUserId);
  const teamRules = rules.filter((r) => r.user_id !== currentUserId);

  const handleToggle = async (rule: AuditAlertRule, value: boolean) => {
    try {
      await update.mutateAsync({ id: rule.id, patch: { is_active: value } });
    } catch (err) {
      toast.error(mensagemErro(err, "alterar a regra"));
    }
  };

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent
          className="w-full sm:max-w-md overflow-y-auto"
          data-testid="audit-alerts-sheet"
        >
          <SheetHeader>
            <SheetTitle className="flex items-center gap-2">
              <Bell className="h-5 w-5" /> Alertas de auditoria
            </SheetTitle>
            <SheetDescription>
              Crie regras para receber notificações quando eventos específicos acontecerem na sua
              organização.
            </SheetDescription>
          </SheetHeader>

          <div className="mt-4 space-y-4">
            <Button
              onClick={() => setFormOpen(true)}
              className="w-full"
              data-testid="audit-alerts-new-rule"
            >
              <Plus className="h-4 w-4 shrink-0" />
              Nova regra{aplicarFiltros ? " (a partir dos filtros)" : ""}
            </Button>

            {isLoading ? (
              <div className="py-8 text-center text-muted-foreground">
                <Spinner size="md" className="mx-auto" />
              </div>
            ) : rules.length === 0 ? (
              <div className="py-8 text-center space-y-1">
                <Bell className="w-8 h-8 mx-auto text-muted-foreground" />
                <p className="text-sm font-medium">Nenhuma regra criada ainda</p>
                <p className="text-xs text-muted-foreground">
                  Cada regra avisa você ou a equipe quando um evento escolhido acontecer. Comece por
                  "Nova regra".
                </p>
              </div>
            ) : (
              <>
                <RuleSection
                  title="Suas regras"
                  rules={ownRules}
                  isOwner
                  onToggle={handleToggle}
                  pendingUpdate={update.isPending}
                />
                <RuleSection
                  title="Regras da equipe"
                  rules={teamRules}
                  isOwner={false}
                  onToggle={handleToggle}
                  pendingUpdate={update.isPending}
                />
              </>
            )}
          </div>
        </SheetContent>
      </Sheet>

      <AuditAlertRuleForm
        open={formOpen}
        onOpenChange={setFormOpen}
        organizationId={organizationId}
        tables={tables}
        members={members}
        prefill={prefill}
      />
    </>
  );
}

function RuleSection({
  title,
  rules,
  isOwner,
  onToggle,
  pendingUpdate,
}: {
  title: string;
  rules: AuditAlertRule[];
  isOwner: boolean;
  onToggle: (r: AuditAlertRule, v: boolean) => void;
  pendingUpdate: boolean;
}) {
  if (rules.length === 0) return null;
  return (
    <div className="space-y-2">
      <h3 className="text-section font-semibold uppercase tracking-wide text-muted-foreground">
        {title}
      </h3>
      <div className="space-y-2">
        {rules.map((r) => (
          <div
            key={r.id}
            data-testid={`audit-alert-rule-${r.id}`}
            className="rounded-lg border bg-card p-3 space-y-1.5"
          >
            <div className="flex items-start justify-between gap-2">
              <p className="text-sm font-medium leading-snug flex-1">{r.name}</p>
              <div className="flex items-center gap-1 shrink-0">
                {isOwner && (
                  <Switch
                    checked={r.is_active}
                    onCheckedChange={(v) => onToggle(r, v)}
                    disabled={pendingUpdate}
                    data-testid={`audit-alert-rule-toggle-${r.id}`}
                    aria-label={`Ativar regra ${r.name}`}
                  />
                )}
              </div>
            </div>
            <div className="flex flex-wrap gap-1">
              {(r.actions.length === 0 ? ["qualquer ação"] : r.actions).map((a) => (
                <Badge key={a} variant="secondary" className="text-caption">
                  {a}
                </Badge>
              ))}
              {r.table_names.map((t) => (
                <Badge key={t} variant="outline" className="text-caption">
                  {t}
                </Badge>
              ))}
              {r.value_key && (
                <Badge variant="outline" className="text-caption">
                  {r.value_key} ⊃ {r.value_query}
                </Badge>
              )}
              <Badge variant="outline" className="text-caption">
                {r.recipients_mode === "organization"
                  ? "toda a organização"
                  : r.recipients_mode === "users"
                    ? `${plural(r.recipient_user_ids?.length ?? 0, "usuário", "usuários")}`
                    : "apenas dono"}
              </Badge>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
