/**
 * Pure metric aggregators for the Service Order dashboard.
 *
 * Extracted from `ServiceOrderDashboard.tsx` so the transformations
 * (status counts, technique breakdown, monthly trend, overdue detection)
 * can be regression-tested without mounting Recharts or Framer Motion.
 */
import { STATUS_CONFIG, type OsStatus, type StoredServiceOrder } from "../hooks/use-service-orders";

export interface MonthlyTrendPoint {
  month: string;
  total: number;
  concluidas: number;
  [key: string]: string | number;
}

export interface TechniqueBar {
  name: string;
  fullName: string;
  count: number;
  [key: string]: string | number;
}

export interface StatusPieSlice {
  name: string;
  value: number;
  status: OsStatus;
  [key: string]: string | number;
}

/** Meia-noite local do dia de referencia. */
function startOfDay(reference: Date): Date {
  return new Date(reference.getFullYear(), reference.getMonth(), reference.getDate());
}

const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})/;

/**
 * Dia de entrega lido como data local ("aaaa-mm-dd" ou ISO com hora).
 * 31/12/2026: redesenhado para aceitar ISO completo tambem; data pura vira
 * meia-noite local. Texto fora do padrao devolve "Invalid Date" (nunca atrasa
 * uma ordem por causa de sujeira).
 */
function deliveryDay(deliveryDate: string): Date {
  const m = DATE_ONLY.exec(deliveryDate.trim());
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : new Date(NaN);
}

export interface DashboardMetrics {
  byStatus: Record<OsStatus, number>;
  techniqueBarData: TechniqueBar[];
  deliveriesThisMonth: StoredServiceOrder[];
  overdue: StoredServiceOrder[];
  totalQty: number;
  monthlyTrend: MonthlyTrendPoint[];
  statusPieData: StatusPieSlice[];
}

/**
 * Uma ordem está atrasada quando tem data de entrega e ainda não foi
 * concluída nem cancelada. Regra única: o painel conta e a lista marca com a
 * mesma função.
 */
export function isOverdue(order: StoredServiceOrder, reference: Date = new Date()): boolean {
  if (
    !order.deliveryDate ||
    order.status === "concluida" ||
    order.status === "cancelada" ||
    order.status === "entregue"
  ) {
    return false;
  }
  // Compara dia com dia no horario local: "aaaa-mm-dd" vira meia-noite local,
  // entao uma entrega para hoje so conta como atrasada a partir de amanha.
  return deliveryDay(order.deliveryDate) < startOfDay(reference);
}

/**
 * Compute every dashboard metric. `reference` (defaults to `new Date()`)
 * anchors the "this month" and "overdue" windows so tests are deterministic.
 */
export function computeDashboardMetrics(
  orders: readonly StoredServiceOrder[],
  reference: Date = new Date(),
): DashboardMetrics {
  const currentMonth = reference.getMonth();
  const currentYear = reference.getFullYear();

  const byStatus: Record<OsStatus, number> = {
    aberta: 0,
    aprovada: 0,
    em_producao: 0,
    pronta: 0,
    entregue: 0,
    concluida: 0,
    cancelada: 0,
  };
  orders.forEach((o) => {
    byStatus[o.status]++;
  });

  const byTechnique: Record<string, number> = {};
  orders.forEach((o) => {
    if (o.technique) byTechnique[o.technique] = (byTechnique[o.technique] || 0) + 1;
  });
  const techniqueEntries = Object.entries(byTechnique)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8);

  const deliveriesThisMonth = orders.filter((o) => {
    if (!o.deliveryDate) return false;
    const d = deliveryDay(o.deliveryDate);
    return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
  });

  const overdue = orders.filter((o) => isOverdue(o, reference));

  const totalQty = orders.reduce((sum, o) => sum + (parseInt(o.quantity) || 0), 0);

  const monthlyTrend: MonthlyTrendPoint[] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(currentYear, currentMonth - i, 1);
    const m = d.getMonth();
    const y = d.getFullYear();
    const label = d.toLocaleDateString("pt-BR", { month: "short" }).replace(".", "");
    const monthOrders = orders.filter((o) => {
      const od = new Date(o.createdAt);
      return od.getMonth() === m && od.getFullYear() === y;
    });
    monthlyTrend.push({
      month: label,
      total: monthOrders.length,
      concluidas: monthOrders.filter((o) => o.status === "concluida").length,
    });
  }

  const statusPieData: StatusPieSlice[] = (Object.entries(byStatus) as [OsStatus, number][])
    .filter(([, v]) => v > 0)
    .map(([key, value]) => ({ name: STATUS_CONFIG[key].label, value, status: key }));

  const techniqueBarData: TechniqueBar[] = techniqueEntries.map(([name, count]) => ({
    name: name.length > 18 ? name.slice(0, 16) + "…" : name,
    fullName: name,
    count,
  }));

  return {
    byStatus,
    techniqueBarData,
    deliveriesThisMonth,
    overdue,
    totalQty,
    monthlyTrend,
    statusPieData,
  };
}
