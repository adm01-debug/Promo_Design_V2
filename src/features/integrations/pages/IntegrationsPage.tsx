import { PlugZap } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { IntegrationQueueTab } from "../components/IntegrationQueueTab";
import { OsWebhookQueueTab } from "../components/OsWebhookQueueTab";
import { PageTitle } from "../../../components/PageHeader";
import PageContainer from "../../../components/PageContainer";
import { useUrlFilters } from "@/hooks/use-url-filters";

/**
 * Painel das filas de integracao. As duas filas nasceram trancadas no banco
 * (RLS sem policy e sem grant para authenticated), o que deixava evento preso
 * invisivel: os_webhook_queue respondia por ERP e integration_queue responde
 * por Promo Champions, Fast Gravações e Promo Supply.
 */
const FILTROS_DE_INTEGRACOES = { aba: "erp", situacao: "", evento: "", destino: "" };

const IntegrationsPage = () => {
  const [filtros, mudarFiltros] = useUrlFilters(FILTROS_DE_INTEGRACOES);
  // Ao trocar de aba os filtros das filas saem: cada fila tem os seus
  const mudarAba = (aba: string) => mudarFiltros({ aba, situacao: "", evento: "", destino: "" });
  return (
    <PageContainer variant="largo">
      <header>
        <PageTitle>
          <PlugZap className="w-5 h-5" aria-hidden="true" />
          Integrações
        </PageTitle>
        <p className="text-sm text-muted-foreground">
          Filas de eventos que saem do Promo Design. Atualizam automaticamente a cada 30 segundos.
        </p>
      </header>

      <Tabs value={filtros.aba || "erp"} onValueChange={mudarAba} className="space-y-4">
        <TabsList className="h-auto max-w-full flex-wrap justify-start coarse:h-auto">
          <TabsTrigger value="erp">ERP (ordens de serviço)</TabsTrigger>
          <TabsTrigger value="sistemas">Champions, Supply e Fast Gravações</TabsTrigger>
        </TabsList>
        <TabsContent value="erp">
          <OsWebhookQueueTab />
        </TabsContent>
        <TabsContent value="sistemas">
          <IntegrationQueueTab />
        </TabsContent>
      </Tabs>
    </PageContainer>
  );
};

export default IntegrationsPage;
