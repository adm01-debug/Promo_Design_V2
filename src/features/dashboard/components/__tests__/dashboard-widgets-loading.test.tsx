import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { ClipboardList } from "lucide-react";
import { WIDGET_RENDERERS, type WidgetProps } from "../DashboardWidgets";
import { buildMonthlyHeatmap } from "../../helpers";

const baseProps: WidgetProps = {
  stats: [],
  isLoading: true,
  weeklyData: [{ label: "1/12", os: 0, mockups: 0, ia: 0 }],
  hasActivity: false,
  heatmapData: buildMonthlyHeatmap([], [], []),
  recentProjects: [],
  viewMode: "grid",
  setViewMode: () => {},
  gridColumns: 4,
  setGridColumns: () => {},
};

const renderWidget = (id: keyof typeof WIDGET_RENDERERS, overrides: Partial<WidgetProps> = {}) => {
  const node = WIDGET_RENDERERS[id]({ ...baseProps, ...overrides });
  return render(<MemoryRouter>{node}</MemoryRouter>);
};

describe("DashboardWidgets — estados de carregamento", () => {
  it("mostra o esqueleto do grafico enquanto a atividade carrega", () => {
    const { container } = renderWidget("activity-chart");
    expect(container.querySelectorAll('[role="status"]')).toHaveLength(1);
    expect(screen.queryByText(/Crie mockups, ordens ou imagens/)).toBeNull();
  });

  it("mostra o estado vazio do grafico quando terminou de carregar sem atividade", () => {
    renderWidget("activity-chart", { isLoading: false });
    expect(screen.getByText(/Crie mockups, ordens ou imagens/)).toBeInTheDocument();
  });

  it("mostra esqueletos de projeto enquanto os projetos recentes carregam", () => {
    const { container } = renderWidget("recent-projects");
    expect(container.querySelectorAll('[role="status"]')).toHaveLength(4);
    expect(screen.queryByText("Nenhum projeto recente")).toBeNull();
  });

  it("mostra o estado vazio de projetos quando terminou de carregar sem projetos", () => {
    renderWidget("recent-projects", { isLoading: false });
    expect(screen.getByText("Nenhum projeto recente")).toBeInTheDocument();
  });

  it("renderiza os projetos recentes quando carregados", () => {
    renderWidget("recent-projects", {
      isLoading: false,
      recentProjects: [
        {
          title: "OS 123 - Caneca",
          category: "Laser",
          thumbnail: "https://example.com/t.png",
          lastEdited: "agora",
          views: 10,
          path: "/mockup/service-order?edit=1",
        },
      ],
    });
    expect(screen.getByText("OS 123 - Caneca")).toBeInTheDocument();
  });
});

describe("DashboardWidgets — falha ao carregar", () => {
  it("troca os convites do grafico e dos projetos pelo aviso de falha", () => {
    const chart = renderWidget("activity-chart", { isLoading: false, hasError: true });
    expect(screen.getByText("Não foi possível carregar a atividade.")).toBeInTheDocument();
    expect(screen.queryByText(/Crie mockups, ordens ou imagens/)).toBeNull();
    chart.unmount();

    renderWidget("recent-projects", { isLoading: false, hasError: true });
    expect(screen.getByText("Não foi possível carregar os projetos.")).toBeInTheDocument();
    expect(screen.queryByText("Criar primeiro mockup")).toBeNull();
  });

  it("mostra traco no lugar do numero que nao carregou, sem texto de apoio nem linha", () => {
    const { container } = renderWidget("stats", {
      isLoading: false,
      stats: [
        {
          label: "Rascunhos",
          value: null,
          icon: ClipboardList,
          change: "Sem rascunhos",
          sparkData: [1, 2, 3],
          to: "/mockup/drafts",
        },
      ],
    });
    expect(screen.getByText("—")).toBeInTheDocument();
    expect(screen.queryByText("0")).toBeNull();
    expect(screen.queryByText("Sem rascunhos")).toBeNull();
    expect(container.querySelectorAll("path[stroke-linecap]")).toHaveLength(0);
  });
});
