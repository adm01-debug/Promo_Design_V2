import { useMemo, useRef, useState } from "react";
import { useOrganizations } from "@/hooks/use-organization";
import { useRegistrarSaida } from "@/hooks/use-registrar-saida";
import { useClients, type Client, type ClientInput } from "../hooks/use-clients";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import EmptyState from "@/components/EmptyState";
import ErrorState from "@/components/ErrorState";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Users,
  Plus,
  Pencil,
  Archive,
  RotateCcw,
  Palette,
  FileDown,
  ContactRound,
  MoreHorizontal,
} from "lucide-react";
import { toast } from "sonner";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import {
  generateClientSummaryPdf,
  getLogoDataUrl,
  clientSlug,
  rowToOrder,
} from "@/features/service-orders";
import type { Tables } from "@/integrations/supabase/types";
import PdfProgressOverlay, { type PdfProgress } from "@/components/PdfProgressOverlay";
import ClientContactsDialog from "../components/ClientContactsDialog";
import { maskPhoneInput } from "@/lib/format";
import { SearchField } from "@/components/SearchField";
import { mensagemErro } from "@/lib/mensagem-erro";
import { PageTitle } from "../../../components/PageHeader";
import PageContainer from "../../../components/PageContainer";
import { useUrlFilters } from "@/hooks/use-url-filters";
import { plural } from "@/lib/plural";

type ServiceOrderRow = Tables<"service_orders">;

const empty: ClientInput = { name: "", company: "", email: "", phone: "", notes: "" };

const FILTROS_DE_CLIENTES = { q: "" };

const ClientsPage = () => {
  const { currentOrgId, can } = useOrganizations();
  const registrarSaida = useRegistrarSaida();
  const { clients, addClient, updateClient, isLoading, isError, refetch } =
    useClients(currentOrgId);
  const [filtros, mudarFiltros] = useUrlFilters(FILTROS_DE_CLIENTES);
  const search = filtros.q;
  const setSearch = (v: string) => mudarFiltros({ q: v });
  // "Limpar filtros" e "Tentar novamente" devolvem o foco a busca: sem isso o
  // leitor de tela e o teclado ficam sem ponto de partida.
  const buscaRef = useRef<HTMLInputElement>(null);
  const limparEBuscarFoco = () => {
    setSearch("");
    buscaRef.current?.focus();
  };
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<ClientInput>(empty);

  const canEdit = can(["owner", "admin", "designer"]);
  const canDelete = can(["owner", "admin"]);
  const podeResumo = canDelete;

  const [summaryClient, setSummaryClient] = useState<Client | null>(null);
  const [summaryPeriod, setSummaryPeriod] = useState<30 | 90 | 365>(90);
  const [generatingSummary, setGeneratingSummary] = useState(false);
  const [summaryProgress, setSummaryProgress] = useState<PdfProgress | null>(null);
  const [summaryTitle, setSummaryTitle] = useState<string>("");
  const [contactsClient, setContactsClient] = useState<Client | null>(null);
  // Cancelamento do PDF: o overlay fecha na hora; o laço para no próximo passo.
  const summaryAbortRef = useRef<AbortController | null>(null);

  const cancelSummary = () => {
    summaryAbortRef.current?.abort();
    summaryAbortRef.current = null;
    setGeneratingSummary(false);
    setSummaryProgress(null);
    toast.info("Resumo cancelado");
  };

  const handleGenerateSummary = async () => {
    if (!summaryClient) return;
    const clientName = summaryClient.name;
    const clientId = summaryClient.id;
    setGeneratingSummary(true);
    setSummaryTitle(`Gerando resumo — ${clientName}`);
    const controller = new AbortController();
    summaryAbortRef.current = controller;
    setSummaryProgress({ stage: "Buscando OSs", current: 0, total: 0, percent: 0 });
    // Fechar o diálogo de seleção de período — overlay assume o controle visual
    setSummaryClient(null);
    try {
      const since = new Date();
      since.setDate(since.getDate() - summaryPeriod);
      // Pagina em blocos de 1000: um .limit(1000) fixo truncava o resumo de
      // clientes com mais de mil OSs no periodo.
      const data: ServiceOrderRow[] = [];
      const CHUNK = 1000;
      for (let offset = 0; ; offset += CHUNK) {
        const { data: rows, error } = await supabase
          .from("service_orders")
          .select("*")
          .is("deleted_at", null)
          .ilike("client_name", clientName)
          .gte("created_at", since.toISOString())
          .order("created_at", { ascending: false })
          .range(offset, offset + CHUNK - 1);
        if (error) throw error;
        const batch = (rows ?? []) as ServiceOrderRow[];
        data.push(...batch);
        if (batch.length < CHUNK) break;
      }
      if (data.length === 0) {
        toast.error("Sem dados", { description: "Cliente não tem OSs no período selecionado." });
        return;
      }
      setSummaryProgress({
        stage: "Preparando dados",
        current: data.length,
        total: data.length,
        percent: 3,
      });
      const orders = data.map((row) => rowToOrder(row as never));
      const logo = await getLogoDataUrl().catch(() => undefined);
      const doc = await generateClientSummaryPdf(
        {
          name: clientName,
          company: summaryClient?.company ?? null,
        },
        orders,
        summaryPeriod,
        logo,
        (p) => setSummaryProgress(p),
        controller.signal,
      );
      const today = new Date().toISOString().slice(0, 10).replace(/-/g, "");
      if (
        !(await registrarSaida({
          tipo: "resumo_do_cliente",
          registro: clientId,
          detalhe: `${clientName}, ${summaryPeriod} dias`,
        }))
      )
        return;
      doc.save(`resumo-${clientSlug(clientName)}-${today}.pdf`);
      toast.success("Resumo gerado", {
        description: `${orders.length} ${orders.length === 1 ? "OS incluída" : "OS incluídas"}.`,
      });
    } catch (err) {
      if (!controller.signal.aborted) toast.error(mensagemErro(err, "salvar o cliente"));
    } finally {
      if (summaryAbortRef.current === controller) summaryAbortRef.current = null;
      setGeneratingSummary(false);
      setSummaryProgress(null);
    }
  };

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return clients.filter(
      (c) =>
        !q ||
        c.name.toLowerCase().includes(q) ||
        (c.company ?? "").toLowerCase().includes(q) ||
        (c.email ?? "").toLowerCase().includes(q),
    );
  }, [clients, search]);

  /** Falha sem nada guardado para mostrar: nunca vira contagem zero nem cadastro vazio. */
  const semDados = isError && clients.length === 0;

  const openNew = () => {
    setEditingId(null);
    setForm(empty);
    setOpen(true);
  };
  const openEdit = (c: Client) => {
    setEditingId(c.id);
    setForm({
      name: c.name,
      company: c.company ?? "",
      email: c.email ?? "",
      phone: c.phone ?? "",
      notes: c.notes ?? "",
    });
    setOpen(true);
  };

  const handleSave = async () => {
    if (!form.name.trim()) {
      toast.error("Nome obrigatório");
      return;
    }
    try {
      if (editingId) await updateClient.mutateAsync({ id: editingId, patch: form });
      else await addClient.mutateAsync(form);
      toast.success(editingId ? "Cliente atualizado" : "Cliente criado");
      setOpen(false);
    } catch (err) {
      toast.error(mensagemErro(err, "salvar o cliente"));
    }
  };

  const handleToggleActive = async (client: Client) => {
    try {
      await updateClient.mutateAsync({
        id: client.id,
        patch: { is_active: !client.is_active },
      });
      toast.success(client.is_active ? "Cliente arquivado" : "Cliente reativado");
    } catch (err) {
      toast.error(mensagemErro(err, "alterar o status do cliente"));
    }
  };

  if (!currentOrgId) {
    return (
      <div className="container mx-auto p-6">
        <Card>
          <CardContent className="p-6">
            <p className="text-muted-foreground">
              Selecione ou crie uma organização em{" "}
              <a href="/organization" className="text-primary underline">
                Organizações
              </a>{" "}
              para gerenciar clientes.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <PageContainer variant="largo">
      <div className="flex items-center justify-between">
        <div>
          <PageTitle>
            <Users className="w-5 h-5" /> Clientes
          </PageTitle>
          <p className="text-muted-foreground">CRM compartilhado da organização.</p>
        </div>
        {canEdit && (
          <Button onClick={openNew}>
            <Plus className="h-4 w-4 " /> Novo cliente
          </Button>
        )}
      </div>

      <SearchField
        ref={buscaRef}
        value={search}
        onValueChange={(v) => setSearch(v)}
        label="Buscar"
        placeholder="Buscar por nome, empresa ou e-mail…"
        className="max-w-md"
      />

      <Card>
        <CardHeader>
          <CardTitle
            className={
              isLoading || semDados ? undefined : "text-body font-medium text-muted-foreground"
            }
          >
            {isLoading
              ? "Carregando clientes…"
              : semDados
                ? "Clientes"
                : plural(filtered.length, "cliente", "clientes")}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <p className="text-muted-foreground">Carregando…</p>
          ) : semDados ? (
            <ErrorState
              title="Não foi possível carregar os clientes"
              onRetry={() => {
                void refetch();
                buscaRef.current?.focus();
              }}
            />
          ) : filtered.length === 0 ? (
            search ? (
              <EmptyState
                icon={Users}
                size="compact"
                title={`Nenhum cliente encontrado para “${search}”`}
                actionLabel="Limpar filtros"
                onAction={limparEBuscarFoco}
              />
            ) : (
              <EmptyState
                icon={Users}
                title="Nenhum cliente cadastrado"
                description={
                  canEdit ? "Cadastre o cliente para usar a marca e os contatos nas OS." : undefined
                }
                actionLabel={canEdit ? "Novo cliente" : undefined}
                onAction={openNew}
              />
            )
          ) : (
            <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,300px),1fr))] gap-3">
              {filtered.map((c) => (
                <div
                  key={c.id}
                  className="flex h-full flex-col gap-2 p-4 border rounded-md bg-card"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold truncate" title={c.name}>
                        {c.name}
                      </p>
                      {c.company && (
                        <p className="text-sm text-muted-foreground truncate" title={c.company}>
                          {c.company}
                        </p>
                      )}
                    </div>
                    {c.eh_teste && (
                      <Badge
                        variant="outline"
                        className="shrink-0"
                        title="Cadastro de demonstração"
                      >
                        Teste
                      </Badge>
                    )}
                    {!c.is_active && (
                      <Badge variant="secondary" className="shrink-0">
                        Inativo
                      </Badge>
                    )}
                  </div>
                  {c.email && <p className="text-xs text-muted-foreground">{c.email}</p>}
                  {c.phone && <p className="text-xs text-muted-foreground">{c.phone}</p>}
                  <div className="mt-auto flex flex-wrap items-center gap-1 pt-2">
                    <Button variant="ghost" size="sm" asChild>
                      <Link to={`/clients/${c.id}/brand`}>
                        <Palette className="h-4 w-4 " /> Brand
                      </Link>
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => setContactsClient(c)}>
                      <ContactRound className="h-4 w-4 " /> Contatos
                    </Button>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="ml-auto h-9w-9"
                          aria-label={`Ações de ${c.name}`}
                        >
                          <MoreHorizontal />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        {podeResumo && (
                          <DropdownMenuItem
                            onClick={() => {
                              setSummaryClient(c);
                              setSummaryPeriod(90);
                            }}
                          >
                            <FileDown className="h-4 w-4 " /> Resumo PDF
                          </DropdownMenuItem>
                        )}
                        {canEdit && (
                          <DropdownMenuItem onClick={() => openEdit(c)}>
                            <Pencil className="h-4 w-4 " /> Editar
                          </DropdownMenuItem>
                        )}
                        {canDelete && (
                          <>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onClick={() => handleToggleActive(c)}>
                              {c.is_active ? (
                                <>
                                  <Archive className="h-4 w-4 " /> Arquivar
                                </>
                              ) : (
                                <>
                                  <RotateCcw className="h-4 w-4 " /> Reativar
                                </>
                              )}
                            </DropdownMenuItem>
                          </>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent size="md">
          <DialogHeader>
            <DialogTitle>{editingId ? "Editar cliente" : "Novo cliente"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="cliente-nome">Nome *</Label>
              <Input
                id="cliente-nome"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="cliente-empresa">Empresa</Label>
              <Input
                id="cliente-empresa"
                value={form.company ?? ""}
                onChange={(e) => setForm({ ...form, company: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-2">
                <Label htmlFor="cliente-e-mail">E-mail</Label>
                <Input
                  id="cliente-e-mail"
                  type="email"
                  value={form.email ?? ""}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="cliente-telefone">Telefone</Label>
                <Input
                  id="cliente-telefone"
                  inputMode="tel"
                  value={form.phone ?? ""}
                  onChange={(e) => setForm({ ...form, phone: maskPhoneInput(e.target.value) })}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="cliente-observa-es">Observações</Label>
              <Textarea
                id="cliente-observa-es"
                rows={3}
                value={form.notes ?? ""}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={handleSave} disabled={addClient.isPending || updateClient.isPending}>
              Salvar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!summaryClient} onOpenChange={(o) => !o && setSummaryClient(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Resumo do Projeto — {summaryClient?.name}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <Label htmlFor="cliente-per-odo">Período</Label>
            <div className="flex gap-2">
              {([30, 90, 365] as const).map((d) => (
                <Button
                  key={d}
                  type="button"
                  variant={summaryPeriod === d ? "default" : "outline"}
                  size="sm"
                  onClick={() => setSummaryPeriod(d)}
                >
                  {`Últimos ${d} dias`}
                </Button>
              ))}
            </div>
            <p className="text-xs text-muted-foreground">
              Inclui KPIs, OSs por status, top técnicas, histórico cronológico e galeria de mockups.
            </p>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setSummaryClient(null)}
              disabled={generatingSummary}
            >
              Cancelar
            </Button>
            <Button onClick={handleGenerateSummary} disabled={generatingSummary}>
              <FileDown className="h-4 w-4 " />
              Gerar PDF
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ClientContactsDialog
        client={contactsClient}
        organizationId={currentOrgId}
        canEdit={canEdit}
        onOpenChange={(open) => !open && setContactsClient(null)}
      />

      <PdfProgressOverlay
        open={!!summaryProgress}
        title={summaryTitle}
        progress={summaryProgress}
        onCancel={generatingSummary ? cancelSummary : undefined}
      />
    </PageContainer>
  );
};

export default ClientsPage;
