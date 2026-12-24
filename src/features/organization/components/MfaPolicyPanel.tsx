import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useOrganizations, type AppRole } from "@/hooks/use-organization";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Loader2, Save, ShieldCheck, ShieldAlert, RotateCcw } from "lucide-react";
import { toast } from "sonner";

const ROLES: Array<{ value: AppRole; label: string; hint: string }> = [
  { value: "owner", label: "Owner", hint: "Controle total da organização" },
  { value: "admin", label: "Admin", hint: "Gerencia membros, catálogo e manutenção" },
  { value: "designer", label: "Designer", hint: "Cria mockups, OS e ativos" },
  { value: "approver", label: "Aprovador", hint: "Aprova artes e orçamentos" },
  { value: "viewer", label: "Visualizador", hint: "Somente leitura" },
];

export function parseRoles(value: unknown): AppRole[] {
  if (!Array.isArray(value)) return [];
  return value.filter((r): r is AppRole => ROLES.some((role) => role.value === r));
}

export function MfaPolicyPanel() {
  const { currentOrgId, can } = useOrganizations();
  const { isMfaStrong } = useAuth();
  const qc = useQueryClient();
  const canEdit = can(["owner", "admin"]);

  const query = useQuery({
    queryKey: ["org-mfa-policy", currentOrgId],
    enabled: !!currentOrgId,
    queryFn: async (): Promise<AppRole[]> => {
      if (!currentOrgId) throw new Error("missing_scope");
      const { data, error } = await supabase
        .from("organizations")
        .select("mfa_required_roles")
        .eq("id", currentOrgId)
        .maybeSingle();
      if (error) throw error;
      return parseRoles(data?.mfa_required_roles);
    },
  });

  const [selected, setSelected] = useState<AppRole[]>([]);

  useEffect(() => {
    if (query.data) setSelected(query.data);
  }, [query.data]);

  const mutation = useMutation({
    mutationFn: async (roles: AppRole[]) => {
      if (!currentOrgId) throw new Error("Organização não selecionada");
      const { error } = await supabase
        .from("organizations")
        .update({ mfa_required_roles: roles })
        .eq("id", currentOrgId);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Política de MFA atualizada");
      qc.invalidateQueries({ queryKey: ["org-mfa-policy", currentOrgId] });
    },
    onError: (e: Error) => toast.error(`Falha ao salvar: ${e.message}`),
  });

  const toggle = (role: AppRole) =>
    setSelected((prev) => (prev.includes(role) ? prev.filter((r) => r !== role) : [...prev, role]));

  const savedRoles = query.data ?? [];
  const dirty =
    !!query.data &&
    (selected.length !== savedRoles.length || selected.some((r) => !savedRoles.includes(r)));

  // Quem tem papel exigido e esta em AAL1 perde escrita nas tabelas sensiveis
  // (assets, brand_guidelines, service_orders) ate verificar o segundo fator.
  const selfAffected = isMfaStrong === false && dirty === false && savedRoles.length > 0;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 shrink-0" /> Autenticação de dois fatores obrigatória
        </CardTitle>
        <CardDescription>
          Marque os papéis que só podem gravar dados com um segundo fator verificado (AAL2). Vale
          para ativos, brand guidelines e ordens de serviço.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {query.isLoading ? (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Carregando política…
          </div>
        ) : query.isError ? (
          <p className="text-sm text-destructive">Não foi possível carregar a política de MFA.</p>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            {ROLES.map((role) => {
              const checked = selected.includes(role.value);
              return (
                <label
                  key={role.value}
                  className={`flex items-start gap-3 rounded-lg border p-3 transition-colors ${
                    checked ? "border-primary bg-primary/5" : "border-border"
                  } ${canEdit ? "cursor-pointer" : "opacity-70"}`}
                >
                  <Checkbox
                    checked={checked}
                    disabled={!canEdit || mutation.isPending}
                    onCheckedChange={() => toggle(role.value)}
                    aria-label={`Exigir MFA para ${role.label}`}
                  />
                  <span className="space-y-0.5">
                    <Label className="text-sm font-medium pointer-events-none">{role.label}</Label>
                    <span className="block text-xs text-muted-foreground">{role.hint}</span>
                  </span>
                </label>
              );
            })}
          </div>
        )}

        {selfAffected && (
          <div className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/5 p-3">
            <ShieldAlert className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
            <div className="text-xs text-muted-foreground">
              <p className="font-medium text-foreground">
                Sua sessão está em AAL1 (sem segundo fator verificado).
              </p>
              <p>
                Enquanto a política estiver ativa para um dos seus papéis, você não conseguirá
                gravar em ativos, brand guidelines nem ordens de serviço. Ative o 2FA em
                Configurações → Segurança.
              </p>
            </div>
          </div>
        )}

        {canEdit && (
          <div className="flex items-center justify-end gap-2">
            {selected.length > 0 && (
              <Badge variant="outline" className="mr-auto text-caption">
                {selected.length} papel{selected.length > 1 ? "is" : ""} exigindo MFA
              </Badge>
            )}
            <Button
              variant="ghost"
              size="sm"
              className="h-8 text-xs gap-1.5"
              disabled={!query.data || mutation.isPending || selected.length === 0}
              onClick={() => setSelected([])}
            >
              <RotateCcw className="h-4 w-4 shrink-0" /> Limpar
            </Button>
            <Button
              size="sm"
              className="h-8 text-xs gap-1.5"
              disabled={!dirty || mutation.isPending}
              onClick={() => mutation.mutate(selected)}
            >
              {mutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4 shrink-0" />
              )}
              Salvar
            </Button>
          </div>
        )}
        {!canEdit && (
          <p className="text-caption leading-[18px] text-muted-foreground">
            Apenas owners e admins podem alterar a política de MFA.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
