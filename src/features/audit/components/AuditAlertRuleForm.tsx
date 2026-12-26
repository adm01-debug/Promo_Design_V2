import { useState } from "react";
import { Plus, Trash2, ChevronDown } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { toast } from "sonner";
import { useCreateAuditAlertRule } from "../hooks/use-audit-alerts";
import type { AuditAdvancedCondition, AuditAdvancedOp } from "../hooks/use-audit-alerts";
import type { AuditAction } from "../hooks/use-audit-log";
import type { AuditFilterState } from "./AuditFilters";
import { mensagemErro } from "@/lib/mensagem-erro";

const ALL_ACTIONS: AuditAction[] = ["INSERT", "UPDATE", "DELETE"];
const SENTINEL_ANY = "__any__";

type RecipientsMode = "owner" | "organization" | "users";

const OP_LABEL: Record<AuditAdvancedOp, string> = {
  contains: "contém",
  equals: "é igual a",
  not_equals: "diferente de",
  starts_with: "começa com",
  ends_with: "termina com",
};

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  organizationId: string;
  tables: string[];
  members: { user_id: string; label: string }[];
  prefill?: Partial<AuditFilterState>;
}

export function AuditAlertRuleForm({
  open,
  onOpenChange,
  organizationId,
  tables,
  members,
  prefill,
}: Props) {
  const create = useCreateAuditAlertRule();

  const [name, setName] = useState("");
  const [actions, setActions] = useState<AuditAction[]>(prefill?.actions ?? []);
  const [tableName, setTableName] = useState<string | undefined>(prefill?.tableName);
  const [targetUserId, setTargetUserId] = useState<string | undefined>(prefill?.userId);
  const [valueKey, setValueKey] = useState<string>(prefill?.valueKey ?? "");
  const [valueQuery, setValueQuery] = useState<string>(prefill?.valueQuery ?? "");
  const [recipientsMode, setRecipientsMode] = useState<RecipientsMode>("owner");
  const [recipientUserIds, setRecipientUserIds] = useState<string[]>([]);
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [advancedConditions, setAdvancedConditions] = useState<AuditAdvancedCondition[]>([]);

  const reset = () => {
    setName("");
    setActions([]);
    setTableName(undefined);
    setTargetUserId(undefined);
    setValueKey("");
    setValueQuery("");
    setRecipientsMode("owner");
    setRecipientUserIds([]);
    setAdvancedConditions([]);
    setAdvancedOpen(false);
  };

  const handleSubmit = async () => {
    const trimmed = name.trim();
    if (!trimmed) {
      toast.error("Dê um nome para a regra");
      return;
    }
    try {
      await create.mutateAsync({
        organization_id: organizationId,
        name: trimmed,
        actions,
        table_names: tableName ? [tableName] : [],
        target_user_id: targetUserId ?? null,
        value_key: valueKey.trim() || null,
        value_query: valueQuery.trim() || null,
        recipients_mode: recipientsMode,
        recipient_user_ids: recipientsMode === "users" ? recipientUserIds : [],
        advanced_conditions: advancedConditions
          .map((c) => ({ ...c, key: c.key.trim(), value: c.value.trim() }))
          .filter((c) => c.key.length > 0),
      });
      toast.success("Regra criada", { description: trimmed });
      reset();
      onOpenChange(false);
    } catch (err) {
      toast.error(mensagemErro(err, "criar a regra"));
    }
  };

  const toggleAction = (a: AuditAction) =>
    setActions((prev) => (prev.includes(a) ? prev.filter((x) => x !== a) : [...prev, a]));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="sm" data-testid="audit-alert-rule-dialog">
        <DialogHeader>
          <DialogTitle>Nova regra de alerta</DialogTitle>
          <DialogDescription>
            Receba uma notificação quando um evento da auditoria casar com esses critérios.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <Label htmlFor="alert-name">Nome</Label>
            <Input
              id="alert-name"
              data-testid="audit-alert-rule-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex.: Deleções em service_orders"
              maxLength={200}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="regra-a-es">Ações</Label>
              <DropdownMenu>
                <DropdownMenuTrigger asChild id="regra-a-es">
                  <Button
                    variant="outline"
                    className="w-full justify-start font-normal"
                    data-testid="audit-alert-rule-actions"
                  >
                    {actions.length === 0 ? "Qualquer" : actions.join(", ")}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  {ALL_ACTIONS.map((a) => (
                    <DropdownMenuCheckboxItem
                      key={a}
                      checked={actions.includes(a)}
                      onCheckedChange={() => toggleAction(a)}
                    >
                      {a}
                    </DropdownMenuCheckboxItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            <div className="space-y-2">
              <Label htmlFor="regra-tabela">Tabela</Label>
              <Select
                value={tableName ?? SENTINEL_ANY}
                onValueChange={(v) => setTableName(v === SENTINEL_ANY ? undefined : v)}
              >
                <SelectTrigger data-testid="audit-alert-rule-table" id="regra-tabela">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={SENTINEL_ANY}>Qualquer</SelectItem>
                  {tables.map((t) => (
                    <SelectItem key={t} value={t}>
                      {t}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="regra-usu-rio-alvo-opcional">Usuário-alvo (opcional)</Label>
            <Select
              value={targetUserId ?? SENTINEL_ANY}
              onValueChange={(v) => setTargetUserId(v === SENTINEL_ANY ? undefined : v)}
            >
              <SelectTrigger id="regra-usu-rio-alvo-opcional">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={SENTINEL_ANY}>Qualquer</SelectItem>
                {members.map((m) => (
                  <SelectItem key={m.user_id} value={m.user_id}>
                    {m.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="alert-vk">Chave JSON (opcional)</Label>
              <Input
                id="alert-vk"
                value={valueKey}
                onChange={(e) => setValueKey(e.target.value)}
                placeholder="Ex.: status"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="alert-vq">Valor contém</Label>
              <Input
                id="alert-vq"
                value={valueQuery}
                onChange={(e) => setValueQuery(e.target.value)}
                placeholder="Ex.: aprovada"
              />
            </div>
          </div>

          <Collapsible open={advancedOpen} onOpenChange={setAdvancedOpen}>
            <CollapsibleTrigger asChild>
              <Button
                variant="ghost"
                size="xs"
                className="gap-2"
                data-testid="audit-alert-rule-advanced-toggle"
              >
                <ChevronDown
                  className={`h-4.5 w-4.5 transition-transform ${advancedOpen ? "rotate-180" : ""}`}
                />
                Condições avançadas
                {advancedConditions.length > 0 && (
                  <Badge variant="secondary" className="px-2">
                    {advancedConditions.length}
                  </Badge>
                )}
              </Button>
            </CollapsibleTrigger>
            <CollapsibleContent className="mt-2 space-y-2">
              <p className="text-caption text-muted-foreground">
                Todas as condições devem ser verdadeiras (AND) para a regra disparar.
              </p>
              {advancedConditions.map((cond, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-[1fr_120px_1fr_auto] gap-2 items-center"
                  data-testid={`audit-alert-rule-advanced-row-${idx}`}
                >
                  <Input
                    aria-label={`Chave da condição ${idx + 1}`}
                    value={cond.key}
                    onChange={(e) =>
                      setAdvancedConditions((prev) =>
                        prev.map((c, i) => (i === idx ? { ...c, key: e.target.value } : c)),
                      )
                    }
                    placeholder="chave"
                    className="h-9"
                    aria-label="Chave"
                  />
                  <Select
                    value={cond.op}
                    onValueChange={(v) =>
                      setAdvancedConditions((prev) =>
                        prev.map((c, i) => (i === idx ? { ...c, op: v as AuditAdvancedOp } : c)),
                      )
                    }
                  >
                    <SelectTrigger className="h-9">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {(Object.keys(OP_LABEL) as AuditAdvancedOp[]).map((op) => (
                        <SelectItem key={op} value={op}>
                          {OP_LABEL[op]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Input
                    aria-label={`Valor da condição ${idx + 1}`}
                    value={cond.value}
                    onChange={(e) =>
                      setAdvancedConditions((prev) =>
                        prev.map((c, i) => (i === idx ? { ...c, value: e.target.value } : c)),
                      )
                    }
                    placeholder="valor"
                    className="h-9"
                    aria-label="Valor"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() =>
                      setAdvancedConditions((prev) => prev.filter((_, i) => i !== idx))
                    }
                    aria-label="Remover condição"
                  >
                    <Trash2 className="h-4.5 w-4.5" />
                  </Button>
                </div>
              ))}
              <Button
                type="button"
                variant="outline"
                size="xs"
                className="gap-2"
                onClick={() =>
                  setAdvancedConditions((prev) => [...prev, { key: "", op: "contains", value: "" }])
                }
                data-testid="audit-alert-rule-advanced-add"
              >
                <Plus className="h-4.5 w-4.5" />
                Adicionar condição
              </Button>
            </CollapsibleContent>
          </Collapsible>

          <div className="space-y-2">
            <Label htmlFor="regra-quem-recebe-a-notifica-o">Quem recebe a notificação</Label>
            <Select
              value={recipientsMode}
              onValueChange={(v) => setRecipientsMode(v as RecipientsMode)}
            >
              <SelectTrigger
                data-testid="audit-alert-rule-recipients-mode"
                id="regra-quem-recebe-a-notifica-o"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="owner">Apenas eu (dono da regra)</SelectItem>
                <SelectItem value="organization">Toda a organização</SelectItem>
                <SelectItem value="users">Usuários específicos</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {recipientsMode === "users" && (
            <div className="space-y-2">
              <Label htmlFor="regra-selecione-os-usu-rios">Selecione os usuários</Label>
              <DropdownMenu>
                <DropdownMenuTrigger asChild id="regra-selecione-os-usu-rios">
                  <Button
                    variant="outline"
                    className="w-full justify-start font-normal"
                    data-testid="audit-alert-rule-recipient-users"
                  >
                    {recipientUserIds.length === 0
                      ? "Nenhum selecionado"
                      : `${recipientUserIds.length} usuário(s)`}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="max-h-72 overflow-y-auto">
                  {members.map((m) => (
                    <DropdownMenuCheckboxItem
                      key={m.user_id}
                      checked={recipientUserIds.includes(m.user_id)}
                      onCheckedChange={(checked) =>
                        setRecipientUserIds((prev) =>
                          checked
                            ? Array.from(new Set([...prev, m.user_id]))
                            : prev.filter((id) => id !== m.user_id),
                        )
                      }
                    >
                      {m.label}
                    </DropdownMenuCheckboxItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
              <p className="text-caption text-muted-foreground">
                Você sempre receberá suas próprias regras, mesmo que não esteja na lista.
              </p>
            </div>
          )}

          {(actions.length > 0 || tableName || targetUserId) && (
            <div className="flex flex-wrap gap-2 pt-1">
              {actions.map((a) => (
                <Badge key={a} variant="secondary">
                  {a}
                </Badge>
              ))}
              {tableName && <Badge variant="outline">tabela: {tableName}</Badge>}
              {targetUserId && (
                <Badge variant="outline">
                  por: {members.find((m) => m.user_id === targetUserId)?.label ?? targetUserId}
                </Badge>
              )}
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={create.isPending}>
            Cancelar
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={create.isPending}
            data-testid="audit-alert-rule-submit"
          >
            Criar regra
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
