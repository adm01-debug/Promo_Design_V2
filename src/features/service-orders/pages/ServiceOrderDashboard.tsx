import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { useServiceOrders, STATUS_CONFIG, type OsStatus } from "@/features/service-orders";
import { computeDashboardMetrics } from "@/features/service-orders/lib/dashboard-metrics";
import {
  BarChart3,
  ClipboardList,
  TrendingUp,
  Calendar,
  ArrowRight,
  FileText,
  Package,
  Clock,
  ThumbsUp,
  Truck,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import ErrorState from "@/components/ErrorState";
import { formatDateBr } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
  PieChart,
  Pie,
  LineChart,
  Line,
  CartesianGrid,
  Legend,
} from "recharts";
import { chartLegend, chartTick } from "@/lib/chart-theme";
import { StatCard } from "@/components/StatCard";
import type { LucideIcon } from "lucide-react";
import { PageTitle } from "../../../components/PageHeader";
import { plural } from "@/lib/plural";

const STATUS_CHART_COLORS: Record<OsStatus, string> = {
  aberta: "hsl(var(--status-aberta))",
  aprovada: "hsl(var(--status-aprovada))",
  em_producao: "hsl(var(--status-producao))",
  pronta: "hsl(var(--status-pronta))",
  entregue: "hsl(var(--status-entregue))",
  concluida: "hsl(var(--status-concluida))",
  cancelada: "hsl(var(--status-cancelada))",
};

const CustomTooltip = ({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ name: string; value: number; payload?: { fullName?: string } }>;
  label?: string;
}) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-popover border border-border rounded-lg px-3 py-2 shadow-elevated text-xs">
      <p className="font-semibold text-foreground mb-1">{payload[0]?.payload?.fullName || label}</p>
      {payload.map((p, i: number) => (
        <p key={i} className="text-muted-foreground">
          {p.name}: <span className="font-mono font-semibold text-foreground">{p.value}</span>
        </p>
      ))}
    </div>
  );
};

const ServiceOrderDashboard = () => {
  const { orders, isLoading, isError, isFetching, refetch } = useServiceOrders({ fetchAll: true });
  const navigate = useNavigate();

  const metrics = useMemo(() => computeDashboardMetrics(orders), [orders]);

  const statusCards: { key: OsStatus; icon: LucideIcon }[] = [
    { key: "aberta", icon: FileText },
    { key: "aprovada", icon: ThumbsUp },
    { key: "em_producao", icon: Clock },
    { key: "pronta", icon: Package },
    { key: "entregue", icon: Truck },
    { key: "concluida", icon: CheckCircle2 },
    { key: "cancelada", icon: XCircle },
  ];

  /** Falha sem nada guardado para mostrar: nunca vira zero nem "nenhuma atrasada". */
  const semDados = isError && orders.length === 0;

  const [showAllOverdue, setShowAllOverdue] = useState(false);
  const [showAllDeliveries, setShowAllDeliveries] = useState(false);
  const entregasOrdenadas = useMemo(
    () =>
      [...metrics.deliveriesThisMonth].sort((a, b) =>
        (a.deliveryDate ?? "").localeCompare(b.deliveryDate ?? ""),
      ),
    [metrics.deliveriesThisMonth],
  );

  const header = (
    <div className="px-6 pt-6 pb-2 flex items-center justify-between">
      <div>
        <PageTitle>
          <BarChart3 className="w-5 h-5 text-primary" />
          Dashboard OS
        </PageTitle>
        {!semDados && (
          <p className="text-xs text-muted-foreground mt-1">
            {isLoading
              ? "Carregando ordens…"
              : `${plural(orders.length, "ordem registrada", "ordens registradas")} • ${metrics.totalQty.toLocaleString("pt-BR")} peças no total`}
          </p>
        )}
      </div>
      <Button size="sm" className="gap-2" onClick={() => navigate("/mockup/service-orders")}>
        Ver Todas <ArrowRight className="w-4.5 h-4.5" />
      </Button>
    </div>
  );

  if (semDados || isLoading) {
    return (
      <div className="bg-background">
        {header}
        {semDados ? (
          <ErrorState
            size="page"
            title="Não foi possível carregar o painel de OS"
            onRetry={() => void refetch()}
            retrying={isFetching}
          />
        ) : (
          <div className="px-6 py-4 space-y-6" aria-busy="true">
            <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-7 gap-4">
              {statusCards.map(({ key }) => (
                <Skeleton key={key} className="h-32 rounded-lg" />
              ))}
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <Skeleton className="h-72 rounded-lg" />
              <Skeleton className="h-72 rounded-lg lg:col-span-2" />
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="bg-background">
      {header}

      <div className="px-6 py-4 space-y-6">
        {/* Status Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-7 gap-4">
          {statusCards.map(({ key, icon }, i) => {
            const cfg = STATUS_CONFIG[key] ?? STATUS_CONFIG.aberta;
            const StatusIcon = cfg.icon;
            return (
              <StatCard
                key={key}
                index={i}
                to={`/mockup/service-orders?status=${key}`}
                icon={icon}
                value={metrics.byStatus[key]}
                label={
                  <span className="inline-flex items-center gap-1">
                    {StatusIcon && <StatusIcon className="h-4 w-4 shrink-0" aria-hidden="true" />}
                    {cfg.label}
                  </span>
                }
              />
            );
          })}
        </div>

        {/* Deliveries + Overdue */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className={`rounded-xl border p-4 ${
              metrics.overdue.length > 0
                ? "bg-destructive/5 border-destructive/20"
                : "bg-card border-border"
            }`}
          >
            <h2 className="text-section font-semibold text-foreground flex items-center gap-2 mb-2">
              <Clock className="w-4 h-4 text-destructive" />
              Entregas Atrasadas
            </h2>
            {metrics.overdue.length === 0 ? (
              <p className="text-xs text-success text-center py-2">Nenhuma entrega atrasada</p>
            ) : (
              <div className="space-y-2">
                {metrics.overdue.slice(0, showAllOverdue ? undefined : 5).map((o) => (
                  <Link
                    key={o.id}
                    to={`/mockup/service-order?edit=${o.id}`}
                    className="flex items-center justify-between rounded-lg bg-destructive/10 px-3 py-2 transition-colors hover:bg-destructive/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <div>
                      <p className="text-xs font-semibold text-foreground">{o.productName}</p>
                      <p className="text-xs leading-[18px] text-foreground">
                        {o.clientName} • Entrega:{" "}
                        <span className="font-semibold text-destructive">
                          {formatDateBr(o.deliveryDate)}
                        </span>
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
            {metrics.overdue.length > 5 ? (
              <Button
                variant="link"
                size="sm"
                className="mt-1 w-full text-destructive"
                onClick={() => setShowAllOverdue((v) => !v)}
              >
                {showAllOverdue
                  ? "Mostrar só 5"
                  : `Ver todas as ${metrics.overdue.length} atrasadas`}
              </Button>
            ) : (
              <p className="text-xs text-muted-foreground mt-2 text-center">
                {metrics.overdue.length === 1
                  ? "1 atrasada"
                  : `${metrics.overdue.length} atrasadas`}
              </p>
            )}
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="bg-card rounded-xl border border-border p-4"
          >
            <h2 className="text-section font-semibold text-foreground flex items-center gap-2 mb-3">
              <Calendar className="w-4 h-4 text-primary" />
              Entregas do Mês
            </h2>
            {metrics.deliveriesThisMonth.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-4">
                Nenhuma entrega programada
              </p>
            ) : (
              <div className="space-y-2">
                {(showAllDeliveries ? entregasOrdenadas : entregasOrdenadas.slice(0, 5)).map(
                  (o) => {
                    const cfg = STATUS_CONFIG[o.status] ?? STATUS_CONFIG.aberta;
                    return (
                      <Link
                        key={o.id}
                        to={`/mockup/service-order?edit=${o.id}`}
                        className="flex items-center justify-between rounded-lg bg-muted/30 px-3 py-2 transition-colors hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <div className="flex-1 min-w-0">
                          <p
                            className="text-xs font-semibold text-foreground truncate"
                            title={o.productName}
                          >
                            {o.productName}
                          </p>
                          <p className="text-caption leading-[18px] text-muted-foreground">
                            {o.clientName} • {formatDateBr(o.deliveryDate)}
                          </p>
                        </div>
                        <span className={`font-medium px-2 .5 rounded-full ${cfg.bg} ${cfg.color}`}>
                          {cfg.label}
                        </span>
                      </Link>
                    );
                  },
                )}
              </div>
            )}
            {entregasOrdenadas.length > 5 ? (
              <Button
                variant="link"
                size="sm"
                className="mt-2 w-full"
                onClick={() => setShowAllDeliveries((v) => !v)}
              >
                {showAllDeliveries
                  ? "Mostrar só 5"
                  : `Ver todas as ${entregasOrdenadas.length} entregas`}
              </Button>
            ) : (
              <p className="text-xs text-muted-foreground mt-3 text-center">
                {entregasOrdenadas.length === 1
                  ? "1 entrega"
                  : `${entregasOrdenadas.length} entregas`}
              </p>
            )}
          </motion.div>
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Status Pie Chart */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25 }}
            className="bg-card rounded-xl border border-border p-4"
          >
            <h2 className="text-section font-semibold text-foreground flex items-center gap-2 mb-4">
              <ClipboardList className="w-4 h-4 text-primary" />
              Distribuição por Status
            </h2>
            {metrics.statusPieData.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-12">
                Nenhuma OS registrada
              </p>
            ) : (
              <>
                <p className="sr-only">
                  Distribuição por status:{" "}
                  {metrics.statusPieData
                    .map((d) => `${d.name}: ${d.value} ${d.value === 1 ? "ordem" : "ordens"}`)
                    .join("; ")}
                  .
                </p>
                <div aria-hidden="true">
                  <ResponsiveContainer width="100%" height={240}>
                    <PieChart>
                      <Pie
                        data={metrics.statusPieData}
                        cx="50%"
                        cy="50%"
                        innerRadius={45}
                        outerRadius={75}
                        paddingAngle={3}
                        dataKey="value"
                        stroke="none"
                      >
                        {metrics.statusPieData.map((entry) => (
                          <Cell
                            key={entry.status}
                            fill={STATUS_CHART_COLORS[entry.status as OsStatus]}
                          />
                        ))}
                      </Pie>
                      <Tooltip content={<CustomTooltip />} />
                      <Legend
                        verticalAlign="bottom"
                        wrapperStyle={{ paddingTop: 8, ...chartLegend }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </>
            )}
          </motion.div>

          {/* Technique Bar Chart */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="bg-card rounded-xl border border-border p-4 lg:col-span-2"
          >
            <h2 className="text-section font-semibold text-foreground flex items-center gap-2 mb-4">
              <ClipboardList className="w-4 h-4 text-primary" />
              OS por Técnica de Gravação
            </h2>
            {metrics.techniqueBarData.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-12">
                Nenhuma OS registrada
              </p>
            ) : (
              <>
                <p className="sr-only">
                  Ordens de serviço por técnica de gravação:{" "}
                  {metrics.techniqueBarData
                    .map((d) => `${d.name}: ${d.count} ${d.count === 1 ? "ordem" : "ordens"}`)
                    .join("; ")}
                  .
                </p>
                <div aria-hidden="true">
                  <ResponsiveContainer width="100%" height={200}>
                    <BarChart
                      data={metrics.techniqueBarData}
                      layout="vertical"
                      margin={{ left: 10, right: 20 }}
                    >
                      <XAxis type="number" allowDecimals={false} tick={chartTick} />
                      <YAxis type="category" dataKey="name" width={110} tick={chartTick} />
                      <Tooltip content={<CustomTooltip />} />
                      <Bar
                        dataKey="count"
                        name="Ordens"
                        fill="hsl(var(--chart-1))"
                        radius={[0, 4, 4, 0]}
                        barSize={18}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </>
            )}
          </motion.div>
        </div>

        {/* Monthly Trend */}
        <div className="grid grid-cols-1 gap-6">
          {/* Monthly Trend Line Chart */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35 }}
            className="bg-card rounded-xl border border-border p-4"
          >
            <h2 className="text-section font-semibold text-foreground flex items-center gap-2 mb-4">
              <TrendingUp className="w-4 h-4 text-primary" />
              Evolução Mensal (6 meses)
            </h2>
            <p className="sr-only">
              Evolução mensal (6 meses):{" "}
              {metrics.monthlyTrend
                .map((d) => `${d.month}: ${d.total} no total, ${d.concluidas} concluídas`)
                .join("; ")}
              .
            </p>
            <div aria-hidden="true">
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={metrics.monthlyTrend} margin={{ left: -10, right: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="month" tick={chartTick} />
                  <YAxis allowDecimals={false} tick={chartTick} />
                  <Tooltip content={<CustomTooltip />} />
                  <Line
                    type="monotone"
                    dataKey="total"
                    name="Total"
                    stroke="hsl(var(--primary))"
                    strokeWidth={2}
                    dot={{ r: 4, fill: "hsl(var(--primary))" }}
                  />
                  <Line
                    type="monotone"
                    dataKey="concluidas"
                    name="Concluídas"
                    stroke="hsl(var(--status-concluida))"
                    strokeWidth={2}
                    dot={{ r: 4, fill: "hsl(var(--status-concluida))" }}
                  />
                  <Legend wrapperStyle={chartLegend} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export default ServiceOrderDashboard;
