import { useOrganizations } from "@/hooks/use-organization";
import { useAnalytics } from "../hooks/use-analytics";
import ErrorState from "@/components/ErrorState";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { StatCard } from "@/components/StatCard";
import { BarChart3, CalendarDays, Coins, Layers, Zap } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { formatNumberBr } from "@/lib/format";
import { chartTick, chartTooltip } from "@/lib/chart-theme";
import { PageTitle } from "../../../components/PageHeader";
import PageContainer from "../../../components/PageContainer";

const currency = (v: number) =>
  new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 2,
  }).format(v);

const compact = (n: number) =>
  new Intl.NumberFormat("pt-BR", { notation: "compact", maximumFractionDigits: 1 }).format(n);

const DashboardAnalyticsPage = () => {
  const { currentOrgId } = useOrganizations();
  const { data, isLoading, refetch } = useAnalytics(currentOrgId);

  if (!currentOrgId) {
    return (
      <div className="container mx-auto max-w-5xl py-8 px-4 sm:px-6 text-center text-muted-foreground">
        Crie ou selecione uma organização para visualizar as análises.
      </div>
    );
  }

  if (isLoading) {
    return (
      <PageContainer variant="largo" aria-busy="true">
        <Skeleton className="h-8 w-64" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-28 rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-80 rounded-xl" />
      </PageContainer>
    );
  }

  const header = (
    <header>
      <PageTitle>
        <BarChart3 className="w-5 h-5 text-primary" aria-hidden="true" />
        Analytics
      </PageTitle>
      <p className="text-muted-foreground mt-2">
        Métricas de uso de IA da sua organização no mês corrente.
      </p>
    </header>
  );

  if (!data) {
    return (
      <div className="container mx-auto max-w-5xl py-8 px-4 sm:px-6 space-y-8">
        {header}
        <Card>
          <ErrorState
            title="Não foi possível carregar as análises"
            description="Se o problema continuar, confirme com o dono da organização se você é administrador."
            onRetry={() => void refetch()}
          />
        </Card>
      </div>
    );
  }

  const cards = [
    {
      label: "Custo total do mês",
      value: currency(data.totalCost),
      suffix: "",
      hint: "custo estimado acumulado",
      icon: Coins,
    },
    {
      label: "Chamadas de IA",
      value: compact(data.totalCalls),
      suffix: "",
      hint: "total do mês",
      icon: Zap,
    },
    {
      label: "Tokens (entrada/saída)",
      value: compact(data.totalTokensIn + data.totalTokensOut),
      suffix: "",
      hint: `${compact(data.totalTokensIn)} entrada · ${compact(data.totalTokensOut)} saída`,
      icon: Layers,
    },
    {
      label: "Dias ativos",
      value: String(data.activeDays),
      suffix: "",
      hint: `média de ${formatNumberBr(data.callsPerActiveDay, 1)} chamadas/dia`,
      icon: CalendarDays,
    },
  ];

  const chartData = data.daily.map((d) => ({
    ...d,
    custo: d.cost,
    label: new Date(d.day + "T12:00:00").toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
    }),
  }));
  const larguraBarra = Math.min(
    32,
    Math.max(8, Math.round(720 / Math.max(chartData.length, 1)) - 8),
  );

  return (
    <PageContainer variant="largo" className="space-y-8">
      {header}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c, i) => (
          <StatCard
            key={c.label}
            index={i}
            icon={c.icon}
            label={c.label}
            value={`${c.value}${c.suffix}`}
            hint={c.hint}
          />
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Chamadas e custo por dia</CardTitle>
          <CardDescription>
            Atividade diária de IA no mês corrente — barras vermelhas de chamadas (eixo esquerdo) e
            barras azuis de custo em reais (eixo direito).
          </CardDescription>
        </CardHeader>
        <CardContent className="h-72">
          {chartData.length === 0 ? (
            <div className="h-full grid place-items-center text-sm text-muted-foreground">
              Nenhuma chamada de IA neste mês.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                <XAxis dataKey="label" tick={chartTick} interval="preserveStartEnd" />
                <YAxis
                  yAxisId="chamadas"
                  allowDecimals={false}
                  tick={chartTick}
                  label={{
                    value: "Chamadas",
                    angle: -90,
                    position: "insideLeft",
                    className: "fill-muted-foreground text-caption",
                  }}
                />
                <YAxis yAxisId="custo" orientation="right" tick={chartTick} width={48} />
                <Tooltip
                  {...chartTooltip}
                  formatter={(value, name) =>
                    name === "calls" ? [`${value}`, "Chamadas"] : [currency(Number(value)), "Custo"]
                  }
                  labelFormatter={(label) => `Dia ${label}`}
                />
                <Bar
                  yAxisId="chamadas"
                  dataKey="calls"
                  barSize={larguraBarra}
                  fill="hsl(var(--chart-1))"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  yAxisId="custo"
                  dataKey="custo"
                  barSize={larguraBarra}
                  fill="hsl(var(--chart-2))"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Recursos mais usados</CardTitle>
            <CardDescription>Maior custo acumulado no mês.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {data.byFeature.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-6">Sem dados.</p>
            ) : (
              data.byFeature.slice(0, 6).map((f) => (
                <div key={f.feature} className="flex items-center justify-between text-sm">
                  <span className="truncate">{f.feature}</span>
                  <span className="text-muted-foreground tabular-nums">
                    {currency(f.cost)}
                    <span className="text-xs"> · {f.calls}</span>
                  </span>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Top modelos</CardTitle>
            <CardDescription>Distribuição de uso por modelo de IA.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {data.byModel.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-6">Sem dados.</p>
            ) : (
              data.byModel.slice(0, 6).map((m) => (
                <div key={m.model} className="flex items-center justify-between text-sm">
                  <span className="truncate">{m.model}</span>
                  <span className="text-muted-foreground tabular-nums">
                    {currency(m.cost)}
                    <span className="text-xs"> · {m.calls}</span>
                  </span>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </PageContainer>
  );
};

export default DashboardAnalyticsPage;
