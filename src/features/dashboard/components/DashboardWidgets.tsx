import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { CalendarDays, FolderOpen, BarChart3 } from "lucide-react";
import ProjectCard from "@/components/ProjectCard";
import MockupListItem from "@/components/MockupListItem";
import EmptyState from "@/components/EmptyState";
import { LayoutPopover } from "@/components/LayoutPopover";
import type { ColumnCount } from "@/components/ColumnSelector";
import {
  StatCardSkeleton,
  ProjectCardSkeleton,
  ChartSkeleton,
} from "@/components/DashboardSkeleton";
import type { WidgetId } from "@/hooks/use-widget-layout";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend,
} from "recharts";
import { Tooltip as UITooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { StatCard } from "@/components/StatCard";
import { quickActions, columnClasses } from "../constants";
import type { buildMonthlyHeatmap } from "../helpers";
import { chartTick, chartTooltip } from "@/lib/chart-theme";

export interface WidgetProps {
  stats: {
    label: string;
    value: number | null;
    icon: React.ComponentType<{ className?: string }>;
    change: string;
    sparkData?: number[];
    to: string;
  }[];
  isLoading: boolean;
  /** Alguma das consultas falhou e não há dado guardado dela. */
  hasError?: boolean;
  weeklyData: { label: string; os: number; mockups: number; ia: number }[];
  hasActivity: boolean;
  heatmapData: ReturnType<typeof buildMonthlyHeatmap>;
  recentProjects: {
    title: string;
    category: string;
    thumbnail: string;
    lastEdited: string;
    views?: number;
    path?: string;
  }[];
  viewMode: "grid" | "list";
  setViewMode: (v: "grid" | "list") => void;
  gridColumns: ColumnCount;
  setGridColumns: (c: ColumnCount) => void;
}

export const WIDGET_RENDERERS: Record<WidgetId, (props: WidgetProps) => React.ReactNode> = {
  stats: ({ stats, isLoading }) => (
    <div
      className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6 sm:mb"
      role="region"
      aria-label="Métricas do sistema"
      aria-live="polite"
      data-tour="stats"
    >
      {isLoading
        ? Array.from({ length: 4 }).map((_, i) => <StatCardSkeleton key={i} />)
        : stats.map((stat, i) => <StatCard key={stat.label} {...stat} index={i} />)}
    </div>
  ),

  "quick-actions": () => (
    <div className="mb-6 sm:mb-8" data-tour="quick-actions">
      <h2 className="text-section font-semibold text-foreground mb-3">Ações Rápidas</h2>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {quickActions.map((action, i) => (
          <motion.div
            key={action.title}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 + i * 0.03 }}
            whileHover={{ scale: 1.03, y: -2 }}
            whileTap={{ scale: 0.97 }}
          >
            <Link
              to={action.path}
              className="flex h-full flex-col items-center gap-2 p-4 rounded-lg border bg-card shadow-card hover:border-primary/40 hover:shadow-elevated transition-[color,background-color,border-color,box-shadow,transform,opacity] group text-center"
            >
              <div className={`w-10 h-10 rounded-xl ${action.bg} flex items-center justify-center`}>
                <action.icon className={`w-5 h-5 ${action.color}`} />
              </div>
              <div>
                <h3 className="text-section font-semibold text-foreground">{action.title}</h3>
                <p className="text-caption text-muted-foreground mt-0.5 hidden sm:block">
                  {action.description}
                </p>
              </div>
            </Link>
          </motion.div>
        ))}
      </div>
    </div>
  ),

  "activity-chart": ({ weeklyData, hasActivity, isLoading, hasError }) =>
    isLoading ? (
      <div className="mb-6 sm:mb-8" data-tour="activity-chart">
        <ChartSkeleton />
      </div>
    ) : (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="mb-6 sm:mb-8 rounded-lg border bg-card shadow-card p-4"
        data-tour="activity-chart"
      >
        <h2 className="text-section font-semibold text-foreground mb-4">Atividade Semanal</h2>
        {hasActivity ? (
          <ResponsiveContainer width="100%" height={208}>
            <BarChart data={weeklyData} barGap={2}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
              <XAxis dataKey="label" tick={chartTick} axisLine={false} tickLine={false} />
              <YAxis
                allowDecimals={false}
                tick={chartTick}
                axisLine={false}
                tickLine={false}
                width={24}
              />
              <Tooltip {...chartTooltip} labelStyle={{ color: "hsl(var(--foreground))" }} />
              <Bar dataKey="os" name="Ordens" fill="hsl(var(--primary))" radius={[3, 3, 0, 0]} />
              <Bar
                dataKey="mockups"
                name="Mockups"
                fill="hsl(var(--secondary))"
                radius={[3, 3, 0, 0]}
              />
              <Bar dataKey="ia" name="Magic Up" fill="hsl(var(--accent))" radius={[3, 3, 0, 0]} />
              <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
            <BarChart3 className="w-8 h-8 mb-2 opacity-30" />
            <p className="text-xs">
              {hasError
                ? "Não foi possível carregar a atividade."
                : "Crie mockups, ordens ou imagens para ver sua atividade aqui"}
            </p>
          </div>
        )}
      </motion.div>
    ),

  heatmap: ({ heatmapData, hasError }) => {
    const WEEKDAY_NAMES = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "S\u00e1b"];
    const { days, maxCount, monthName, year, today, firstDayOfWeek } = heatmapData;
    const totalWeeks = Math.ceil((firstDayOfWeek + days.length) / 7);
    const getIntensityClass = (count: number) => {
      if (count === 0) return "bg-muted/50";
      const ratio = count / maxCount;
      if (ratio <= 0.25) return "bg-primary/15 text-foreground";
      if (ratio <= 0.5) return "bg-primary/30 text-foreground";
      if (ratio <= 0.75) return "bg-primary/45 text-foreground";
      return "bg-primary text-primary-foreground";
    };
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.35 }}
        className="mb-6 sm:mb-8 rounded-lg border bg-card shadow-card p-4"
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <CalendarDays className="w-4 h-4 text-primary" />
            <h2 className="text-section font-semibold text-foreground">
              Atividade — {monthName} {year}
            </h2>
          </div>
        </div>
        <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
          <div className="flex gap-1 shrink-0">
            <div className="flex w-8 flex-col gap-1 mr-1 pt-0">
              {WEEKDAY_NAMES.map((label) => (
                <div key={label} className="h-6 flex items-center text-xs text-muted-foreground">
                  {label}
                </div>
              ))}
            </div>
            {Array.from({ length: totalWeeks }).map((_, weekIdx) => (
              <div key={weekIdx} className="flex w-10 flex-col gap-1">
                {Array.from({ length: 7 }).map((_, dayIdx) => {
                  const dayNum = weekIdx * 7 + dayIdx - firstDayOfWeek + 1;
                  const dayData = days.find((d) => d.day === dayNum);
                  if (!dayData) return <div key={dayIdx} className="h-6 rounded-sm" />;
                  return (
                    <UITooltip key={dayIdx}>
                      <TooltipTrigger asChild>
                        <motion.div
                          initial={{ opacity: 0, scale: 0.5 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ delay: dayData.day * 0.01 }}
                          className={`h-6 w-10 flex items-center justify-center text-xs rounded-sm cursor-default transition-colors ${getIntensityClass(dayData.count)} ${dayData.day === today ? "ring-1 ring-primary ring-offset-1 ring-offset-card" : ""}`}
                        >
                          {dayData.day}
                        </motion.div>
                      </TooltipTrigger>
                      <TooltipContent side="top" className="text-xs">
                        <span className="font-semibold">
                          {dayData.day}/{monthName.slice(0, 3)}
                        </span>
                        {" — "}
                        {hasError
                          ? "Atividade indisponível"
                          : dayData.count === 0
                            ? "Sem atividade"
                            : `${dayData.count} atividade${dayData.count > 1 ? "s" : ""}`}
                      </TooltipContent>
                    </UITooltip>
                  );
                })}
              </div>
            ))}
          </div>
          <div className="shrink-0">
            <p className="text-2xl font-semibold tabular-nums">
              {days.reduce((acc, d) => acc + d.count, 0).toLocaleString("pt-BR")}
            </p>
            <p className="text-sm text-muted-foreground">
              ordens, mockups e imagens criados em {monthName}
            </p>
            <div className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
              <span>Menos</span>
              <div className="w-4 h-4 rounded-sm bg-muted/50" />
              <div className="w-4 h-4 rounded-sm bg-primary/15" />
              <div className="w-4 h-4 rounded-sm bg-primary/30" />
              <div className="w-4 h-4 rounded-sm bg-primary/45" />
              <div className="w-4 h-4 rounded-sm bg-primary" />
              <span>Mais</span>
            </div>
          </div>
        </div>
      </motion.div>
    );
  },

  "recent-projects": ({
    recentProjects,
    isLoading,
    hasError,
    viewMode,
    setViewMode,
    gridColumns,
    setGridColumns,
  }) => (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-section font-semibold text-foreground">Projetos Recentes</h2>
        <LayoutPopover
          viewMode={viewMode}
          setViewMode={setViewMode}
          gridColumns={gridColumns}
          setGridColumns={setGridColumns}
        />
      </div>
      {isLoading ? (
        <div
          className={`grid ${columnClasses[gridColumns] || columnClasses[4]} gap-3 sm:gap-4`}
          aria-busy="true"
        >
          {Array.from({ length: 4 }).map((_, i) => (
            <ProjectCardSkeleton key={i} />
          ))}
        </div>
      ) : recentProjects.length === 0 && hasError ? (
        <p className="py-8 text-center text-sm text-muted-foreground">
          Não foi possível carregar os projetos.
        </p>
      ) : recentProjects.length === 0 ? (
        <EmptyState
          icon={FolderOpen}
          title="Nenhum projeto recente"
          description="Comece agora e crie seu primeiro mockup profissional para produção."
          actionLabel="Criar primeiro mockup"
          actionPath="/mockup/new"
        />
      ) : (
        <AnimatePresence mode="wait">
          {viewMode === "grid" ? (
            <motion.div
              key="grid"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className={`grid ${columnClasses[gridColumns] || columnClasses[4]} gap-3 sm:gap-4`}
            >
              {recentProjects.map((project, i) => (
                <ProjectCard key={project.title + i} {...project} index={i} />
              ))}
            </motion.div>
          ) : (
            <motion.div
              key="list"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col gap-3"
            >
              {recentProjects.map((project, i) => (
                <MockupListItem key={project.title + i} {...project} index={i} />
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      )}
    </div>
  ),
};
