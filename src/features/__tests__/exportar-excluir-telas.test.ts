import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

/**
 * Tarefa 211 / PM-E144 — regra do dono: guardar tudo, nada de exportar, baixar
 * ou copiar em massa a partir das telas. Baixar a própria arte para produção
 * continua; o que não pode é a tela oferecer exportar **lista** ou apagar
 * **registro**.
 *
 * Esta prova percorre as telas alteradas pela tarefa. Uma tela pode citar a
 * função de exportação (o arquivo e a função ficam), mas não pode renderizar
 * botão/menu de exportar nem chamar a exclusão de registro.
 */

const raiz = resolve(import.meta.dirname, "../../..");
const ler = (rel: string) => readFileSync(resolve(raiz, rel), "utf-8");

/**
 * O handler de exportação preservado (regra: não apagar a função) fica em bloco
 * de comentário na própria tela. Para a prova do que o usuário vê, comentários
 * são removidos antes da varredura.
 */
const semComentarios = (fonte: string) =>
  fonte.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

/** Telas mexidas — classe b (lista/relatório) e classe c (apagar registro). */
const telas = [
  "src/features/audit/components/AuditAlertsManager.tsx",
  "src/features/audit/pages/AuditLogPage.tsx",
  "src/features/catalog/components/CatalogDialogs.tsx",
  "src/features/catalog/components/CatalogProductGrid.tsx",
  "src/features/catalog/pages/CatalogPage.tsx",
  "src/features/clients/components/ClientContactsDialog.tsx",
  "src/features/clients/pages/ClientsPage.tsx",
  "src/features/dam/components/AssetDetailDrawer.tsx",
  "src/features/dam/components/DamLibraryHeader.tsx",
  "src/features/dam/components/SavedSearchesMenu.tsx",
  "src/features/dam/pages/DamCollectionsPage.tsx",
  "src/features/dam/pages/DamLibraryPage.tsx",
  "src/features/dam/pages/DamPreviewPage.tsx",
  "src/features/dam/pages/DamTrashPage.tsx",
  "src/features/integrations/components/IntegrationQueueTab.tsx",
  "src/features/integrations/components/TechniqueMapTable.tsx",
  "src/features/magic-up/components/MagicUpHistoryDetail.tsx",
  "src/features/magic-up/pages/MagicUpHistory.tsx",
  "src/features/magic-up/pages/MagicUpPrompts.tsx",
  "src/features/magic-up/pages/MagicUpStyles.tsx",
  "src/features/mockup/pages/MockupDrafts.tsx",
  "src/features/organization/components/BrandRecommendationPanel.tsx",
  "src/features/organization/components/EndpointTelemetryPanel.tsx",
  "src/features/organization/components/MaintenanceDurationPanel.tsx",
  "src/features/organization/components/MaintenanceFailuresPanel.tsx",
  "src/features/organization/components/RemixOriginPanel.tsx",
  "src/features/organization/pages/OrganizationPage.tsx",
  "src/features/service-orders/pages/ServiceOrderList.tsx",
  "src/pages/Settings.tsx",
  "src/features/video/pages/CharacterStudio.tsx",
  "src/features/video/pages/VideoHistory.tsx",
];

/** Componentes de exportação em massa que não podem voltar para a tela. */
const exportadores = [
  "@/features/dam/components/ExportMenu",
  "@/features/dam/components/LibraryExportMenu",
  "@/features/audit/hooks/use-audit-export",
];

describe("telas da tarefa 211 — sem exportar lista e sem apagar registro", () => {
  it.each(telas)("%s não monta menu nem botão de exportar lista", (arquivo) => {
    const fonte = semComentarios(ler(arquivo));
    for (const exportador of exportadores) {
      expect(fonte, `${arquivo} importa ${exportador}`).not.toContain(exportador);
    }
    expect(fonte, `${arquivo} baixa CSV`).not.toMatch(/\bdownloadCsv\s*\(|text\/csv/);
    expect(fonte, `${arquivo} baixa arquivo de dados`).not.toMatch(/type: "application\/json"/);
    // O item "Exportar filtros (JSON)" saía do menu de filtros salvos.
    expect(fonte, `${arquivo} exporta filtros salvos`).not.toMatch(/Exportar filtros/i);
  });

  it.each(telas)(
    "%s não chama exclusão em dado de cliente, pedido, arte ou histórico",
    (arquivo) => {
      const fonte = semComentarios(ler(arquivo));
      // As funções de exclusão continuam existindo nos hooks; a tela não as usa.
      // `.delete()` de `Set`/`Map` (seleção na tela) não apaga registro no banco.
      expect(fonte, `${arquivo} apaga registro no banco`).not.toMatch(
        /supabase[\s\S]{0,80}?\.delete\s*\(/,
      );
    },
  );

  it("a Lixeira do DAM não oferece exclusão definitiva", () => {
    const fonte = semComentarios(ler("src/features/dam/pages/DamTrashPage.tsx"));
    expect(fonte).not.toMatch(/Excluir definitivamente/i);
    expect(fonte).not.toMatch(/purge/i);
  });

  it("a lista de OS e a de clientes não exportam CSV", () => {
    expect(
      semComentarios(ler("src/features/service-orders/pages/ServiceOrderList.tsx")),
    ).not.toMatch(/Exportar CSV/i);
    expect(semComentarios(ler("src/features/clients/pages/ClientsPage.tsx"))).not.toMatch(
      /Exportar/i,
    );
  });
});
