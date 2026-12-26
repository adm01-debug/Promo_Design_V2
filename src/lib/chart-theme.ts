export const CHART_FONT_SIZE = 12;

export const chartTick = {
  fontSize: CHART_FONT_SIZE,
  fill: "hsl(var(--muted-foreground))",
};

export const chartTooltip = {
  contentStyle: {
    background: "hsl(var(--card))",
    border: "1px solid hsl(var(--border))",
    borderRadius: 8,
    fontSize: CHART_FONT_SIZE,
  },
  labelStyle: { color: "hsl(var(--foreground))" },
  itemStyle: { color: "hsl(var(--foreground))" },
  cursor: { fill: "hsl(var(--muted) / 0.4)" },
};

export const chartLegend = {
  fontSize: CHART_FONT_SIZE,
  color: "hsl(var(--muted-foreground))",
};
