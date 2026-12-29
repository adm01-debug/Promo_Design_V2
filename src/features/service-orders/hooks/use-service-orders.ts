import { useCallback, useMemo } from "react";
import { CheckCircle2, type LucideIcon } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { useOrganizations } from "@/hooks/use-organization";
import type { Tables, TablesInsert, TablesUpdate } from "@/integrations/supabase/types";
import { checkOrderEdit, OrderEditError, type OrderEditViolation } from "../lib/order-edit-guard";
import { execucaoPayload } from "../lib/execucao-payload";
import { ErroAviso } from "@/lib/mensagem-erro";

/** Onde a peça é gravada: `interna` (Fast) ou `externa` (fabricado/gravadora). */
export type Execucao = "interna" | "externa";

/**
 * Telemetria de conformidade: registra tentativas bloqueadas pela guarda de edição.
 * Nunca bloqueia a UX — falhas de log são silenciadas de propósito.
 */
function logOrderEditBlocked(orderId: string, violation: OrderEditViolation): void {
  void (async () => {
    try {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) return;
      await supabase.from("audit_log").insert({
        user_id: auth.user.id,
        table_name: "service_orders",
        record_id: orderId,
        action: "order.edit_blocked",
        new_values: {
          code: violation.code,
          status: violation.status,
          fields: violation.fields,
        },
      });
    } catch {
      /* telemetria best-effort */
    }
  })();
}

export type OsStatus =
  "aberta" | "aprovada" | "em_producao" | "pronta" | "entregue" | "concluida" | "cancelada";

// ─── State Machine: transições válidas de status ───────────
export const STATUS_TRANSITIONS: Record<OsStatus, OsStatus[]> = {
  aberta: ["aprovada", "cancelada"],
  aprovada: ["em_producao", "cancelada"],
  em_producao: ["pronta", "cancelada"],
  pronta: ["entregue"],
  entregue: ["concluida"],
  concluida: [],
  cancelada: ["aberta"],
};

export function canTransition(from: OsStatus, to: OsStatus): boolean {
  return STATUS_TRANSITIONS[from]?.includes(to) ?? false;
}

export function getNextStatuses(current: OsStatus): OsStatus[] {
  return STATUS_TRANSITIONS[current] ?? [];
}

export interface StoredServiceOrder {
  id: string;
  osNumber: string;
  status: OsStatus;
  date: string;
  deliveryDate: string;
  clientName: string;
  clientCompany: string;
  clientPhone: string;
  clientEmail: string;
  productName: string;
  productSku: string;
  productMaterial: string;
  productColors: string;
  technique: string;
  areaName: string;
  areaWidth: string;
  areaHeight: string;
  areaShape: string;
  artColors: string;
  artDpi: string;
  artFile: string;
  artFileDataUrl: string;
  quantity: string;
  observations: string;
  mockupImageUrl: string;
  identificacaoCaixa: string;
  materialEvento: boolean;
  aprovarPrimeiraPeca: boolean;
  qtdCompra: string;
  qtdLiberada: string;
  fazParteKit: boolean;
  gravacaoDetalhe: string;
  /** `interna` = Fast; `externa` = fabricado/gravadora. `null` = não informado. */
  execucao?: Execucao | null;
  /** Demonstração/teste: não é O.S. de verdade (migration `20261231220000`). */
  ehTeste?: boolean;
  artAssetId?: string | null;
  lockVersion: number;
  deletedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export function rowToOrder(row: Tables<"service_orders">): StoredServiceOrder {
  return {
    id: row.id,
    osNumber: row.os_number,
    status: row.status as OsStatus,
    date: row.date,
    deliveryDate: row.delivery_date ?? "",
    clientName: row.client_name,
    clientCompany: row.client_company ?? "",
    clientPhone: row.client_phone ?? "",
    clientEmail: row.client_email ?? "",
    productName: row.product_name,
    productSku: row.product_sku ?? "",
    productMaterial: row.product_material ?? "",
    productColors: row.product_colors ?? "",
    technique: row.technique,
    areaName: row.area_name ?? "",
    areaWidth: row.area_width ?? "",
    areaHeight: row.area_height ?? "",
    areaShape: row.area_shape ?? "",
    artColors: row.art_colors ?? "",
    artDpi: row.art_dpi ?? "",
    artFile: row.art_file ?? "",
    artFileDataUrl: row.art_file_data_url ?? "",
    quantity: String(row.quantity),
    observations: row.observations ?? "",
    mockupImageUrl: row.mockup_image_url ?? "",
    identificacaoCaixa: row.identificacao_caixa ?? "",
    materialEvento: row.material_evento ?? false,
    aprovarPrimeiraPeca: row.aprovar_primeira_peca ?? false,
    qtdCompra: row.qtd_compra ?? "",
    qtdLiberada: row.qtd_liberada ?? "",
    fazParteKit: row.faz_parte_kit ?? false,
    gravacaoDetalhe: row.gravacao_detalhe ?? "",
    execucao: (row.execucao as Execucao | null) ?? null,
    ehTeste: (row as unknown as { eh_teste?: boolean | null }).eh_teste ?? false,
    artAssetId: (row as unknown as { art_asset_id?: string | null }).art_asset_id ?? null,
    lockVersion: (row as unknown as { lock_version?: number }).lock_version ?? 1,
    deletedAt: (row as unknown as { deleted_at?: string | null }).deleted_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export interface UseServiceOrdersOptions {
  page?: number;
  pageSize?: number;
  search?: string;
  status?: OsStatus | "all";
  sortAsc?: boolean;
  /** Optional product name/SKU substring filter (case-insensitive). */
  productQuery?: string;
  /** Lower bound (inclusive) for `created_at`, ISO string. */
  dateFrom?: string;
  /** Upper bound (inclusive) for `created_at`, ISO string. */
  dateTo?: string;
  /**
   * Busca TODAS as ordens correspondentes (pagina além do limite por
   * requisição do Supabase) em vez de uma única página. Use para métricas
   * e badges, e para o editor (que precisa da ordem e do `lockVersion`
   * corretos mesmo fora da primeira página). Quando setado, `page`/`pageSize`
   * são ignorados.
   */
  fetchAll?: boolean;
}

/** Tamanho máximo por requisição na paginação de `fetchAll`. */
const ALL_CHUNK_SIZE = 1000;

const STATUS_ABERTOS: OsStatus[] = ["aberta", "em_producao"];

/**
 * Quantidade de OS em aberto ou em producao, contada no banco.
 *
 * O menu lateral usava `useServiceOrders({ fetchAll: true })` so para somar
 * duas condicoes: baixava a tabela inteira em blocos de 1000 linhas para
 * chegar a um numero que o banco responde numa consulta com `head: true`.
 */
export function useContadorOsAbertas() {
  const { user } = useAuth();
  const { currentOrgId } = useOrganizations();

  const query = useQuery({
    queryKey: ["service-orders", "contador-abertas", currentOrgId],
    enabled: !!user,
    queryFn: async () => {
      let q = supabase
        .from("service_orders")
        .select("id", { count: "exact", head: true })
        .is("deleted_at", null)
        .in("status", STATUS_ABERTOS);

      if (currentOrgId) q = q.eq("organization_id", currentOrgId);

      const { count, error } = await q;
      if (error) throw error;
      return count ?? 0;
    },
  });

  return query.data ?? 0;
}

export function useServiceOrders(options: UseServiceOrdersOptions = {}) {
  const {
    page = 1,
    pageSize = 20,
    search = "",
    status = "all",
    sortAsc = false,
    productQuery = "",
    dateFrom,
    dateTo,
    fetchAll = false,
  } = options;
  const { user } = useAuth();
  const { currentOrgId } = useOrganizations();
  const queryClient = useQueryClient();

  const { data, isLoading, isError, isFetching, refetch } = useQuery({
    queryKey: [
      "service-orders",
      user?.id,
      currentOrgId,
      fetchAll,
      page,
      pageSize,
      search,
      status,
      sortAsc,
      productQuery,
      dateFrom,
      dateTo,
    ],
    queryFn: async () => {
      if (!user) return { orders: [] as StoredServiceOrder[], total: 0 };

      const buildQuery = () => {
        // Arquivada sai da lista, dos contadores e do editor; volta por Arquivados.
        let query = supabase
          .from("service_orders")
          .select("*", { count: "exact" })
          .is("deleted_at", null);

        // Leitura restrita à organização ativa: a policy de SELECT deixa passar
        // ordens do dono mesmo sem organização, o que misturaria times na tela.
        if (currentOrgId) {
          query = query.eq("organization_id", currentOrgId);
        }

        if (status !== "all") {
          query = query.eq("status", status);
        }

        if (search) {
          // Virgula e parenteses fecham o `or()` e derrubam a consulta inteira.
          const term = search.replace(/[%(),]/g, "");
          query = query.or(
            `os_number.ilike.%${term}%,client_name.ilike.%${term}%,client_company.ilike.%${term}%,product_name.ilike.%${term}%`,
          );
        }

        if (productQuery && productQuery.trim()) {
          const term = productQuery.trim().replace(/[%(),]/g, "");
          query = query.or(`product_name.ilike.%${term}%,product_sku.ilike.%${term}%`);
        }

        if (dateFrom) query = query.gte("created_at", dateFrom);
        if (dateTo) query = query.lte("created_at", dateTo);

        return query.order("created_at", { ascending: sortAsc });
      };

      if (fetchAll) {
        const all: StoredServiceOrder[] = [];
        let total = 0;
        for (let offset = 0; ; offset += ALL_CHUNK_SIZE) {
          const {
            data: rows,
            error,
            count,
          } = await buildQuery().range(offset, offset + ALL_CHUNK_SIZE - 1);
          if (error) throw error;
          if (count != null) total = count;
          const mapped = (rows ?? []).map(rowToOrder);
          all.push(...mapped);
          if (mapped.length < ALL_CHUNK_SIZE) break;
        }
        return { orders: all, total: total || all.length };
      }

      const from = (page - 1) * pageSize;
      const to = from + pageSize - 1;
      const { data: rows, error, count } = await buildQuery().range(from, to);
      // PGRST103: página além do fim (link antigo com ?page=). É lista sem resultado, não falha.
      if (error && error.code !== "PGRST103") throw error;
      return {
        orders: (rows ?? []).map(rowToOrder),
        total: count ?? 0,
      };
    },
    enabled: !!user && !!currentOrgId,
  });

  const orders = useMemo<StoredServiceOrder[]>(() => data?.orders ?? [], [data?.orders]);
  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["service-orders"] });

  const addMutation = useMutation({
    mutationFn: async (
      order: Omit<
        StoredServiceOrder,
        "id" | "status" | "createdAt" | "updatedAt" | "lockVersion" | "deletedAt"
      >,
    ) => {
      if (!user) throw new Error("Sessao ausente");
      if (!currentOrgId) {
        throw new ErroAviso("Selecione uma organização antes de criar a OS");
      }
      const { data, error } = await supabase
        .from("service_orders")
        .insert({
          user_id: user.id,
          organization_id: currentOrgId,
          os_number: order.osNumber,
          date: order.date || new Date().toISOString().split("T")[0],
          delivery_date: order.deliveryDate || null,
          client_name: order.clientName,
          client_company: order.clientCompany || null,
          client_phone: order.clientPhone || null,
          client_email: order.clientEmail || null,
          product_name: order.productName,
          product_sku: order.productSku || null,
          product_material: order.productMaterial || null,
          product_colors: order.productColors || null,
          technique: order.technique,
          area_name: order.areaName || null,
          area_width: order.areaWidth || null,
          area_height: order.areaHeight || null,
          area_shape: order.areaShape || null,
          art_colors: order.artColors || null,
          art_dpi: order.artDpi || null,
          art_file: order.artFile || null,
          art_file_data_url: order.artFileDataUrl || null,
          quantity: parseInt(order.quantity) || 1,
          observations: order.observations || null,
          mockup_image_url: order.mockupImageUrl || null,
          identificacao_caixa: order.identificacaoCaixa || null,
          material_evento: order.materialEvento,
          aprovar_primeira_peca: order.aprovarPrimeiraPeca,
          qtd_compra: order.qtdCompra || null,
          qtd_liberada: order.qtdLiberada || null,
          faz_parte_kit: order.fazParteKit,
          gravacao_detalhe: order.gravacaoDetalhe || null,
          art_asset_id: order.artAssetId ?? null,
          ...execucaoPayload(order.execucao),
        } as unknown as TablesInsert<"service_orders">)
        .select()
        .single();
      if (error) throw error;
      return rowToOrder(data);
    },
    onSuccess: invalidate,
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: Partial<StoredServiceOrder> }) => {
      const dbUpdates: TablesUpdate<"service_orders"> = {};

      // Concurrency check
      const currentOrder = orders.find((o) => o.id === id);

      // Guarda de edição (ERR_ORDER_EDIT): OS concluída é imutável; cancelada só reabre.
      if (currentOrder) {
        const violation = checkOrderEdit(currentOrder.status, updates);
        if (violation) {
          logOrderEditBlocked(id, violation);
          throw new OrderEditError(violation);
        }
      }

      if (currentOrder?.lockVersion !== undefined) {
        dbUpdates.lock_version = currentOrder.lockVersion;
      }

      if (updates.status !== undefined) dbUpdates.status = updates.status;
      if (updates.clientName !== undefined) dbUpdates.client_name = updates.clientName;
      if (updates.clientCompany !== undefined)
        dbUpdates.client_company = updates.clientCompany || null;
      if (updates.clientPhone !== undefined) dbUpdates.client_phone = updates.clientPhone || null;
      if (updates.clientEmail !== undefined) dbUpdates.client_email = updates.clientEmail || null;
      if (updates.productName !== undefined) dbUpdates.product_name = updates.productName;
      if (updates.productSku !== undefined) dbUpdates.product_sku = updates.productSku || null;
      if (updates.productMaterial !== undefined)
        dbUpdates.product_material = updates.productMaterial || null;
      if (updates.productColors !== undefined)
        dbUpdates.product_colors = updates.productColors || null;
      if (updates.technique !== undefined) dbUpdates.technique = updates.technique;
      if (updates.areaName !== undefined) dbUpdates.area_name = updates.areaName || null;
      if (updates.areaWidth !== undefined) dbUpdates.area_width = updates.areaWidth || null;
      if (updates.areaHeight !== undefined) dbUpdates.area_height = updates.areaHeight || null;
      if (updates.areaShape !== undefined) dbUpdates.area_shape = updates.areaShape || null;
      if (updates.artColors !== undefined) dbUpdates.art_colors = updates.artColors || null;
      if (updates.artDpi !== undefined) dbUpdates.art_dpi = updates.artDpi || null;
      if (updates.artFile !== undefined) dbUpdates.art_file = updates.artFile || null;
      if (updates.artFileDataUrl !== undefined)
        dbUpdates.art_file_data_url = updates.artFileDataUrl || null;
      if (updates.observations !== undefined) dbUpdates.observations = updates.observations || null;
      if (updates.deliveryDate !== undefined)
        dbUpdates.delivery_date = updates.deliveryDate || null;
      if (updates.quantity !== undefined) dbUpdates.quantity = parseInt(updates.quantity) || 1;
      if (updates.mockupImageUrl !== undefined)
        dbUpdates.mockup_image_url = updates.mockupImageUrl || null;
      if (updates.identificacaoCaixa !== undefined)
        dbUpdates.identificacao_caixa = updates.identificacaoCaixa || null;
      if (updates.materialEvento !== undefined) dbUpdates.material_evento = updates.materialEvento;
      if (updates.aprovarPrimeiraPeca !== undefined)
        dbUpdates.aprovar_primeira_peca = updates.aprovarPrimeiraPeca;
      if (updates.qtdCompra !== undefined) dbUpdates.qtd_compra = updates.qtdCompra || null;
      if (updates.qtdLiberada !== undefined) dbUpdates.qtd_liberada = updates.qtdLiberada || null;
      if (updates.fazParteKit !== undefined) dbUpdates.faz_parte_kit = updates.fazParteKit;
      if (updates.gravacaoDetalhe !== undefined)
        dbUpdates.gravacao_detalhe = updates.gravacaoDetalhe || null;
      if (updates.artAssetId !== undefined) dbUpdates.art_asset_id = updates.artAssetId ?? null;
      if (updates.execucao !== undefined) dbUpdates.execucao = updates.execucao || null;

      if (Object.keys(dbUpdates).length === 0) return;

      const { error, data } = await supabase
        .from("service_orders")
        .update(dbUpdates)
        .eq("id", id)
        .eq("lock_version", (dbUpdates.lock_version as number) || 0) // Explicit lock check
        .select();

      if (error) throw error;
      if (!data || data.length === 0) {
        throw new ErroAviso("Esta OS foi alterada por outra pessoa. Recarregue a página.");
      }
    },
    onSuccess: invalidate,
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("service_orders")
        .update({ deleted_at: new Date().toISOString() })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: invalidate,
  });

  const addOrder = useCallback(
    async (
      order: Omit<
        StoredServiceOrder,
        "id" | "status" | "createdAt" | "updatedAt" | "lockVersion" | "deletedAt"
      >,
    ) => {
      const result = await addMutation.mutateAsync(order);
      return result;
    },
    [addMutation],
  );

  const updateOrder = useCallback(
    async (id: string, updates: Partial<StoredServiceOrder>) => {
      await updateMutation.mutateAsync({ id, updates });
    },
    [updateMutation],
  );

  const updateStatus = useCallback(
    async (id: string, newStatus: OsStatus) => {
      const order = orders.find((o) => o.id === id);
      if (order && !canTransition(order.status, newStatus)) {
        throw new ErroAviso(
          `Não é possível mudar de ${STATUS_CONFIG[order.status].label} para ${STATUS_CONFIG[newStatus].label}.`,
        );
      }
      await updateOrder(id, { status: newStatus });
    },
    [updateOrder, orders],
  );

  const deleteOrder = useCallback(
    async (id: string) => {
      await deleteMutation.mutateAsync(id);
    },
    [deleteMutation],
  );

  const getOrder = useCallback((id: string) => orders.find((o) => o.id === id) || null, [orders]);

  return {
    orders,
    total,
    totalPages,
    isLoading,
    isError,
    isFetching,
    refetch,
    addOrder,
    updateOrder,
    updateStatus,
    deleteOrder,
    getOrder,
  };
}

// ─── Status State Machine ──────────────────────────────────
export const STATUS_CONFIG: Record<
  OsStatus,
  { label: string; color: string; bg: string; icon?: LucideIcon }
> = {
  aberta: { label: "Aberta", color: "text-status-aberta", bg: "bg-status-aberta/15" },
  aprovada: { label: "Aprovada", color: "text-status-aprovada", bg: "bg-status-aprovada/15" },
  em_producao: {
    label: "Em Produção",
    color: "text-status-producao",
    bg: "bg-status-producao/15",
  },
  pronta: { label: "Pronta", color: "text-status-pronta", bg: "bg-status-pronta/15" },
  entregue: { label: "Entregue", color: "text-status-entregue", bg: "bg-status-entregue/15" },
  concluida: {
    label: "Concluída",
    color: "text-status-concluida",
    bg: "bg-status-concluida/15",
    icon: CheckCircle2,
  },
  cancelada: { label: "Cancelada", color: "text-status-cancelada", bg: "bg-status-cancelada/15" },
};
