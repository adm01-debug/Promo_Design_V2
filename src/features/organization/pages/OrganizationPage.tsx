import { useState } from "react";
import { useOrganizations, useOrgMembers, type AppRole } from "@/hooks/use-organization";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import EmptyState from "@/components/EmptyState";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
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
import { Building2, Plus, Crown, Mail, Send, Clock, Trash2, Copy } from "lucide-react";
import { toast } from "sonner";
import { useOrganizationInvites } from "../hooks/use-invites";
import { AiUsagePanel } from "../components/AiUsagePanel";
import { MaintenancePanel } from "../components/MaintenancePanel";
import { LastHourOverviewPanel } from "../components/LastHourOverviewPanel";
import { BrandRecommendationPanel } from "../components/BrandRecommendationPanel";
import { EndpointTelemetryPanel } from "../components/EndpointTelemetryPanel";
import { RemixOriginPanel } from "../components/RemixOriginPanel";
import { MfaPolicyPanel } from "../components/MfaPolicyPanel";

import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { mensagemErro } from "@/lib/mensagem-erro";
import { PageTitle } from "../../../components/PageHeader";
import PageContainer from "../../../components/PageContainer";

const ROLES: AppRole[] = ["owner", "admin", "designer", "approver", "viewer"];
const ROLE_LABEL: Record<AppRole, string> = {
  owner: "Proprietário",
  admin: "Administrador",
  designer: "Designer",
  approver: "Aprovador",
  viewer: "Visualizador",
};

const OrganizationPage = () => {
  const { user } = useAuth();
  const { organizations, currentOrgId, currentRole, switchOrg, createOrg, can, isLoading } =
    useOrganizations();
  const { members, updateRole, removeMember } = useOrgMembers(currentOrgId);
  const { invites, createInvite, deleteInvite } = useOrganizationInvites(currentOrgId);
  const [open, setOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<AppRole>("viewer");
  const [removeTarget, setRemoveTarget] = useState<{ id: string; userId: string } | null>(null);

  const handleCreate = async () => {
    if (!newName.trim()) return;
    try {
      await createOrg.mutateAsync(newName.trim());
      toast.success("Organização criada", { description: newName });
      setOpen(false);
      setNewName("");
    } catch (err) {
      toast.error(mensagemErro(err, "criar o registro"));
    }
  };

  const handleInvite = async () => {
    if (!inviteEmail.trim()) return;
    try {
      await createInvite.mutateAsync({ email: inviteEmail.trim(), role: inviteRole });
      setInviteOpen(false);
      setInviteEmail("");
    } catch {
      // toast handled in hook
    }
  };

  const canManage = can(["owner", "admin"]);

  return (
    <>
      <PageContainer variant="largo">
        <div className="flex items-center justify-between">
          <div>
            <PageTitle>
              <Building2 className="w-5 h-5" /> Organização
            </PageTitle>
            <p className="text-muted-foreground">Gerencie workspaces, membros e papéis.</p>
          </div>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 " /> Nova organização
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Criar organização</DialogTitle>
              </DialogHeader>
              <div className="space-y-2">
                <Label htmlFor="org-name">Nome</Label>
                <Input
                  id="org-name"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Acme Brindes"
                />
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setOpen(false)}>
                  Cancelar
                </Button>
                <Button onClick={handleCreate} disabled={createOrg.isPending || !newName.trim()}>
                  Criar
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

        <Card>
          <CardHeader>
            <CardTitle as="h3">Suas organizações</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <p className="text-muted-foreground">Carregando…</p>
            ) : organizations.length === 0 ? (
              <EmptyState
                icon={Building2}
                title="Nenhuma organização ainda"
                description="Crie a primeira para começar."
                actionLabel="Nova organização"
                onAction={() => setOpen(true)}
              />
            ) : (
              <div className="space-y-2">
                {organizations.map((org) => (
                  <div
                    key={org.id}
                    className={`flex items-center justify-between p-3 rounded-md border ${currentOrgId === org.id ? "border-primary bg-primary/5" : "border-border"}`}
                  >
                    <div>
                      <p className="font-medium">{org.name}</p>
                      <p className="text-xs text-muted-foreground">{org.slug}</p>
                    </div>
                    {currentOrgId === org.id ? (
                      <Badge variant="default">Ativa</Badge>
                    ) : (
                      <Button variant="outline" size="sm" onClick={() => switchOrg(org.id)}>
                        Selecionar
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {currentOrgId && canManage && <AiUsagePanel organizationId={currentOrgId} />}
        {currentOrgId && canManage && <LastHourOverviewPanel />}
        {currentOrgId && canManage && <BrandRecommendationPanel />}
        {currentOrgId && canManage && <EndpointTelemetryPanel />}
        {currentOrgId && canManage && <RemixOriginPanel />}
        {currentOrgId && canManage && <MfaPolicyPanel />}

        {currentOrgId && canManage && <MaintenancePanel />}

        {currentOrgId && (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
              <CardTitle className="flex items-center gap-2">
                Membros
                {currentRole && (
                  <Badge variant="secondary" className="text-caption uppercase font-mono">
                    {ROLE_LABEL[currentRole]}
                  </Badge>
                )}
              </CardTitle>
              {canManage && (
                <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
                  <DialogTrigger asChild>
                    <Button size="xs" className="gap-2">
                      <Plus className="h-4.5 w-4.5" /> Convidar
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Convidar para organização</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4 py-2">
                      <div className="space-y-2">
                        <Label htmlFor="invite-email">E-mail</Label>
                        <div className="relative">
                          <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input
                            id="invite-email"
                            type="email"
                            value={inviteEmail}
                            onChange={(e) => setInviteEmail(e.target.value)}
                            placeholder="colaborador@empresa.com"
                            className="pl-10"
                          />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="convite-papel">Papel</Label>
                        <Select
                          value={inviteRole}
                          onValueChange={(v) => setInviteRole(v as AppRole)}
                        >
                          <SelectTrigger id="convite-papel">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {ROLES.map((r) => (
                              <SelectItem key={r} value={r}>
                                {ROLE_LABEL[r]}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <p className="text-caption leading-[18px] text-muted-foreground italic">
                          O papel define as permissões que o usuário terá ao aceitar o convite.
                        </p>
                      </div>
                    </div>
                    <DialogFooter>
                      <Button variant="outline" onClick={() => setInviteOpen(false)}>
                        Cancelar
                      </Button>
                      <Button
                        onClick={handleInvite}
                        disabled={createInvite.isPending || !inviteEmail.trim()}
                        className="gap-2"
                      >
                        <Send className="h-4.5 w-4.5" />
                        Enviar Convite
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              )}
            </CardHeader>
            <CardContent>
              {members.length === 0 ? (
                <p className="text-muted-foreground">Nenhum membro encontrado.</p>
              ) : (
                <div className="space-y-2">
                  {members.map((m) => {
                    const isMe = m.user_id === user?.id;
                    return (
                      <div
                        key={m.id}
                        className="flex items-center justify-between p-3 rounded-md border"
                      >
                        <div className="flex items-center gap-2">
                          {m.role === "owner" && <Crown className="h-4 w-4 text-warning" />}
                          <span className="font-mono text-xs">{m.user_id.slice(0, 8)}…</span>
                          {isMe && <Badge variant="outline">Você</Badge>}
                        </div>
                        <div className="flex items-center gap-2">
                          {canManage && !isMe ? (
                            <Select
                              value={m.role}
                              onValueChange={(v) =>
                                updateRole.mutate({ memberId: m.id, role: v as AppRole })
                              }
                            >
                              <SelectTrigger
                                className="w-40"
                                aria-label={`Papel do membro ${m.id.slice(0, 8)}`}
                              >
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {ROLES.map((r) => (
                                  <SelectItem key={r} value={r}>
                                    {ROLE_LABEL[r]}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          ) : (
                            <Badge variant="secondary">{ROLE_LABEL[m.role as AppRole]}</Badge>
                          )}
                          {canManage && !isMe && m.role !== "owner" && (
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label={`Remover membro ${m.user_id.slice(0, 8)}`}
                              title="Remover membro da organização"
                              onClick={() => setRemoveTarget({ id: m.id, userId: m.user_id })}
                            >
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
              {invites.length > 0 && (
                <div className="mt-8 space-y-4 pt-6 border-t border-border">
                  <div className="flex items-center justify-between">
                    <h3 className="text-section font-semibold flex items-center gap-2">
                      <Clock className="h-4 w-4 text-muted-foreground" /> Convites Pendentes
                    </h3>
                    <Badge variant="outline" className="font-mono text-caption">
                      {invites.length}
                    </Badge>
                  </div>
                  <div className="space-y-2">
                    {invites
                      .filter((inv) => !inv.accepted_at)
                      .map((inv) => (
                        <div
                          key={inv.id}
                          className="flex items-center justify-between p-3 rounded-md border border-dashed bg-muted/30"
                        >
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-medium truncate">{inv.email}</span>
                              <Badge variant="secondary" className="text-caption uppercase">
                                {ROLE_LABEL[inv.role]}
                              </Badge>
                            </div>
                            <p className="text-caption text-muted-foreground mt-0.5">
                              Registrado em{" "}
                              {format(new Date(inv.created_at), "dd/MM/yyyy 'às' HH:mm", {
                                locale: ptBR,
                              })}
                            </p>
                          </div>
                          {canManage && (
                            <div className="flex items-center gap-1">
                              <Button
                                variant="ghost"
                                size="icon"
                                aria-label={`Copiar link do convite de ${inv.email}`}
                                title="Copiar link para enviar à pessoa"
                                onClick={() => {
                                  void navigator.clipboard
                                    .writeText(`${window.location.origin}/auth?convite=${inv.id}`)
                                    .then(() => toast.success("Link do convite copiado"))
                                    .catch(() => toast.error("Não foi possível copiar o link"));
                                }}
                              >
                                <Copy className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                aria-label={`Cancelar convite de ${inv.email}`}
                                title="Cancelar convite"
                                onClick={() => deleteInvite.mutate(inv.id)}
                                disabled={deleteInvite.isPending}
                              >
                                <Trash2 className="h-4 w-4 text-destructive" />
                              </Button>
                            </div>
                          )}
                        </div>
                      ))}
                  </div>
                </div>
              )}
              <p className="text-xs text-muted-foreground mt-6 pt-4 border-t border-border/50">
                O convite aparece no dashboard do convidado assim que ele entra com este e-mail, e
                ele aceita com um clique. Não há envio de e-mail: avise a pessoa por outro canal.
              </p>
            </CardContent>
          </Card>
        )}
      </PageContainer>

      <AlertDialog
        open={!!removeTarget}
        onOpenChange={(open) => {
          if (!open) setRemoveTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover este membro?</AlertDialogTitle>
            <AlertDialogDescription>
              O acesso de {removeTarget?.userId.slice(0, 8)}… a esta organização será revogado. As
              ordens e os mockups já criados por essa pessoa continuam na organização.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => {
                if (removeTarget) removeMember.mutate(removeTarget.id);
                setRemoveTarget(null);
              }}
            >
              Remover
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

export default OrganizationPage;
