import { useState, useMemo, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  FolderOpen,
  ClipboardList,
  Sparkles,
  Clock,
  Settings2,
  RotateCcw,
  Building2,
  Check,
  LayoutDashboard,
} from "lucide-react";
import {
  DndContext,
  closestCenter,
  PointerSensor,
  KeyboardSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy, arrayMove } from "@dnd-kit/sortable";
import { getDefaultColumns, type ColumnCount } from "@/components/ColumnSelector";
import { useServiceOrders } from "@/features/service-orders";
import { useOrganizations } from "@/hooks/use-organization";
import { useMagicUpHistory } from "@/features/magic-up";
import { useMockupDrafts } from "@/features/mockup/hooks/use-mockup-drafts";
import { useAuth } from "@/hooks/use-auth";
import DashboardWidgetWrapper from "@/components/DashboardWidgetWrapper";
import EmptyState from "@/components/EmptyState";
import ErrorState from "@/components/ErrorState";
import { useWidgetLayout, type WidgetId } from "@/hooks/use-widget-layout";
import { useOrganizationInvites } from "@/features/organization/hooks/use-invites";
import heroMockup from "@/assets/hero-mockup.jpg";
import mockupCard from "@/assets/mockup-card.jpg";
import mockupSocial from "@/assets/mockup-social.jpg";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tooltip as UITooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import {
  getGreeting,
  getUserFirstName,
  formatRelativeDate,
  buildWeeklyActivity,
  buildMonthlyHeatmap,
  WIDGET_RENDERERS,
  type WidgetProps,
} from "@/features/dashboard";
import { PageTitle } from "../components/PageHeader";
import PageContainer from "../components/PageContainer";

const Dashboard = () => {
  const { user } = useAuth();
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [gridColumns, setGridColumns] = useState<ColumnCount>(getDefaultColumns);
  const [isEditing, setIsEditing] = useState(false);
  const {
    orders,
    isLoading: ordersLoading,
    isError: ordersError,
    refetch: refetchOrders,
  } = useServiceOrders({ fetchAll: true });
  const {
    items: magicUpItems,
    isLoading: magicUpLoading,
    isError: magicUpError,
    refetch: refetchMagicUp,
  } = useMagicUpHistory();
  const {
    drafts,
    isLoading: draftsLoading,
    isError: draftsError,
    refetch: refetchDrafts,
  } = useMockupDrafts();
  const [retrying, setRetrying] = useState(false);
  const { widgetOrder, hiddenWidgets, updateOrder, resetOrder, isDefault } = useWidgetLayout();
  const { invites, acceptInvite } = useOrganizationInvites(null);
  const { hasNoOrg: noOrg } = useOrganizations();

  const visibleWidgets = widgetOrder.filter((widgetId) => !hiddenWidgets.includes(widgetId));

  const userEmail = user?.email;

  const userInvites = useMemo(() => {
    if (!userEmail) return [];
    return (
      invites
        .filter((i) => i.email.toLowerCase() === userEmail.toLowerCase() && !i.accepted_at)
        // Vencido nao pode ser aceito: sai do botao e aparece como aviso, para nao falhar calado.
        .map((i) => ({ ...i, vencido: new Date(i.expires_at) <= new Date() }))
    );
  }, [invites, userEmail]);

  const greeting = getGreeting();
  const firstName = getUserFirstName(user?.email ?? undefined);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 5 } }),
    useSensor(KeyboardSensor),
  );

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      const { active, over } = event;
      if (over && active.id !== over.id) {
        const oldIdx = widgetOrder.indexOf(active.id as WidgetId);
        const newIdx = widgetOrder.indexOf(over.id as WidgetId);
        updateOrder(arrayMove(widgetOrder, oldIdx, newIdx));
      }
    },
    [widgetOrder, updateOrder],
  );

  const weeklyData = useMemo(
    () =>
      buildWeeklyActivity(
        orders.map((o) => ({ createdAt: o.createdAt })),
        (drafts || []).map((d) => ({ createdAt: d.createdAt })),
        magicUpItems.map((m) => ({ createdAt: m.createdAt })),
      ),
    [orders, drafts, magicUpItems],
  );

  // Erro só conta quando não há dado guardado; ao refazer, a consulta volta a "carregando".
  const ordersFailed = ordersError && orders.length === 0;
  const draftsFailed = draftsError && drafts.length === 0;
  const magicUpFailed = magicUpError && magicUpItems.length === 0;
  const hasError = retrying || ordersFailed || draftsFailed || magicUpFailed;
  const ordersMissing = ordersFailed || ordersLoading;
  const draftsMissing = draftsFailed || draftsLoading;
  const magicUpMissing = magicUpFailed || magicUpLoading;

  const retryFailed = async () => {
    setRetrying(true);
    await Promise.all([
      ordersFailed && refetchOrders(),
      draftsFailed && refetchDrafts(),
      magicUpFailed && refetchMagicUp(),
    ]);
    setRetrying(false);
  };

  const pecas = (q: unknown) => {
    const n = parseInt(String(q)) || 0;
    if (n === 0) return "";
    return ` \u00b7 ${n.toLocaleString("pt-BR")} ${n === 1 ? "pe\u00e7a" : "pe\u00e7as"}`;
  };

  const stats = useMemo(() => {
    const abertas = orders.filter((o) => o.status === "aberta").length;
    const producao = orders.filter((o) => o.status === "em_producao").length;
    const concluidas = orders.filter((o) => o.status === "concluida").length;
    const draftCount = drafts?.length || 0;
    const weeklyOs = weeklyData.map((w) => w.os);
    const weeklyMockups = weeklyData.map((w) => w.mockups);
    const weeklyIa = weeklyData.map((w) => w.ia);
    return [
      {
        label: "OS abertas",
        value: ordersMissing ? null : abertas,
        icon: ClipboardList,
        change: `${orders.length} no total`,
        sparkData: weeklyOs,
        to: "/mockup/service-orders?status=aberta",
      },
      {
        label: "Em Produção",
        value: ordersMissing ? null : producao,
        icon: Clock,
        change: `${concluidas} concluídas`,
        to: "/mockup/service-orders?status=em_producao",
      },
      {
        label: "Imagens IA",
        value: magicUpMissing ? null : magicUpItems.length,
        icon: Sparkles,
        change: `${magicUpItems.filter((i) => i.favorite).length} favoritas`,
        sparkData: weeklyIa,
        to: "/magicup/history",
      },
      {
        label: "Rascunhos",
        value: draftsMissing ? null : draftCount,
        icon: FolderOpen,
        change: draftCount > 0 ? `${draftCount} salvos` : "Sem rascunhos",
        sparkData: weeklyMockups,
        to: "/mockup/drafts",
      },
    ];
  }, [orders, magicUpItems, drafts, weeklyData, ordersMissing, magicUpMissing, draftsMissing]);

  const hasActivity = weeklyData.some((w) => w.os + w.mockups + w.ia > 0);
  // Ao tentar de novo os blocos ficam no lugar, com traço no que falta. As imagens só seguram
  // a tela quando, sem elas, ela pareceria vazia.
  const isLoading =
    !retrying && (ordersLoading || draftsLoading || (magicUpLoading && !hasActivity));

  const recentProjects = useMemo(() => {
    type RecentItem = {
      title: string;
      category: string;
      thumbnail: string;
      lastEdited: string;
      views?: number;
      path?: string;
      _sortDate: string;
    };
    const items: RecentItem[] = [];
    (drafts || []).slice(0, 4).forEach((d) => {
      items.push({
        title: d.name,
        category: "Mockup",
        thumbnail: d.thumbnailUrl || heroMockup,
        lastEdited: formatRelativeDate(d.updatedAt),
        path: `/mockup/new?draft=${d.id}`,
        _sortDate: d.updatedAt,
      });
    });
    orders.slice(0, 4).forEach((o) => {
      items.push({
        title: `OS ${o.osNumber} — ${o.productName}`,
        category: o.technique,
        thumbnail: o.mockupImageUrl || mockupCard,
        lastEdited: `${formatRelativeDate(o.updatedAt)}${pecas(o.quantity)}`,
        path: `/mockup/service-order?edit=${o.id}`,
        _sortDate: o.updatedAt,
      });
    });
    magicUpItems.slice(0, 4).forEach((m) => {
      items.push({
        title: m.productName || m.prompt.slice(0, 40),
        category: "Magic Up",
        thumbnail: m.imageUrl || mockupSocial,
        lastEdited: formatRelativeDate(m.createdAt),
        path: `/magicup/history`,
        _sortDate: m.createdAt,
      });
    });
    items.sort((a, b) => new Date(b._sortDate).getTime() - new Date(a._sortDate).getTime());
    return items.slice(0, gridColumns === 5 ? 10 : gridColumns * 2);
  }, [drafts, orders, magicUpItems, gridColumns]);

  const heatmapData = useMemo(
    () =>
      buildMonthlyHeatmap(
        orders.map((o) => ({ createdAt: o.createdAt })),
        (drafts || []).map((d) => ({ createdAt: d.createdAt })),
        magicUpItems.map((m) => ({ createdAt: m.createdAt })),
      ),
    [orders, drafts, magicUpItems],
  );

  const widgetProps: WidgetProps = {
    stats,
    isLoading,
    hasError,
    weeklyData,
    hasActivity,
    heatmapData,
    recentProjects,
    viewMode,
    setViewMode,
    gridColumns,
    setGridColumns,
  };

  return (
    <PageContainer variant="largo">
      {noOrg && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="mb-8 p-8 rounded-lg border-2 border-dashed border-primary/20 bg-primary/5 flex flex-col items-center text-center"
        >
          <Building2 className="h-12 w-12 text-primary mb-4 opacity-50" />
          <h2 className="text-section font-semibold mb-2">
            Você ainda não faz parte de uma Organização
          </h2>
          <p className="text-muted-foreground max-w-md mb-6">
            Para começar a criar e gerenciar seus projetos, você precisa criar uma organização ou
            ser convidado para uma existente.
          </p>
          <Button onClick={() => (window.location.href = "/organization")} className="gap-2">
            Configurar Organização
          </Button>
        </motion.div>
      )}

      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-6 sm:mb-8 flex items-start justify-between"
      >
        <div data-tour="greeting" className="flex-1">
          {userInvites.length > 0 && (
            <div className="mb-6 space-y-3">
              {userInvites.map((inv) => (
                <motion.div
                  key={inv.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="bg-primary/5 border border-primary/20 rounded-xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-full bg-primary/10">
                      <Building2 className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold">
                        Convite de {inv.organizations?.name || "Organização"}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Você foi convidado para participar desta organização.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 w-full sm:w-auto">
                    {inv.vencido ? (
                      <p className="text-xs font-medium text-destructive text-center sm:text-right">
                        Convite expirado — peça um novo a quem convidou.
                      </p>
                    ) : (
                      <Button
                        size="sm"
                        className="flex-1 sm:flex-none gap-2"
                        onClick={() => acceptInvite.mutate(inv.token)}
                        disabled={acceptInvite.isPending}
                      >
                        <Check className="h-4.5 w-4.5" />
                        Aceitar Convite
                      </Button>
                    )}
                  </div>
                </motion.div>
              ))}
            </div>
          )}
          <PageTitle>
            <motion.span initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
              {greeting}
              {firstName ? "," : "!"}
            </motion.span>
            {firstName && (
              <motion.span
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="text-primary"
              >
                {firstName}
              </motion.span>
            )}
            <motion.span
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 }}
              className="sr-only"
            >
              Olá
            </motion.span>
          </PageTitle>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            Sistema de Criação para o Time de Artes
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {isEditing && !isDefault && (
            <UITooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={resetOrder}
                  className="text-muted-foreground hover:text-foreground"
                  aria-label="Restaurar layout padrão"
                >
                  <RotateCcw className="w-4 h-4 shrink-0" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Restaurar layout padrão</TooltipContent>
            </UITooltip>
          )}
          <UITooltip>
            <TooltipTrigger asChild>
              <Button
                variant={isEditing ? "default" : "outline"}
                size="sm"
                onClick={() => setIsEditing(!isEditing)}
                aria-label={isEditing ? "Concluir edição do layout" : "Personalizar layout"}
                className={isEditing ? "bg-primary text-primary-foreground" : ""}
                data-tour="customize"
              >
                <Settings2 className="w-4 h-4 " />
                <span className="text-xs hidden sm:inline">
                  {isEditing ? "Concluir" : "Personalizar"}
                </span>
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              {isEditing ? "Salvar e sair do modo de edição" : "Arrastar widgets para reorganizar"}
            </TooltipContent>
          </UITooltip>
        </div>
      </motion.div>

      <AnimatePresence>
        {isEditing && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="mb-4 overflow-hidden"
          >
            <div className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary/10 border border-primary/20 text-xs text-primary">
              <Settings2 className="w-4 h-4 shrink-0" />
              <span>
                Arraste os widgets pelas alças <strong>⠿</strong> para reorganizar o dashboard
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {hasError && (
        <Card className="mb-6 sm:mb-8">
          <ErrorState
            title="Alguns dados não carregaram"
            onRetry={() => void retryFailed()}
            retrying={retrying}
          />
        </Card>
      )}

      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={widgetOrder} strategy={verticalListSortingStrategy}>
          <div className="space-y-0">
            {visibleWidgets.length === 0 && (
              <EmptyState
                icon={LayoutDashboard}
                title="Nenhum widget visível"
                description="Todos os blocos do dashboard estão ocultos."
                actionLabel="Escolher widgets"
                actionPath="/dashboard/widgets"
              />
            )}
            {visibleWidgets.map((widgetId) => (
              <DashboardWidgetWrapper key={widgetId} id={widgetId} isEditing={isEditing}>
                {WIDGET_RENDERERS[widgetId] ? (
                  WIDGET_RENDERERS[widgetId](widgetProps)
                ) : (
                  <div className="p-4 border border-dashed rounded-xl text-muted-foreground text-xs italic">
                    Widget "{widgetId}" não encontrado ou desabilitado.
                  </div>
                )}
              </DashboardWidgetWrapper>
            ))}
          </div>
        </SortableContext>
      </DndContext>
    </PageContainer>
  );
};

export default Dashboard;
